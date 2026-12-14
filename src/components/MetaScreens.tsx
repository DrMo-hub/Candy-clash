import React, { useState } from 'react';
import { Award, Check, Coins, Crown, Lock, Palette, RotateCcw, Shield, Sparkles, Trophy, Volume2 } from 'lucide-react';
import { AVATAR_PRESETS, CANDY_SKINS, getRankForRating, MEDALS, MILITARY_RANKS } from '../data/medals';
import { POWER_UPS } from '../data/powerups';
import { AudioSettings, CandySkinId, LeaderboardEntry, PlayerProfile, Rarity } from '../types/game';
import { EXTENDED_SYNERGIES } from '../utils/synergyEngine';
import { MedalGraphic } from './MedalGraphic';
import { MilitaryAvatar } from './MilitaryAvatar';

/* ================= COLLECTION & CODEX ================= */
export const CollectionScreen: React.FC<{
  profile: PlayerProfile;
  onUnlockSkin: (skinId: CandySkinId, cost: number) => void;
  onEquipSkin: (skinId: CandySkinId) => void;
}> = ({ profile, onUnlockSkin, onEquipSkin }) => {
  const [tab, setTab] = useState<'powerups' | 'synergies' | 'skins'>('powerups');
  const [rarityFilter, setRarityFilter] = useState<Rarity | 'All'>('All');

  const filteredPowerUps =
    rarityFilter === 'All' ? POWER_UPS : POWER_UPS.filter((p) => p.rarity === rarityFilter);

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-extrabold text-white">Prism Arsenal &amp; Relic Codex</h2>
          <p className="text-xs text-slate-400">
            {profile.discoveredPowerUpIds?.length || 0}/{POWER_UPS.length} relics catalogued · {EXTENDED_SYNERGIES.length} known synergies · Cosmetic crystal shells
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#121a32] border border-slate-700/80 self-start">
          {(
            [
              ['powerups', `Power-Ups (${POWER_UPS.length})`],
              ['synergies', `Synergies (${EXTENDED_SYNERGIES.length})`],
              ['skins', 'Crystal Shells'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`min-h-[40px] px-3.5 rounded-lg text-xs font-bold whitespace-nowrap transition-colors ${
                tab === id ? 'bg-amber-500 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {tab === 'powerups' && (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center gap-1.5">
            {(['All', 'Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'] as const).map((r) => (
              <button
                key={r}
                type="button"
                onClick={() => setRarityFilter(r)}
                className={`min-h-[38px] px-3 rounded-lg text-xs font-bold transition-colors ${
                  rarityFilter === r
                    ? 'bg-slate-200 text-slate-950'
                    : 'bg-[#121a32] border border-slate-800 text-slate-300 hover:text-white'
                }`}
              >
                {r}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredPowerUps.map((p) => {
              const discovered = (profile.discoveredPowerUpIds || []).includes(p.id);
              const borderClass =
                p.rarity === 'Legendary'
                  ? 'border-amber-400/70 bg-amber-950/20'
                  : p.rarity === 'Epic'
                  ? 'border-purple-400/50 bg-purple-950/15'
                  : p.rarity === 'Rare'
                  ? 'border-sky-400/45 bg-sky-950/15'
                  : p.rarity === 'Uncommon'
                  ? 'border-emerald-400/40 bg-emerald-950/15'
                  : 'border-slate-800 bg-[#121a32]/85';
              const textColor =
                p.rarity === 'Legendary'
                  ? 'text-amber-300'
                  : p.rarity === 'Epic'
                  ? 'text-purple-300'
                  : p.rarity === 'Rare'
                  ? 'text-sky-300'
                  : p.rarity === 'Uncommon'
                  ? 'text-emerald-300'
                  : 'text-slate-400';

              return (
                <div key={p.id} className={`rounded-2xl border p-4 space-y-2 ${borderClass}`}>
                  <div className="flex items-center justify-between text-xs">
                    <span className={`font-bold ${textColor}`}>
                      {p.rarity} · {p.archetype}
                    </span>
                    <span className="font-mono-tabular text-slate-500">
                      {p.rarity === 'Common'
                        ? '55%'
                        : p.rarity === 'Uncommon'
                        ? '25%'
                        : p.rarity === 'Rare'
                        ? '12%'
                        : p.rarity === 'Epic'
                        ? '5%'
                        : '3%'}
                    </span>
                  </div>
                  <div className="text-base font-extrabold text-white">{discovered ? p.name : "Undiscovered Relic"}</div>
                  <p className="text-xs text-slate-300 leading-relaxed">{discovered ? p.description : "This entry is not yet catalogued. Acquire it during a run to reveal its field data."}</p>
                  <div className={`text-xs font-semibold pt-1 ${textColor}`}>{discovered ? p.effectSummary : "CLASSIFIED · DISCOVERY REQUIRED"}</div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === 'synergies' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {EXTENDED_SYNERGIES.map((syn) => {
            const p1 = POWER_UPS.find((p) => p.id === syn.requiredIds[0]);
            const p2 = POWER_UPS.find((p) => p.id === syn.requiredIds[1]);
            return (
              <div
                key={syn.id}
                className="rounded-2xl bg-[#121a32]/90 border border-amber-500/35 p-4 space-y-2"
              >
                <div className="flex items-center gap-2 text-amber-300 font-extrabold text-base">
                  <Sparkles className="w-4 h-4 shrink-0" />
                  <span>{syn.name}</span>
                </div>
                <div className="text-xs text-slate-200 font-semibold">
                  {p1?.name} + {p2?.name}
                </div>
                <p className="text-xs text-slate-300">{syn.description}</p>
                <div className="text-xs font-bold text-emerald-400 pt-1">{syn.bonusText}</div>
              </div>
            );
          })}
        </div>
      )}

      {tab === 'skins' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {CANDY_SKINS.map((skin) => {
            const unlocked = profile.unlockedSkins.includes(skin.id);
            const equipped = profile.equippedSkin === skin.id;
            return (
              <div
                key={skin.id}
                className="rounded-2xl bg-[#121a32]/90 border border-slate-700/80 p-5 flex items-center justify-between gap-4"
              >
                <div className="flex items-center gap-4">
                  <div
                    className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${skin.previewGradient} border border-white/25 shadow-lg shrink-0`}
                  />
                  <div>
                    <div className="text-base font-extrabold text-white flex items-center gap-2">
                      <Palette className="w-4 h-4 text-amber-400" />
                      {skin.name}
                    </div>
                    <p className="text-xs text-slate-400 mt-0.5">{skin.description}</p>
                  </div>
                </div>
                {equipped ? (
                  <span className="px-3.5 py-2 rounded-xl bg-emerald-500/20 border border-emerald-400/50 text-emerald-300 text-xs font-bold whitespace-nowrap">
                    Equipped
                  </span>
                ) : unlocked ? (
                  <button
                    type="button"
                    onClick={() => onEquipSkin(skin.id)}
                    className="min-h-[44px] px-4 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold whitespace-nowrap"
                  >
                    Equip
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={profile.coins < skin.cost}
                    onClick={() => onUnlockSkin(skin.id, skin.cost)}
                    className="min-h-[44px] px-4 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 text-xs font-extrabold whitespace-nowrap flex items-center gap-1.5"
                  >
                    <Coins className="w-3.5 h-3.5" />
                    {skin.cost}
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* ================= ACHIEVEMENTS & MILITARY HONORS ================= */
export const AchievementsScreen: React.FC<{
  profile: PlayerProfile;
  onTogglePinMedal: (medalId: string) => void;
}> = ({ profile, onTogglePinMedal }) => {
  const [cat, setCat] = useState<string>('All');
  const unlockedSet = new Set(profile.unlockedMedalIds);
  const pinnedSet = new Set(profile.pinnedMedalIds);

  const visibleMedals = cat === 'All' ? MEDALS : MEDALS.filter((m) => m.category === cat);

  return (
    <div className="max-w-6xl mx-auto space-y-5">
      <div className="rounded-3xl bg-[#121a32]/90 border border-amber-500/35 p-5 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <MilitaryAvatar
            avatarId={profile.avatarId}
            callsign={profile.callsign}
            uniformTitle={profile.uniformTitle}
            rankedRating={profile.rankedRating}
            pinnedMedalIds={profile.pinnedMedalIds}
            size="md"
          />
          <div>
            <div className="text-xs font-semibold text-amber-400">MILITARY HONORS CABINET</div>
            <h2 className="text-2xl font-extrabold text-white">Decorations &amp; Citations</h2>
            <p className="text-xs text-slate-300 mt-1">
              Earned {profile.unlockedMedalIds.length} of {MEDALS.length} decorations · Pin up to 5 medals directly
              onto your officer uniform.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {['All', 'Campaign', 'Multiplayer', 'Mastery', 'Secret', 'Seasonal'].map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
              className={`min-h-[38px] px-3 rounded-lg text-xs font-bold transition-colors ${
                cat === c
                  ? 'bg-amber-500 text-slate-950'
                  : 'bg-[#0a1020] border border-slate-800 text-slate-300 hover:text-white'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {visibleMedals.map((medal) => {
          const unlocked = unlockedSet.has(medal.id);
          const pinned = pinnedSet.has(medal.id);
          const hideSecret = medal.secret && !unlocked;

          return (
            <div
              key={medal.id}
              className={`rounded-2xl border p-4 flex gap-3.5 items-start ${
                unlocked
                  ? 'bg-[#121a32]/95 border-amber-500/45 shadow-lg'
                  : 'bg-[#0c1224]/80 border-slate-800/80'
              }`}
            >
              <MedalGraphic medal={medal} unlocked={unlocked} size="md" />
              <div className="flex-1 min-w-0 space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className={unlocked ? 'text-amber-300 font-bold' : 'text-slate-500 font-semibold'}>
                    {medal.tier} · {medal.category}
                  </span>
                  <span className="font-mono-tabular text-amber-400">+{medal.coinReward}c</span>
                </div>
                <h3 className="text-sm font-extrabold text-white truncate">
                  {hideSecret ? 'Classified Secret Award' : medal.name}
                </h3>
                <p className="text-xs text-slate-400 leading-relaxed">
                  {hideSecret ? 'Achieve an extraordinary hidden feat in combat to reveal.' : medal.description}
                </p>
                <div className="text-[11px] font-semibold text-slate-300 pt-0.5">
                  {hideSecret ? 'Requirement: Classified' : medal.requirementText}
                </div>

                {unlocked ? (
                  <button
                    type="button"
                    onClick={() => onTogglePinMedal(medal.id)}
                    className={`mt-2 min-h-[36px] px-3 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors ${
                      pinned
                        ? 'bg-amber-500 text-slate-950'
                        : 'bg-slate-800 hover:bg-slate-700 text-slate-200'
                    }`}
                  >
                    <Check className="w-3.5 h-3.5" />
                    {pinned ? 'Pinned to Uniform' : 'Pin to Uniform'}
                  </button>
                ) : (
                  <div className="mt-2 flex items-center gap-1 text-[11px] text-slate-500">
                    <Lock className="w-3 h-3" />
                    <span>Locked</span>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

/* ================= LEADERBOARDS ================= */
export const LeaderboardScreen: React.FC<{
  entries: LeaderboardEntry[];
  currentPlayerId: string;
  onInspectPlayer: (entry: LeaderboardEntry) => void;
}> = ({ entries, currentPlayerId, onInspectPlayer }) => {
  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-extrabold text-white">Global Ranked Standings</h2>
          <p className="text-xs text-slate-400">
            Click any commander to inspect their full Military Honors &amp; Medal Cabinet.
          </p>
        </div>
        <Trophy className="w-7 h-7 text-amber-400" />
      </div>

      {/* Rank Tier Ladder */}
      <div className="rounded-2xl bg-[#121a32]/80 border border-slate-800 p-3.5 flex items-center gap-2 overflow-x-auto">
        {MILITARY_RANKS.map((r) => (
          <div
            key={r.id}
            className="shrink-0 rounded-xl bg-[#0a1020] border border-slate-800 px-3 py-2 text-center min-w-[96px]"
          >
            <div className="text-xs font-bold" style={{ color: r.color }}>
              {r.name}
            </div>
            <div className="text-[11px] font-mono-tabular text-slate-400">{r.minRating}+ RP</div>
          </div>
        ))}
      </div>

      <div className="rounded-3xl bg-[#121a32]/90 border border-slate-700/80 divide-y divide-slate-800 overflow-hidden">
        {entries.map((entry, idx) => {
          const rank = getRankForRating(entry.rankedRating);
          const isMe = entry.playerId === currentPlayerId;

          return (
            <button
              key={entry.playerId}
              type="button"
              onClick={() => onInspectPlayer(entry)}
              className={`w-full text-left px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-slate-800/40 transition-colors ${
                isMe ? 'bg-amber-500/10' : ''
              }`}
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <span className="w-7 text-center font-mono-tabular text-base font-extrabold text-amber-400">
                  #{idx + 1}
                </span>
                <MilitaryAvatar
                  avatarId={entry.avatarId}
                  callsign={entry.callsign}
                  uniformTitle={entry.uniformTitle}
                  rankedRating={entry.rankedRating}
                  pinnedMedalIds={entry.pinnedMedalIds}
                  size="sm"
                />
                <div className="min-w-0">
                  <div className="text-sm font-extrabold text-white truncate flex items-center gap-2">
                    <span>{entry.callsign}</span>
                    {isMe && <span className="text-[11px] text-amber-400 font-semibold">(You)</span>}
                  </div>
                  <div className="text-xs text-slate-400">
                    <span style={{ color: rank.color }}>{rank.name}</span> · {entry.mpWins} MP Wins ·{' '}
                    {entry.unlockedMedalIds.length} Medals
                  </div>
                </div>
              </div>

              <div className="text-right shrink-0">
                <div className="text-sm sm:text-base font-extrabold font-mono-tabular text-amber-300">
                  {entry.rankedRating} RP
                </div>
                <div className="text-[11px] font-mono-tabular text-slate-400">
                  Best {entry.highScore.toLocaleString()}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
};

/* ================= PROFILE & AVATAR CUSTOMIZATION ================= */
export const ProfileScreen: React.FC<{
  profile: PlayerProfile;
  onUpdateProfile: (patch: Partial<PlayerProfile>) => void;
  onUnlockAvatar: (avatarId: string, cost: number) => void;
}> = ({ profile, onUpdateProfile, onUnlockAvatar }) => {
  const [callsignDraft, setCallsignDraft] = useState(profile.callsign);
  const [titleDraft, setTitleDraft] = useState(profile.uniformTitle);
  const rank = getRankForRating(profile.rankedRating);

  return (
    <div className="max-w-5xl mx-auto space-y-5">
      <div className="rounded-3xl bg-[#121a32]/90 border border-slate-700/80 p-5 sm:p-6 flex flex-col md:flex-row items-center gap-6">
        <MilitaryAvatar
          avatarId={profile.avatarId}
          callsign={profile.callsign}
          uniformTitle={profile.uniformTitle}
          rankedRating={profile.rankedRating}
          pinnedMedalIds={profile.pinnedMedalIds}
          size="lg"
        />

        <div className="flex-1 w-full space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs font-semibold" style={{ color: rank.color }}>
                {rank.name} · Level {profile.level}
              </div>
              <h2 className="text-2xl font-extrabold text-white">Officer Uniform &amp; Service Record</h2>
            </div>
            <div className="flex items-center gap-2 font-mono-tabular text-sm font-bold text-amber-300">
              <Coins className="w-4 h-4" />
              {profile.coins.toLocaleString()} Coins
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="space-y-1 text-xs text-slate-300">
              <span>Officer Callsign</span>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={callsignDraft}
                  maxLength={24}
                  onChange={(e) => setCallsignDraft(e.target.value)}
                  className="flex-1 min-h-[44px] rounded-xl bg-[#090e1c] border border-slate-700 px-3 text-sm text-white"
                />
                <button
                  type="button"
                  onClick={() =>
                    callsignDraft.trim() && onUpdateProfile({ callsign: callsignDraft.trim() })
                  }
                  className="min-h-[44px] px-3.5 rounded-xl bg-amber-500 text-slate-950 font-bold text-xs"
                >
                  Save
                </button>
              </div>
            </label>

            <label className="space-y-1 text-xs text-slate-300">
              <span>Uniform Title</span>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={titleDraft}
                  maxLength={28}
                  onChange={(e) => setTitleDraft(e.target.value)}
                  className="flex-1 min-h-[44px] rounded-xl bg-[#090e1c] border border-slate-700 px-3 text-sm text-white"
                />
                <button
                  type="button"
                  onClick={() =>
                    titleDraft.trim() && onUpdateProfile({ uniformTitle: titleDraft.trim() })
                  }
                  className="min-h-[44px] px-3.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold text-xs"
                >
                  Apply
                </button>
              </div>
            </label>
          </div>

          {/* Career Stats */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
            <div className="rounded-xl bg-[#0a1020] border border-slate-800 p-3">
              <div className="text-[11px] text-slate-400">Rounds Cleared</div>
              <div className="text-lg font-extrabold font-mono-tabular text-white">
                {profile.stats.roundsCompleted}
              </div>
            </div>
            <div className="rounded-xl bg-[#0a1020] border border-slate-800 p-3">
              <div className="text-[11px] text-slate-400">Runs Won</div>
              <div className="text-lg font-extrabold font-mono-tabular text-emerald-400">
                {profile.stats.runsWon}
              </div>
            </div>
            <div className="rounded-xl bg-[#0a1020] border border-slate-800 p-3">
              <div className="text-[11px] text-slate-400">Best Combo</div>
              <div className="text-lg font-extrabold font-mono-tabular text-amber-300">
                {profile.stats.highestCombo}x
              </div>
            </div>
            <div className="rounded-xl bg-[#0a1020] border border-slate-800 p-3">
              <div className="text-[11px] text-slate-400">MP Victories</div>
              <div className="text-lg font-extrabold font-mono-tabular text-sky-300">
                {profile.stats.mpWins}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Avatar Uniform Presets */}
      <div className="space-y-3">
        <h3 className="text-lg font-extrabold text-white flex items-center gap-2">
          <Crown className="w-5 h-5 text-amber-400" />
          Commander Uniforms
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {AVATAR_PRESETS.map((av) => {
            const unlocked = profile.unlockedAvatarIds.includes(av.id);
            const equipped = profile.avatarId === av.id;
            return (
              <div
                key={av.id}
                className={`rounded-2xl border p-3.5 flex flex-col gap-3 ${
                  equipped ? 'bg-[#172242] border-amber-400' : 'bg-[#121a32]/90 border-slate-800'
                }`}
              >
                <div className="aspect-square rounded-xl overflow-hidden bg-[#090e1c]">
                  <img
                    src={av.image}
                    alt={av.name}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover object-top"
                  />
                </div>
                <div>
                  <div className="text-sm font-extrabold text-white">{av.name}</div>
                  <div className="text-xs text-slate-400">{av.title}</div>
                </div>
                {equipped ? (
                  <div className="min-h-[40px] rounded-xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-300 text-xs font-bold flex items-center justify-center">
                    Active Uniform
                  </div>
                ) : unlocked ? (
                  <button
                    type="button"
                    onClick={() => onUpdateProfile({ avatarId: av.id })}
                    className="min-h-[44px] rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold"
                  >
                    Wear Uniform
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={profile.coins < av.unlockCost}
                    onClick={() => onUnlockAvatar(av.id, av.unlockCost)}
                    className="min-h-[44px] rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-40 text-slate-950 text-xs font-extrabold flex items-center justify-center gap-1.5"
                  >
                    <Coins className="w-3.5 h-3.5" />
                    Unlock ({av.unlockCost})
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* ================= SETTINGS ================= */
export const SettingsScreen: React.FC<{
  audio: AudioSettings;
  onUpdateAudio: (next: AudioSettings) => void;
  onResetAllProgress: () => void;
}> = ({ audio, onUpdateAudio, onResetAllProgress }) => {
  const [confirmReset, setConfirmReset] = useState(false);

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <h2 className="text-2xl font-extrabold text-white">Settings</h2>

      <div className="rounded-3xl bg-[#121a32]/90 border border-slate-700/80 p-5 space-y-5">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Volume2 className="w-5 h-5 text-amber-400" />
            <div>
              <div className="text-sm font-bold text-white">Master Audio</div>
              <div className="text-xs text-slate-400">Mute or unmute all music and sound effects</div>
            </div>
          </div>
          <button
            type="button"
            onClick={() => onUpdateAudio({ ...audio, muted: !audio.muted })}
            className={`min-h-[44px] px-4 rounded-xl text-xs font-bold ${
              audio.muted ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40' : 'bg-emerald-500 text-slate-950'
            }`}
          >
            {audio.muted ? 'Muted' : 'Enabled'}
          </button>
        </div>

        <label className="block space-y-2">
          <div className="flex justify-between text-xs text-slate-300">
            <span>Music Volume</span>
            <span className="font-mono-tabular">{Math.round(audio.musicVolume * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={audio.musicVolume}
            onChange={(e) => onUpdateAudio({ ...audio, musicVolume: Number(e.target.value) })}
            className="w-full accent-amber-400"
          />
        </label>

        <label className="block space-y-2">
          <div className="flex justify-between text-xs text-slate-300">
            <span>Sound Effects Volume</span>
            <span className="font-mono-tabular">{Math.round(audio.sfxVolume * 100)}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={1}
            step={0.05}
            value={audio.sfxVolume}
            onChange={(e) => onUpdateAudio({ ...audio, sfxVolume: Number(e.target.value) })}
            className="w-full accent-amber-400"
          />
        </label>

        <div className="flex items-center justify-between pt-2 border-t border-slate-800">
          <div>
            <div className="text-sm font-bold text-white">Reduced Motion</div>
            <div className="text-xs text-slate-400">Minimize screen shake and particle bursts</div>
          </div>
          <button
            type="button"
            onClick={() => onUpdateAudio({ ...audio, reducedMotion: !audio.reducedMotion })}
            className={`min-h-[44px] px-4 rounded-xl text-xs font-bold ${
              audio.reducedMotion ? 'bg-amber-500 text-slate-950' : 'bg-slate-800 text-slate-200'
            }`}
          >
            {audio.reducedMotion ? 'On' : 'Off'}
          </button>
        </div>

        <div className="pt-4 border-t border-slate-800 flex items-center justify-between gap-3">
          <div>
            <div className="text-sm font-bold text-rose-300">Reset Local Save Data</div>
            <div className="text-xs text-slate-400">Clears campaign save, coins, and local medals</div>
          </div>
          {!confirmReset ? (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="min-h-[44px] px-4 rounded-xl bg-rose-950/60 border border-rose-500/40 text-xs font-bold text-rose-300"
            >
              Reset Data
            </button>
          ) : (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  onResetAllProgress();
                  setConfirmReset(false);
                }}
                className="min-h-[44px] px-4 rounded-xl bg-rose-600 text-white text-xs font-extrabold flex items-center gap-1.5"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Confirm Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="min-h-[44px] px-3 rounded-xl bg-slate-800 text-slate-300 text-xs font-bold"
              >
                Cancel
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center gap-2 text-xs text-slate-500 justify-center">
        <Shield className="w-3.5 h-3.5" />
        <span>Candy Clash · Fair Play Competitive Architecture</span>
      </div>
    </div>
  );
};
