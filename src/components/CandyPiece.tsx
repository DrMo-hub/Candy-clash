import React from 'react';
import { CANDY_MILITARY_RANKS, CandyColor, CandyPiece as CandyPieceType, CandySkinId } from '../types/game';

interface CandyPieceProps {
  piece: CandyPieceType;
  skin: CandySkinId;
  selected: boolean;
  hinted?: boolean;
  popping?: boolean;
  fallingDistance?: number;
  militaryRank?: string;
}

const COLOR_PALETTES: Record<
  CandyColor,
  { main: string; light: string; dark: string; glow: string; shape: 'circle' | 'diamond' | 'hex' | 'drop' | 'oval' | 'square' | 'star' }
> = {
  red: {
    main: '#F43F5E',
    light: '#FDA4AF',
    dark: '#9F1239',
    glow: 'rgba(244,63,94,0.45)',
    shape: 'circle',
  },
  blue: {
    main: '#0EA5E9',
    light: '#7DD3FC',
    dark: '#075985',
    glow: 'rgba(14,165,233,0.45)',
    shape: 'diamond',
  },
  green: {
    main: '#10B981',
    light: '#6EE7B7',
    dark: '#065F46',
    glow: 'rgba(16,185,129,0.45)',
    shape: 'hex',
  },
  yellow: {
    main: '#F59E0B',
    light: '#FDE68A',
    dark: '#92400E',
    glow: 'rgba(245,158,11,0.45)',
    shape: 'drop',
  },
  purple: {
    main: '#A855F7',
    light: '#D8B4FE',
    dark: '#581C87',
    glow: 'rgba(168,85,247,0.45)',
    shape: 'oval',
  },
  orange: {
    main: '#F97316',
    light: '#FDBA74',
    dark: '#9A3412',
    glow: 'rgba(249,115,22,0.45)',
    shape: 'square',
  },
  star: {
    main: '#FACC15',
    light: '#FEF08A',
    dark: '#A16207',
    glow: 'rgba(250,204,21,0.65)',
    shape: 'star',
  },
};

export const CandyPiece: React.FC<CandyPieceProps> = React.memo(
  ({ piece, skin, selected, hinted, popping, fallingDistance = 0, militaryRank = 'Recruit' }) => {
    const pal = COLOR_PALETTES[piece.color];
    const gradId = `cg_${piece.id}`;
    const isColorBomb = piece.special === 'color_bomb';
    const rankIndex = CANDY_MILITARY_RANKS.indexOf(militaryRank as (typeof CANDY_MILITARY_RANKS)[number]);
    const rankPips = Math.min(4, Math.max(1, rankIndex + 1));

    const expr = selected ? 'happy' : piece.expression;
    const animClass = popping
      ? 'animate-candy-pop'
      : fallingDistance > 0
      ? 'animate-candy-fall'
      : expr === 'happy' || expr === 'celebrate'
      ? 'animate-candy-excited'
      : expr === 'shocked'
      ? 'animate-candy-shocked'
      : piece.isNew
      ? 'animate-candy-drop'
      : 'animate-candy-idle';

    const rimColor =
      skin === 'gilded_confection'
        ? '#FDE047'
        : skin === 'tactical_enamel'
        ? '#E2E8F0'
        : skin === 'crystal_prism'
        ? '#E0F2FE'
        : 'rgba(255,255,255,0.45)';

    const rimWidth = skin === 'gilded_confection' || skin === 'tactical_enamel' ? 2.8 : 1.5;

    return (
      <div
        className={`prismfront-crystal relative w-full h-full flex items-center justify-center select-none pointer-events-none transition-transform duration-150 ${animClass} ${
          selected ? 'scale-110 z-20' : ''
        } ${hinted ? 'ring-2 ring-amber-300 rounded-xl shadow-[0_0_16px_rgba(251,191,36,0.75)]' : ''}`}
        style={fallingDistance > 0 ? ({ '--fall-offset': `-${fallingDistance * 100}%`, animationDuration: `${Math.min(330, 170 + fallingDistance * 22)}ms` } as React.CSSProperties) : undefined}
      >
        <svg viewBox="0 0 64 64" className="w-[88%] h-[88%] drop-shadow-[0_4px_6px_rgba(0,0,0,0.45)] overflow-visible">
          <defs>
            <radialGradient id={gradId} cx="32%" cy="28%" r="72%">
              <stop offset="0%" stopColor={pal.light} />
              <stop offset="52%" stopColor={pal.main} />
              <stop offset="100%" stopColor={pal.dark} />
            </radialGradient>
            <linearGradient id={`${gradId}_bomb`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#312E81" />
              <stop offset="50%" stopColor="#0F172A" />
              <stop offset="100%" stopColor="#581C87" />
            </linearGradient>
            <linearGradient id={`${gradId}_uniform`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#8a9b68" />
              <stop offset="48%" stopColor="#46583d" />
              <stop offset="100%" stopColor="#202c24" />
            </linearGradient>
            <linearGradient id={`${gradId}_metal`} x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#fff7c2" />
              <stop offset="48%" stopColor="#c5a45a" />
              <stop offset="100%" stopColor="#72521f" />
            </linearGradient>
          </defs>

          {/* Base Jewel Geometry */}
          {isColorBomb ? (
            <g>
              <circle
                cx="32"
                cy="32"
                r="24"
                fill={`url(#${gradId}_bomb)`}
                stroke="#FDE047"
                strokeWidth="2.4"
              />
              <circle cx="22" cy="21" r="4" fill="#F43F5E" />
              <circle cx="42" cy="21" r="4" fill="#0EA5E9" />
              <circle cx="20" cy="39" r="4" fill="#10B981" />
              <circle cx="44" cy="39" r="4" fill="#F59E0B" />
              <circle cx="32" cy="46" r="4" fill="#A855F7" />
              <path d="M32 14 L35 28 L49 32 L35 36 L32 50 L29 36 L15 32 L29 28 Z" fill="#FFFBEB" opacity="0.92" />
            </g>
          ) : (
            <g>
              {pal.shape === 'circle' && (
                <circle cx="32" cy="32" r="23" fill={`url(#${gradId})`} stroke={rimColor} strokeWidth={rimWidth} />
              )}
              {pal.shape === 'diamond' && (
                <path
                  d="M32 7 L56 32 L32 57 L8 32 Z"
                  fill={`url(#${gradId})`}
                  stroke={rimColor}
                  strokeWidth={rimWidth}
                  strokeLinejoin="round"
                />
              )}
              {pal.shape === 'hex' && (
                <polygon
                  points="32,8 53,20 53,44 32,56 11,44 11,20"
                  fill={`url(#${gradId})`}
                  stroke={rimColor}
                  strokeWidth={rimWidth}
                  strokeLinejoin="round"
                />
              )}
              {pal.shape === 'drop' && (
                <path
                  d="M32 7 C44 19 54 28 54 39 C54 50 44 56 32 56 C20 56 10 50 10 39 C10 28 20 19 32 7 Z"
                  fill={`url(#${gradId})`}
                  stroke={rimColor}
                  strokeWidth={rimWidth}
                />
              )}
              {pal.shape === 'oval' && (
                <rect
                  x="11"
                  y="9"
                  width="42"
                  height="46"
                  rx="20"
                  fill={`url(#${gradId})`}
                  stroke={rimColor}
                  strokeWidth={rimWidth}
                />
              )}
              {pal.shape === 'square' && (
                <rect
                  x="10"
                  y="10"
                  width="44"
                  height="44"
                  rx="12"
                  fill={`url(#${gradId})`}
                  stroke={rimColor}
                  strokeWidth={rimWidth}
                />
              )}
              {pal.shape === 'star' && (
                <path
                  d="M32 6 L39.5 22.5 L57.5 24.5 L44 37 L47.8 55 L32 46 L16.2 55 L20 37 L6.5 24.5 L24.5 22.5 Z"
                  fill={`url(#${gradId})`}
                  stroke="#FEF08A"
                  strokeWidth="2.2"
                  strokeLinejoin="round"
                />
              )}

              {/* Crystal Prism Inner Facet Overlay */}
              {skin === 'crystal_prism' && (
                <polygon
                  points="32,14 46,32 32,50 18,32"
                  fill="rgba(255,255,255,0.2)"
                  stroke="rgba(255,255,255,0.35)"
                  strokeWidth="1"
                />
              )}

              {/* Specular Gloss Highlight */}
              <ellipse cx="25" cy="20" rx="8" ry="4.2" transform="rotate(-24 25 20)" fill="white" opacity="0.45" />
              <circle cx="19" cy="25" r="2.1" fill="white" opacity="0.55" />

              {/* Striped Overlay */}
              {piece.special === 'striped_h' && (
                <g opacity="0.9">
                  <rect x="9" y="23" width="46" height="4" rx="2" fill="#FFFFFF" />
                  <rect x="9" y="37" width="46" height="4" rx="2" fill="#FFFFFF" />
                </g>
              )}
              {piece.special === 'striped_v' && (
                <g opacity="0.9">
                  <rect x="23" y="9" width="4" height="46" rx="2" fill="#FFFFFF" />
                  <rect x="37" y="9" width="4" height="46" rx="2" fill="#FFFFFF" />
                </g>
              )}

              {/* Wrapped Ribbon Overlay */}
              {piece.special === 'wrapped' && (
                <g>
                  <rect x="11" y="29" width="42" height="6" rx="2" fill="#FDE047" opacity="0.88" />
                  <rect x="29" y="11" width="6" height="42" rx="2" fill="#FDE047" opacity="0.88" />
                  <circle cx="32" cy="32" r="7" fill="#FFFBEB" stroke="#D97706" strokeWidth="2" />
                </g>
              )}

              {/* Tiny tactical helmet, chin strap and field vest make each candy a little squad member. */}
              <g className="candy-uniform" pointerEvents="none">
                <path d="M17 24 Q18 11 32 10 Q46 11 47 24 L44 27 L20 27 Z" fill={`url(#${gradId}_uniform)`} stroke="#c5b98b" strokeWidth="1.5" />
                <path d="M19 21 Q32 16 45 21 L46 25 Q32 29 18 25 Z" fill="#26352b" stroke="#a3ad83" strokeWidth="1" />
                <path d="M24 15 Q32 11 40 15" fill="none" stroke="#d8dfbd" strokeWidth="1.4" opacity=".75" />
                <rect x="29" y="18" width="6" height="4" rx="1" fill={`url(#${gradId}_metal)`} />
                <path d="M19 44 L25 42 L32 46 L39 42 L45 44 L47 55 Q32 60 17 55 Z" fill={`url(#${gradId}_uniform)`} stroke="#1d2a22" strokeWidth="1.5" />
                <path d="M25 43 L32 48 L39 43" fill="none" stroke="#c6cfad" strokeWidth="1.5" />
                <path d="M21 48 L27 50 L25 55 L19 54 Z M43 48 L37 50 L39 55 L45 54 Z" fill="#344532" stroke="#a3ad83" strokeWidth=".8" />
                <rect x="29" y="48" width="6" height="6" rx="1" fill={`url(#${gradId}_metal)`} stroke="#493a1d" strokeWidth=".7" />
                <path d="M31 49 L33 49 L33 53 L31 53 Z" fill="#fef3c7" />
                <path d="M13 29 Q10 37 17 43 M51 29 Q54 37 47 43" fill="none" stroke="#e2d8b0" strokeWidth="1.1" opacity=".8" />
                <path d="M13 29 Q32 34 51 29" fill="none" stroke="#f8fafc" strokeWidth=".7" opacity=".35" />
              </g>
              {/* Rank chevrons on the helmet side */}
              <g transform="translate(39 26)" opacity=".95">
                {Array.from({ length: rankPips }).map((_, index) => (
                  <path key={index} d={`M${index * 3} ${index * 2} l2 2 l2 -2`} fill="none" stroke="#f5d88a" strokeWidth="1.2" />
                ))}
              </g>

              {/* Living Personality: Eyes & Expressions */}
              {piece.obstacle === 'none' && piece.special !== 'wrapped' && (
                <g>
                  {expr === 'shocked' ? (
                    <>
                      <circle cx="25" cy="31" r="4.2" fill="#FFFFFF" />
                      <circle cx="39" cy="31" r="4.2" fill="#FFFFFF" />
                      <circle cx="25" cy="31" r="1.7" fill="#0F172A" />
                      <circle cx="39" cy="31" r="1.7" fill="#0F172A" />
                      <ellipse cx="32" cy="40" rx="3.2" ry="3.8" fill="#0F172A" />
                    </>
                  ) : expr === 'happy' || expr === 'celebrate' ? (
                    <>
                      <path d="M21 31 Q25 26 29 31" fill="none" stroke="#0F172A" strokeWidth="2.4" strokeLinecap="round" />
                      <path d="M35 31 Q39 26 43 31" fill="none" stroke="#0F172A" strokeWidth="2.4" strokeLinecap="round" />
                      <path d="M26 37 Q32 43 38 37" fill="none" stroke="#0F172A" strokeWidth="2.4" strokeLinecap="round" />
                    </>
                  ) : (
                    <>
                      <g className="animate-candy-blink">
                        <circle cx="25.5" cy="31.5" r="3" fill="#0F172A" />
                        <circle cx="38.5" cy="31.5" r="3" fill="#0F172A" />
                        <circle cx="24.5" cy="30.4" r="1.05" fill="#FFFFFF" />
                        <circle cx="37.5" cy="30.4" r="1.05" fill="#FFFFFF" />
                      </g>
                      <path d="M28 38.5 Q32 41.5 36 38.5" fill="none" stroke="#0F172A" strokeWidth="2" strokeLinecap="round" opacity="0.85" />
                    </>
                  )}
                </g>
              )}
            </g>
          )}

          {/* Obstacles: Frost / Stone / Boss Core */}
          {piece.obstacle === 'frost' && (
            <g>
              <rect
                x="5"
                y="5"
                width="54"
                height="54"
                rx="13"
                fill="rgba(186, 230, 253, 0.38)"
                stroke="#BAE6FD"
                strokeWidth="2.6"
              />
              <path d="M12 16 L24 24 M48 14 L38 26 M16 48 L26 38" stroke="#E0F2FE" strokeWidth="2" strokeLinecap="round" />
            </g>
          )}

          {piece.obstacle === 'stone' && (
            <g>
              <rect
                x="4"
                y="4"
                width="56"
                height="56"
                rx="12"
                fill="#334155"
                stroke="#94A3B8"
                strokeWidth="2.6"
              />
              <path d="M10 10 L54 54 M54 10 L10 54" stroke="#475569" strokeWidth="3" />
              <circle cx="14" cy="14" r="2.2" fill="#CBD5E1" />
              <circle cx="50" cy="14" r="2.2" fill="#CBD5E1" />
              <circle cx="14" cy="50" r="2.2" fill="#CBD5E1" />
              <circle cx="50" cy="50" r="2.2" fill="#CBD5E1" />
              <rect x="22" y="23" width="20" height="18" rx="5" fill="#0F172A" stroke="#64748B" strokeWidth="1.5" />
              <text x="32" y="36" textAnchor="middle" fill="#F8FAFC" fontSize="12" fontWeight="bold">
                {piece.obstacleHp}
              </text>
            </g>
          )}

          {piece.obstacle === 'boss_core' && (
            <g>
              <rect
                x="3"
                y="3"
                width="58"
                height="58"
                rx="14"
                fill="#1E1B4B"
                stroke="#F59E0B"
                strokeWidth="3"
              />
              <polygon points="32,10 52,32 32,54 12,32" fill="#7C2D12" stroke="#FBBF24" strokeWidth="2" />
              <circle cx="32" cy="32" r="11" fill="#DC2626" stroke="#FEF08A" strokeWidth="2" />
              <text x="32" y="36.5" textAnchor="middle" fill="#FFFBEB" fontSize="13" fontWeight="800">
                {piece.obstacleHp}
              </text>
            </g>
          )}
        </svg>
      </div>
    );
  }
);

CandyPiece.displayName = 'CandyPiece';
