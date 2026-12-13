import React from 'react';
import { MedalDef } from '../types/game';

interface MedalGraphicProps {
  medal: MedalDef;
  unlocked?: boolean;
  size?: 'xs' | 'sm' | 'md' | 'lg';
}

export const MedalGraphic: React.FC<MedalGraphicProps> = ({
  medal,
  unlocked = true,
  size = 'md',
}) => {
  const dims =
    size === 'xs'
      ? 'w-6 h-8'
      : size === 'sm'
      ? 'w-9 h-12'
      : size === 'lg'
      ? 'w-20 h-24'
      : 'w-14 h-18';

  const uid = `m_${medal.id}_${size}`;

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${dims} ${
        !unlocked ? 'opacity-35 grayscale' : ''
      }`}
      title={`${medal.name} (${medal.tier})`}
    >
      <svg viewBox="0 0 64 82" className="w-full h-full drop-shadow-[0_4px_8px_rgba(0,0,0,0.55)]">
        <defs>
          <linearGradient id={`${uid}_metal`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#FFFFFF" stopOpacity="0.9" />
            <stop offset="30%" stopColor={medal.metalColor} />
            <stop offset="100%" stopColor="#78350F" />
          </linearGradient>
        </defs>

        {/* Ribbed Military Ribbon */}
        <g>
          <rect x="16" y="3" width="32" height="27" rx="2" fill={medal.ribbonColors[0]} />
          <rect x="24" y="3" width="16" height="27" fill={medal.ribbonColors[1]} />
          <rect x="29" y="3" width="6" height="27" fill={medal.ribbonColors[2]} />
          {/* Ribbon horizontal weave lines */}
          <line x1="16" y1="8" x2="48" y2="8" stroke="rgba(0,0,0,0.22)" strokeWidth="1" />
          <line x1="16" y1="14" x2="48" y2="14" stroke="rgba(0,0,0,0.22)" strokeWidth="1" />
          <line x1="16" y1="20" x2="48" y2="20" stroke="rgba(0,0,0,0.22)" strokeWidth="1" />
          <line x1="16" y1="26" x2="48" y2="26" stroke="rgba(0,0,0,0.22)" strokeWidth="1" />
          {/* Brass Top Clasp */}
          <rect x="14" y="2" width="36" height="4" rx="1.5" fill={`url(#${uid}_metal)`} />
          {/* Bottom Suspension Ring */}
          <rect x="22" y="29" width="20" height="4" rx="1" fill={`url(#${uid}_metal)`} />
          <circle cx="32" cy="35" r="3.5" fill="none" stroke={`url(#${uid}_metal)`} strokeWidth="2.2" />
        </g>

        {/* Pendant Body */}
        <g transform="translate(0, 4)">
          {medal.shape === 'star' && (
            <g>
              <path
                d="M32 33 L37.5 46 L51.5 47.2 L40.8 56.4 L44 70 L32 62.6 L20 70 L23.2 56.4 L12.5 47.2 L26.5 46 Z"
                fill={`url(#${uid}_metal)`}
                stroke="#1E293B"
                strokeWidth="1.3"
                strokeLinejoin="round"
              />
              <circle cx="32" cy="53" r="6.5" fill={medal.enamelColor} stroke="#FEF08A" strokeWidth="1.2" />
            </g>
          )}

          {medal.shape === 'cross' && (
            <g>
              <path
                d="M26 34 H38 L36 47 L49 45 V57 L36 55 L38 69 H26 L28 55 L15 57 V45 L28 47 Z"
                fill={`url(#${uid}_metal)`}
                stroke="#0F172A"
                strokeWidth="1.3"
                strokeLinejoin="round"
              />
              <circle cx="32" cy="51" r="7" fill={medal.enamelColor} stroke="#FEF08A" strokeWidth="1.5" />
              <circle cx="32" cy="51" r="2.5" fill="#FEF08A" />
            </g>
          )}

          {medal.shape === 'shield' && (
            <g>
              <path
                d="M16 36 H48 V51 C48 61 32 70 32 70 C32 70 16 61 16 51 Z"
                fill={`url(#${uid}_metal)`}
                stroke="#0F172A"
                strokeWidth="1.4"
              />
              <path
                d="M20 40 H44 V51 C44 58 32 65 32 65 C32 65 20 58 20 51 Z"
                fill={medal.enamelColor}
              />
              <path d="M32 43 L35 49 L41 50 L36.5 54 L37.5 60 L32 57 L26.5 60 L27.5 54 L23 50 L29 49 Z" fill="#FEF08A" />
            </g>
          )}

          {medal.shape === 'wreath' && (
            <g>
              <circle cx="32" cy="52" r="17" fill="none" stroke={`url(#${uid}_metal)`} strokeWidth="4.5" strokeDasharray="4 2" />
              <circle cx="32" cy="52" r="12" fill={medal.enamelColor} stroke="#FEF08A" strokeWidth="1.5" />
              <path d="M32 42 L35 49 L42 50 L37 54 L38 61 L32 58 L26 61 L27 54 L22 50 L29 49 Z" fill="#FEF08A" />
            </g>
          )}

          {medal.shape === 'heart' && (
            <g>
              <path
                d="M32 69 C32 69 13 57 13 44 C13 38 18 34 24 34 C28 34 31 36.5 32 39 C33 36.5 36 34 40 34 C46 34 51 38 51 44 C51 57 32 69 32 69 Z"
                fill={`url(#${uid}_metal)`}
                stroke="#0F172A"
                strokeWidth="1.4"
              />
              <path
                d="M32 64 C32 64 17 54 17 44.5 C17 40 20.5 37.5 24.5 37.5 C27.8 37.5 30.5 39.5 32 42 C33.5 39.5 36.2 37.5 39.5 37.5 C43.5 37.5 47 40 47 44.5 C47 54 32 64 32 64 Z"
                fill={medal.enamelColor}
              />
            </g>
          )}

          {medal.shape === 'crown' && (
            <g>
              <circle cx="32" cy="52" r="17" fill={medal.enamelColor} stroke={`url(#${uid}_metal)`} strokeWidth="3.2" />
              <path
                d="M21 57 L23 44 L29 50 L32 42 L35 50 L41 44 L43 57 Z"
                fill="#FEF08A"
                stroke="#92400E"
                strokeWidth="1"
                strokeLinejoin="round"
              />
              <rect x="21" y="58" width="22" height="3" rx="1" fill="#FBBF24" />
            </g>
          )}
        </g>
      </svg>
    </div>
  );
};
