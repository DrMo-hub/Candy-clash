import React from 'react';
import { Award, Shield, Star, X } from 'lucide-react';
import { AVATAR_PRESETS, getRankForRating, MEDALS } from '../data/medals';
import { MedalGraphic } from './MedalGraphic';

interface MilitaryAvatarProps {
  avatarId: string;
  callsign: string;
  uniformTitle?: string;
  rankedRating: number;
  pinnedMedalIds: string[];
  unlockedMedalIds?: string[];
  size?: 'sm' | 'md' | 'lg';
  onInspect?: () => void;
}

export const MilitaryAvatar: React.FC<MilitaryAvatarProps> = ({
  avatarId,
  callsign,
  uniformTitle,
  rankedRating,
  pinnedMedalIds,
  size = 'md',
  onInspect,
}) => {
  const preset = AVATAR_PRESETS.find((a) => a.id === avatarId) || AVATAR_PRESETS[0];
  const rank = getRankForRating(rankedRating);
  const pinnedMedals = pinnedMedalIds
    .map((id) => MEDALS.find((m) => m.id === id))
    .filter((m): m is NonNullable<typeof m> => Boolean(m))
    .slice(0, size === 'sm' ? 3 : 5);

  const frameSize =
    size === 'sm'
      ? 'w-14 h-16'
      : size === 'lg'
      ? 'w-32 h-36 sm:w-36 sm:h-40'
      : 'w-20 h-24';

  const Wrapper = onInspect ? 'button' : 'div';

  return (
    <Wrapper
      type={onInspect ? 'button' : undefined}
      onClick={onInspect}
      className={`group relative inline-flex flex-col items-center shrink-0 text-left ${
        onInspect ? 'cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-amber-400 rounded-2xl' : ''
      }`}
    >
      <div
        className={`relative ${frameSize} rounded-2xl overflow-hidden border-2 bg-[#101930] shadow-lg transition-transform duration-200 ${
          onInspect ? 'group-hover:scale-[1.03]' : ''
        }`}
        style={{ borderColor: rank.color }}
      >
        <img
          src={preset.image}
          alt={callsign}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-top"
        />

        {/* Subtle bottom dress uniform chest overlay where earned medals & ribbons pin directly onto the avatar */}
        <div className="absolute inset-x-0 bottom-0 h-[44%] bg-gradient-to-t from-[#080d1a] via-[#0c1428]/85 to-transparent flex flex-col justify-end p-1.5">
          {/* Ribbon Rack */}
          {pinnedMedals.length > 0 && (
            <div className="flex items-center justify-center gap-0.5 mb-0.5">
              {pinnedMedals.map((m) => (
                <div
                  key={`rib_${m.id}`}
                  className="h-1.5 w-3.5 rounded-[1px] border border-black/40 flex overflow-hidden shadow-sm"
                  title={m.name}
                >
                  <span className="flex-1" style={{ backgroundColor: m.ribbonColors[0] }} />
                  <span className="flex-1" style={{ backgroundColor: m.ribbonColors[1] }} />
                  <span className="flex-1" style={{ backgroundColor: m.ribbonColors[2] }} />
                </div>
              ))}
            </div>
          )}

          {/* Pinned Chest Medals */}
          {pinnedMedals.length > 0 && (
            <div className="flex items-end justify-center -space-x-1">
              {pinnedMedals.map((m) => (
                <MedalGraphic
                  key={m.id}
                  medal={m}
                  unlocked
                  size={size === 'lg' ? 'sm' : 'xs'}
                />
              ))}
            </div>
          )}
        </div>

        {/* Top-Right Rank Insignia */}
        <div
          className="absolute top-1 right-1 px-1.5 py-0.5 rounded bg-[#090e1c]/85 border border-white/15 flex items-center gap-0.5"
          title={rank.name}
        >
          {Array.from({ length: Math.min(5, rank.stars || rank.chevrons) }).map((_, i) => (
            <Star
              key={i}
              className="w-2.5 h-2.5"
              style={{ color: rank.color, fill: rank.stars > 0 ? rank.color : 'none' }}
            />
          ))}
        </div>
      </div>

      {size === 'lg' && (
        <div className="mt-2 text-center">
          <div className="text-sm font-bold text-slate-100 leading-tight">{callsign}</div>
          <div className="text-[11px] text-amber-300/90 font-medium">
            {rank.name} · {uniformTitle || preset.title}
          </div>
        </div>
      )}
    </Wrapper>
  );
};

interface AvatarInspectModalProps {
  open: boolean;
  onClose: () => void;
  player: {
    callsign: string;
    avatarId: string;
    uniformTitle?: string;
    rankedRating: number;
    pinnedMedalIds: string[];
    unlockedMedalIds: string[];
    runsWon?: number;
    mpWins?: number;
    highScore?: number;
  } | null;
}

export const AvatarInspectModal: React.FC<AvatarInspectModalProps> = ({ open, onClose, player }) => {
  if (!open || !player) return null;
  const rank = getRankForRating(player.rankedRating);
  const unlockedSet = new Set(player.unlockedMedalIds);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-3xl bg-[#111930] border border-slate-700/80 shadow-2xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <Shield className="w-5 h-5 text-amber-400" />
            <h3 className="text-base font-bold text-slate-100">Officer Service Dossier</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-slate-400 hover:text-white hover:bg-slate-800/80"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 space-y-5 max-h-[80vh] overflow-y-auto">
          <div className="flex flex-col sm:flex-row items-center gap-5 bg-[#0b1122] p-4 rounded-2xl border border-slate-800/80">
            <MilitaryAvatar
              avatarId={player.avatarId}
              callsign={player.callsign}
              uniformTitle={player.uniformTitle}
              rankedRating={player.rankedRating}
              pinnedMedalIds={player.pinnedMedalIds}
              size="lg"
            />

            <div className="flex-1 space-y-2 text-center sm:text-left">
              <div className="text-xs text-slate-400">
                {rank.name} · <span className="font-mono-tabular text-amber-300">{player.rankedRating} RP</span>
              </div>
              <div className="grid grid-cols-3 gap-2 pt-1">
                <div className="rounded-xl bg-[#141e38] p-2.5 text-center">
                  <div className="text-[11px] text-slate-400">Runs Won</div>
                  <div className="text-base font-bold font-mono-tabular text-slate-100">{player.runsWon ?? 0}</div>
                </div>
                <div className="rounded-xl bg-[#141e38] p-2.5 text-center">
                  <div className="text-[11px] text-slate-400">MP Wins</div>
                  <div className="text-base font-bold font-mono-tabular text-emerald-400">{player.mpWins ?? 0}</div>
                </div>
                <div className="rounded-xl bg-[#141e38] p-2.5 text-center">
                  <div className="text-[11px] text-slate-400">Honors</div>
                  <div className="text-base font-bold font-mono-tabular text-amber-300">
                    {player.unlockedMedalIds.length}/{MEDALS.length}
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2 mb-3 text-sm font-semibold text-slate-200">
              <Award className="w-4 h-4 text-amber-400" />
              <span>Earned Decorations</span>
            </div>
            {player.unlockedMedalIds.length === 0 ? (
              <p className="text-xs text-slate-400">No medals awarded yet.</p>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                {MEDALS.filter((m) => unlockedSet.has(m.id)).map((medal) => (
                  <div
                    key={medal.id}
                    className="flex flex-col items-center text-center p-2.5 rounded-2xl bg-[#0d1428] border border-slate-800"
                  >
                    <MedalGraphic medal={medal} unlocked size="sm" />
                    <div className="mt-1.5 text-xs font-semibold text-slate-100 leading-tight">{medal.name}</div>
                    <div className="text-[11px] text-amber-300/80">{medal.tier}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
