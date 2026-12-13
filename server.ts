import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { WebSocket, WebSocketServer } from 'ws';
import { INITIAL_LEADERBOARD_RIVALS } from './src/data/medals';
import { ActiveRoomInfo, DifficultyTier, GameMode, LeaderboardEntry } from './src/types/game';

const PORT = Number(process.env.PORT || 3000);
const DATA_DIR = path.resolve(process.cwd(), 'data');
const LEADERBOARD_FILE = path.join(DATA_DIR, 'leaderboard.json');

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadLeaderboard(): LeaderboardEntry[] {
  try {
    ensureDataDir();
    if (fs.existsSync(LEADERBOARD_FILE)) {
      const raw = fs.readFileSync(LEADERBOARD_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed;
      }
    }
  } catch {
    // Fallback to seeded rivals
  }
  return [...INITIAL_LEADERBOARD_RIVALS];
}

function saveLeaderboard(entries: LeaderboardEntry[]) {
  try {
    ensureDataDir();
    fs.writeFileSync(LEADERBOARD_FILE, JSON.stringify(entries, null, 2), 'utf-8');
  } catch {
    // Non-fatal in read-only environments
  }
}

let leaderboard: LeaderboardEntry[] = loadLeaderboard();

interface ServerRoom {
  roomCode: string;
  mode: GameMode;
  difficulty: DifficultyTier;
  totalRounds: 20 | 30 | 40;
  started: boolean;
  winnerId?: string;
  players: {
    playerId: string;
    callsign: string;
    avatarId: string;
    rankRating: number;
    score: number;
    round: number;
    objectivePct: number;
    ready: boolean;
    isBot?: boolean;
    ws?: WebSocket;
  }[];
  botInterval?: ReturnType<typeof setInterval>;
}

const rooms = new Map<string, ServerRoom>();
const matchmakingQueues = new Map<string, { ws: WebSocket; player: ServerRoom['players'][number]; mode: GameMode; difficulty: DifficultyTier; totalRounds: 20 | 30 | 40 }[]>();

function makeRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 6; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return rooms.has(code) ? makeRoomCode() : code;
}

function serializeRoom(room: ServerRoom): ActiveRoomInfo {
  return {
    roomCode: room.roomCode,
    mode: room.mode,
    difficulty: room.difficulty,
    totalRounds: room.totalRounds,
    started: room.started,
    winnerId: room.winnerId,
    players: room.players.map((p) => ({
      playerId: p.playerId,
      callsign: p.callsign,
      avatarId: p.avatarId,
      rankRating: p.rankRating,
      score: p.score,
      round: p.round,
      objectivePct: p.objectivePct,
      ready: p.ready,
      isBot: p.isBot,
    })),
  };
}

function broadcastRoom(room: ServerRoom, event: string, payload: unknown) {
  const msg = JSON.stringify({ event, payload });
  for (const p of room.players) {
    if (p.ws && p.ws.readyState === WebSocket.OPEN) {
      p.ws.send(msg);
    }
  }
}

function attachBotPartnerOrRival(room: ServerRoom) {
  if (room.players.length >= 2) return;
  const rivalPool = INITIAL_LEADERBOARD_RIVALS;
  const pick = rivalPool[Math.floor(Math.random() * rivalPool.length)];
  const botPlayer: ServerRoom['players'][number] = {
    playerId: `bot_${Date.now().toString(36)}`,
    callsign: pick.callsign,
    avatarId: pick.avatarId,
    rankRating: pick.rankedRating,
    score: 0,
    round: 1,
    objectivePct: 0,
    ready: true,
    isBot: true,
  };
  room.players.push(botPlayer);
  room.started = true;
  broadcastRoom(room, 'room:state', serializeRoom(room));

  const paceScale =
    room.difficulty === 'Recruit'
      ? 0.75
      : room.difficulty === 'Veteran'
      ? 1.0
      : room.difficulty === 'Commander'
      ? 1.25
      : 1.5;

  room.botInterval = setInterval(() => {
    if (!rooms.has(room.roomCode) || room.winnerId) {
      if (room.botInterval) clearInterval(room.botInterval);
      return;
    }
    const bot = room.players.find((p) => p.isBot);
    if (!bot) return;

    const deltaScore = Math.round((320 + Math.random() * 540) * paceScale);
    bot.score += deltaScore;
    bot.objectivePct = Math.min(100, bot.objectivePct + Math.round((12 + Math.random() * 14) * paceScale));

    if (bot.objectivePct >= 100) {
      if (bot.round >= room.totalRounds) {
        room.winnerId = bot.playerId;
        broadcastRoom(room, 'room:state', serializeRoom(room));
        broadcastRoom(room, 'match:finished', { winnerId: bot.playerId, reason: 'completed_run' });
        if (room.botInterval) clearInterval(room.botInterval);
        return;
      }
      bot.round += 1;
      bot.objectivePct = 0;

      // In competitive / ranked, bot completing a round sends a frost disruptor
      if (room.mode !== 'coop') {
        const human = room.players.find((p) => !p.isBot);
        if (human?.ws && human.ws.readyState === WebSocket.OPEN) {
          human.ws.send(
            JSON.stringify({
              event: 'match:disruptor',
              payload: { fromCallsign: bot.callsign, count: 1 },
            })
          );
        }
      }
    } else if (room.mode === 'coop' && Math.random() < 0.22) {
      // In co-op, partner periodically contributes a team score & ally boost
      const human = room.players.find((p) => !p.isBot);
      if (human?.ws && human.ws.readyState === WebSocket.OPEN) {
        human.ws.send(
          JSON.stringify({
            event: 'coop:ally_boost',
            payload: { fromCallsign: bot.callsign, bonusScore: deltaScore },
          })
        );
      }
    }

    broadcastRoom(room, 'room:state', serializeRoom(room));
  }, 2400);
}

async function startServer() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, activeRooms: rooms.size });
  });

  app.get('/api/leaderboard', (_req, res) => {
    const sorted = [...leaderboard].sort((a, b) => b.rankedRating - a.rankedRating);
    res.json({ entries: sorted.slice(0, 50) });
  });

  app.post('/api/leaderboard/sync', (req, res) => {
    const entry = req.body as LeaderboardEntry;
    if (!entry || !entry.playerId || !entry.callsign) {
      res.status(400).json({ error: 'Invalid player payload' });
      return;
    }
    const existingIdx = leaderboard.findIndex((e) => e.playerId === entry.playerId);
    const sanitized: LeaderboardEntry = {
      playerId: String(entry.playerId).slice(0, 48),
      callsign: String(entry.callsign).slice(0, 28),
      avatarId: String(entry.avatarId || 'commander_gold'),
      uniformTitle: String(entry.uniformTitle || 'Field Officer').slice(0, 32),
      rankedRating: Number(entry.rankedRating) || 1000,
      highScore: Number(entry.highScore) || 0,
      runsWon: Number(entry.runsWon) || 0,
      mpWins: Number(entry.mpWins) || 0,
      pinnedMedalIds: Array.isArray(entry.pinnedMedalIds) ? entry.pinnedMedalIds.slice(0, 6) : [],
      unlockedMedalIds: Array.isArray(entry.unlockedMedalIds) ? entry.unlockedMedalIds.slice(0, 30) : [],
      isBot: false,
    };

    if (existingIdx >= 0) {
      sanitized.highScore = Math.max(leaderboard[existingIdx].highScore, sanitized.highScore);
      leaderboard[existingIdx] = sanitized;
    } else {
      leaderboard.push(sanitized);
    }
    saveLeaderboard(leaderboard);
    const sorted = [...leaderboard].sort((a, b) => b.rankedRating - a.rankedRating);
    res.json({ entries: sorted.slice(0, 50) });
  });

  app.get('/api/rooms/:code', (req, res) => {
    const code = req.params.code.toUpperCase();
    const room = rooms.get(code);
    if (!room) {
      res.status(404).json({ error: 'Room not found' });
      return;
    }
    res.json({ room: serializeRoom(room) });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ server, path: '/ws' });

  wss.on('connection', (ws) => {
    let joinedRoomCode: string | null = null;
    let boundPlayerId: string | null = null;

    ws.on('message', (raw) => {
      try {
        const msg = JSON.parse(raw.toString()) as { event: string; payload: Record<string, unknown> };
        const { event, payload } = msg;

        if (event === 'room:create') {
          const roomCode = makeRoomCode();
          const mode = (payload.mode as GameMode) || 'private_room';
          const difficulty = (payload.difficulty as DifficultyTier) || 'Veteran';
          const totalRounds = ([20, 30, 40].includes(Number(payload.totalRounds))
            ? Number(payload.totalRounds)
            : 20) as 20 | 30 | 40;
          const playerId = String(payload.playerId || `p_${Date.now()}`);
          boundPlayerId = playerId;
          joinedRoomCode = roomCode;

          const room: ServerRoom = {
            roomCode,
            mode,
            difficulty,
            totalRounds,
            started: false,
            players: [
              {
                playerId,
                callsign: String(payload.callsign || 'Commander'),
                avatarId: String(payload.avatarId || 'commander_gold'),
                rankRating: Number(payload.rankRating) || 1000,
                score: 0,
                round: 1,
                objectivePct: 0,
                ready: true,
                ws,
              },
            ],
          };
          rooms.set(roomCode, room);
          ws.send(JSON.stringify({ event: 'room:state', payload: serializeRoom(room) }));
        } else if (event === 'room:join') {
          const code = String(payload.roomCode || '').toUpperCase().trim();
          const room = rooms.get(code);
          if (!room) {
            ws.send(JSON.stringify({ event: 'room:error', payload: { message: 'Room code not found.' } }));
            return;
          }
          if (room.players.length >= 2) {
            ws.send(JSON.stringify({ event: 'room:error', payload: { message: 'Room is already full.' } }));
            return;
          }
          const playerId = String(payload.playerId || `p_${Date.now()}`);
          boundPlayerId = playerId;
          joinedRoomCode = code;
          room.players.push({
            playerId,
            callsign: String(payload.callsign || 'Challenger'),
            avatarId: String(payload.avatarId || 'vanguard_crimson'),
            rankRating: Number(payload.rankRating) || 1000,
            score: 0,
            round: 1,
            objectivePct: 0,
            ready: true,
            ws,
          });
          room.started = true;
          broadcastRoom(room, 'room:state', serializeRoom(room));
        } else if (event === 'room:start_with_rival') {
          const code = String(payload.roomCode || joinedRoomCode || '');
          const room = rooms.get(code);
          if (room && !room.started) {
            attachBotPartnerOrRival(room);
          }
        } else if (event === 'matchmaking:join') {
          const mode = (payload.mode as GameMode) || 'competitive_1v1';
          const difficulty = (payload.difficulty as DifficultyTier) || 'Veteran';
          const totalRounds = ([20, 30, 40].includes(Number(payload.totalRounds))
            ? Number(payload.totalRounds)
            : 20) as 20 | 30 | 40;
          const playerId = String(payload.playerId || `p_${Date.now()}`);
          boundPlayerId = playerId;

          const queueKey = `${mode}_${totalRounds}`;
          const queue = matchmakingQueues.get(queueKey) || [];
          const waitingIdx = queue.findIndex(
            (q) => q.player.playerId !== playerId && q.ws.readyState === WebSocket.OPEN
          );

          if (waitingIdx >= 0) {
            const opponent = queue.splice(waitingIdx, 1)[0];
            matchmakingQueues.set(queueKey, queue);
            const roomCode = makeRoomCode();
            const room: ServerRoom = {
              roomCode,
              mode,
              difficulty,
              totalRounds,
              started: true,
              players: [
                opponent.player,
                {
                  playerId,
                  callsign: String(payload.callsign || 'Commander'),
                  avatarId: String(payload.avatarId || 'commander_gold'),
                  rankRating: Number(payload.rankRating) || 1000,
                  score: 0,
                  round: 1,
                  objectivePct: 0,
                  ready: true,
                  ws,
                },
              ],
            };
            rooms.set(roomCode, room);
            joinedRoomCode = roomCode;
            broadcastRoom(room, 'room:state', serializeRoom(room));
          } else {
            const playerObj: ServerRoom['players'][number] = {
              playerId,
              callsign: String(payload.callsign || 'Commander'),
              avatarId: String(payload.avatarId || 'commander_gold'),
              rankRating: Number(payload.rankRating) || 1000,
              score: 0,
              round: 1,
              objectivePct: 0,
              ready: true,
              ws,
            };
            queue.push({ ws, player: playerObj, mode, difficulty, totalRounds });
            matchmakingQueues.set(queueKey, queue);

            // Auto-pair with live server rival if no second human joins within 2.5s
            setTimeout(() => {
              const qList = matchmakingQueues.get(queueKey) || [];
              const idx = qList.findIndex((item) => item.player.playerId === playerId);
              if (idx >= 0 && ws.readyState === WebSocket.OPEN) {
                qList.splice(idx, 1);
                matchmakingQueues.set(queueKey, qList);
                const roomCode = makeRoomCode();
                const room: ServerRoom = {
                  roomCode,
                  mode,
                  difficulty,
                  totalRounds,
                  started: false,
                  players: [playerObj],
                };
                rooms.set(roomCode, room);
                joinedRoomCode = roomCode;
                attachBotPartnerOrRival(room);
              }
            }, 2500);
          }
        } else if (event === 'match:progress') {
          const code = String(payload.roomCode || joinedRoomCode || '');
          const room = rooms.get(code);
          if (!room) return;
          const player = room.players.find((p) => p.playerId === (payload.playerId || boundPlayerId));
          if (!player) return;

          player.score = Number(payload.score) || player.score;
          player.round = Number(payload.round) || player.round;
          player.objectivePct = Number(payload.objectivePct) ?? player.objectivePct;

          const disruptorCount = Number(payload.disruptorCount) || 0;
          if (disruptorCount > 0 && room.mode !== 'coop') {
            for (const other of room.players) {
              if (other.playerId !== player.playerId && other.ws && other.ws.readyState === WebSocket.OPEN) {
                other.ws.send(
                  JSON.stringify({
                    event: 'match:disruptor',
                    payload: { fromCallsign: player.callsign, count: disruptorCount },
                  })
                );
              }
            }
          }

          const coopBoost = Number(payload.coopBonusScore) || 0;
          if (coopBoost > 0 && room.mode === 'coop') {
            for (const other of room.players) {
              if (other.playerId !== player.playerId && other.ws && other.ws.readyState === WebSocket.OPEN) {
                other.ws.send(
                  JSON.stringify({
                    event: 'coop:ally_boost',
                    payload: { fromCallsign: player.callsign, bonusScore: coopBoost },
                  })
                );
              }
            }
          }

          if (payload.completedRun && !room.winnerId) {
            room.winnerId = player.playerId;
            if (room.botInterval) clearInterval(room.botInterval);
            broadcastRoom(room, 'match:finished', { winnerId: player.playerId, reason: 'completed_run' });
          }

          broadcastRoom(room, 'room:state', serializeRoom(room));
        }
      } catch {
        // Ignore malformed socket frames
      }
    });

    ws.on('close', () => {
      if (joinedRoomCode) {
        const room = rooms.get(joinedRoomCode);
        if (room) {
          const allHumanClosed = room.players.every(
            (p) => p.isBot || p.ws === ws || !p.ws || p.ws.readyState !== WebSocket.OPEN
          );
          if (allHumanClosed) {
            if (room.botInterval) clearInterval(room.botInterval);
            rooms.delete(joinedRoomCode);
          }
        }
      }
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Candy Clash server listening on port ${PORT}`);
  });
}

startServer();
