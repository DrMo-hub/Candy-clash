import React from 'react';
import { Crown, Flame, Layers, Shield, Sparkles, TrendingUp, Zap } from 'lucide-react';
import { getPowerUpById, getStackCount } from '../data/powerups';
import { OwnedPowerUp, PowerUpDef, Rarity } from '../types/game';
import { EXTENDED_SYNERGIES } from '../utils/synergyEngine';

interface LevelUpModalProps {
  open: boolean;
  newLevel: number;
  bonusMovesGranted: number;
  choices: PowerUpDef[];
  ownedPowerUps: OwnedPowerUp[];
  onSelect: (powerUp: PowerUpDef) => void;
}

const RARITY_STYLES: Record<
  Rarity,
  {
    border: string;
    bg: string;
    accentText: string;
    labelBg: string;
    glow: string;
  }
> = {
  Common: {
    border: 'border-slate-500/70 hover:border-slate-300',
    bg: 'bg-gradient-to-b from-[#1a233a] to-[#11182b]',
    accentText: 'text-slate-300',
    labelBg: 'text-slate-300',
    glow: '',
  },
  Uncommon: {
    border: 'border-emerald-400/75 hover:border-emerald-300',
    bg: 'bg-gradient-to-b from-[#0f2e2b] to-[#0f1a2c]',
    accentText: 'text-emerald-300',
    labelBg: 'text-emerald-300',
    glow: 'shadow-[0_0_24px_rgba(16,185,129,0.2)]',
  },
  Rare: {
    border: 'border-sky-400/80 hover:border-sky-300',
    bg: 'bg-gradient-to-b from-[#122a4a] to-[#0f172b]',
    accentText: 'text-sky-300',
    labelBg: 'text-sky-300',
    glow: 'shadow-[0_0_28px_rgba(14,165,233,0.28)]',
  },
  Epic: {
    border: 'border-purple-400/85 hover:border-purple-300',
    bg: 'bg-gradient-to-b from-[#2b194d] to-[#13152c]',
    accentText: 'text-purple-300',
    labelBg: 'text-purple-300',
    glow: 'shadow-[0_0_32px_rgba(168,85,247,0.34)]',
  },
  Legendary: {
    border: 'border-amber-400 hover:border-yellow-200 animate-legendary-aura',
    bg: 'bg-gradient-to-b from-[#452708] via-[#24162c] to-[#121629]',
    accentText: 'text-amber-300',
    labelBg: 'text-amber-300',
    glow: 'shadow-[0_0_45px_rgba(245,158,11,0.45)]',
  },
};

function renderIcon(iconKey: string, className: string) {
  switch (iconKey) {
    case 'crown':
      return <Crown className={className} />;
    case 'flame':
      return <Flame className={className} />;
    case 'shield':
      return <Shield className={className} />;
    case 'trending-up':
      return <TrendingUp className={className} />;
    case 'zap':
      return <Zap className={className} />;
    default:
      return <Sparkles className={className} />;
  }
}

export const LevelUpModal: React.FC<LevelUpModalProps> = ({
  open,
  newLevel,
  bonusMovesGranted,
  choices,
  ownedPowerUps,
  onSelect,
}) => {
  if (!open) return null;

  const ownedSet = new Set(ownedPowerUps.map((o) => o.defId));

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#050814]/85 backdrop-blur-md">
      <div className="w-full max-w-4xl rounded-3xl bg-[#0e1529]/95 border border-slate-700/80 shadow-2xl p-4 sm:p-7 max-h-[94vh] overflow-y-auto">
        {/* Header */}
        <div className="text-center space-y-1.5 mb-5">
          <div className="text-xs font-semibold tracking-wider text-amber-400 font-mono-tabular">
            FIELD PROMOTION · LEVEL {newLevel}
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight text-balance">
            Select Tactical Power-Up
          </h2>
          <p className="text-xs sm:text-sm text-slate-300">
            <span className="text-emerald-400 font-semibold font-mono-tabular">+{bonusMovesGranted} Moves</span>{' '}
            added to your reserve pool · Choose 1 of 3 active enhancements
          </p>
        </div>

        {/* 3 Power-Up Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5 sm:gap-4">
          {choices.map((card) => {
            const style = RARITY_STYLES[card.rarity];
            const currentStacks = getStackCount(ownedPowerUps, card.id);
            const unlockedSyn = EXTENDED_SYNERGIES.filter(
              (syn) =>
                (syn.requiredIds[0] === card.id && ownedSet.has(syn.requiredIds[1])) ||
                (syn.requiredIds[1] === card.id && ownedSet.has(syn.requiredIds[0]))
            );

            return (
              <button
                key={card.id}
                type="button"
                onClick={() => onSelect(card)}
                className={`group relative flex flex-col justify-between text-left rounded-2xl border-2 p-4 sm:p-5 transition-all duration-200 hover:-translate-y-1 active:scale-[0.98] overflow-hidden min-h-[210px] ${style.border} ${style.bg} ${style.glow}`}
              >
                {/* Legendary Sweeping Shimmer */}
                {card.rarity === 'Legendary' && (
                  <div className="pointer-events-none absolute inset-0 overflow-hidden">
                    <div className="w-1/2 h-full bg-gradient-to-r from-transparent via-amber-200/20 to-transparent animate-shimmer-sweep" />
                  </div>
                )}

                <div className="relative z-10 space-y-3">
                  {/* Rarity + Archetype line (zero-pill unboxed typography) */}
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className={`font-bold ${style.labelBg}`}>
                      {card.rarity} · {card.archetype}
                    </span>
                    {currentStacks > 0 && (
                      <span className="font-mono-tabular text-amber-300 flex items-center gap-1">
                        <Layers className="w-3.5 h-3.5" />
                        Stack {currentStacks + 1}
                      </span>
                    )}
                  </div>

                  {/* Icon + Title */}
                  <div className="flex items-center gap-3">
                    <div
                      className={`w-11 h-11 rounded-xl flex items-center justify-center shrink-0 border border-white/15 bg-black/30 ${style.accentText}`}
                    >
                      {renderIcon(card.iconKey, 'w-6 h-6')}
                    </div>
                    <h3 className="text-lg font-extrabold text-white leading-tight group-hover:text-amber-200 transition-colors">
                      {card.name}
                    </h3>
                  </div>

                  {/* Description */}
                  <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                    {card.description}
                  </p>
                </div>

                <div className="relative z-10 mt-4 pt-3 border-t border-white/10 space-y-2">
                  <div className={`text-xs font-semibold ${style.accentText}`}>
                    {card.effectSummary}
                  </div>

                  {unlockedSyn.length > 0 && (
                    <div className="rounded-xl bg-amber-500/15 border border-amber-400/40 px-2.5 py-1.5 text-[11px] text-amber-200">
                      <span className="font-bold">Synergy Ready:</span>{' '}
                      {unlockedSyn.map((s) => {
                        const partnerId =
                          s.requiredIds[0] === card.id ? s.requiredIds[1] : s.requiredIds[0];
                        const partnerName = getPowerUpById(partnerId)?.name || partnerId;
                        return `${s.name} (with ${partnerName})`;
                      }).join(', ')}
                    </div>
                  )}

                  <div className="pt-1 text-xs font-bold text-white/90 group-hover:text-amber-300 transition-colors">
                    Draft Power-Up →
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
