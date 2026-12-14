import { OwnedPowerUp, PowerUpDef, Rarity, SynergyDef } from '../types/game';

export const RARITY_PROBABILITIES: { rarity: Rarity; weight: number }[] = [
  { rarity: 'Common', weight: 0.55 },
  { rarity: 'Uncommon', weight: 0.25 },
  { rarity: 'Rare', weight: 0.12 },
  { rarity: 'Epic', weight: 0.05 },
  { rarity: 'Legendary', weight: 0.03 },
];

export const POWER_UPS: PowerUpDef[] = [
  // ================= COMMON (18) =================
  {
    id: 'candy_magnet',
    name: 'Candy Magnet',
    rarity: 'Common',
    archetype: 'Cascade',
    description: 'Pulls nearby matching candies closer after each swap to seed cluster formations.',
    effectSummary: '+18% cluster attraction after cascades',
    synergyTags: ['Magnet', 'Color'],
    iconKey: 'magnet',
    stackable: true,
  },
  {
    id: 'extra_sweet',
    name: 'Extra Sweet',
    rarity: 'Common',
    archetype: 'Score',
    description: 'Coats every candy match in caramelized sugar crystals for higher base points.',
    effectSummary: '+25% match score multiplier per stack',
    synergyTags: ['Score', 'Burst'],
    iconKey: 'sparkles',
    stackable: true,
  },
  {
    id: 'sugar_rush',
    name: 'Sugar Rush',
    rarity: 'Common',
    archetype: 'Defense',
    description: 'Grants an emergency reserve move every 3 rounds cleared.',
    effectSummary: '+1 bonus move every 3 rounds',
    synergyTags: ['Moves', 'Tempo'],
    iconKey: 'zap',
    stackable: true,
  },
  {
    id: 'ruby_polish',
    name: 'Ruby Polish',
    rarity: 'Common',
    archetype: 'Objective',
    description: 'Red candies count for extra progress toward color objectives.',
    effectSummary: '+1 bonus objective credit per 4 Red candies',
    synergyTags: ['Color', 'Objective'],
    iconKey: 'flame',
    stackable: true,
  },
  {
    id: 'sapphire_lens',
    name: 'Sapphire Lens',
    rarity: 'Common',
    archetype: 'Objective',
    description: 'Blue candies shimmer brightly, accelerating Blue objective completion.',
    effectSummary: '+1 bonus objective credit per 4 Blue candies',
    synergyTags: ['Color', 'Objective'],
    iconKey: 'droplet',
    stackable: true,
  },
  {
    id: 'emerald_bloom',
    name: 'Emerald Bloom',
    rarity: 'Common',
    archetype: 'Objective',
    description: 'Green candy matches sprout bonus points and extra objective ticks.',
    effectSummary: '+35% Green candy score & faster Green count',
    synergyTags: ['Color', 'Score'],
    iconKey: 'leaf',
    stackable: true,
  },
  {
    id: 'citrus_spark',
    name: 'Citrus Spark',
    rarity: 'Common',
    archetype: 'Score',
    description: 'Yellow and Orange matches crackle with static for bonus points.',
    effectSummary: '+120 flat bonus points on Yellow/Orange matches',
    synergyTags: ['Color', 'Score'],
    iconKey: 'sun',
    stackable: true,
  },
  {
    id: 'amethyst_echo',
    name: 'Amethyst Echo',
    rarity: 'Common',
    archetype: 'Cascade',
    description: 'Purple matches increase XP gained from each round.',
    effectSummary: '+15% XP earned from Purple combos',
    synergyTags: ['Color', 'XP'],
    iconKey: 'gem',
    stackable: true,
  },
  {
    id: 'star_collector',
    name: 'Starlight Pouch',
    rarity: 'Common',
    archetype: 'Objective',
    description: 'Increases Star candy spawn rate and doubles Star collection credit occasionally.',
    effectSummary: '+6% Star spawn rate & +30% Star score',
    synergyTags: ['Star', 'Objective'],
    iconKey: 'star',
    stackable: true,
  },
  {
    id: 'heavy_mallet',
    name: 'Sugar Mallet',
    rarity: 'Common',
    archetype: 'Objective',
    description: 'Adjacent matches hit Frost and Stone obstacles with reinforced impact.',
    effectSummary: '25% chance to deal double obstacle damage',
    synergyTags: ['Obstacle', 'Defense'],
    iconKey: 'hammer',
    stackable: true,
  },
  {
    id: 'glazed_armor',
    name: 'Glazed Plating',
    rarity: 'Common',
    archetype: 'Defense',
    description: 'Protects your board in multiplayer by deflecting incoming obstacle attacks.',
    effectSummary: '30% chance to block multiplayer disruption',
    synergyTags: ['Defense', 'MP'],
    iconKey: 'shield',
    stackable: true,
  },
  {
    id: 'rapid_refill',
    name: 'Tactical Reserve',
    rarity: 'Common',
    archetype: 'Defense',
    description: 'Start every new round with extra move padding.',
    effectSummary: '+1 starting move every round',
    synergyTags: ['Moves', 'Tempo'],
    iconKey: 'clock',
    stackable: true,
  },
  {
    id: 'mint_precision',
    name: 'Mint Precision',
    rarity: 'Common',
    archetype: 'Special',
    description: '4-match striped candies score extra points on detonation.',
    effectSummary: '+350 bonus points per Striped blast',
    synergyTags: ['Special', 'Score'],
    iconKey: 'crosshair',
    stackable: true,
  },
  {
    id: 'caramel_wrap',
    name: 'Caramel Foil',
    rarity: 'Common',
    archetype: 'Special',
    description: 'Wrapped candy explosions reach slightly wider shockwave value.',
    effectSummary: '+450 bonus points per Wrapped blast',
    synergyTags: ['Special', 'Burst'],
    iconKey: 'package',
    stackable: true,
  },
  {
    id: 'coin_mint',
    name: 'Quartermaster Mint',
    rarity: 'Common',
    archetype: 'Score',
    description: 'Every cleared round yields extra treasury Coins for cosmetics.',
    effectSummary: '+20% Coins from round rewards',
    synergyTags: ['Economy', 'XP'],
    iconKey: 'coins',
    stackable: true,
  },
  {
    id: 'scholar_ration',
    name: 'Field Manual',
    rarity: 'Common',
    archetype: 'Defense',
    description: 'Boosts experience earned from every round and combo.',
    effectSummary: '+20% XP gain per stack',
    synergyTags: ['XP', 'Tempo'],
    iconKey: 'book',
    stackable: true,
  },
  {
    id: 'lucky_clover',
    name: 'Lucky Confection',
    rarity: 'Common',
    archetype: 'Cascade',
    description: 'Randomly upgrades one newly dropped candy into a Star piece each round.',
    effectSummary: 'Spawns 1 bonus Star candy per round',
    synergyTags: ['Star', 'Random'],
    iconKey: 'clover',
    stackable: true,
  },
  {
    id: 'opening_salvo',
    name: 'Opening Salvo',
    rarity: 'Common',
    archetype: 'Special',
    description: 'Begins every round by placing a Striped candy at a random tile.',
    effectSummary: '1 Striped candy spawned at round start',
    synergyTags: ['Special', 'Tempo'],
    iconKey: 'rocket',
    stackable: true,
  },

  // ================= UNCOMMON (14) =================
  {
    id: 'rainbow_chain',
    name: 'Rainbow Chain',
    rarity: 'Uncommon',
    archetype: 'Cascade',
    description: 'Matching one color shifts an adjacent candy to match it, sparking bonus cascades.',
    effectSummary: '28% chance per move to harmonize an adjacent candy',
    synergyTags: ['Magnet', 'Cascade'],
    iconKey: 'rainbow',
    stackable: true,
  },
  {
    id: 'double_trouble',
    name: 'Double Trouble',
    rarity: 'Uncommon',
    archetype: 'Special',
    description: 'Matched candies have a chance to detonate an extra 3x3 mini-blast.',
    effectSummary: '16% chance on match for a bonus mini-explosion',
    synergyTags: ['Burst', 'Special'],
    iconKey: 'bomb',
    stackable: true,
  },
  {
    id: 'cascade_amp',
    name: 'Momentum Coils',
    rarity: 'Uncommon',
    archetype: 'Cascade',
    description: 'Each consecutive cascade step grants rapidly escalating score.',
    effectSummary: '+35% extra score per cascade depth',
    synergyTags: ['Cascade', 'Score'],
    iconKey: 'trending-up',
    stackable: true,
  },
  {
    id: 'frost_breaker',
    name: 'Thermite Glaze',
    rarity: 'Uncommon',
    archetype: 'Objective',
    description: 'At the start of every 2 moves, melts 1 random Frost or Stone obstacle.',
    effectSummary: 'Auto-cracks 1 obstacle every 2 moves',
    synergyTags: ['Obstacle', 'Burst'],
    iconKey: 'flame',
    stackable: true,
  },
  {
    id: 'color_harmonizer',
    name: 'Chromatic Lens',
    rarity: 'Uncommon',
    archetype: 'Objective',
    description: 'Color-based objectives gain extra progress whenever any 4+ match occurs.',
    effectSummary: '+2 objective progress on 4+ matches',
    synergyTags: ['Objective', 'Special'],
    iconKey: 'aperture',
    stackable: true,
  },
  {
    id: 'prism_catalyst',
    name: 'Prism Catalyst',
    rarity: 'Uncommon',
    archetype: 'Special',
    description: 'Creates a random Striped candy whenever you achieve a 3x cascade.',
    effectSummary: 'Spawns Striped candy at 3x cascade',
    synergyTags: ['Special', 'Cascade'],
    iconKey: 'wand',
    stackable: true,
  },
  {
    id: 'shockwave_boots',
    name: 'Shockwave Boots',
    rarity: 'Uncommon',
    archetype: 'Defense',
    description: 'Unused moves at the end of a round convert into huge bonus XP and score.',
    effectSummary: '+400 pts & +8 XP per leftover move',
    synergyTags: ['Moves', 'XP'],
    iconKey: 'award',
    stackable: true,
  },
  {
    id: 'twin_stars',
    name: 'Binary Stars',
    rarity: 'Uncommon',
    archetype: 'Objective',
    description: 'Matching Star candies triggers a horizontal ripple clearing 2 extra tiles.',
    effectSummary: 'Star matches pop 2 bonus neighbors',
    synergyTags: ['Star', 'Burst'],
    iconKey: 'stars',
    stackable: true,
  },
  {
    id: 'bunker_buster',
    name: 'Siege Mortar',
    rarity: 'Uncommon',
    archetype: 'Objective',
    description: 'Deals heavy splash damage to Boss Cores on every special candy detonation.',
    effectSummary: '+1 Boss Core hit on every special blast',
    synergyTags: ['Obstacle', 'Special'],
    iconKey: 'target',
    stackable: true,
  },
  {
    id: 'adrenaline_shot',
    name: 'Adrenaline Dose',
    rarity: 'Uncommon',
    archetype: 'Defense',
    description: 'When you drop below 4 moves remaining, immediately gain +2 moves (once per round).',
    effectSummary: 'Emergency +2 moves below 4 moves left',
    synergyTags: ['Moves', 'Defense'],
    iconKey: 'heart',
    stackable: true,
  },
  {
    id: 'overcharge_core',
    name: 'Overcharge Core',
    rarity: 'Uncommon',
    archetype: 'Special',
    description: 'Wrapped candies spawn with an adjacent Striped candy partner.',
    effectSummary: '35% chance Wrapped spawns a Striped ally',
    synergyTags: ['Special', 'Burst'],
    iconKey: 'cpu',
    stackable: true,
  },
  {
    id: 'sabotage_payload',
    name: 'Disruptor Mortar',
    rarity: 'Uncommon',
    archetype: 'Score',
    description: 'In multiplayer, combos of 3+ send extra frost obstacles to your rival.',
    effectSummary: '+1 rival obstacle on 3x+ combos (MP)',
    synergyTags: ['MP', 'Burst'],
    iconKey: 'swords',
    stackable: true,
  },
  {
    id: 'coop_beacon',
    name: 'Allied Supply Drop',
    rarity: 'Uncommon',
    archetype: 'Defense',
    description: 'Boosts shared team score in Co-op and adds +15% score in Solo.',
    effectSummary: '+25% Co-op synergy & +15% Solo score',
    synergyTags: ['MP', 'Score'],
    iconKey: 'users',
    stackable: true,
  },
  {
    id: 'sugar_alchemist',
    name: 'Sugar Alchemist',
    rarity: 'Uncommon',
    archetype: 'Cascade',
    description: 'Every 5th cascade converts the lowest-count candy into a Special piece.',
    effectSummary: 'Free Special piece every 5 cascades',
    synergyTags: ['Special', 'Cascade'],
    iconKey: 'flask',
    stackable: true,
  },

  // ================= RARE (11) =================
  {
    id: 'candy_storm',
    name: 'Candy Storm',
    rarity: 'Rare',
    archetype: 'Cascade',
    description: 'After a combo of 3 or more, rains down sugar bolts destroying 5 random tiles.',
    effectSummary: 'Destroys 5 random candies on 3x+ combo',
    synergyTags: ['Burst', 'Cascade'],
    iconKey: 'cloud-lightning',
    stackable: true,
  },
  {
    id: 'chain_reaction',
    name: 'Chain Reaction',
    rarity: 'Rare',
    archetype: 'Cascade',
    description: 'Exponentially amplifies points and obstacle damage on successive cascades.',
    effectSummary: '+60% cumulative damage/score per cascade',
    synergyTags: ['Cascade', 'Score'],
    iconKey: 'activity',
    stackable: true,
  },
  {
    id: 'royal_mint_bomb',
    name: 'Prismatic Forge',
    rarity: 'Rare',
    archetype: 'Special',
    description: 'Every 4th special candy created also spawns a Color Bomb on the board.',
    effectSummary: 'Bonus Color Bomb every 4 specials forged',
    synergyTags: ['Special', 'Color'],
    iconKey: 'crown',
    stackable: true,
  },
  {
    id: 'gold_standard',
    name: 'Bullion Multiplier',
    rarity: 'Rare',
    archetype: 'Score',
    description: 'Multiplies all score earned during Elite and Boss encounters.',
    effectSummary: '2x score on Elite & Boss rounds (+35% normal)',
    synergyTags: ['Score', 'Boss'],
    iconKey: 'medal',
    stackable: true,
  },
  {
    id: 'tactical_airstrike',
    name: 'Precision Airstrike',
    rarity: 'Rare',
    archetype: 'Objective',
    description: 'Clears an entire row of obstacles and candies whenever a Color Bomb activates.',
    effectSummary: 'Color Bombs also blast a full row',
    synergyTags: ['Special', 'Obstacle'],
    iconKey: 'crosshair',
    stackable: true,
  },
  {
    id: 'golden_compass',
    name: 'Expedition Compass',
    rarity: 'Rare',
    archetype: 'Objective',
    description: 'Reduces all round objective targets by 15% upon entering each new round.',
    effectSummary: '-15% round objective requirements',
    synergyTags: ['Objective', 'Tempo'],
    iconKey: 'compass',
    stackable: true,
  },
  {
    id: 'resonance_array',
    name: 'Resonance Array',
    rarity: 'Rare',
    archetype: 'Special',
    description: 'Detonating a Striped candy has a 30% chance to trigger a perpendicular Striped blast.',
    effectSummary: '30% cross-blast chance on Striped candies',
    synergyTags: ['Special', 'Burst'],
    iconKey: 'grid',
    stackable: true,
  },
  {
    id: 'veteran_resolve',
    name: 'Veteran Resolve',
    rarity: 'Rare',
    archetype: 'Defense',
    description: 'Grants +2 extra moves whenever you level up during a run.',
    effectSummary: '+2 bonus moves on every level-up',
    synergyTags: ['Moves', 'XP'],
    iconKey: 'shield',
    stackable: true,
  },
  {
    id: 'prism_magnet',
    name: 'Polarized Sugar',
    rarity: 'Rare',
    archetype: 'Cascade',
    description: 'Increases the chance of matching candies clustering together at the top of columns.',
    effectSummary: '+35% match-friendly candy drop bias',
    synergyTags: ['Magnet', 'Cascade'],
    iconKey: 'magnet',
    stackable: true,
  },
  {
    id: 'starburst_barrage',
    name: 'Starburst Barrage',
    rarity: 'Rare',
    archetype: 'Objective',
    description: 'Every Star candy collected launches a bolt that clears a random objective candy.',
    effectSummary: 'Stars pop 1 extra objective-matching candy',
    synergyTags: ['Star', 'Objective'],
    iconKey: 'star',
    stackable: true,
  },
  {
    id: 'vanguard_surge',
    name: 'Vanguard Surge',
    rarity: 'Rare',
    archetype: 'Score',
    description: 'First 3 moves of every round deal double score and double obstacle damage.',
    effectSummary: '2x score & obstacle damage on first 3 moves',
    synergyTags: ['Tempo', 'Score'],
    iconKey: 'zap',
    stackable: true,
  },

  // ================= EPIC (7) =================
  {
    id: 'time_distortion',
    name: 'Time Distortion',
    rarity: 'Epic',
    archetype: 'Defense',
    description: 'Bends the move clock: 22% chance after any 2x+ cascade to refund the move spent.',
    effectSummary: '22% move refund on cascading turns',
    synergyTags: ['Moves', 'Cascade'],
    iconKey: 'hourglass',
    stackable: true,
  },
  {
    id: 'sweet_apocalypse',
    name: 'Sweet Apocalypse',
    rarity: 'Epic',
    archetype: 'Special',
    description: 'At the start of every round, transforms a 2x2 sector of the board into Special candies.',
    effectSummary: '4 Special candies forged at round start',
    synergyTags: ['Special', 'Burst'],
    iconKey: 'flame',
    stackable: true,
  },
  {
    id: 'grand_conductor',
    name: 'Grand Conductor',
    rarity: 'Epic',
    archetype: 'Cascade',
    description: 'Every Color Bomb activation also converts 3 random candies into Striped pieces.',
    effectSummary: 'Color Bombs spawn 3 Striped candies',
    synergyTags: ['Special', 'Cascade'],
    iconKey: 'sparkles',
    stackable: true,
  },
  {
    id: 'artillery_command',
    name: 'Orbital Sugar Strike',
    rarity: 'Epic',
    archetype: 'Objective',
    description: 'Every 4 moves, fires a precision beam destroying all obstacles in a random row.',
    effectSummary: 'Clears a full obstacle row every 4 moves',
    synergyTags: ['Obstacle', 'Boss'],
    iconKey: 'crosshair',
    stackable: true,
  },
  {
    id: 'royal_decree',
    name: 'Royal Decree',
    rarity: 'Epic',
    archetype: 'Score',
    description: 'All Score-boosting and Objective-boosting power-ups gain +50% amplified output.',
    effectSummary: '+50% output to Score & Objective effects',
    synergyTags: ['Score', 'Amplify'],
    iconKey: 'crown',
    stackable: true,
  },
  {
    id: 'echo_chamber',
    name: 'Echo Chamber',
    rarity: 'Epic',
    archetype: 'Special',
    description: 'Special candy explosions echo once, triggering a secondary shockwave on adjacent tiles.',
    effectSummary: 'Special blasts echo for +4 tiles cleared',
    synergyTags: ['Special', 'Burst'],
    iconKey: 'radio',
    stackable: true,
  },
  {
    id: 'phoenix_glaze',
    name: 'Phoenix Glaze',
    rarity: 'Epic',
    archetype: 'Defense',
    description: 'If you run out of moves before finishing a round, revives you with +5 moves (1 charge/run).',
    effectSummary: '1x per run: Cheat defeat with +5 moves',
    synergyTags: ['Defense', 'Moves'],
    iconKey: 'heart',
    stackable: false,
    consumableCharges: 1,
  },

  // ================= LEGENDARY (6) =================
  {
    id: 'infinity_candy',
    name: 'Infinity Candy',
    rarity: 'Legendary',
    archetype: 'Cascade',
    description: 'Matching 4+ or detonating a Color Bomb can ignite a board-wide prismatic chain reaction across colors.',
    effectSummary: '40% chance on 4+ match to detonate an entire color',
    synergyTags: ['Color', 'Cascade', 'Burst'],
    iconKey: 'infinity',
    stackable: true,
  },
  {
    id: 'god_of_sugar',
    name: 'God of Sugar',
    rarity: 'Legendary',
    archetype: 'Score',
    description: 'Ascendant confection blessing: doubles the effectiveness of ALL your existing power-ups.',
    effectSummary: '2x effectiveness to all owned power-ups',
    synergyTags: ['Amplify', 'Score', 'Special'],
    iconKey: 'sun',
    stackable: true,
  },
  {
    id: 'reality_breaker',
    name: 'Reality Breaker',
    rarity: 'Legendary',
    archetype: 'Objective',
    description: 'Unlocks an active Tactical Reshuffle button (1x/round) that rebuilds the board into guaranteed mega-combo clusters.',
    effectSummary: 'Active: Reshuffle board into mega-combo setup',
    synergyTags: ['Magnet', 'Special', 'Objective'],
    iconKey: 'shuffle',
    stackable: false,
  },
  {
    id: 'eternal_cascade',
    name: 'Eternal Cascade',
    rarity: 'Legendary',
    archetype: 'Cascade',
    description: 'Keeps cascade momentum alive by magnetizing matching colors whenever cascades reach 2x or higher.',
    effectSummary: 'Guarantees follow-up cascade magnetism on 2x+ chains',
    synergyTags: ['Cascade', 'Magnet'],
    iconKey: 'repeat',
    stackable: true,
  },
  {
    id: 'sovereign_arsenal',
    name: 'Sovereign Arsenal',
    rarity: 'Legendary',
    archetype: 'Special',
    description: 'Every 3rd move places a free Color Bomb or Wrapped Candy directly onto the battlefield.',
    effectSummary: 'Spawns a Color Bomb or Wrapped every 3 moves',
    synergyTags: ['Special', 'Burst'],
    iconKey: 'crown',
    stackable: true,
  },
  {
    id: 'chrono_citadel',
    name: 'Chrono Citadel',
    rarity: 'Legendary',
    archetype: 'Defense',
    description: 'Grants +4 moves every round, +50% XP gain, and makes every Boss Core vulnerable to splash damage.',
    effectSummary: '+4 moves/round · +50% XP · Boss armor pierce',
    synergyTags: ['Moves', 'Boss', 'Defense'],
    iconKey: 'shield',
    stackable: true,
  },

];

POWER_UPS.push(
  { id: 'ruby_probability_array', name: 'Ruby Signal Card', rarity: 'Rare', archetype: 'Objective', description: 'Reweights the crystal feed toward Ruby crystals. The effect stacks with duplicate cards.', effectSummary: '+35% Ruby spawn weight per stack', synergyTags: ['Signal', 'Ruby', 'Probability'], iconKey: 'gem', stackable: true },
  { id: 'sapphire_probability_array', name: 'Sapphire Signal Card', rarity: 'Rare', archetype: 'Objective', description: 'Reweights the crystal feed toward Sapphire crystals. The effect stacks with duplicate cards.', effectSummary: '+35% Sapphire spawn weight per stack', synergyTags: ['Signal', 'Sapphire', 'Probability'], iconKey: 'droplet', stackable: true },
  { id: 'emerald_probability_array', name: 'Emerald Signal Card', rarity: 'Rare', archetype: 'Objective', description: 'Reweights the crystal feed toward Emerald crystals. The effect stacks with duplicate cards.', effectSummary: '+35% Emerald spawn weight per stack', synergyTags: ['Signal', 'Emerald', 'Probability'], iconKey: 'leaf', stackable: true },
  { id: 'amber_probability_array', name: 'Amber Signal Card', rarity: 'Rare', archetype: 'Objective', description: 'Reweights the crystal feed toward Amber crystals. The effect stacks with duplicate cards.', effectSummary: '+35% Amber spawn weight per stack', synergyTags: ['Signal', 'Amber', 'Probability'], iconKey: 'sun', stackable: true },
  { id: 'amethyst_probability_array', name: 'Amethyst Signal Card', rarity: 'Rare', archetype: 'Objective', description: 'Reweights the crystal feed toward Amethyst crystals. The effect stacks with duplicate cards.', effectSummary: '+35% Amethyst spawn weight per stack', synergyTags: ['Signal', 'Amethyst', 'Probability'], iconKey: 'gem', stackable: true },
  { id: 'tangerine_probability_array', name: 'Tangerine Signal Card', rarity: 'Rare', archetype: 'Objective', description: 'Reweights the crystal feed toward Tangerine crystals. The effect stacks with duplicate cards.', effectSummary: '+35% Tangerine spawn weight per stack', synergyTags: ['Signal', 'Tangerine', 'Probability'], iconKey: 'citrus', stackable: true },
  { id: 'starfield_predictor', name: 'Starfield Predictor', rarity: 'Epic', archetype: 'Objective', description: 'A probabilistic navigation card that increases the frequency of rare Star crystals.', effectSummary: '+5% Star spawn chance per stack', synergyTags: ['Signal', 'Star', 'Probability'], iconKey: 'star', stackable: true },
  { id: 'special_fabricator', name: 'Special Fabricator', rarity: 'Epic', archetype: 'Special', description: 'A micro-forge occasionally upgrades a fresh crystal into a special unit during refills.', effectSummary: '+4% special crystal chance per stack, capped at 20%', synergyTags: ['Signal', 'Special', 'Probability'], iconKey: 'zap', stackable: true }
);

export const SYNERGIES: SynergyDef[] = [
  {
    id: 'syn_rainbow_magnet',
    name: 'Chromatic Magnetism',
    requiredIds: ['rainbow_chain', 'candy_magnet'],
    description: 'Rainbow Chain + Candy Magnet creates automatic color-based chain reactions.',
    bonusText: '+45% automatic cascade probability',
  },
  {
    id: 'syn_sweet_storm',
    name: 'Gilded Tempest',
    requiredIds: ['extra_sweet', 'candy_storm'],
    description: 'Extra Sweet + Candy Storm multiplies score rewards from storm strikes.',
    bonusText: '2.2x Candy Storm bolt score',
  },
  {
    id: 'syn_infinity_eternal',
    name: 'Singularity Cascade',
    requiredIds: ['infinity_candy', 'eternal_cascade'],
    description: 'Infinity Candy + Eternal Cascade creates relentless board-wide chain explosions.',
    bonusText: 'Infinity triggers spawn 2 extra Striped blasts',
  },
  {
    id: 'syn_apocalypse_echo',
    name: 'Shockwave Armageddon',
    requiredIds: ['sweet_apocalypse', 'echo_chamber'],
    description: 'Sweet Apocalypse + Echo Chamber amplifies opening specials with double shockwaves.',
    bonusText: '+2 bonus Special blasts per round',
  },
  {
    id: 'syn_time_chain',
    name: 'Temporal Loop',
    requiredIds: ['time_distortion', 'chain_reaction'],
    description: 'Time Distortion + Chain Reaction increases move refund odds during long cascades.',
    bonusText: '+18% extra move refund chance on 3x+ combos',
  },
  {
    id: 'syn_god_arsenal',
    name: 'Divine Ordnance',
    requiredIds: ['god_of_sugar', 'sovereign_arsenal'],
    description: 'God of Sugar + Sovereign Arsenal upgrades Arsenal spawns into guaranteed Color Bombs.',
    bonusText: 'Arsenal spawns are 100% Color Bombs',
  },
  {
    id: 'syn_double_resonance',
    name: 'Chain Detonation',
    requiredIds: ['double_trouble', 'resonance_array'],
    description: 'Double Trouble + Resonance Array chains explosions into cross-board line clears.',
    bonusText: '+500 pts & +1 obstacle hit on chain blasts',
  },
  {
    id: 'syn_compass_starburst',
    name: 'Expedition Starfall',
    requiredIds: ['golden_compass', 'starburst_barrage'],
    description: 'Expedition Compass + Starburst Barrage hyper-accelerates all round objectives.',
    bonusText: 'Stars grant double objective progress',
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

export function getPowerUpById(id: string): PowerUpDef | undefined {
  return POWER_UPS.find((p) => p.id === id);
}

export function getActiveSynergies(owned: OwnedPowerUp[]): SynergyDef[] {
  const ownedIds = new Set(owned.map((o) => o.defId));
  return SYNERGIES.filter(
    (syn) => ownedIds.has(syn.requiredIds[0]) && ownedIds.has(syn.requiredIds[1])
  );
}

export function getStackCount(owned: OwnedPowerUp[], id: string): number {
  return owned.find((p) => p.defId === id)?.stacks ?? 0;
}

export function getGodMultiplier(owned: OwnedPowerUp[]): number {
  const godStacks = getStackCount(owned, 'god_of_sugar');
  return godStacks > 0 ? Math.pow(2, godStacks) : 1;
}

/**
 * Rolls a single rarity using exact independent probabilities:
 * Common 55%, Uncommon 25%, Rare 12%, Epic 5%, Legendary 3%
 */
export function rollRarity(rng: () => number = Math.random): Rarity {
  const roll = rng();
  let cumulative = 0;
  for (const entry of RARITY_PROBABILITIES) {
    cumulative += entry.weight;
    if (roll < cumulative) {
      return entry.rarity;
    }
  }
  return 'Common';
}

/**
 * Generates exactly 3 distinct power-up choices for level-up.
 * Each slot rolls its rarity independently (retaining 3% Legendary probability per slot).
 */
export function rollThreePowerUps(
  owned: OwnedPowerUp[],
  rng: () => number = Math.random
): PowerUpDef[] {
  const chosen: PowerUpDef[] = [];
  const chosenIds = new Set<string>();
  const nonStackableOwned = new Set(
    owned
      .filter((o) => {
        const def = getPowerUpById(o.defId);
        return def && !def.stackable;
      })
      .map((o) => o.defId)
  );

  for (let slot = 0; slot < 3; slot++) {
    let picked: PowerUpDef | undefined;
    for (let attempt = 0; attempt < 15; attempt++) {
      const rarity = rollRarity(rng);
      const pool = POWER_UPS.filter(
        (p) => p.rarity === rarity && !chosenIds.has(p.id) && !nonStackableOwned.has(p.id)
      );
      if (pool.length > 0) {
        picked = pool[Math.floor(rng() * pool.length)];
        break;
      }
    }
    if (!picked) {
      const fallbackPool = POWER_UPS.filter(
        (p) => !chosenIds.has(p.id) && !nonStackableOwned.has(p.id)
      );
      picked = fallbackPool[Math.floor(rng() * fallbackPool.length)] || POWER_UPS[slot];
    }
    chosenIds.add(picked.id);
    chosen.push(picked);
  }

  return chosen;
}
