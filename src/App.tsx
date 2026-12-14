import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Award,
  BookOpen,
  Coins,
  Crown,
  Flame,
  Gamepad2,
  Play,
  RotateCcw,
  Settings,
  Shield,
  Sparkles,
  Swords,
  Trophy,
  User,
} from 'lucide-react';
import { GameBoard } from './components/GameBoard';
import { NovaGuide } from './components/NovaGuide';
import { PrismfrontScene } from './components/PrismfrontScene';
import { LevelUpModal } from './components/LevelUpModal';
import {
  AchievementsScreen,
  CollectionScreen,
  LeaderboardScreen,
  ProfileScreen,
  SettingsScreen,
} from './components/MetaScreens';
import { AvatarInspectModal, MilitaryAvatar } from './components/MilitaryAvatar';
import { MedalGraphic } from './components/MedalGraphic';
import { MultiplayerLobby } from './components/MultiplayerLobby';
import {
  createInitialMissions,
  evaluateUnlockedMedals,
  getRankForRating,
  INITIAL_LEADERBOARD_RIVALS,
  MEDALS,
} from './data/medals';
import { getPowerUpById, getStackCount, POWER_UPS, rollThreePowerUps } from './data/powerups';
import { generateRoundConfig } from './data/rounds';
import {
  ActiveRoomInfo,
  AudioSettings,
  CandyColor,
  CandySkinId,
  DifficultyTier,
  FieldConsumableId,
  GameMode,
  Grid,
  LeaderboardEntry,
  MedalDef,
  MissionDef,
  OwnedPowerUp,
  PlayerProfile,
  PowerUpDef,
  RunState,
} from './types/game';
import { createInitialBoard, injectDisruptorObstacles } from './utils/matchEngine';
import { soundEngine } from './utils/sound';
import { evaluateSynergyModifiers } from './utils/synergyEngine';
import { getOverclockModifiers, OverclockDef, rollThreeOverclocks } from './data/overclocks';
import { createDoctrineLoadout, DOCTRINES, getDoctrineById } from './data/doctrines';

type NavTab =
  | 'play'
  | 'multiplayer'
  | 'collection'
  | 'achievements'
  | 'leaderboards'
  | 'profile'
  | 'settings';

const PROFILE_STORAGE_KEY = 'candy_clash_profile_v1';
const RUN_STORAGE_KEY = 'candy_clash_active_run_v1';
const AUDIO_STORAGE_KEY = 'candy_clash_audio_v1';

function createDefaultProfile(): PlayerProfile {
  return {
    playerId: `cmd_${Math.random().toString(36).slice(2, 10)}`,
    callsign: 'Commander Atlas',
    avatarId: 'commander_gold',
    uniformTitle: 'Vanguard Officer',
    pinnedMedalIds: ['first_blood'],
    unlockedAvatarIds: ['commander_gold', 'vanguard_crimson'],
    unlockedSkins: ['royal_jewels'],
    equippedSkin: 'royal_jewels',
    xp: 0,
    level: 1,
    coins: 250,
    rankedRating: 1000,
    winStreak: 0,
    bestWinStreak: 0,
    seasonalPoints: 0,
    stats: {
      roundsCompleted: 0,
      runsCompleted: 0,
      runsWon: 0,
      flawlessRuns: 0,
      hardestRunsWon: 0,
      mpMatchesPlayed: 0,
      mpWins: 0,
      coopWins: 0,
      highestCombo: 0,
      totalCandiesMatched: 0,
      specialsCreated: 0,
      bossesDefeated: 0,
      legendariesCollected: 0,
    },
    unlockedMedalIds: [],
    discoveredPowerUpIds: [],
    missions: createInitialMissions(),
  };
}

function loadProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(PROFILE_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PlayerProfile;
      if (parsed && parsed.playerId) return parsed;
    }
  } catch {
    // Ignore storage parse error
  }
  return createDefaultProfile();
}

function loadSavedRun(): RunState | null {
  try {
    const raw = localStorage.getItem(RUN_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as RunState;
      if (parsed && parsed.runId && parsed.grid) return parsed;
    }
  } catch {
    // Ignore
  }
  return null;
}

function loadAudioSettings(): AudioSettings {
  try {
    const raw = localStorage.getItem(AUDIO_STORAGE_KEY);
    if (raw) return JSON.parse(raw) as AudioSettings;
  } catch {
    // Ignore
  }
  return { musicVolume: 0.25, sfxVolume: 0.65, muted: false, reducedMotion: false };
}

export default function App() {
  const [nav, setNav] = useState<NavTab>('play');
  const [profile, setProfile] = useState<PlayerProfile>(loadProfile);
  const [savedRun, setSavedRun] = useState<RunState | null>(loadSavedRun);
  const [activeRun, setActiveRun] = useState<RunState | null>(null);
  const [audio, setAudio] = useState<AudioSettings>(loadAudioSettings);

  // Play Hub launch options
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyTier>('Veteran');
  const [selectedDoctrine, setSelectedDoctrine] = useState('vanguard');

  // Level-up modal state
  const [levelUpChoices, setLevelUpChoices] = useState<PowerUpDef[]>([]);
  const [pendingBonusMoves, setPendingBonusMoves] = useState(0);
  const [shopChoices, setShopChoices] = useState<PowerUpDef[]>([]);
  const [shopRerolled, setShopRerolled] = useState(false);
  const [overclockChoices, setOverclockChoices] = useState<OverclockDef[]>([]);

  // Pause & notifications
  const [pauseOpen, setPauseOpen] = useState(false);
  const [medalToast, setMedalToast] = useState<MedalDef | null>(null);
  const [boardAlert, setBoardAlert] = useState<string | null>(null);

  // Leaderboard & Inspect
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>(INITIAL_LEADERBOARD_RIVALS);
  const [inspectedPlayer, setInspectedPlayer] = useState<LeaderboardEntry | null>(null);

  // Multiplayer WebSocket state
  const [activeRoom, setActiveRoom] = useState<ActiveRoomInfo | null>(null);
  const [searchingMp, setSearchingMp] = useState(false);
  const [roomError, setRoomError] = useState<string | null>(null);
  const wsRef = useRef<WebSocket | null>(null);
  const activeRunRef = useRef<RunState | null>(activeRun);
  activeRunRef.current = activeRun;

  useEffect(() => {
    soundEngine.updateSettings(audio);
    try {
      localStorage.setItem(AUDIO_STORAGE_KEY, JSON.stringify(audio));
    } catch {
      // Ignore
    }
  }, [audio]);

  useEffect(() => {
    if (!activeRun || activeRun.status === 'run_victory' || activeRun.status === 'run_defeat') {
      soundEngine.stopMusic();
      return;
    }
    soundEngine.startMusic(activeRun.roundConfig.isBoss ? 'boss' : 'exploration');
  }, [activeRun?.runId, activeRun?.roundConfig.isBoss, activeRun?.status]);

  useEffect(() => {
    try {
      localStorage.setItem(PROFILE_STORAGE_KEY, JSON.stringify(profile));
    } catch {
      // Ignore
    }
  }, [profile]);

  useEffect(() => {
    if (activeRun?.status === 'round_won') {
      setShopChoices(rollThreePowerUps(activeRun.powerUps));
      setShopRerolled(false);
      const selectedThisSector = (activeRun.overclockedRounds || []).includes(activeRun.currentRound);
      setOverclockChoices(!selectedThisSector && (activeRun.overclocks?.length || 0) < 5
        ? rollThreeOverclocks(activeRun.overclocks || [])
        : []);
    } else {
      setShopChoices([]);
      setShopRerolled(false);
      setOverclockChoices([]);
    }
  }, [activeRun?.status, activeRun?.currentRound]);

  useEffect(() => {
    if (activeRun && activeRun.status !== 'run_victory' && activeRun.status !== 'run_defeat') {
      setSavedRun(activeRun);
      try {
        localStorage.setItem(RUN_STORAGE_KEY, JSON.stringify(activeRun));
      } catch {
        // Ignore
      }
    }
  }, [activeRun]);

  // Fetch & sync leaderboard with backend
  const syncLeaderboard = useCallback(async (prof: PlayerProfile) => {
    try {
      const res = await fetch('/api/leaderboard/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          playerId: prof.playerId,
          callsign: prof.callsign,
          avatarId: prof.avatarId,
          uniformTitle: prof.uniformTitle,
          rankedRating: prof.rankedRating,
          highScore: prof.stats.totalCandiesMatched * 45 + prof.stats.runsWon * 12000,
          runsWon: prof.stats.runsWon,
          mpWins: prof.stats.mpWins,
          pinnedMedalIds: prof.pinnedMedalIds,
          unlockedMedalIds: prof.unlockedMedalIds,
        }),
      });
      if (res.ok) {
        const data = (await res.json()) as { entries: LeaderboardEntry[] };
        if (Array.isArray(data.entries)) setLeaderboard(data.entries);
      }
    } catch {
      // Keep local fallback
    }
  }, []);

  useEffect(() => {
    fetch('/api/leaderboard')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.entries) setLeaderboard(data.entries);
      })
      .catch(() => {});
  }, []);

  // Helper to update profile stats, missions & check newly unlocked medals
  const commitProfileProgress = useCallback(
    (updater: (prev: PlayerProfile) => PlayerProfile) => {
      setProfile((prev) => {
        const next = updater(prev);
        const earnedIds = evaluateUnlockedMedals({
          roundsCompleted: next.stats.roundsCompleted,
          runsWon: next.stats.runsWon,
          flawlessRuns: next.stats.flawlessRuns,
          hardestRunsWon: next.stats.hardestRunsWon,
          mpWins: next.stats.mpWins,
          coopWins: next.stats.coopWins,
          highestCombo: next.stats.highestCombo,
          specialsCreated: next.stats.specialsCreated,
          bossesDefeated: next.stats.bossesDefeated,
          legendariesCollected: next.stats.legendariesCollected,
          rankedRating: next.rankedRating,
          bestWinStreak: next.bestWinStreak,
          seasonalPoints: next.seasonalPoints,
        });

        const prevSet = new Set(next.unlockedMedalIds);
        const newlyUnlocked = earnedIds.filter((id) => !prevSet.has(id));
        if (newlyUnlocked.length > 0) {
          let extraCoins = 0;
          const pinned = [...next.pinnedMedalIds];
          for (const id of newlyUnlocked) {
            const medalDef = MEDALS.find((m) => m.id === id);
            if (medalDef) {
              extraCoins += medalDef.coinReward;
              setMedalToast(medalDef);
              soundEngine.playMedalUnlock();
              setTimeout(() => setMedalToast(null), 3800);
              if (pinned.length < 5 && !pinned.includes(id)) {
                pinned.push(id);
              }
            }
          }
          const updated: PlayerProfile = {
            ...next,
            coins: next.coins + extraCoins,
            unlockedMedalIds: Array.from(new Set([...next.unlockedMedalIds, ...newlyUnlocked])),
            pinnedMedalIds: pinned,
          };
          syncLeaderboard(updated);
          return updated;
        }
        return next;
      });
    },
    [syncLeaderboard]
  );

  const advanceMissions = (
    missions: MissionDef[],
    metric: MissionDef['metric'],
    amount: number
  ): MissionDef[] => {
    if (amount <= 0) return missions;
    return missions.map((m) =>
      m.metric === metric && !m.claimed
        ? { ...m, progress: Math.min(m.target, m.progress + amount) }
        : m
    );
  };

  // Start a new Roguelike Run (Solo or Multiplayer)
  const startRun = useCallback(
    (
      mode: GameMode,
      difficulty: DifficultyTier,
      totalRounds: number,
      mpRoom?: ActiveRoomInfo
    ) => {
      soundEngine.startMusic();
      const doctrine = getDoctrineById(selectedDoctrine);
      const initialOwned: OwnedPowerUp[] = createDoctrineLoadout(selectedDoctrine);
      setProfile((prev) => ({
        ...prev,
        discoveredPowerUpIds: Array.from(new Set([...(prev.discoveredPowerUpIds || []), ...initialOwned.map((item) => item.defId)])),
      }));
      const runSeed = Math.floor(Math.random() * 2_000_000_000);
      const generatedConfig = generateRoundConfig(1, totalRounds, difficulty, initialOwned, runSeed);
      const roundConfig = { ...generatedConfig, movesAllowed: generatedConfig.movesAllowed + doctrine.startingMoves };
      const grid = createInitialBoard(roundConfig, initialOwned);
      const opponent = mpRoom?.players.find((p) => p.playerId !== profile.playerId);

      const newRun: RunState = {
        runId: `run_${Date.now().toString(36)}`,
        mode,
        difficulty,
        totalRounds,
        runSeed,
        currentRound: 1,
        doctrine: doctrine.id,
        roundConfig,
        grid,
        movesLeft: roundConfig.movesAllowed,
        movePoolReserve: 0,
        score: 0,
        roundScore: 0,
        xp: 0,
        xpToNext: 80,
        runLevel: 1,
        powerUps: initialOwned,
        roundsLost: 0,
        highestCombo: 0,
        specialsCreated: 0,
        obstaclesDestroyed: 0,
        totalMatched: 0,
        totalMatchedByColor: { red: 0, blue: 0, green: 0, yellow: 0, purple: 0, orange: 0, star: 0 },
        consumables: { chrono_charge: 1, recalibration: 1, orbital_strike: 1 },
        realityBreakerUsedThisRound: false,
        roomCode: mpRoom?.roomCode,
        opponentName: opponent?.callsign,
        opponentAvatarId: opponent?.avatarId,
        opponentScore: opponent?.score ?? 0,
        opponentRound: opponent?.round ?? 1,
        opponentObjectivePct: opponent?.objectivePct ?? 0,
        coopPartnerScore: opponent?.score ?? 0,
        pendingIncomingObstacles: 0,
        status: 'playing',
      };
      setPauseOpen(false);
      setActiveRun(newRun);
    },
    [profile.playerId, selectedDoctrine]
  );

  // WebSocket Management for Multiplayer Modes
  const ensureSocket = useCallback((): Promise<WebSocket> => {
    return new Promise((resolve, reject) => {
      if (wsRef.current && wsRef.current.readyState === WebSocket.OPEN) {
        resolve(wsRef.current);
        return;
      }
      const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const socket = new WebSocket(`${proto}//${window.location.host}/ws`);
      wsRef.current = socket;

      socket.onopen = () => resolve(socket);
      socket.onerror = () => reject(new Error('WebSocket connection failed'));
      socket.onmessage = (ev) => {
        try {
          const msg = JSON.parse(ev.data) as { event: string; payload: Record<string, unknown> };
          if (msg.event === 'room:error') {
            setRoomError(String(msg.payload.message || 'Room error'));
            setSearchingMp(false);
          } else if (msg.event === 'room:state') {
            const room = msg.payload as unknown as ActiveRoomInfo;
            setActiveRoom(room);
            setRoomError(null);
            const cur = activeRunRef.current;

            if (room.started && !cur) {
              setSearchingMp(false);
              startRun(room.mode, room.difficulty, room.totalRounds, room);
            } else if (cur && cur.roomCode === room.roomCode) {
              const other = room.players.find((p) => p.playerId !== profile.playerId);
              if (other) {
                setActiveRun((prev) =>
                  prev
                    ? {
                        ...prev,
                        opponentName: other.callsign,
                        opponentScore: other.score,
                        opponentRound: other.round,
                        opponentObjectivePct: other.objectivePct,
                        coopPartnerScore: other.score,
                      }
                    : prev
                );
              }
            }
          } else if (msg.event === 'match:disruptor') {
            const count = Number(msg.payload.count) || 1;
            const fromName = String(msg.payload.fromCallsign || 'Rival');
            setActiveRun((prev) => {
              if (!prev || prev.status !== 'playing') return prev;
              const res = injectDisruptorObstacles(prev.grid, count, prev.powerUps);
              const syn = evaluateSynergyModifiers(prev.powerUps);
              if (res.deflected) {
                setBoardAlert(
                  syn.reflectsDeflectedObstacles
                    ? `Iron Bastion reflected ${fromName}'s Frost attack!`
                    : `Glazed Plating deflected ${fromName}'s Frost attack!`
                );
              } else {
                setBoardAlert(`${fromName} sent ${count} Frost disruptor!`);
              }
              setTimeout(() => setBoardAlert(null), 2600);
              return { ...prev, grid: res.grid };
            });
          } else if (msg.event === 'coop:ally_boost') {
            const bonus = Number(msg.payload.bonusScore) || 0;
            const fromName = String(msg.payload.fromCallsign || 'Partner');
            setBoardAlert(`${fromName} sent +${bonus.toLocaleString()} Co-op Boost!`);
            setTimeout(() => setBoardAlert(null), 2400);
            setActiveRun((prev) =>
              prev ? { ...prev, score: prev.score + Math.round(bonus * 0.25) } : prev
            );
          } else if (msg.event === 'match:finished') {
            const winnerId = String(msg.payload.winnerId || '');
            setActiveRun((prev) => {
              if (!prev) return prev;
              const won = winnerId === profile.playerId;
              return { ...prev, status: won ? 'run_victory' : 'run_defeat' };
            });
          }
        } catch {
          // Ignore malformed message
        }
      };
    });
  }, [profile.playerId, startRun]);

  useEffect(() => {
    return () => {
      wsRef.current?.close();
    };
  }, []);

  const sendRoomProgress = useCallback(
    (run: RunState, disruptorCount = 0, completedRun = false) => {
      if (run.mode === 'solo' || !run.roomCode) return;
      const ws = wsRef.current;
      if (!ws || ws.readyState !== WebSocket.OPEN) return;
      const objPcts = run.roundConfig.objectives.map((o) => Math.min(1, o.current / o.target));
      const avgPct = Math.round(
        (objPcts.reduce((a, b) => a + b, 0) / Math.max(1, objPcts.length)) * 100
      );
      ws.send(
        JSON.stringify({
          event: 'match:progress',
          payload: {
            roomCode: run.roomCode,
            playerId: profile.playerId,
            score: run.score,
            round: run.currentRound,
            objectivePct: avgPct,
            disruptorCount,
            coopBonusScore: run.mode === 'coop' ? Math.round(run.roundScore * 0.15) : 0,
            completedRun,
          },
        })
      );
    },
    [profile.playerId]
  );

  // Move resolution handler inside active roguelike run
  const handleMoveResolved = useCallback(
    (payload: {
      nextGrid: Grid;
      scoreDelta: number;
      xpDelta: number;
      moveDelta: number;
      clearedByColor: Record<CandyColor, number>;
      specialsCreated: number;
      obstaclesBroken: number;
      bossHits: number;
      highestCombo: number;
      disruptorOutgoing: number;
      realityBreakerUsed?: boolean;
      consumableUsed?: FieldConsumableId;
    }) => {
      setActiveRun((prev) => {
        if (!prev) return prev;

        const syn = evaluateSynergyModifiers(prev.powerUps);
        const overclockMods = getOverclockModifiers(prev.overclocks || []);
        const effectiveScoreDelta = Math.round(payload.scoreDelta * (1 + overclockMods.scoreBonus + (payload.highestCombo > 1 ? overclockMods.cascadeBonus : 0)));
        const totalCandiesThisMove = Object.values(payload.clearedByColor).reduce((a, b) => a + b, 0);
        const previousColorTotals = prev.totalMatchedByColor || {
          red: 0, blue: 0, green: 0, yellow: 0, purple: 0, orange: 0, star: 0,
        };
        const nextColorTotals = { ...previousColorTotals };
        const nextConsumables = payload.consumableUsed
          ? {
              ...(prev.consumables || { chrono_charge: 0, recalibration: 0, orbital_strike: 0 }),
              [payload.consumableUsed]: Math.max(0, (prev.consumables?.[payload.consumableUsed] ?? 0) - 1),
            }
          : prev.consumables;
        const rankNames = [
          'Recruit', 'Private', 'Private First Class', 'Corporal', 'Sergeant',
          'Staff Sergeant', 'Sergeant First Class', 'Master Sergeant', 'First Sergeant',
          'Sergeant Major', 'Second Lieutenant', 'First Lieutenant', 'Captain', 'Major',
          'Lieutenant Colonel', 'Colonel', 'Brigadier General', 'Major General',
          'Lieutenant General', 'General',
        ];
        const colorNames: Record<CandyColor, string> = {
          red: 'Ruby', blue: 'Sapphire', green: 'Emerald', yellow: 'Amber',
          purple: 'Amethyst', orange: 'Tangerine', star: 'Star',
        };
        const promotions: string[] = [];
        (Object.keys(payload.clearedByColor) as CandyColor[]).forEach((color) => {
          const before = previousColorTotals[color] || 0;
          const after = before + payload.clearedByColor[color];
          nextColorTotals[color] = after;
          const oldRank = Math.min(rankNames.length - 1, Math.floor(before / 1000));
          const newRank = Math.min(rankNames.length - 1, Math.floor(after / 1000));
          for (let rank = oldRank + 1; rank <= newRank; rank++) {
            promotions.push(`${colorNames[color]} Candy rank upgraded to ${rankNames[rank]}!`);
          }
        });
        if (promotions.length > 0) {
          setBoardAlert(promotions.join('  •  '));
          setTimeout(() => setBoardAlert(null), 4200);
        }
        const nextScore = prev.score + effectiveScoreDelta;
        const nextRoundScore = prev.roundScore + effectiveScoreDelta;
        let nextMovesLeft = Math.max(0, prev.movesLeft + payload.moveDelta);

        // Adrenaline Dose: below 4 moves left gains emergency +2 moves (check via roundScore/reserve flag)
        const adrenalineStacks = getStackCount(prev.powerUps, 'adrenaline_shot');
        let adrenalineReserve = prev.movePoolReserve;
        if (adrenalineStacks > 0 && nextMovesLeft > 0 && nextMovesLeft < 4 && prev.movesLeft >= 4) {
          nextMovesLeft += 2 * adrenalineStacks;
          setBoardAlert('Adrenaline Dose: +2 Emergency Moves!');
          setTimeout(() => setBoardAlert(null), 2200);
        }

        // Update objectives
        const chromaticBonus =
          payload.highestCombo >= 1 && payload.specialsCreated > 0
            ? getStackCount(prev.powerUps, 'color_harmonizer') * 2
            : 0;

        const nextObjectives = prev.roundConfig.objectives.map((obj) => {
          let add = 0;
          if ((obj.kind === 'collect_color' || obj.kind === 'destroy_color') && obj.targetColor) {
            const raw = payload.clearedByColor[obj.targetColor] || 0;
            let extra = chromaticBonus;
            if (obj.targetColor === 'red') {
              extra += Math.floor(raw / 4) * getStackCount(prev.powerUps, 'ruby_polish');
            } else if (obj.targetColor === 'blue') {
              extra += Math.floor(raw / 4) * getStackCount(prev.powerUps, 'sapphire_lens');
            }
            add = raw + (raw > 0 ? extra : 0);
          } else if (obj.kind === 'collect_stars') {
            const rawStars = payload.clearedByColor.star || 0;
            add = syn.starDoubleObjective ? rawStars * 2 : rawStars;
          } else if (obj.kind === 'destroy_obstacles') {
            add = payload.obstaclesBroken;
          } else if (obj.kind === 'create_specials') {
            add = payload.specialsCreated;
          } else if (obj.kind === 'reach_score') {
            return { ...obj, current: nextRoundScore };
          } else if (obj.kind === 'boss_encounter') {
            const bunkerBonus =
              payload.specialsCreated > 0 ? getStackCount(prev.powerUps, 'bunker_buster') : 0;
            add = payload.bossHits + bunkerBonus;
          }
          return { ...obj, current: obj.current + add };
        });

        const roundCompleted = nextObjectives.every((o) => o.current >= o.target);

        // XP & Level-up Check
        let nextXp = prev.xp + payload.xpDelta;
        let nextXpToNext = prev.xpToNext;
        let nextLevel = prev.runLevel;
        let triggeredLevelUp = false;

        if (nextXp >= nextXpToNext) {
          nextXp -= nextXpToNext;
          nextLevel += 1;
          nextXpToNext = Math.round(nextXpToNext * 1.32);
          triggeredLevelUp = true;
        }

        const nextRoundConfig = { ...prev.roundConfig, objectives: nextObjectives };
        let nextStatus: RunState['status'] = prev.status;
        let nextRoundsLost = prev.roundsLost;

        if (roundCompleted) {
          soundEngine.playRoundWin();
          if (prev.mode !== 'solo' && prev.currentRound >= prev.totalRounds) {
            nextStatus = 'run_victory';
          } else {
            nextStatus = 'round_won';
          }
        } else if (nextMovesLeft <= 0) {
          // Check Phoenix Glaze consumable revive
          const phoenixIdx = prev.powerUps.findIndex(
            (p) => p.defId === 'phoenix_glaze' && (p.chargesRemaining ?? 1) > 0
          );
          if (phoenixIdx >= 0) {
            const updatedPows = prev.powerUps.map((p, idx) =>
              idx === phoenixIdx ? { ...p, chargesRemaining: 0 } : p
            );
            nextMovesLeft = 5;
            setBoardAlert('Phoenix Glaze Revive: +5 Moves!');
            setTimeout(() => setBoardAlert(null), 2600);
            const revivedRun: RunState = {
              ...prev,
              grid: payload.nextGrid,
              movesLeft: nextMovesLeft,
              score: nextScore,
              roundScore: nextRoundScore,
              xp: nextXp,
              xpToNext: nextXpToNext,
              runLevel: nextLevel,
              powerUps: updatedPows,
              roundConfig: nextRoundConfig,
              highestCombo: Math.max(prev.highestCombo, payload.highestCombo),
              specialsCreated: prev.specialsCreated + payload.specialsCreated,
              obstaclesDestroyed: prev.obstaclesDestroyed + payload.obstaclesBroken,
              totalMatched: prev.totalMatched + totalCandiesThisMove,
              totalMatchedByColor: nextColorTotals,
              consumables: nextConsumables,
              realityBreakerUsedThisRound:
                prev.realityBreakerUsedThisRound || Boolean(payload.realityBreakerUsed),
              status: triggeredLevelUp ? 'level_up' : 'playing',
            };
            if (triggeredLevelUp) {
              soundEngine.playLevelUp();
              const bonusMoves = 2 + getStackCount(prev.powerUps, 'veteran_resolve') * 2;
              setPendingBonusMoves(bonusMoves);
              setLevelUpChoices(rollThreePowerUps(prev.powerUps));
            }
            return revivedRun;
          } else {
            nextStatus = prev.mode === 'solo' ? 'run_defeat' : 'round_lost';
            nextRoundsLost += 1;
          }
        } else if (triggeredLevelUp) {
          nextStatus = 'level_up';
          soundEngine.playLevelUp();
          const bonusMoves = 2 + getStackCount(prev.powerUps, 'veteran_resolve') * 2;
          setPendingBonusMoves(bonusMoves);
          setLevelUpChoices(rollThreePowerUps(prev.powerUps));
        }

        const updatedRun: RunState = {
          ...prev,
          grid: payload.nextGrid,
          movesLeft: nextMovesLeft,
          movePoolReserve: adrenalineReserve,
          score: nextScore,
          roundScore: nextRoundScore,
          xp: nextXp,
          xpToNext: nextXpToNext,
          runLevel: nextLevel,
          roundConfig: nextRoundConfig,
          roundsLost: nextRoundsLost,
          highestCombo: Math.max(prev.highestCombo, payload.highestCombo),
          specialsCreated: prev.specialsCreated + payload.specialsCreated,
          obstaclesDestroyed: prev.obstaclesDestroyed + payload.obstaclesBroken,
          totalMatched: prev.totalMatched + totalCandiesThisMove,
          totalMatchedByColor: nextColorTotals,
          consumables: nextConsumables,
          realityBreakerUsedThisRound:
            prev.realityBreakerUsedThisRound || Boolean(payload.realityBreakerUsed),
          status: nextStatus,
        };

        // Send live multiplayer telemetry
        sendRoomProgress(
          updatedRun,
          payload.disruptorOutgoing + (roundCompleted ? 1 : 0),
          nextStatus === 'run_victory'
        );

        // Persist career stats & missions
        if (totalCandiesThisMove > 0 || payload.specialsCreated > 0 || roundCompleted) {
          commitProfileProgress((prof) => {
            let nextMissions = advanceMissions(prof.missions, 'matches_made', totalCandiesThisMove);
            nextMissions = advanceMissions(nextMissions, 'specials_created', payload.specialsCreated);
            if (roundCompleted) {
              nextMissions = advanceMissions(nextMissions, 'rounds_cleared', 1);
              if (prev.roundConfig.isBoss) {
                nextMissions = advanceMissions(nextMissions, 'bosses_defeated', 1);
              }
            }

            const isFinalVictory = nextStatus === 'run_victory';
            const isRunEnded = isFinalVictory || nextStatus === 'run_defeat';
            const isMp = prev.mode !== 'solo';
            if (isFinalVictory && isMp) {
              nextMissions = advanceMissions(nextMissions, 'mp_wins', 1);
            }

            const coinMintBonus = 1 + getStackCount(prev.powerUps, 'coin_mint') * 0.2;
            const roundCoins = roundCompleted
              ? Math.round(prev.roundConfig.coinReward * coinMintBonus * (1 + overclockMods.coinBonus))
              : 0;

            const nextStreak =
              isFinalVictory && isMp ? prof.winStreak + 1 : prof.winStreak;
            const rpDelta =
              isFinalVictory && (prev.mode === 'ranked' || prev.mode === 'competitive_1v1')
                ? 35 + nextStreak * 6
                : 0;

            return {
              ...prof,
              coins: prof.coins + roundCoins + (isFinalVictory ? 250 : 0),
              xp: prof.xp + payload.xpDelta + (roundCompleted ? prev.roundConfig.xpReward : 0),
              level: Math.max(
                prof.level,
                1 + Math.floor((prof.xp + payload.xpDelta) / 450)
              ),
              rankedRating: prof.rankedRating + rpDelta,
              winStreak: nextStreak,
              bestWinStreak: Math.max(prof.bestWinStreak, nextStreak),
              seasonalPoints: prof.seasonalPoints + (roundCompleted ? 25 : 0) + (isFinalVictory ? 120 : 0),
              missions: nextMissions,
              stats: {
                ...prof.stats,
                roundsCompleted: prof.stats.roundsCompleted + (roundCompleted ? 1 : 0),
                runsCompleted: prof.stats.runsCompleted + (isRunEnded ? 1 : 0),
                runsWon: prof.stats.runsWon + (isFinalVictory ? 1 : 0),
                flawlessRuns:
                  prof.stats.flawlessRuns + (isFinalVictory && nextRoundsLost === 0 ? 1 : 0),
                hardestRunsWon:
                  prof.stats.hardestRunsWon +
                  (isFinalVictory &&
                  (prev.difficulty === 'Commander' || prev.difficulty === 'Marshal')
                    ? 1
                    : 0),
                mpMatchesPlayed: prof.stats.mpMatchesPlayed + (isFinalVictory && isMp ? 1 : 0),
                mpWins: prof.stats.mpWins + (isFinalVictory && isMp ? 1 : 0),
                coopWins:
                  prof.stats.coopWins + (isFinalVictory && prev.mode === 'coop' ? 1 : 0),
                highestCombo: Math.max(prof.stats.highestCombo, payload.highestCombo),
                totalCandiesMatched: prof.stats.totalCandiesMatched + totalCandiesThisMove,
                specialsCreated: prof.stats.specialsCreated + payload.specialsCreated,
                bossesDefeated:
                  prof.stats.bossesDefeated + (roundCompleted && prev.roundConfig.isBoss ? 1 : 0),
              },
            };
          });
        }

        return updatedRun;
      });
    },
    [commitProfileProgress, sendRoomProgress]
  );

  const handleSelectLevelUpPowerUp = (powerUp: PowerUpDef) => {
    soundEngine.playClick();
    setProfile((prev) => ({
      ...prev,
      discoveredPowerUpIds: Array.from(new Set([...(prev.discoveredPowerUpIds || []), powerUp.id])),
    }));
    if (powerUp.rarity === 'Legendary') {
      soundEngine.playLegendaryActivation();
    }

    setActiveRun((prev) => {
      if (!prev) return prev;
      const existing = prev.powerUps.find((p) => p.defId === powerUp.id);
      const nextPowerUps: OwnedPowerUp[] = existing
        ? prev.powerUps.map((p) =>
            p.defId === powerUp.id ? { ...p, stacks: p.stacks + 1 } : p
          )
        : [
            ...prev.powerUps,
            {
              defId: powerUp.id,
              stacks: 1,
              chargesRemaining: powerUp.consumableCharges,
            },
          ];

      // Check if objective became complete right before level-up
      const roundDone = prev.roundConfig.objectives.every((o) => o.current >= o.target);
      const nextStatus: RunState['status'] = roundDone
        ? prev.mode !== 'solo' && prev.currentRound >= prev.totalRounds
          ? 'run_victory'
          : 'round_won'
        : 'playing';

      return {
        ...prev,
        powerUps: nextPowerUps,
        movePoolReserve: prev.movePoolReserve + pendingBonusMoves,
        movesLeft: prev.movesLeft + pendingBonusMoves,
        status: nextStatus,
      };
    });

    commitProfileProgress((prof) => ({
      ...prof,
      missions: advanceMissions(prof.missions, 'powerups_picked', 1),
      stats: {
        ...prof.stats,
        legendariesCollected:
          prof.stats.legendariesCollected + (powerUp.rarity === 'Legendary' ? 1 : 0),
      },
    }));
  };

  const handleEngageOverclock = (overclock: OverclockDef) => {
    if (!activeRun || activeRun.status !== 'round_won') return;
    if ((activeRun.overclockedRounds || []).includes(activeRun.currentRound)) return;
    if ((activeRun.overclocks || []).length >= 5) return;
    soundEngine.playClick();
    setActiveRun((prev) => prev ? {
      ...prev,
      overclocks: [...(prev.overclocks || []), overclock.id],
      overclockedRounds: [...(prev.overclockedRounds || []), prev.currentRound],
    } : prev);
    setOverclockChoices([]);
    setBoardAlert(overclock.tier + ' overclock engaged: ' + overclock.name);
    setTimeout(() => setBoardAlert(null), 2800);
  };

  const handlePurchaseSupply = (powerUp: PowerUpDef) => {
    const price = { Common: 45, Uncommon: 65, Rare: 90, Epic: 125, Legendary: 165 }[powerUp.rarity];
    if (profile.coins < price || !activeRun || activeRun.status !== 'round_won') return;
    soundEngine.playClick();
    if (powerUp.rarity === 'Legendary') soundEngine.playLegendaryActivation();
    setProfile((prev) => ({
      ...prev,
      coins: Math.max(0, prev.coins - price),
      discoveredPowerUpIds: Array.from(new Set([...(prev.discoveredPowerUpIds || []), powerUp.id])),
    }));
    setActiveRun((prev) => {
      if (!prev) return prev;
      const existing = prev.powerUps.find((item) => item.defId === powerUp.id);
      const nextPowerUps: OwnedPowerUp[] = existing
        ? prev.powerUps.map((item) => item.defId === powerUp.id
            ? { ...item, stacks: item.stacks + 1,
                chargesRemaining: powerUp.consumableCharges
                  ? (item.chargesRemaining ?? 0) + powerUp.consumableCharges
                  : item.chargesRemaining }
            : item)
        : [...prev.powerUps, { defId: powerUp.id, stacks: 1, chargesRemaining: powerUp.consumableCharges }];
      return { ...prev, powerUps: nextPowerUps };
    });
    setShopChoices((prev) => prev.filter((item) => item.id !== powerUp.id));
    setBoardAlert(powerUp.name + ' acquired · ' + price + ' credits');
    setTimeout(() => setBoardAlert(null), 2200);
  };

  const handlePurchaseConsumable = (id: FieldConsumableId) => {
    const prices: Record<FieldConsumableId, number> = { chrono_charge: 35, recalibration: 40, orbital_strike: 55 };
    const labels: Record<FieldConsumableId, string> = { chrono_charge: 'Chrono Charge', recalibration: 'Recalibration', orbital_strike: 'Orbital Strike' };
    const price = prices[id];
    if (!activeRun || activeRun.status !== 'round_won' || profile.coins < price) return;
    soundEngine.playClick();
    setProfile((prev) => ({ ...prev, coins: Math.max(0, prev.coins - price) }));
    setActiveRun((prev) => prev ? {
      ...prev,
      consumables: {
        ...(prev.consumables || { chrono_charge: 0, recalibration: 0, orbital_strike: 0 }),
        [id]: (prev.consumables?.[id] || 0) + 1,
      },
    } : prev);
    setBoardAlert(labels[id] + ' replenished · ' + price + ' credits');
    setTimeout(() => setBoardAlert(null), 2200);
  };

  const handleRerollSupply = () => {
    if (!activeRun || shopRerolled || profile.coins < 30) return;
    soundEngine.playClick();
    setProfile((prev) => ({ ...prev, coins: Math.max(0, prev.coins - 30) }));
    setShopChoices(rollThreePowerUps(activeRun.powerUps));
    setShopRerolled(true);
  };

  const handleAdvanceNextRound = () => {
    soundEngine.playClick();
    setActiveRun((prev) => {
      if (!prev) return prev;
      const nextRoundNum = prev.currentRound + 1;
      const generatedConfig = generateRoundConfig(
        nextRoundNum,
        prev.totalRounds,
        prev.difficulty,
        prev.powerUps,
        prev.runSeed
      );
      const overclockMods = getOverclockModifiers(prev.overclocks || []);
      const nextConfig = {
        ...generatedConfig,
        movesAllowed: Math.max(3, generatedConfig.movesAllowed - overclockMods.movePenalty),
        objectives: generatedConfig.objectives.map((objective) => ({
          ...objective,
          target: Math.max(1, Math.ceil(objective.target * (1 + overclockMods.objectivePenalty))),
        })),
      };
      const nextGrid = createInitialBoard(nextConfig, prev.powerUps);

      // Move bonuses for new round: Reserve pool + Tactical Reserve + Sugar Rush + Chrono Citadel + Shockwave Boots
      const rapidReserve = getStackCount(prev.powerUps, 'rapid_refill');
      const sugarRush =
        nextRoundNum % 3 === 0 ? getStackCount(prev.powerUps, 'sugar_rush') : 0;
      const chronoBonus = getStackCount(prev.powerUps, 'chrono_citadel') * 4;
      const shockwaveBonusScore =
        prev.movesLeft * getStackCount(prev.powerUps, 'shockwave_boots') * 400;
      const shockwaveXp =
        prev.movesLeft * getStackCount(prev.powerUps, 'shockwave_boots') * 8;

      const totalStartMoves =
        nextConfig.movesAllowed +
        Math.min(4, prev.movePoolReserve) +
        rapidReserve +
        sugarRush +
        chronoBonus;

      return {
        ...prev,
        currentRound: nextRoundNum,
        roundConfig: nextConfig,
        grid: nextGrid,
        movesLeft: totalStartMoves,
        movePoolReserve: Math.max(0, prev.movePoolReserve - 4),
        score: prev.score + shockwaveBonusScore,
        roundScore: 0,
        xp: prev.xp + shockwaveXp,
        realityBreakerUsedThisRound: false,
        status: 'playing',
      };
    });
  };

  const handleRetryRound = () => {
    soundEngine.playClick();
    setActiveRun((prev) => {
      if (!prev) return prev;
      const freshConfig = generateRoundConfig(
        prev.currentRound,
        prev.totalRounds,
        prev.difficulty,
        prev.powerUps,
        prev.runSeed
      );
      const freshGrid = createInitialBoard(freshConfig, prev.powerUps);
      return {
        ...prev,
        roundConfig: freshConfig,
        grid: freshGrid,
        movesLeft: freshConfig.movesAllowed + Math.min(3, prev.movePoolReserve),
        roundScore: 0,
        realityBreakerUsedThisRound: false,
        status: 'playing',
      };
    });
  };

  const handleExitActiveRun = () => {
    setPauseOpen(false);
    setActiveRun(null);
    setActiveRoom(null);
    setSearchingMp(false);
  };

  const handleClaimMission = (missionId: string) => {
    const m = profile.missions.find((x) => x.id === missionId);
    if (!m || m.claimed || m.progress < m.target) return;
    soundEngine.playMedalUnlock();
    commitProfileProgress((prof) => ({
      ...prof,
      coins: prof.coins + m.coinReward,
      xp: prof.xp + m.xpReward,
      missions: prof.missions.map((x) => (x.id === missionId ? { ...x, claimed: true } : x)),
    }));
  };

  // Multiplayer Lobby actions
  const handleStartMatchmaking = async (
    mode: GameMode,
    difficulty: DifficultyTier,
    totalRounds: 20 | 30 | 40
  ) => {
    setRoomError(null);
    setSearchingMp(true);
    try {
      const ws = await ensureSocket();
      ws.send(
        JSON.stringify({
          event: 'matchmaking:join',
          payload: {
            mode,
            difficulty,
            totalRounds,
            playerId: profile.playerId,
            callsign: profile.callsign,
            avatarId: profile.avatarId,
            rankRating: profile.rankedRating,
          },
        })
      );
    } catch {
      setSearchingMp(false);
      setRoomError('Could not connect to matchmaking server. Try again.');
    }
  };

  const handleCreatePrivateRoom = async (
    difficulty: DifficultyTier,
    totalRounds: 20 | 30 | 40
  ) => {
    setRoomError(null);
    try {
      const ws = await ensureSocket();
      ws.send(
        JSON.stringify({
          event: 'room:create',
          payload: {
            mode: 'private_room',
            difficulty,
            totalRounds,
            playerId: profile.playerId,
            callsign: profile.callsign,
            avatarId: profile.avatarId,
            rankRating: profile.rankedRating,
          },
        })
      );
    } catch {
      setRoomError('Failed to create private room.');
    }
  };

  const handleJoinPrivateRoom = async (code: string) => {
    setRoomError(null);
    try {
      const ws = await ensureSocket();
      ws.send(
        JSON.stringify({
          event: 'room:join',
          payload: {
            roomCode: code,
            playerId: profile.playerId,
            callsign: profile.callsign,
            avatarId: profile.avatarId,
            rankRating: profile.rankedRating,
          },
        })
      );
    } catch {
      setRoomError('Failed to join private room.');
    }
  };

  const handleStartRoomWithRival = async (code: string) => {
    try {
      const ws = await ensureSocket();
      ws.send(JSON.stringify({ event: 'room:start_with_rival', payload: { roomCode: code } }));
    } catch {
      setRoomError('Could not launch match.');
    }
  };

  const handleCancelLobby = () => {
    setSearchingMp(false);
    setActiveRoom(null);
    setRoomError(null);
    wsRef.current?.close();
    wsRef.current = null;
  };

  const rank = getRankForRating(profile.rankedRating);

  const navItems: { id: NavTab; label: string; icon: React.ReactNode }[] = [
    { id: 'play', label: 'Play', icon: <Gamepad2 className="w-5 h-5" /> },
    { id: 'multiplayer', label: 'Multiplayer', icon: <Swords className="w-5 h-5" /> },
    { id: 'collection', label: 'Collection', icon: <BookOpen className="w-5 h-5" /> },
    { id: 'achievements', label: 'Honors', icon: <Award className="w-5 h-5" /> },
    { id: 'leaderboards', label: 'Ranked', icon: <Trophy className="w-5 h-5" /> },
    { id: 'profile', label: 'Profile', icon: <User className="w-5 h-5" /> },
    { id: 'settings', label: 'Settings', icon: <Settings className="w-5 h-5" /> },
  ];

  // ================= ACTIVE GAMEPLAY VIEW =================
  if (activeRun) {
    return (
      <div
        className="relative isolate min-h-screen bg-[#090e1c] text-slate-100 overflow-x-hidden pb-6"
        style={{
          backgroundImage: `radial-gradient(circle at 50% 0%, rgba(30, 41, 82, 0.72), rgba(9, 14, 28, 0.96)), url('/src/assets/images/arena_command_backdrop_1797200523518.jpg')`,
          backgroundSize: 'cover',
          backgroundPosition: 'center',
        }}
      >
        <PrismfrontScene reducedMotion={audio.reducedMotion} />

        {/* Board Alert Banner */}
        {boardAlert && (
          <div className="fixed top-3 left-1/2 -translate-x-1/2 z-50 px-4 py-2 rounded-full bg-amber-500 text-slate-950 font-extrabold text-xs sm:text-sm shadow-2xl whitespace-nowrap">
            {boardAlert}
          </div>
        )}

        {/* Medal Toast */}
        {medalToast && (
          <div className="fixed bottom-4 right-4 z-50 rounded-2xl bg-[#111930]/95 border-2 border-amber-400 p-3.5 shadow-2xl flex items-center gap-3 max-w-xs">
            <MedalGraphic medal={medalToast} unlocked size="sm" />
            <div>
              <div className="text-[10px] font-bold text-amber-400">DECORATION AWARDED</div>
              <div className="text-sm font-extrabold text-white">{medalToast.name}</div>
              <div className="text-xs text-emerald-400 font-mono-tabular">+{medalToast.coinReward} Coins</div>
            </div>
          </div>
        )}

        <GameBoard
          run={activeRun}
          skin={profile.equippedSkin}
          muted={audio.muted}
          reducedMotion={audio.reducedMotion}
          onToggleMute={() => setAudio((a) => ({ ...a, muted: !a.muted }))}
          onPauseMenu={() => setPauseOpen(true)}
          onMoveResolved={handleMoveResolved}
        />
        <NovaGuide isBattle round={activeRun.currentRound} movesLeft={activeRun.movesLeft} bestCombo={activeRun.highestCombo} />

        {/* Level-Up Modal */}
        <LevelUpModal
          open={activeRun.status === 'level_up'}
          newLevel={activeRun.runLevel}
          bonusMovesGranted={pendingBonusMoves}
          choices={levelUpChoices}
          ownedPowerUps={activeRun.powerUps}
          onSelect={handleSelectLevelUpPowerUp}
        />

        {/* Round Won Modal */}
        {activeRun.status === 'round_won' && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
            <div className="w-full max-w-3xl rounded-3xl bg-[#111930] border-2 border-emerald-400/70 p-5 sm:p-6 text-center space-y-4 shadow-2xl max-h-[92vh] overflow-y-auto">
              <div className="text-xs font-mono-tabular font-bold text-emerald-400">
                ROUND {activeRun.currentRound} CLEARED
              </div>
              <h2 className="text-2xl font-extrabold text-white">Sector Secured!</h2>
              <p className="text-xs text-slate-400">Quartermaster’s Supply Cache · Spend earned credits to shape your next build.</p>
              <div className="grid grid-cols-2 gap-2.5 text-left">
                <div className="rounded-xl bg-[#0a1020] p-3">
                  <div className="text-[11px] text-slate-400">Round Score</div>
                  <div className="text-lg font-extrabold font-mono-tabular text-amber-300">
                    {activeRun.roundScore.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-xl bg-[#0a1020] p-3">
                  <div className="text-[11px] text-slate-400">Unused Moves</div>
                  <div className="text-lg font-extrabold font-mono-tabular text-emerald-400">
                    +{activeRun.movesLeft}
                  </div>
                </div>
              </div>
              <div className="rounded-2xl border border-fuchsia-400/25 bg-[#130d24] p-3 sm:p-4 text-left space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div><div className="text-[10px] font-black tracking-[0.18em] text-fuchsia-300">REACTOR OVERCLOCK</div><div className="text-xs text-slate-400">Choose one experimental rule-set for this run · maximum five</div></div>
                  <span className="text-[10px] font-mono-tabular text-fuchsia-200">{(activeRun.overclocks || []).length}/5 INSTALLED</span>
                </div>
                {overclockChoices.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {overclockChoices.map((overclock) => {
                      const tierStyle = overclock.tier === 'Stable' ? 'border-emerald-400/45 bg-emerald-950/20'
                        : overclock.tier === 'Unstable' ? 'border-amber-400/50 bg-amber-950/20'
                        : 'border-rose-400/55 bg-rose-950/25';
                      const tierText = overclock.tier === 'Stable' ? 'text-emerald-300'
                        : overclock.tier === 'Unstable' ? 'text-amber-300' : 'text-rose-300';
                      return (
                        <div key={overclock.id} className={`rounded-xl border p-3 flex flex-col gap-2 ${tierStyle}`}>
                          <div className={`text-[9px] font-black tracking-[0.16em] ${tierText}`}>{overclock.tier.toUpperCase()}</div>
                          <div className="text-sm font-extrabold text-white">{overclock.name}</div>
                          <p className="text-[10px] leading-relaxed text-slate-300">{overclock.description}</p>
                          <div className="space-y-1">
                            {overclock.positiveEffects.map((effect) => <div key={effect} className="text-[10px] text-emerald-300">+ {effect}</div>)}
                            {overclock.negativeEffects.map((effect) => <div key={effect} className="text-[10px] text-rose-300">− {effect}</div>)}
                          </div>
                          <button type="button" onClick={() => handleEngageOverclock(overclock)} className="mt-auto min-h-[36px] rounded-lg bg-fuchsia-300 hover:bg-fuchsia-200 text-slate-950 font-extrabold text-[10px] tracking-wider">ENGAGE OVERCLOCK</button>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <p className="text-xs text-slate-400">
                    {(activeRun.overclockedRounds || []).includes(activeRun.currentRound)
                      ? 'Overclock locked for this sector. Your reactor configuration is sealed.'
                      : (activeRun.overclocks || []).length >= 5
                        ? 'Maximum reactor load reached. Five overclocks are already installed.'
                        : 'No further overclock configurations are available.'}
                  </p>
                )}
              </div>
              <div className="rounded-2xl border border-cyan-400/25 bg-[#071321] p-3 sm:p-4 text-left space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div><div className="text-[10px] font-black tracking-[0.18em] text-cyan-300">FIELD REQUISITIONS</div><div className="text-xs text-slate-400">Three rotating upgrades · purchases persist for this run</div></div>
                  <div className="flex items-center gap-2 text-xs font-mono-tabular font-bold text-amber-300"><Coins className="w-4 h-4" /> {profile.coins.toLocaleString()} CR</div>
                </div>
                {shopChoices.length > 0 ? (
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {shopChoices.map((item) => {
                      const price = { Common: 45, Uncommon: 65, Rare: 90, Epic: 125, Legendary: 165 }[item.rarity];
                      const tone = item.rarity === 'Legendary' ? 'border-amber-400/60 bg-amber-950/25'
                        : item.rarity === 'Epic' ? 'border-fuchsia-400/50 bg-fuchsia-950/20'
                        : item.rarity === 'Rare' ? 'border-sky-400/50 bg-sky-950/20'
                        : item.rarity === 'Uncommon' ? 'border-emerald-400/40 bg-emerald-950/20'
                        : 'border-slate-700 bg-slate-900/70';
                      return (
                        <div key={item.id} className={`rounded-xl border p-3 flex flex-col gap-2 ${tone}`}>
                          <div className="flex items-center justify-between gap-2 text-[9px] font-black tracking-wider text-slate-300"><span>{item.rarity.toUpperCase()}</span><span>{item.archetype.toUpperCase()}</span></div>
                          <div className="text-sm font-extrabold text-white">{item.name}</div>
                          <p className="text-[11px] leading-relaxed text-slate-300 flex-1">{item.effectSummary}</p>
                          <button type="button" disabled={profile.coins < price} onClick={() => handlePurchaseSupply(item)} className="min-h-[38px] rounded-lg bg-cyan-400 hover:bg-cyan-300 disabled:bg-slate-800 disabled:text-slate-500 text-slate-950 font-extrabold text-xs">{price} CR · ACQUIRE</button>
                        </div>
                      );
                    })}
                  </div>
                ) : <p className="text-xs text-emerald-300">Supply cache cleared. Your build is ready for the next sector.</p>}
                <div className="flex items-center justify-between gap-3"><button type="button" disabled={shopRerolled || profile.coins < 30} onClick={handleRerollSupply} className="min-h-[36px] px-3 rounded-lg border border-slate-700 text-[10px] font-bold text-slate-300 disabled:opacity-40">{shopRerolled ? 'REFRESH USED' : 'REFRESH OFFERS · 30 CR'}</button><span className="text-[9px] text-slate-500">Purchases are optional. Unspent credits remain yours.</span></div>
                <div className="pt-3 border-t border-cyan-400/15 space-y-2">
                  <div className="text-[10px] font-black tracking-[0.16em] text-cyan-200">FIELD SUPPLY DEPOT · REPLENISH CHARGES</div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                    {([
                      { id: 'chrono_charge', label: 'Chrono Charge', detail: '+3 moves', price: 35 },
                      { id: 'recalibration', label: 'Recalibration', detail: 'Reshape board', price: 40 },
                      { id: 'orbital_strike', label: 'Orbital Strike', detail: 'Damage a barrier or boss', price: 55 },
                    ] as { id: FieldConsumableId; label: string; detail: string; price: number }[]).map((item) => (
                      <button key={item.id} type="button" disabled={profile.coins < item.price} onClick={() => handlePurchaseConsumable(item.id)} className="min-h-[54px] rounded-xl border border-cyan-400/20 bg-cyan-950/20 p-2 text-left disabled:opacity-35">
                        <span className="block text-[10px] font-extrabold text-white">{item.label}</span>
                        <span className="block text-[9px] text-slate-400">{item.detail}</span>
                        <span className="block text-[10px] font-mono font-bold text-cyan-200 mt-1">{item.price} CR · BUY</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={handleAdvanceNextRound}
                className="w-full min-h-[48px] rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold text-sm"
              >
                Advance to Round {activeRun.currentRound + 1} →
              </button>
            </div>
          </div>
        )}

        {/* Round Lost Modal */}
        {activeRun.status === 'round_lost' && activeRun.mode !== 'solo' && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
            <div className="w-full max-w-md rounded-3xl bg-[#111930] border-2 border-rose-500/70 p-6 text-center space-y-4 shadow-2xl">
              <div className="text-xs font-mono-tabular font-bold text-rose-400">OUT OF MOVES</div>
              <h2 className="text-2xl font-extrabold text-white">Sector Held Fast</h2>
              <p className="text-xs text-slate-300">
                You ran out of moves on Round {activeRun.currentRound}. Retry this round with your active power-ups
                or retreat from the campaign.
              </p>
              <div className="flex gap-2.5">
                <button
                  type="button"
                  onClick={handleRetryRound}
                  className="flex-1 min-h-[48px] rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm"
                >
                  Retry Round
                </button>
                <button
                  type="button"
                  onClick={handleExitActiveRun}
                  className="min-h-[48px] px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-sm"
                >
                  Retreat
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Run Victory / Defeat Modal */}
        {(activeRun.status === 'run_victory' || activeRun.status === 'run_defeat') && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md">
            <div
              className={`w-full max-w-md rounded-3xl bg-[#111930] border-2 p-6 text-center space-y-4 shadow-2xl ${
                activeRun.status === 'run_victory' ? 'border-amber-400' : 'border-rose-500/70'
              }`}
            >
              <Crown
                className={`w-12 h-12 mx-auto ${
                  activeRun.status === 'run_victory' ? 'text-amber-400' : 'text-rose-400'
                }`}
              />
              <h2 className="text-3xl font-extrabold text-white">
                {activeRun.mode === 'solo' ? 'Run Over' : activeRun.status === 'run_victory' ? 'Campaign Victory!' : 'Match Concluded'}
              </h2>
              <p className="text-xs text-slate-300">
                {activeRun.mode === 'solo'
                  ? `Your run ended on Round ${activeRun.currentRound}. You cleared ${activeRun.currentRound - 1} rounds and collected ${activeRun.powerUps.length} power-ups.`
                  : activeRun.status === 'run_victory'
                    ? `You conquered all ${activeRun.totalRounds} rounds (${activeRun.difficulty} difficulty) with ${activeRun.powerUps.length} power-ups!`
                    : `${activeRun.opponentName || 'Your rival'} completed the final round first.`}
              </p>
              <div className="grid grid-cols-3 gap-2 text-center">
                <div className="rounded-xl bg-[#0a1020] p-2.5">
                  <div className="text-[10px] text-slate-400">Final Score</div>
                  <div className="text-sm font-extrabold font-mono-tabular text-amber-300">
                    {activeRun.score.toLocaleString()}
                  </div>
                </div>
                <div className="rounded-xl bg-[#0a1020] p-2.5">
                  <div className="text-[10px] text-slate-400">Best Combo</div>
                  <div className="text-sm font-extrabold font-mono-tabular text-sky-300">
                    {activeRun.highestCombo}x
                  </div>
                </div>
                <div className="rounded-xl bg-[#0a1020] p-2.5">
                  <div className="text-[10px] text-slate-400">Rounds Lost</div>
                  <div className="text-sm font-extrabold font-mono-tabular text-emerald-400">
                    {activeRun.roundsLost}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => {
                  try {
                    localStorage.removeItem(RUN_STORAGE_KEY);
                  } catch {
                    // Ignore
                  }
                  setSavedRun(null);
                  handleExitActiveRun();
                }}
                className="w-full min-h-[48px] rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm"
              >
                Return to Command Hub
              </button>
            </div>
          </div>
        )}

        {/* Pause Modal */}
        {pauseOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
            <div className="w-full max-w-sm rounded-3xl bg-[#111930] border border-slate-700 p-6 space-y-3 shadow-2xl">
              <h3 className="text-xl font-extrabold text-white text-center">Campaign Paused</h3>
              <p className="text-xs text-slate-400 text-center">
                Your progress is automatically saved so you can resume anytime.
              </p>
              <button
                type="button"
                onClick={() => setPauseOpen(false)}
                className="w-full min-h-[48px] rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm"
              >
                Resume Battle
              </button>
              <button
                type="button"
                onClick={handleExitActiveRun}
                className="w-full min-h-[48px] rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-sm"
              >
                Save &amp; Exit to Menu
              </button>
            </div>
          </div>
        )}
      </div>
    );
  }

  // ================= MAIN COMMAND HUB & META SCREENS =================
  return (
    <div
      className="relative isolate min-h-screen bg-[#090e1c] text-slate-100 pb-24 lg:pb-10"
      style={{
        backgroundImage: `radial-gradient(circle at 50% 0%, rgba(25, 38, 78, 0.7), rgba(9, 14, 28, 0.97)), url('/src/assets/images/arena_command_backdrop_1797200523518.jpg')`,
        backgroundSize: 'cover',
        backgroundAttachment: 'fixed',
      }}
    >
      <PrismfrontScene reducedMotion={audio.reducedMotion} />

      {/* Medal Toast */}
      {medalToast && (
        <div className="fixed top-4 right-4 z-50 rounded-2xl bg-[#111930]/95 border-2 border-amber-400 p-3.5 shadow-2xl flex items-center gap-3 max-w-xs">
          <MedalGraphic medal={medalToast} unlocked size="sm" />
          <div>
            <div className="text-[10px] font-bold text-amber-400">DECORATION AWARDED</div>
            <div className="text-sm font-extrabold text-white">{medalToast.name}</div>
            <div className="text-xs text-emerald-400 font-mono-tabular">+{medalToast.coinReward} Coins</div>
          </div>
        </div>
      )}

      {/* Desktop Top Navigation Bar (clean 3-zone contract) */}
      <header className="sticky top-0 z-30 bg-[#0b1122]/90 backdrop-blur-md border-b border-slate-800/80">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-6">
          <button
            type="button"
            onClick={() => setNav('play')}
            className="text-xl font-extrabold tracking-tight text-white whitespace-nowrap shrink-0 flex items-center gap-2"
          >
            <span className="text-cyan-300">PRISM</span>
            <span className="text-white">FRONT</span>
          </button>

          <nav className="hidden lg:flex items-center gap-6 text-sm font-semibold">
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  soundEngine.playClick();
                  setNav(item.id);
                }}
                className={`whitespace-nowrap shrink-0 py-1 border-b-2 transition-colors ${
                  nav === item.id
                    ? 'border-amber-400 text-white'
                    : 'border-transparent text-slate-400 hover:text-slate-200'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-4 shrink-0">
            <div className="text-xs font-mono-tabular font-bold text-amber-300 flex items-center gap-1.5 whitespace-nowrap">
              <Coins className="w-4 h-4" />
              {profile.coins.toLocaleString()}
            </div>
            <button
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setNav('play');
              }}
              className="hidden sm:inline-flex min-h-[40px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-xs items-center gap-1.5 whitespace-nowrap shrink-0"
            >
              <Play className="w-3.5 h-3.5 fill-current" />
              Deploy Run
            </button>
          </div>
        </div>
      </header>
      <NovaGuide />

      {/* Main Content Container */}
      <main className="relative z-10 max-w-7xl mx-auto px-3.5 sm:px-6 pt-5 sm:pt-7">
        {nav === 'play' && (
          <div className="space-y-6">
            {/* Hero Officer + Campaign Launch Split */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
              <div className="lg:col-span-7 rounded-3xl bg-[#121a32]/90 border border-slate-700/80 p-5 sm:p-7 flex flex-col justify-between gap-5 shadow-2xl">
                <div className="space-y-3">
                  <div className="text-xs font-semibold text-amber-400">
                    ROGUELIKE MATCH-3 CAMPAIGN · SEASON 1: THE FRACTURE
                  </div>
                  <h1 className="text-3xl sm:text-4xl font-extrabold text-white tracking-tight text-balance">
                    Command the Spectrum. Defy the Void.
                  </h1>
                  <p className="text-sm text-slate-300 leading-relaxed max-w-xl">
                    The Prism Core is failing. Master the crystal grid, forge devastating upgrade builds, defeat sector guardians, and reclaim the frontier one chain reaction at a time.
                  </p>
                </div>

                {/* Starting doctrine selector */}
                <div className="space-y-2 pt-1">
                  <div className="text-[10px] font-black tracking-[0.18em] text-cyan-300">SELECT COMMAND DOCTRINE</div>
                  <div className="grid grid-cols-2 gap-2">
                    {DOCTRINES.map((doctrine) => (
                      <button
                        key={doctrine.id}
                        type="button"
                        onClick={() => setSelectedDoctrine(doctrine.id)}
                        className={`text-left rounded-xl border p-3 transition-all ${selectedDoctrine === doctrine.id ? 'border-cyan-300 bg-cyan-950/35 shadow-[0_0_18px_rgba(34,211,238,.14)]' : 'border-slate-700 bg-[#090e1c]/80 hover:border-slate-500'}`}
                      >
                        <div className="text-[9px] font-black tracking-[0.14em] text-cyan-300">{doctrine.callsign}</div>
                        <div className="text-xs font-extrabold text-white mt-1">{doctrine.name}</div>
                        <p className="text-[10px] text-slate-400 leading-relaxed mt-1">{doctrine.description}</p>
                        <div className="text-[9px] text-amber-300 font-semibold mt-2">{doctrine.tacticalBonus}</div>
                      </button>
                    ))}
                  </div>
                </div>

                {/* Difficulty Selector */}
                <div className="space-y-3 pt-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-1 p-1 rounded-xl bg-[#090e1c] border border-slate-800">
                      {(['Recruit', 'Veteran', 'Commander', 'Marshal'] as DifficultyTier[]).map((d) => (
                        <button
                          key={d}
                          type="button"
                          onClick={() => setSelectedDifficulty(d)}
                          className={`min-h-[40px] px-3 rounded-lg text-xs font-bold transition-colors ${
                            selectedDifficulty === d
                              ? 'bg-slate-700 text-white'
                              : 'text-slate-400 hover:text-white'
                          }`}
                        >
                          {d}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => startRun('solo', selectedDifficulty, Number.MAX_SAFE_INTEGER)}
                      className="flex-1 min-h-[52px] px-6 rounded-2xl bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-slate-950 font-extrabold text-sm sm:text-base flex items-center justify-center gap-2 shadow-lg shadow-amber-500/20"
                    >
                      <Play className="w-5 h-5 fill-current" />
                      Start Endless Run
                    </button>

                    {savedRun && savedRun.mode === 'solo' && (
                      <button
                        type="button"
                        onClick={() => {
                          soundEngine.startMusic();
                          setActiveRun(savedRun);
                        }}
                        className="min-h-[52px] px-5 rounded-2xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/60 text-emerald-300 font-extrabold text-sm flex items-center justify-center gap-2"
                      >
                        <RotateCcw className="w-4 h-4" />
                        Resume Endless Run · Round {savedRun.currentRound}
                      </button>
                    )}
                  </div>
                </div>
              </div>

              {/* Officer Uniform Card */}
              <div className="lg:col-span-5 rounded-3xl bg-[#121a32]/90 border border-slate-700/80 p-5 sm:p-6 flex flex-col justify-between gap-4 shadow-2xl">
                <div className="flex items-center gap-4">
                  <MilitaryAvatar
                    avatarId={profile.avatarId}
                    callsign={profile.callsign}
                    uniformTitle={profile.uniformTitle}
                    rankedRating={profile.rankedRating}
                    pinnedMedalIds={profile.pinnedMedalIds}
                    size="lg"
                    onInspect={() => setNav('achievements')}
                  />
                  <div className="space-y-1.5 min-w-0">
                    <div className="text-xs font-bold" style={{ color: rank.color }}>
                      {rank.name} · {profile.rankedRating} RP
                    </div>
                    <div className="text-xl font-extrabold text-white truncate">{profile.callsign}</div>
                    <div className="text-xs text-slate-400">
                      Level {profile.level} · {profile.unlockedMedalIds.length}/{MEDALS.length} Medals
                    </div>
                    <button
                      type="button"
                      onClick={() => setNav('profile')}
                      className="mt-2 min-h-[38px] px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-slate-200"
                    >
                      Customize Uniform
                    </button>
                  </div>
                </div>

                {/* Quick Mode Jump */}
                <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-800">
                  <button
                    type="button"
                    onClick={() => setNav('multiplayer')}
                    className="min-h-[48px] rounded-xl bg-indigo-500/15 hover:bg-indigo-500/25 border border-indigo-400/40 px-3 flex items-center justify-center gap-2 text-xs font-bold text-indigo-200"
                  >
                    <Swords className="w-4 h-4" />
                    Multiplayer Arena
                  </button>
                  <button
                    type="button"
                    onClick={() => setNav('collection')}
                    className="min-h-[48px] rounded-xl bg-amber-500/15 hover:bg-amber-500/25 border border-amber-400/40 px-3 flex items-center justify-center gap-2 text-xs font-bold text-amber-200"
                  >
                    <Sparkles className="w-4 h-4" />
                    {POWER_UPS.length} Power-Ups Codex
                  </button>
                </div>
              </div>
            </div>

            {/* Daily Challenges & Weekly Missions */}
            <div className="rounded-3xl bg-[#121a32]/90 border border-slate-700/80 p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-lg font-extrabold text-white flex items-center gap-2">
                    <Flame className="w-5 h-5 text-amber-400" />
                    Daily Challenges &amp; Weekly Missions
                  </h2>
                  <p className="text-xs text-slate-400">
                    Complete tactical directives to earn Coins for cosmetic uniforms &amp; candy skins.
                  </p>
                </div>
                <div className="text-xs font-mono-tabular text-sky-300 font-bold">
                  Season Points: {profile.seasonalPoints}
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                {profile.missions.map((m) => {
                  const pct = Math.min(100, Math.round((m.progress / m.target) * 100));
                  const ready = m.progress >= m.target && !m.claimed;
                  return (
                    <div
                      key={m.id}
                      className="rounded-2xl bg-[#0a1020] border border-slate-800 p-3.5 flex flex-col justify-between gap-2.5"
                    >
                      <div>
                        <div className="flex items-center justify-between text-[11px] mb-1">
                          <span className="font-bold text-amber-400 capitalize">{m.period}</span>
                          <span className="font-mono-tabular text-slate-400">
                            {m.progress} / {m.target}
                          </span>
                        </div>
                        <div className="text-sm font-bold text-white">{m.title}</div>
                      </div>

                      <div className="h-1.5 rounded-full bg-slate-800 overflow-hidden">
                        <div
                          className="h-full bg-amber-400 transition-all duration-300"
                          style={{ width: `${pct}%` }}
                        />
                      </div>

                      <div className="flex items-center justify-between pt-1">
                        <span className="text-xs font-mono-tabular text-amber-300">
                          +{m.coinReward} Coins · +{m.xpReward} XP
                        </span>
                        {m.claimed ? (
                          <span className="text-xs font-bold text-emerald-400">Claimed</span>
                        ) : ready ? (
                          <button
                            type="button"
                            onClick={() => handleClaimMission(m.id)}
                            className="min-h-[34px] px-3 rounded-lg bg-emerald-500 text-slate-950 font-extrabold text-xs"
                          >
                            Claim
                          </button>
                        ) : (
                          <span className="text-xs text-slate-500">In Progress</span>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {nav === 'multiplayer' && (
          <MultiplayerLobby
            profile={profile}
            activeRoom={activeRoom}
            roomError={roomError}
            searching={searchingMp}
            onStartMatchmaking={handleStartMatchmaking}
            onCreatePrivateRoom={handleCreatePrivateRoom}
            onJoinPrivateRoom={handleJoinPrivateRoom}
            onStartRoomWithRival={handleStartRoomWithRival}
            onCancelLobby={handleCancelLobby}
          />
        )}

        {nav === 'collection' && (
          <CollectionScreen
            profile={profile}
            onUnlockSkin={(skinId: CandySkinId, cost: number) => {
              if (profile.coins < cost) return;
              soundEngine.playMedalUnlock();
              setProfile((p) => ({
                ...p,
                coins: p.coins - cost,
                unlockedSkins: [...p.unlockedSkins, skinId],
                equippedSkin: skinId,
              }));
            }}
            onEquipSkin={(skinId: CandySkinId) => {
              soundEngine.playClick();
              setProfile((p) => ({ ...p, equippedSkin: skinId }));
            }}
          />
        )}

        {nav === 'achievements' && (
          <AchievementsScreen
            profile={profile}
            onTogglePinMedal={(medalId) => {
              soundEngine.playClick();
              setProfile((p) => {
                const exists = p.pinnedMedalIds.includes(medalId);
                const nextPinned = exists
                  ? p.pinnedMedalIds.filter((id) => id !== medalId)
                  : [...p.pinnedMedalIds.slice(-4), medalId];
                return { ...p, pinnedMedalIds: nextPinned };
              });
            }}
          />
        )}

        {nav === 'leaderboards' && (
          <LeaderboardScreen
            entries={leaderboard}
            currentPlayerId={profile.playerId}
            onInspectPlayer={(entry) => {
              soundEngine.playClick();
              setInspectedPlayer(entry);
            }}
          />
        )}

        {nav === 'profile' && (
          <ProfileScreen
            profile={profile}
            onUpdateProfile={(patch) => {
              soundEngine.playClick();
              setProfile((p) => ({ ...p, ...patch }));
            }}
            onUnlockAvatar={(avatarId, cost) => {
              if (profile.coins < cost) return;
              soundEngine.playMedalUnlock();
              setProfile((p) => ({
                ...p,
                coins: p.coins - cost,
                unlockedAvatarIds: [...p.unlockedAvatarIds, avatarId],
                avatarId,
              }));
            }}
          />
        )}

        {nav === 'settings' && (
          <SettingsScreen
            audio={audio}
            onUpdateAudio={setAudio}
            onResetAllProgress={() => {
              localStorage.removeItem(PROFILE_STORAGE_KEY);
              localStorage.removeItem(RUN_STORAGE_KEY);
              setSavedRun(null);
              setProfile(createDefaultProfile());
            }}
          />
        )}
      </main>

      {/* Mobile Bottom Navigation Bar (thumb-ergonomic, <=15% height) */}
      <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#0b1122]/95 backdrop-blur-md border-t border-slate-800 grid grid-cols-7 h-16">
        {navItems.map((item) => {
          const active = nav === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                soundEngine.playClick();
                setNav(item.id);
              }}
              className={`flex flex-col items-center justify-center gap-0.5 min-h-[44px] ${
                active ? 'text-amber-400' : 'text-slate-400'
              }`}
            >
              {item.icon}
              <span className="text-[10px] font-semibold tracking-tight truncate max-w-full px-0.5">
                {item.label}
              </span>
            </button>
          );
        })}
      </nav>

      {/* Inspect Player Modal */}
      <AvatarInspectModal
        open={Boolean(inspectedPlayer)}
        onClose={() => setInspectedPlayer(null)}
        player={inspectedPlayer}
      />

      {/* Footer note */}
      <footer className="relative z-10 hidden lg:flex max-w-7xl mx-auto px-6 py-8 items-center justify-between text-xs text-slate-500">
        <span>PRISMFRONT · A CRYSTAL-FORGED ROGUELITE</span>
        <span className="flex items-center gap-1.5">
          <Shield className="w-3.5 h-3.5" />
          Fair Competitive Play · Cosmetics Only
        </span>
      </footer>
    </div>
  );
}
