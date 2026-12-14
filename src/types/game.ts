export type CandyColor = 'red' | 'blue' | 'green' | 'yellow' | 'purple' | 'orange' | 'star';

export type SpecialType = 'none' | 'striped_h' | 'striped_v' | 'wrapped' | 'color_bomb';

export type ObstacleType = 'none' | 'frost' | 'stone' | 'boss_core';

export type CandyExpression = 'idle' | 'happy' | 'shocked' | 'celebrate';

export type CandySkinId = 'royal_jewels' | 'tactical_enamel' | 'crystal_prism' | 'gilded_confection';

export interface CandyPiece {
  id: string;
  color: CandyColor;
  special: SpecialType;
  obstacle: ObstacleType;
  obstacleHp: number;
  expression: CandyExpression;
  isNew?: boolean;
  isMatching?: boolean;
  locked?: boolean;
}

export type Grid = (CandyPiece | null)[][];

export type Rarity = 'Common' | 'Uncommon' | 'Rare' | 'Epic' | 'Legendary';

export type BuildArchetype = 'Score' | 'Cascade' | 'Objective' | 'Defense' | 'Special';

export interface PowerUpDef {
  id: string;
  name: string;
  rarity: Rarity;
  archetype: BuildArchetype;
  description: string;
  effectSummary: string;
  synergyTags: string[];
  iconKey: string;
  stackable: boolean;
  consumableCharges?: number;
}

export interface OwnedPowerUp {
  defId: string;
  stacks: number;
  chargesRemaining?: number;
}

export interface SynergyDef {
  id: string;
  name: string;
  requiredIds: [string, string];
  description: string;
  bonusText: string;
}

export type ObjectiveKind =
  | 'collect_color'
  | 'destroy_color'
  | 'collect_stars'
  | 'destroy_obstacles'
  | 'create_specials'
  | 'reach_score'
  | 'boss_encounter';

export interface RoundObjective {
  id: string;
  kind: ObjectiveKind;
  targetColor?: CandyColor;
  label: string;
  target: number;
  current: number;
}

export type RoundModifier =
  | 'normal'
  | 'elite'
  | 'challenge_frozen'
  | 'challenge_stone'
  | 'boss_citadel'
  | 'boss_mirror'
  | 'boss_tempest';

export interface RoundConfig {
  roundNumber: number;
  totalRounds: number;
  title: string;
  modifier: RoundModifier;
  isBoss: boolean;
  isElite: boolean;
  movesAllowed: number;
  objectives: RoundObjective[];
  bossName?: string;
  bossMechanicDesc?: string;
  xpReward: number;
  coinReward: number;
}

export type GameMode = 'solo' | 'competitive_1v1' | 'coop' | 'ranked' | 'private_room';

export type DifficultyTier = 'Recruit' | 'Veteran' | 'Commander' | 'Marshal';

export const CANDY_MILITARY_RANKS = [
  'Recruit',
  'Private',
  'Private First Class',
  'Corporal',
  'Sergeant',
  'Staff Sergeant',
  'Sergeant First Class',
  'Master Sergeant',
  'First Sergeant',
  'Sergeant Major',
  'Second Lieutenant',
  'First Lieutenant',
  'Captain',
  'Major',
  'Lieutenant Colonel',
  'Colonel',
  'Brigadier General',
  'Major General',
  'Lieutenant General',
  'General',
] as const;

export function getCandyMilitaryRank(totalDestroyed: number): string {
  const rankIndex = Math.min(
    CANDY_MILITARY_RANKS.length - 1,
    Math.floor(Math.max(0, totalDestroyed) / 1000)
  );
  return CANDY_MILITARY_RANKS[rankIndex];
}

export type FieldConsumableId = 'chrono_charge' | 'recalibration' | 'orbital_strike';
export type FieldConsumables = Record<FieldConsumableId, number>;

export interface RunState {
  runId: string;
  mode: GameMode;
  difficulty: DifficultyTier;
  totalRounds: number;
  runSeed: number;
  currentRound: number;
  doctrine?: string;
  roundConfig: RoundConfig;
  grid: Grid;
  movesLeft: number;
  movePoolReserve: number;
  score: number;
  roundScore: number;
  xp: number;
  xpToNext: number;
  runLevel: number;
  powerUps: OwnedPowerUp[];
  roundsLost: number;
  highestCombo: number;
  specialsCreated: number;
  obstaclesDestroyed: number;
  totalMatched: number;
  totalMatchedByColor?: Record<CandyColor, number>;
  overclocks?: string[];
  overclockedRounds?: number[];
  consumables?: FieldConsumables;
  realityBreakerUsedThisRound: boolean;
  roomCode?: string;
  opponentName?: string;
  opponentAvatarId?: string;
  opponentRankId?: string;
  opponentScore?: number;
  opponentRound?: number;
  opponentObjectivePct?: number;
  coopSharedTarget?: number;
  coopPartnerScore?: number;
  pendingIncomingObstacles: number;
  status: 'playing' | 'level_up' | 'round_won' | 'round_lost' | 'run_victory' | 'run_defeat';
}

export type MedalTier = 'Bronze' | 'Silver' | 'Gold' | 'Platinum' | 'Marshal';

export interface MedalDef {
  id: string;
  name: string;
  tier: MedalTier;
  category: 'Campaign' | 'Multiplayer' | 'Mastery' | 'Secret' | 'Seasonal';
  description: string;
  requirementText: string;
  ribbonColors: [string, string, string];
  shape: 'star' | 'cross' | 'shield' | 'wreath' | 'heart' | 'crown';
  metalColor: string;
  enamelColor: string;
  secret?: boolean;
  coinReward: number;
}

export interface RankDef {
  id: string;
  name: string;
  minRating: number;
  chevrons: number;
  stars: number;
  color: string;
}

export interface MissionDef {
  id: string;
  period: 'daily' | 'weekly';
  title: string;
  target: number;
  progress: number;
  coinReward: number;
  xpReward: number;
  claimed: boolean;
  metric: 'rounds_cleared' | 'matches_made' | 'specials_created' | 'mp_wins' | 'powerups_picked' | 'bosses_defeated';
}

export interface PlayerProfile {
  playerId: string;
  callsign: string;
  avatarId: string;
  uniformTitle: string;
  pinnedMedalIds: string[];
  unlockedAvatarIds: string[];
  unlockedSkins: CandySkinId[];
  equippedSkin: CandySkinId;
  xp: number;
  level: number;
  coins: number;
  rankedRating: number;
  winStreak: number;
  bestWinStreak: number;
  seasonalPoints: number;
  stats: {
    roundsCompleted: number;
    runsCompleted: number;
    runsWon: number;
    flawlessRuns: number;
    hardestRunsWon: number;
    mpMatchesPlayed: number;
    mpWins: number;
    coopWins: number;
    highestCombo: number;
    totalCandiesMatched: number;
    specialsCreated: number;
    bossesDefeated: number;
    legendariesCollected: number;
  };
  unlockedMedalIds: string[];
  discoveredPowerUpIds?: string[];
  missions: MissionDef[];
}

export interface LeaderboardEntry {
  playerId: string;
  callsign: string;
  avatarId: string;
  uniformTitle: string;
  rankedRating: number;
  highScore: number;
  runsWon: number;
  mpWins: number;
  pinnedMedalIds: string[];
  unlockedMedalIds: string[];
  isBot?: boolean;
}

export interface AudioSettings {
  musicVolume: number;
  sfxVolume: number;
  muted: boolean;
  reducedMotion: boolean;
}

export interface ActiveRoomInfo {
  roomCode: string;
  mode: GameMode;
  difficulty: DifficultyTier;
  totalRounds: 20 | 30 | 40;
  players: {
    playerId: string;
    callsign: string;
    avatarId: string;
    rankRating: number;
    score: number;
    round: number;
    objectivePct: number;
    ready: boolean;
    isBot?: boolean;
  }[];
  started: boolean;
  winnerId?: string;
}
