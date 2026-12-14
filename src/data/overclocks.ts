export type OverclockTier = 'Stable' | 'Unstable' | 'Experimental';

export interface OverclockDef {
  id: string;
  name: string;
  tier: OverclockTier;
  description: string;
  positiveEffects: string[];
  negativeEffects: string[];
  scoreBonus: number;
  cascadeBonus: number;
  coinBonus: number;
  movePenalty: number;
  objectivePenalty: number;
}

export const OVERCLOCKS: OverclockDef[] = [
  {
    id: 'steady_hand',
    name: 'Steady Hand',
    tier: 'Stable',
    description: 'A calibrated scoring lattice rewards clean execution.',
    positiveEffects: ['+12% score from all matches'],
    negativeEffects: [],
    scoreBonus: 0.12,
    cascadeBonus: 0,
    coinBonus: 0,
    movePenalty: 0,
    objectivePenalty: 0,
  },
  {
    id: 'salvage_protocol',
    name: 'Salvage Protocol',
    tier: 'Stable',
    description: 'Automated salvage crews recover more frontier credits.',
    positiveEffects: ['+18% sector credit rewards'],
    negativeEffects: [],
    scoreBonus: 0,
    cascadeBonus: 0,
    coinBonus: 0.18,
    movePenalty: 0,
    objectivePenalty: 0,
  },
  {
    id: 'harmonic_array',
    name: 'Harmonic Array',
    tier: 'Stable',
    description: 'A resonance stabiliser makes every chain reaction slightly more valuable.',
    positiveEffects: ['+18% cascade score'],
    negativeEffects: [],
    scoreBonus: 0,
    cascadeBonus: 0.18,
    coinBonus: 0,
    movePenalty: 0,
    objectivePenalty: 0,
  },
  {
    id: 'redline_engine',
    name: 'Redline Engine',
    tier: 'Unstable',
    description: 'The reactor is pushed beyond its safe operating envelope.',
    positiveEffects: ['+32% score from all matches'],
    negativeEffects: ['−1 starting move per sector'],
    scoreBonus: 0.32,
    cascadeBonus: 0,
    coinBonus: 0,
    movePenalty: 1,
    objectivePenalty: 0,
  },
  {
    id: 'cascade_oscillator',
    name: 'Cascade Oscillator',
    tier: 'Unstable',
    description: 'The board is tuned for violent chain reactions at the cost of operational time.',
    positiveEffects: ['+55% cascade score'],
    negativeEffects: ['−1 starting move per sector'],
    scoreBonus: 0,
    cascadeBonus: 0.55,
    coinBonus: 0,
    movePenalty: 1,
    objectivePenalty: 0,
  },
  {
    id: 'profit_loop',
    name: 'Profit Loop',
    tier: 'Unstable',
    description: 'A speculative energy loop converts sector output into credits, but drains the move reserve.',
    positiveEffects: ['+45% sector credit rewards'],
    negativeEffects: ['−1 starting move per sector'],
    scoreBonus: 0,
    cascadeBonus: 0,
    coinBonus: 0.45,
    movePenalty: 1,
    objectivePenalty: 0,
  },
  {
    id: 'singularity_core',
    name: 'Singularity Core',
    tier: 'Experimental',
    description: 'A contained singularity amplifies output while making every mission harder to stabilise.',
    positiveEffects: ['+48% match score', '+30% sector credits'],
    negativeEffects: ['−2 starting moves per sector', '+8% objective requirements'],
    scoreBonus: 0.48,
    cascadeBonus: 0,
    coinBonus: 0.3,
    movePenalty: 2,
    objectivePenalty: 0.08,
  },
  {
    id: 'fracture_drive',
    name: 'Fracture Drive',
    tier: 'Experimental',
    description: 'A dangerous phase shift magnifies cascades and destabilises mission parameters.',
    positiveEffects: ['+70% cascade score', '+15% base match score'],
    negativeEffects: ['−2 starting moves per sector', '+10% objective requirements'],
    scoreBonus: 0.15,
    cascadeBonus: 0.7,
    coinBonus: 0,
    movePenalty: 2,
    objectivePenalty: 0.1,
  },
  {
    id: 'overclocked_singularity',
    name: 'Overclocked Singularity',
    tier: 'Experimental',
    description: 'Maximum reactor output. A spectacular gamble with a punishing operational cost.',
    positiveEffects: ['+75% match score', '+50% sector credits'],
    negativeEffects: ['−3 starting moves per sector', '+15% objective requirements'],
    scoreBonus: 0.75,
    cascadeBonus: 0,
    coinBonus: 0.5,
    movePenalty: 3,
    objectivePenalty: 0.15,
  },
];

export interface OverclockModifiers {
  scoreBonus: number;
  cascadeBonus: number;
  coinBonus: number;
  movePenalty: number;
  objectivePenalty: number;
}

export function getOverclockModifiers(ownedIds: string[] = []): OverclockModifiers {
  const modifiers: OverclockModifiers = {
    scoreBonus: 0,
    cascadeBonus: 0,
    coinBonus: 0,
    movePenalty: 0,
    objectivePenalty: 0,
  };
  for (const id of ownedIds) {
    const item = OVERCLOCKS.find((candidate) => candidate.id === id);
    if (!item) continue;
    modifiers.scoreBonus += item.scoreBonus;
    modifiers.cascadeBonus += item.cascadeBonus;
    modifiers.coinBonus += item.coinBonus;
    modifiers.movePenalty += item.movePenalty;
    modifiers.objectivePenalty += item.objectivePenalty;
  }
  return modifiers;
}

export function rollThreeOverclocks(ownedIds: string[] = [], rng: () => number = Math.random): OverclockDef[] {
  const used = new Set(ownedIds);
  const tiers: OverclockTier[] = ['Stable', 'Unstable', 'Experimental'];
  const picks: OverclockDef[] = [];
  for (const tier of tiers) {
    const tierPool = OVERCLOCKS.filter((item) => item.tier === tier && !used.has(item.id));
    const fallbackPool = OVERCLOCKS.filter((item) => !used.has(item.id));
    const available = tierPool.length > 0 ? tierPool : fallbackPool;
    if (available.length === 0) continue;
    const picked = available[Math.floor(rng() * available.length)];
    picks.push(picked);
    used.add(picked.id);
  }
  return picks;
}
