import { getGodMultiplier, getStackCount } from '../data/powerups';
import { OwnedPowerUp, SynergyDef } from '../types/game';

export const EXTENDED_SYNERGIES: SynergyDef[] = [
  {
    id: 'syn_rainbow_magnet',
    name: 'Chromatic Magnetism',
    requiredIds: ['rainbow_chain', 'candy_magnet'],
    description: 'Rainbow Chain + Candy Magnet creates automatic color-based chain reactions.',
    bonusText: 'Auto-harmonizes 2 tiles & boosts magnet clustering by +50%',
  },
  {
    id: 'syn_sweet_storm',
    name: 'Gilded Tempest',
    requiredIds: ['extra_sweet', 'candy_storm'],
    description: 'Extra Sweet + Candy Storm multiplies score rewards from storm strikes.',
    bonusText: '2.5x Candy Storm score + 2 extra storm bolts',
  },
  {
    id: 'syn_infinity_eternal',
    name: 'Singularity Cascade',
    requiredIds: ['infinity_candy', 'eternal_cascade'],
    description: 'Infinity Candy + Eternal Cascade creates relentless board-wide chain explosions.',
    bonusText: 'Infinity triggers detonate a bonus row + magnetize next wave',
  },
  {
    id: 'syn_apocalypse_echo',
    name: 'Shockwave Armageddon',
    requiredIds: ['sweet_apocalypse', 'echo_chamber'],
    description: 'Sweet Apocalypse + Echo Chamber amplifies opening specials with double shockwaves.',
    bonusText: '+4 extra echo shockwave tiles per special blast',
  },
  {
    id: 'syn_time_chain',
    name: 'Temporal Loop',
    requiredIds: ['time_distortion', 'chain_reaction'],
    description: 'Time Distortion + Chain Reaction increases move refund odds during long cascades.',
    bonusText: '+20% move refund probability on 2x+ cascades',
  },
  {
    id: 'syn_god_arsenal',
    name: 'Divine Ordnance',
    requiredIds: ['god_of_sugar', 'sovereign_arsenal'],
    description: 'God of Sugar + Sovereign Arsenal upgrades Arsenal spawns into guaranteed Color Bombs.',
    bonusText: '100% Color Bomb drops every 3 moves',
  },
  {
    id: 'syn_double_resonance',
    name: 'Chain Detonation',
    requiredIds: ['double_trouble', 'resonance_array'],
    description: 'Double Trouble + Resonance Array chains mini-explosions into cross-board line clears.',
    bonusText: 'Double Trouble blasts also fire a perpendicular line strike',
  },
  {
    id: 'syn_compass_starburst',
    name: 'Expedition Starfall',
    requiredIds: ['golden_compass', 'starburst_barrage'],
    description: 'Expedition Compass + Starburst Barrage hyper-accelerates all round objectives.',
    bonusText: 'Star candies count double toward objectives & clear 2 bonus tiles',
  },
  {
    id: 'syn_hyper_magnet',
    name: 'Hyper-Polarized Field',
    requiredIds: ['candy_magnet', 'prism_magnet'],
    description: 'Candy Magnet + Polarized Sugar clusters matching candies at high density.',
    bonusText: '+60% refill color-matching attraction',
  },
  {
    id: 'syn_siege_breacher',
    name: 'Siege Breacher',
    requiredIds: ['frost_breaker', 'heavy_mallet'],
    description: 'Thermite Glaze + Sugar Mallet shatters fortified armor on contact.',
    bonusText: '+2 bonus damage vs Frost, Stone & Boss Cores',
  },
  {
    id: 'syn_first_strike',
    name: 'First-Strike Volley',
    requiredIds: ['opening_salvo', 'mint_precision'],
    description: 'Opening Salvo + Mint Precision empowers Striped candies at round launch.',
    bonusText: '+1 extra Striped at start & +600 pts per Striped blast',
  },
  {
    id: 'syn_iron_bastion',
    name: 'Iron Bastion',
    requiredIds: ['glazed_armor', 'sabotage_payload'],
    description: 'Glazed Plating + Disruptor Mortar reflects deflected multiplayer obstacles.',
    bonusText: 'Deflected obstacles bounce back to rival board',
  },
];

export interface SynergyModifiers {
  activeSynergies: SynergyDef[];
  godMultiplier: number;
  magnetBiasBonus: number;
  rainbowHarmonizeCount: number;
  rainbowHarmonizeChance: number;
  stormScoreMultiplier: number;
  extraStormBolts: number;
  infinityBonusRowClear: boolean;
  echoExtraRadius: number;
  extraMoveRefundChance: number;
  arsenalGuaranteedColorBomb: boolean;
  doubleTroubleTriggersLine: boolean;
  starDoubleObjective: boolean;
  extraObstacleDamage: number;
  extraOpeningStriped: number;
  stripedFlatBonus: number;
  reflectsDeflectedObstacles: boolean;
}

export function evaluateSynergyModifiers(owned: OwnedPowerUp[]): SynergyModifiers {
  const ownedIds = new Set(owned.map((o) => o.defId));
  const godMult = getGodMultiplier(owned);
  const activeSynergies = EXTENDED_SYNERGIES.filter(
    (s) => ownedIds.has(s.requiredIds[0]) && ownedIds.has(s.requiredIds[1])
  );
  const has = (id: string) => activeSynergies.some((s) => s.id === id);

  return {
    activeSynergies,
    godMultiplier: godMult,
    magnetBiasBonus:
      (has('syn_rainbow_magnet') ? 0.22 : 0) + (has('syn_hyper_magnet') ? 0.35 : 0),
    rainbowHarmonizeCount: has('syn_rainbow_magnet') ? 2 : 1,
    rainbowHarmonizeChance: has('syn_rainbow_magnet')
      ? Math.min(0.92, 0.58 * godMult)
      : getStackCount(owned, 'rainbow_chain') > 0
      ? Math.min(0.75, 0.28 * godMult)
      : 0,
    stormScoreMultiplier: has('syn_sweet_storm') ? 2.5 : 1,
    extraStormBolts: has('syn_sweet_storm') ? 2 * godMult : 0,
    infinityBonusRowClear: has('syn_infinity_eternal'),
    echoExtraRadius: has('syn_apocalypse_echo') ? 4 : 0,
    extraMoveRefundChance: has('syn_time_chain') ? 0.2 : 0,
    arsenalGuaranteedColorBomb: has('syn_god_arsenal'),
    doubleTroubleTriggersLine: has('syn_double_resonance'),
    starDoubleObjective: has('syn_compass_starburst'),
    extraObstacleDamage: has('syn_siege_breacher') ? 2 : 0,
    extraOpeningStriped: has('syn_first_strike') ? 1 : 0,
    stripedFlatBonus: has('syn_first_strike') ? 600 : 0,
    reflectsDeflectedObstacles: has('syn_iron_bastion'),
  };
}
