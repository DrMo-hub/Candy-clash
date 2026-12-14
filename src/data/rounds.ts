import {
  CandyColor,
  DifficultyTier,
  OwnedPowerUp,
  RoundConfig,
  RoundModifier,
  RoundObjective,
} from '../types/game';
import { getGodMultiplier, getStackCount } from './powerups';

const COLOR_LABELS: Record<CandyColor, string> = {
  red: 'Ruby',
  blue: 'Sapphire',
  green: 'Emerald',
  yellow: 'Amber',
  purple: 'Amethyst',
  orange: 'Tangerine',
  star: 'Star',
};

const BASIC_COLORS: CandyColor[] = ['red', 'blue', 'green', 'yellow', 'purple', 'orange'];

const BOSS_ENCOUNTERS = [
  {
    name: 'Frost Citadel Warden',
    modifier: 'boss_citadel' as RoundModifier,
    desc: 'Armored Boss Cores block key lanes. Every third move, the Citadel repairs one damaged core unless you keep pressure on its armor.'
  },
  {
    name: 'Prism Mirror Sovereign',
    modifier: 'boss_mirror' as RoundModifier,
    desc: 'High-shielded Prism Cores mirror crystal colours across the board after each turn. Use the echo patterns to create cascades and pierce its shell.'
  },
  {
    name: 'Sugar Tempest Overlord',
    modifier: 'boss_tempest' as RoundModifier,
    desc: 'Surrounded by stone fortifications. Every third move, the Tempest raises another stone barricade along the arena edge.'
  },
];

function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

export function generateRoundConfig(
  roundNumber: number,
  totalRounds: number,
  difficulty: DifficultyTier,
  ownedPowerUps: OwnedPowerUp[],
  runSeed = 1
): RoundConfig {
  const random = seededRandom((runSeed + roundNumber * 2654435761) >>> 0);
  const diffScale =
    difficulty === 'Recruit' ? 0.85 : difficulty === 'Veteran' ? 1.0 : difficulty === 'Commander' ? 1.18 : 1.35;

  // Difficulty reaches its initial cap by round 40, then objectives continue scaling.
  const progressRatio = Math.min(1, (roundNumber - 1) / 40);
  const isBoss = roundNumber % 10 === 0;
  const isElite = !isBoss && roundNumber % 5 === 0;

  const boss = isBoss ? BOSS_ENCOUNTERS[Math.floor(random() * BOSS_ENCOUNTERS.length)] : null;
  let modifier: RoundModifier = 'normal';
  if (boss) {
    modifier = boss.modifier;
  } else if (isElite) {
    modifier = 'elite';
  } else if (roundNumber >= 4 && roundNumber % 4 === 0) {
    modifier = 'challenge_frozen';
  } else if (roundNumber >= 7 && roundNumber % 7 === 0) {
    modifier = 'challenge_stone';
  }

  // Expedition Compass reduces objective targets
  const godMult = getGodMultiplier(ownedPowerUps);
  const compassStacks = getStackCount(ownedPowerUps, 'golden_compass');
  const objectiveReduction = Math.max(0.55, 1 - compassStacks * 0.15 * godMult);

  const scaleVal = (base: number) => Math.max(3, Math.round(base * objectiveReduction));

  const objectives: RoundObjective[] = [];
  const primaryColor = BASIC_COLORS[Math.floor(random() * BASIC_COLORS.length)];
  const secondaryOptions = BASIC_COLORS.filter((color) => color !== primaryColor);
  const secondaryColor = secondaryOptions[Math.floor(random() * secondaryOptions.length)];

  if (isBoss && boss) {
    const bossHp = scaleVal((6 + Math.floor(roundNumber / 8) * 2) * diffScale);
    objectives.push({
      id: `obj_boss_${roundNumber}`,
      kind: 'boss_encounter',
      label: `Shatter ${bossHp} Boss Core Armor`,
      target: bossHp,
      current: 0,
    });
    const scoreGoal = scaleVal((4500 + roundNumber * 650) * diffScale);
    objectives.push({
      id: `obj_boss_score_${roundNumber}`,
      kind: 'reach_score',
      label: `Reach ${scoreGoal.toLocaleString()} Score`,
      target: scoreGoal,
      current: 0,
    });
    const movesAllowed = Math.max(15, Math.round(20 - progressRatio * 3 + (difficulty === 'Recruit' ? 3 : 0)));

    return {
      roundNumber,
      totalRounds,
      title: `Boss: ${boss.name}`,
      modifier,
      isBoss: true,
      isElite: false,
      movesAllowed,
      objectives,
      bossName: boss.name,
      bossMechanicDesc: boss.desc,
      xpReward: Math.round(90 + roundNumber * 12),
      coinReward: Math.round(65 + roundNumber * 5),
    };
  }

  // Normal / Elite / Challenge objectives
  const pattern = 1 + Math.floor(random() * 6);

  if (pattern === 1) {
    const count = scaleVal((18 + roundNumber * 1.4) * diffScale);
    objectives.push({
      id: `obj_c1_${roundNumber}`,
      kind: 'collect_color',
      targetColor: primaryColor,
      label: `Collect ${count} ${COLOR_LABELS[primaryColor]} Candies`,
      target: count,
      current: 0,
    });
  } else if (pattern === 2) {
    const count = scaleVal((14 + roundNumber * 1.1) * diffScale);
    objectives.push({
      id: `obj_c2_${roundNumber}`,
      kind: 'destroy_color',
      targetColor: primaryColor,
      label: `Destroy ${count} ${COLOR_LABELS[primaryColor]} Candies`,
      target: count,
      current: 0,
    });
    const stars = scaleVal((6 + Math.floor(roundNumber / 3)) * diffScale);
    objectives.push({
      id: `obj_star_${roundNumber}`,
      kind: 'collect_stars',
      targetColor: 'star',
      label: `Collect ${stars} Star Candies`,
      target: stars,
      current: 0,
    });
  } else if (pattern === 3) {
    const obsCount = scaleVal((7 + Math.floor(roundNumber / 3)) * diffScale);
    objectives.push({
      id: `obj_obs_${roundNumber}`,
      kind: 'destroy_obstacles',
      label: `Break ${obsCount} Frost/Stone Tiles`,
      target: obsCount,
      current: 0,
    });
  } else if (pattern === 4) {
    const specials = scaleVal(Math.min(10, 3 + Math.floor(roundNumber / 6)) * diffScale);
    objectives.push({
      id: `obj_spec_${roundNumber}`,
      kind: 'create_specials',
      label: `Forge ${specials} Special Candies`,
      target: specials,
      current: 0,
    });
    const scoreGoal = scaleVal((2400 + roundNumber * 480) * diffScale);
    objectives.push({
      id: `obj_sc_${roundNumber}`,
      kind: 'reach_score',
      label: `Score ${scoreGoal.toLocaleString()} pts`,
      target: scoreGoal,
      current: 0,
    });
  } else if (pattern === 5) {
    const c1 = scaleVal((14 + roundNumber * 0.9) * diffScale);
    const c2 = scaleVal((14 + roundNumber * 0.9) * diffScale);
    objectives.push({
      id: `obj_m1_${roundNumber}`,
      kind: 'collect_color',
      targetColor: primaryColor,
      label: `Collect ${c1} ${COLOR_LABELS[primaryColor]}`,
      target: c1,
      current: 0,
    });
    objectives.push({
      id: `obj_m2_${roundNumber}`,
      kind: 'collect_color',
      targetColor: secondaryColor,
      label: `Collect ${c2} ${COLOR_LABELS[secondaryColor]}`,
      target: c2,
      current: 0,
    });
  } else {
    const scoreGoal = scaleVal((3200 + roundNumber * 520) * diffScale);
    objectives.push({
      id: `obj_pure_${roundNumber}`,
      kind: 'reach_score',
      label: `Achieve ${scoreGoal.toLocaleString()} Score`,
      target: scoreGoal,
      current: 0,
    });
    if (isElite) {
      const obs = scaleVal((8 + Math.floor(roundNumber / 4)) * diffScale);
      objectives.push({
        id: `obj_elite_obs_${roundNumber}`,
        kind: 'destroy_obstacles',
        label: `Break ${obs} Fortified Tiles`,
        target: obs,
        current: 0,
      });
    }
  }

  const movesAllowed = Math.max(
    13,
    Math.round((isElite ? 18 : 16) - progressRatio * 2 + (difficulty === 'Recruit' ? 3 : difficulty === 'Marshal' ? -1 : 0))
  );

  const titlePrefix = isElite
    ? 'Elite Skirmish'
    : modifier === 'challenge_frozen'
    ? 'Glacial Challenge'
    : modifier === 'challenge_stone'
    ? 'Bastion Challenge'
    : 'Sector';

  return {
    roundNumber,
    totalRounds,
    title: `${titlePrefix} ${roundNumber}`,
    modifier,
    isBoss: false,
    isElite,
    movesAllowed,
    objectives,
    xpReward: Math.round((isElite ? 65 : 42) + roundNumber * 7),
    coinReward: Math.round((isElite ? 40 : 22) + roundNumber * 3),
  };
}
