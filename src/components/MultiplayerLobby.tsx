import React, { useState } from 'react';
import { Award, Copy, KeyRound, Play, Shield, Swords, Users } from 'lucide-react';
import { getRankForRating } from '../data/medals';
import { ActiveRoomInfo, DifficultyTier, GameMode, PlayerProfile } from '../types/game';

interface MultiplayerLobbyProps {
  profile: PlayerProfile;
  activeRoom: ActiveRoomInfo | null;
  roomError: string | null;
  searching: boolean;
  onStartMatchmaking: (mode: GameMode, difficulty: DifficultyTier, totalRounds: 20 | 30 | 40) => void;
  onCreatePrivateRoom: (difficulty: DifficultyTier, totalRounds: 20 | 30 | 40) => void;
  onJoinPrivateRoom: (code: string) => void;
  onStartRoomWithRival: (code: string) => void;
  onCancelLobby: () => void;
}

export const MultiplayerLobby: React.FC<MultiplayerLobbyProps> = ({
  profile,
  activeRoom,
  roomError,
  searching,
  onStartMatchmaking,
  onCreatePrivateRoom,
  onJoinPrivateRoom,
  onStartRoomWithRival,
  onCancelLobby,
}) => {
  const [difficulty, setDifficulty] = useState<DifficultyTier>('Veteran');
  const [totalRounds, setTotalRounds] = useState<20 | 30 | 40>(20);
  const [joinCode, setJoinCode] = useState('');
  const [copied, setCopied] = useState(false);

  const rank = getRankForRating(profile.rankedRating);

  const copyCode = (code: string) => {
    navigator.clipboard?.writeText(code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  };

  if (activeRoom && !activeRoom.started) {
    return (
      <div className="max-w-xl mx-auto rounded-3xl bg-[#121a32]/90 border border-slate-700/80 p-5 sm:p-7 space-y-5 shadow-2xl">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs font-mono-tabular text-amber-400">PRIVATE ROOM READY</div>
            <h2 className="text-2xl font-extrabold text-white">Room {activeRoom.roomCode}</h2>
          </div>
          <button
            type="button"
            onClick={() => copyCode(activeRoom.roomCode)}
            className="min-h-[44px] px-4 rounded-xl bg-slate-800 border border-slate-700 text-xs font-semibold text-slate-200 hover:text-white flex items-center gap-2"
          >
            <Copy className="w-4 h-4 text-amber-400" />
            {copied ? 'Copied!' : 'Copy Code'}
          </button>
        </div>

        <div className="rounded-2xl bg-[#0a1020] border border-slate-800 p-4 text-xs text-slate-300 space-y-1.5">
          <div>
            Configuration: <span className="font-bold text-white">{activeRoom.difficulty}</span> ·{' '}
            <span className="font-mono-tabular text-amber-300">{activeRoom.totalRounds} Rounds</span>
          </div>
          <p className="text-slate-400">
            Share code <span className="font-mono-tabular font-bold text-white">{activeRoom.roomCode}</span> with a
            friend in another browser window to duel live, or deploy immediately against a server-controlled Rival Officer.
          </p>
        </div>

        <div className="space-y-2">
          <div className="text-xs font-semibold text-slate-400">Connected Officers ({activeRoom.players.length}/2)</div>
          {activeRoom.players.map((p) => (
            <div
              key={p.playerId}
              className="flex items-center justify-between rounded-xl bg-[#16203c] border border-slate-700 px-3.5 py-2.5"
            >
              <span className="text-sm font-bold text-white">{p.callsign}</span>
              <span className="text-xs font-mono-tabular text-emerald-400">Ready · {p.rankRating} RP</span>
            </div>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5">
          <button
            type="button"
            onClick={() => onStartRoomWithRival(activeRoom.roomCode)}
            className="flex-1 min-h-[48px] px-5 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2"
          >
            <Play className="w-4 h-4 fill-current" />
            Start vs Rival Officer Now
          </button>
          <button
            type="button"
            onClick={onCancelLobby}
            className="min-h-[48px] px-5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-semibold text-sm"
          >
            Leave Room
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      {/* Configuration Bar */}
      <div className="rounded-3xl bg-[#121a32]/90 border border-slate-700/80 p-4 sm:p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="text-xs text-amber-400 font-semibold">
            {rank.name} · {profile.rankedRating} RP · Streak {profile.winStreak}
          </div>
          <h2 className="text-2xl font-extrabold text-white">Multiplayer Command</h2>
          <p className="text-xs text-slate-400">
            Fair competition: all players draft from identical power-up probabilities. Cosmetics never grant combat stats.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#090e1c] border border-slate-800">
            {([20, 30, 40] as const).map((len) => (
              <button
                key={len}
                type="button"
                onClick={() => setTotalRounds(len)}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold font-mono-tabular transition-colors whitespace-nowrap ${
                  totalRounds === len ? 'bg-amber-500 text-slate-950' : 'text-slate-400 hover:text-white'
                }`}
              >
                {len} Rds
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#090e1c] border border-slate-800">
            {(['Recruit', 'Veteran', 'Commander', 'Marshal'] as DifficultyTier[]).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setDifficulty(d)}
                className={`px-2.5 py-1.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap ${
                  difficulty === d ? 'bg-slate-700 text-white' : 'text-slate-400 hover:text-white'
                }`}
              >
                {d}
              </button>
            ))}
          </div>
        </div>
      </div>

      {searching && (
        <div className="rounded-2xl bg-indigo-950/60 border border-indigo-400/50 p-4 flex items-center justify-between">
          <div className="text-sm font-semibold text-indigo-200">
            Scanning live rooms & pairing opponent…
          </div>
          <button
            type="button"
            onClick={onCancelLobby}
            className="min-h-[40px] px-4 rounded-xl bg-slate-800 text-xs font-bold text-slate-200"
          >
            Cancel
          </button>
        </div>
      )}

      {roomError && (
        <div className="rounded-2xl bg-rose-950/60 border border-rose-500/50 p-3.5 text-xs font-semibold text-rose-200">
          {roomError}
        </div>
      )}

      {/* 4 Modes Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* A. Competitive 1v1 */}
        <div className="rounded-3xl bg-[#121a32]/90 border border-slate-700/80 p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-400/40 flex items-center justify-center text-rose-400">
                <Swords className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-white">Competitive 1v1</h3>
                <div className="text-xs text-slate-400">Separate Boards · Sabotage Obstacles</div>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Race a rival commander through {totalRounds} rounds. Achieving 3x+ cascades or finishing rounds sends
              Frost disruptors onto your opponent&apos;s board. First to clear the final round wins.
            </p>
          </div>
          <button
            type="button"
            disabled={searching}
            onClick={() => onStartMatchmaking('competitive_1v1', difficulty, totalRounds)}
            className="w-full min-h-[48px] rounded-xl bg-rose-500 hover:bg-rose-400 disabled:opacity-50 text-white font-extrabold text-sm transition-colors"
          >
            Find 1v1 Duel
          </button>
        </div>

        {/* B. Cooperative Mode */}
        <div className="rounded-3xl bg-[#121a32]/90 border border-slate-700/80 p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-400/40 flex items-center justify-center text-emerald-400">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-white">Cooperative Strike</h3>
                <div className="text-xs text-slate-400">Shared Objective · Allied Score Synergy</div>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Deploy alongside an allied partner. Both players contribute to a shared team score and send cooperative
              supply boosts to accelerate each other&apos;s runs.
            </p>
          </div>
          <button
            type="button"
            disabled={searching}
            onClick={() => onStartMatchmaking('coop', difficulty, totalRounds)}
            className="w-full min-h-[48px] rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-slate-950 font-extrabold text-sm transition-colors"
          >
            Join Co-op Mission
          </button>
        </div>

        {/* C. Ranked Mode */}
        <div className="rounded-3xl bg-[#121a32]/90 border border-amber-500/40 p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/50 flex items-center justify-center text-amber-400">
                <Award className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-white">Ranked Ladder</h3>
                <div className="text-xs text-amber-300 font-mono-tabular">
                  {rank.name} · {profile.rankedRating} RP · Win Streak {profile.winStreak}
                </div>
              </div>
            </div>
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              Ascend from Private to Grand Marshal. Win streaks grant bonus rating points, seasonal points, and
              prestigious military decorations.
            </p>
          </div>
          <button
            type="button"
            disabled={searching}
            onClick={() => onStartMatchmaking('ranked', difficulty, totalRounds)}
            className="w-full min-h-[48px] rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-slate-950 font-extrabold text-sm transition-colors"
          >
            Enter Ranked Match
          </button>
        </div>

        {/* D. Private Rooms */}
        <div className="rounded-3xl bg-[#121a32]/90 border border-slate-700/80 p-5 flex flex-col justify-between gap-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-400/40 flex items-center justify-center text-sky-400">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-lg font-extrabold text-white">Private Room</h3>
                <div className="text-xs text-slate-400">Custom Rules · Invite Friends by Code</div>
              </div>
            </div>
            <div className="flex gap-2 pt-1">
              <input
                type="text"
                value={joinCode}
                onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
                placeholder="Enter 6-char room code"
                maxLength={8}
                className="flex-1 min-h-[44px] rounded-xl bg-[#090e1c] border border-slate-700 px-3 text-sm font-mono-tabular text-white placeholder:text-slate-500 focus:outline-none focus:border-sky-400"
              />
              <button
                type="button"
                disabled={joinCode.trim().length < 4}
                onClick={() => onJoinPrivateRoom(joinCode.trim())}
                className="min-h-[44px] px-4 rounded-xl bg-slate-800 hover:bg-slate-700 disabled:opacity-40 text-xs font-bold text-white"
              >
                Join
              </button>
            </div>
          </div>
          <button
            type="button"
            disabled={searching}
            onClick={() => onCreatePrivateRoom(difficulty, totalRounds)}
            className="w-full min-h-[48px] rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-50 text-slate-950 font-extrabold text-sm transition-colors"
          >
            Create Private Room
          </button>
        </div>
      </div>

      <div className="flex items-center justify-center gap-2 text-xs text-slate-400 pt-1">
        <Shield className="w-3.5 h-3.5 text-emerald-400" />
        <span>Real-time WebSocket rooms synchronized through the Candy Clash match server</span>
      </div>
    </div>
  );
};
