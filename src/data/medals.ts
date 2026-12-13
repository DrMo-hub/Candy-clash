import { CandySkinId, LeaderboardEntry, MedalDef, MissionDef, RankDef } from '../types/game';

export const AVATAR_PRESETS = [
  {
    id: 'commander_gold',
    name: 'Admiral Aurelia',
    title: 'Fleet Marshal',
    image: '/src/assets/images/avatar_commander_gold_1797200522980.jpg',
    accent: '#F59E0B',
    unlockCost: 0,
  },
  {
    id: 'vanguard_crimson',
    name: 'Captain Valeria',
    title: 'Vanguard Blade',
    image: '/src/assets/images/avatar_vanguard_crimson_1797200523277.jpg',
    accent: '#F43F5E',
    unlockCost: 0,
  },
  {
    id: 'strategist_emerald',
    name: 'Major Lyra',
    title: 'Royal Tactician',
    image: '/src/assets/images/avatar_strategist_emerald_1797200523541.jpg',
    accent: '#10B981',
    unlockCost: 350,
  },
  {
    id: 'marshal_obsidian',
    name: 'Grand Marshal Thorne',
    title: 'Sovereign Guard',
    image: '/src/assets/images/avatar_marshal_obsidian_1797200523649.jpg',
    accent: '#A855F7',
    unlockCost: 900,
  },
];

export const CANDY_SKINS: {
  id: CandySkinId;
  name: string;
  description: string;
  cost: number;
  previewGradient: string;
}[] = [
  {
    id: 'royal_jewels',
    name: 'Royal Jewels',
    description: 'Faceted translucent confections with high-gloss specular reflections.',
    cost: 0,
    previewGradient: 'from-rose-500 via-amber-400 to-sky-500',
  },
  {
    id: 'tactical_enamel',
    name: 'Tactical Enamel',
    description: 'Crisp metallic-rimmed dress uniform enamel badges with bold silhouettes.',
    cost: 400,
    previewGradient: 'from-slate-600 via-amber-500 to-emerald-500',
  },
  {
    id: 'crystal_prism',
    name: 'Crystal Prism',
    description: 'Refractive diamond-cut aurora candy gems with prismatic highlights.',
    cost: 750,
    previewGradient: 'from-cyan-400 via-indigo-500 to-fuchsia-500',
  },
  {
    id: 'gilded_confection',
    name: 'Gilded Confection',
    description: 'Ceremonial 24k gold-trimmed imperial candies for high-ranking officers.',
    cost: 1200,
    previewGradient: 'from-amber-300 via-yellow-500 to-amber-700',
  },
];

export const MILITARY_RANKS: RankDef[] = [
  { id: 'private', name: 'Private', minRating: 0, chevrons: 1, stars: 0, color: '#94A3B8' },
  { id: 'corporal', name: 'Corporal', minRating: 900, chevrons: 2, stars: 0, color: '#CBD5E1' },
  { id: 'sergeant', name: 'Sergeant', minRating: 1050, chevrons: 3, stars: 0, color: '#38BDF8' },
  { id: 'lieutenant', name: 'Lieutenant', minRating: 1200, chevrons: 0, stars: 1, color: '#10B981' },
  { id: 'captain', name: 'Captain', minRating: 1400, chevrons: 0, stars: 2, color: '#3B82F6' },
  { id: 'major', name: 'Major', minRating: 1650, chevrons: 0, stars: 3, color: '#A855F7' },
  { id: 'colonel', name: 'Colonel', minRating: 1900, chevrons: 0, stars: 4, color: '#F43F5E' },
  { id: 'general', name: 'General', minRating: 2200, chevrons: 0, stars: 4, color: '#F59E0B' },
  { id: 'grand_marshal', name: 'Grand Marshal', minRating: 2500, chevrons: 0, stars: 5, color: '#FBBF24' },
];

export function getRankForRating(rating: number): RankDef {
  let current = MILITARY_RANKS[0];
  for (const r of MILITARY_RANKS) {
    if (rating >= r.minRating) current = r;
  }
  return current;
}

export const MEDALS: MedalDef[] = [
  {
    id: 'bronze_star',
    name: 'Bronze Star',
    tier: 'Bronze',
    category: 'Campaign',
    description: 'Awarded for meritorious tactical command in early candy skirmishes.',
    requirementText: 'Complete 10 rounds',
    ribbonColors: ['#B45309', '#FDE68A', '#78350F'],
    shape: 'star',
    metalColor: '#CD7F32',
    enamelColor: '#92400E',
    coinReward: 100,
  },
  {
    id: 'silver_star',
    name: 'Silver Star',
    tier: 'Silver',
    category: 'Campaign',
    description: 'Recognizes sustained precision and gallantry across fifty battlefields.',
    requirementText: 'Complete 50 rounds',
    ribbonColors: ['#1D4ED8', '#F8FAFC', '#DC2626'],
    shape: 'star',
    metalColor: '#E2E8F0',
    enamelColor: '#1E3A8A',
    coinReward: 250,
  },
  {
    id: 'gold_star',
    name: 'Gold Star',
    tier: 'Gold',
    category: 'Campaign',
    description: 'Distinguished campaign command through one hundred rounds of conflict.',
    requirementText: 'Complete 100 rounds',
    ribbonColors: ['#D97706', '#FEF08A', '#991B1B'],
    shape: 'star',
    metalColor: '#FBBF24',
    enamelColor: '#B45309',
    coinReward: 500,
  },
  {
    id: 'distinguished_service',
    name: 'Distinguished Service',
    tier: 'Gold',
    category: 'Multiplayer',
    description: 'Conferred upon duelists who outmaneuver twenty-five rivals in live play.',
    requirementText: 'Win 25 multiplayer matches',
    ribbonColors: ['#1E3A8A', '#FBBF24', '#1E3A8A'],
    shape: 'cross',
    metalColor: '#F59E0B',
    enamelColor: '#1D4ED8',
    coinReward: 600,
  },
  {
    id: 'medal_of_valor',
    name: 'Medal of Valor',
    tier: 'Platinum',
    category: 'Mastery',
    description: 'The apex of flawless discipline: a complete campaign without a single defeat.',
    requirementText: 'Complete a run without losing a round',
    ribbonColors: ['#0284C7', '#F8FAFC', '#0284C7'],
    shape: 'wreath',
    metalColor: '#F8FAFC',
    enamelColor: '#0EA5E9',
    coinReward: 750,
  },
  {
    id: 'purple_heart',
    name: 'Purple Heart',
    tier: 'Platinum',
    category: 'Mastery',
    description: 'For commanders who endure the harshest Commander or Marshal difficulty campaigns.',
    requirementText: 'Survive an extremely difficult run (Commander/Marshal)',
    ribbonColors: ['#6B21A8', '#F8FAFC', '#6B21A8'],
    shape: 'heart',
    metalColor: '#FBBF24',
    enamelColor: '#7E22CE',
    coinReward: 650,
  },
  {
    id: 'legion_of_honor',
    name: 'Legion of Honor',
    tier: 'Marshal',
    category: 'Campaign',
    description: 'Ceremonial grand cordon reserved for legendary veterans of a hundred victories.',
    requirementText: 'Complete 100 successful runs',
    ribbonColors: ['#DC2626', '#FBBF24', '#DC2626'],
    shape: 'wreath',
    metalColor: '#FDE047',
    enamelColor: '#B91C1C',
    coinReward: 1500,
  },
  {
    id: 'grand_marshal_medal',
    name: 'Grand Marshal Crest',
    tier: 'Marshal',
    category: 'Multiplayer',
    description: 'The supreme five-star crest of the global ranked ladder.',
    requirementText: 'Reach Grand Marshal rank (2500+ Rating)',
    ribbonColors: ['#0F172A', '#FBBF24', '#991B1B'],
    shape: 'crown',
    metalColor: '#FACC15',
    enamelColor: '#0F172A',
    coinReward: 2000,
  },
  {
    id: 'first_blood',
    name: 'Vanguard Ribbon',
    tier: 'Bronze',
    category: 'Campaign',
    description: 'Awarded upon clearing your very first Candy Clash round.',
    requirementText: 'Complete 1 round',
    ribbonColors: ['#059669', '#F8FAFC', '#059669'],
    shape: 'shield',
    metalColor: '#CD7F32',
    enamelColor: '#047857',
    coinReward: 50,
  },
  {
    id: 'boss_slayer',
    name: 'Citadel Breaker',
    tier: 'Silver',
    category: 'Campaign',
    description: 'Cracked the armored core of 3 Boss Encounters.',
    requirementText: 'Defeat 3 Boss Boards',
    ribbonColors: ['#7C2D12', '#F59E0B', '#1E293B'],
    shape: 'shield',
    metalColor: '#CBD5E1',
    enamelColor: '#991B1B',
    coinReward: 200,
  },
  {
    id: 'cascade_virtuoso',
    name: 'Cascade Virtuoso',
    tier: 'Gold',
    category: 'Mastery',
    description: 'Orchestrated an overwhelming 6x cascade chain reaction in a single swap.',
    requirementText: 'Reach a 6x combo cascade',
    ribbonColors: ['#0EA5E9', '#FDE047', '#6366F1'],
    shape: 'cross',
    metalColor: '#FBBF24',
    enamelColor: '#4338CA',
    coinReward: 350,
  },
  {
    id: 'allied_oak',
    name: 'Allied Oak Leaf',
    tier: 'Silver',
    category: 'Multiplayer',
    description: 'Achieved 5 victories alongside a partner in Cooperative Mode.',
    requirementText: 'Win 5 Cooperative matches',
    ribbonColors: ['#047857', '#A7F3D0', '#065F46'],
    shape: 'wreath',
    metalColor: '#E2E8F0',
    enamelColor: '#059669',
    coinReward: 300,
  },
  {
    id: 'streak_sapphire',
    name: 'Iron Streak Cross',
    tier: 'Gold',
    category: 'Multiplayer',
    description: 'Maintained an unbroken 5-match ranked winning streak.',
    requirementText: 'Reach a 5-win multiplayer streak',
    ribbonColors: ['#1E40AF', '#F8FAFC', '#F59E0B'],
    shape: 'cross',
    metalColor: '#FBBF24',
    enamelColor: '#1E40AF',
    coinReward: 400,
  },
  {
    id: 'legendary_collector',
    name: 'Relic Bearer',
    tier: 'Gold',
    category: 'Mastery',
    description: 'Wielded 3 Legendary power-ups across your roguelike campaigns.',
    requirementText: 'Draft 3 Legendary power-ups',
    ribbonColors: ['#D97706', '#7C3AED', '#FBBF24'],
    shape: 'crown',
    metalColor: '#F59E0B',
    enamelColor: '#6D28D9',
    coinReward: 450,
  },
  {
    id: 'secret_singularity',
    name: 'Order of the Singularity',
    tier: 'Platinum',
    category: 'Secret',
    secret: true,
    description: 'Unleashed a 10x+ cascade reaction that shattered the battlefield.',
    requirementText: 'Secret: Achieve a 10x+ cascade combo',
    ribbonColors: ['#0F172A', '#38BDF8', '#A855F7'],
    shape: 'star',
    metalColor: '#F1F5F9',
    enamelColor: '#6D28D9',
    coinReward: 800,
  },
  {
    id: 'secret_demolition',
    name: 'Ordnance Specialist',
    tier: 'Silver',
    category: 'Secret',
    secret: true,
    description: 'Forged more than 100 Special Candies across your career.',
    requirementText: 'Secret: Create 100 Special Candies',
    ribbonColors: ['#DC2626', '#1E293B', '#FBBF24'],
    shape: 'shield',
    metalColor: '#CBD5E1',
    enamelColor: '#B91C1C',
    coinReward: 300,
  },
  {
    id: 'seasonal_winter_crest',
    name: 'Winter Campaign Crest',
    tier: 'Gold',
    category: 'Seasonal',
    description: 'Commemorates active service during Season 1: Velvet Bastion.',
    requirementText: 'Earn 500 Seasonal Points',
    ribbonColors: ['#0284C7', '#E0F2FE', '#F59E0B'],
    shape: 'crown',
    metalColor: '#FBBF24',
    enamelColor: '#0369A1',
    coinReward: 500,
  },
  {
    id: 'campaign_victor',
    name: 'Campaign Victory Cross',
    tier: 'Silver',
    category: 'Campaign',
    description: 'Successfully led an expedition through all 20+ rounds to final victory.',
    requirementText: 'Win 1 complete roguelike run',
    ribbonColors: ['#B45309', '#F8FAFC', '#047857'],
    shape: 'cross',
    metalColor: '#E2E8F0',
    enamelColor: '#B45309',
    coinReward: 350,
  },
];

export function evaluateUnlockedMedals(stats: {
  roundsCompleted: number;
  runsWon: number;
  flawlessRuns: number;
  hardestRunsWon: number;
  mpWins: number;
  coopWins: number;
  highestCombo: number;
  specialsCreated: number;
  bossesDefeated: number;
  legendariesCollected: number;
  rankedRating: number;
  bestWinStreak: number;
  seasonalPoints: number;
}): string[] {
  const unlocked: string[] = [];
  if (stats.roundsCompleted >= 1) unlocked.push('first_blood');
  if (stats.roundsCompleted >= 10) unlocked.push('bronze_star');
  if (stats.roundsCompleted >= 50) unlocked.push('silver_star');
  if (stats.roundsCompleted >= 100) unlocked.push('gold_star');
  if (stats.runsWon >= 1) unlocked.push('campaign_victor');
  if (stats.runsWon >= 100) unlocked.push('legion_of_honor');
  if (stats.flawlessRuns >= 1) unlocked.push('medal_of_valor');
  if (stats.hardestRunsWon >= 1) unlocked.push('purple_heart');
  if (stats.mpWins >= 25) unlocked.push('distinguished_service');
  if (stats.coopWins >= 5) unlocked.push('allied_oak');
  if (stats.bossesDefeated >= 3) unlocked.push('boss_slayer');
  if (stats.highestCombo >= 6) unlocked.push('cascade_virtuoso');
  if (stats.highestCombo >= 10) unlocked.push('secret_singularity');
  if (stats.specialsCreated >= 100) unlocked.push('secret_demolition');
  if (stats.legendariesCollected >= 3) unlocked.push('legendary_collector');
  if (stats.bestWinStreak >= 5) unlocked.push('streak_sapphire');
  if (stats.seasonalPoints >= 500) unlocked.push('seasonal_winter_crest');
  if (stats.rankedRating >= 2500) unlocked.push('grand_marshal_medal');
  return unlocked;
}

export function createInitialMissions(): MissionDef[] {
  return [
    {
      id: 'd_rounds',
      period: 'daily',
      title: 'Clear 5 Campaign Rounds',
      target: 5,
      progress: 0,
      coinReward: 120,
      xpReward: 150,
      claimed: false,
      metric: 'rounds_cleared',
    },
    {
      id: 'd_specials',
      period: 'daily',
      title: 'Forge 12 Special Candies',
      target: 12,
      progress: 0,
      coinReward: 140,
      xpReward: 160,
      claimed: false,
      metric: 'specials_created',
    },
    {
      id: 'd_powerups',
      period: 'daily',
      title: 'Draft 4 Tactical Power-Ups',
      target: 4,
      progress: 0,
      coinReward: 100,
      xpReward: 120,
      claimed: false,
      metric: 'powerups_picked',
    },
    {
      id: 'w_matches',
      period: 'weekly',
      title: 'Match 600 Candies',
      target: 600,
      progress: 0,
      coinReward: 380,
      xpReward: 450,
      claimed: false,
      metric: 'matches_made',
    },
    {
      id: 'w_bosses',
      period: 'weekly',
      title: 'Defeat 4 Boss Encounters',
      target: 4,
      progress: 0,
      coinReward: 450,
      xpReward: 500,
      claimed: false,
      metric: 'bosses_defeated',
    },
    {
      id: 'w_mp',
      period: 'weekly',
      title: 'Win 3 Multiplayer Clashes',
      target: 3,
      progress: 0,
      coinReward: 500,
      xpReward: 600,
      claimed: false,
      metric: 'mp_wins',
    },
  ];
}

export const INITIAL_LEADERBOARD_RIVALS: LeaderboardEntry[] = [
  {
    playerId: 'npc_marshal_thorne',
    callsign: 'Marshal Thorne',
    avatarId: 'marshal_obsidian',
    uniformTitle: 'Sovereign Guard',
    rankedRating: 2580,
    highScore: 184200,
    runsWon: 112,
    mpWins: 68,
    pinnedMedalIds: ['grand_marshal_medal', 'legion_of_honor', 'medal_of_valor', 'distinguished_service'],
    unlockedMedalIds: ['grand_marshal_medal', 'legion_of_honor', 'medal_of_valor', 'distinguished_service', 'gold_star', 'purple_heart', 'secret_singularity'],
    isBot: true,
  },
  {
    playerId: 'npc_admiral_aurelia',
    callsign: 'Admiral Aurelia',
    avatarId: 'commander_gold',
    uniformTitle: 'Fleet Marshal',
    rankedRating: 2240,
    highScore: 142500,
    runsWon: 44,
    mpWins: 39,
    pinnedMedalIds: ['distinguished_service', 'gold_star', 'purple_heart', 'cascade_virtuoso'],
    unlockedMedalIds: ['distinguished_service', 'gold_star', 'purple_heart', 'cascade_virtuoso', 'silver_star', 'bronze_star', 'campaign_victor'],
    isBot: true,
  },
  {
    playerId: 'npc_major_lyra',
    callsign: 'Major Lyra',
    avatarId: 'strategist_emerald',
    uniformTitle: 'Royal Tactician',
    rankedRating: 1740,
    highScore: 98400,
    runsWon: 19,
    mpWins: 21,
    pinnedMedalIds: ['silver_star', 'boss_slayer', 'allied_oak', 'campaign_victor'],
    unlockedMedalIds: ['silver_star', 'boss_slayer', 'allied_oak', 'campaign_victor', 'bronze_star', 'first_blood'],
    isBot: true,
  },
  {
    playerId: 'npc_capt_valeria',
    callsign: 'Captain Valeria',
    avatarId: 'vanguard_crimson',
    uniformTitle: 'Vanguard Blade',
    rankedRating: 1460,
    highScore: 76900,
    runsWon: 9,
    mpWins: 14,
    pinnedMedalIds: ['bronze_star', 'streak_sapphire', 'boss_slayer'],
    unlockedMedalIds: ['bronze_star', 'streak_sapphire', 'boss_slayer', 'first_blood', 'campaign_victor'],
    isBot: true,
  },
];
