export type GameScreen = 'MENU' | 'GARAGE' | 'TROPHIES' | 'EDITOR' | 'PLAYING';

export type PlayState = 'RUNNING' | 'PAUSED' | 'CRASHED' | 'VICTORY';

export type VehicleMode = 'CAR' | 'GLIDER';

export type ObstacleType =
  | 'BLOCK'
  | 'SPIKE'
  | 'SPIKE_DOWN'
  | 'SAW'
  | 'PAD_JUMP'
  | 'PAD_GRAVITY'
  | 'RING_JUMP'
  | 'PORTAL_GLIDER'
  | 'PORTAL_CAR'
  | 'PORTAL_GRAVITY_FLIP'
  | 'PORTAL_GRAVITY_NORMAL'
  | 'PORTAL_SPEED_1X'
  | 'PORTAL_SPEED_2X';

export interface Obstacle {
  id: string;
  type: ObstacleType;
  /** Grid column (0-indexed, 1 unit = 48px) */
  gx: number;
  /** Grid row above ground (0 = sitting on ground, 1 = 1 block up, etc., max 9) */
  gy: number;
  /** Optional width in grid cells for blocks (default 1) */
  w?: number;
  /** Optional height in grid cells for blocks (default 1) */
  h?: number;
}

export interface LevelTheme {
  id: string;
  name: string;
  skyTop: string;
  skyBottom: string;
  gridColor: string;
  groundColor: string;
  groundLine: string;
  accent: string;
}

export interface LevelDefinition {
  id: string;
  name: string;
  difficulty: 'Très Facile' | 'Facile' | 'Normal' | 'Intermédiaire' | 'Avancé' | 'Personnalisé';
  bpm: number;
  baseSpeed: number;
  lengthGrid: number;
  theme: LevelTheme;
  obstacles: Obstacle[];
  isCustom?: boolean;
  rewardBonus: number;
}

export type CarBodyId =
  | 'coupe'
  | 'muscle'
  | 'rally'
  | 'formula'
  | 'cyber'
  | 'hyper';

export type DecalId = 'none' | 'stripes' | 'flames' | 'checkered' | 'bolt';

export type WheelStyleId = 'classic' | 'gold' | 'carbon' | 'chrome';

export interface CarStats {
  agility: number;
  aero: number;
  turboBonus: number;
}

export interface CarModel {
  id: CarBodyId;
  name: string;
  category: string;
  description: string;
  price: number;
  stats: CarStats;
  jumpMultiplier: number;
  gliderControl: number;
  pointsMultiplier: number;
}

export interface PaintLivery {
  id: string;
  name: string;
  primary: string;
  secondary: string;
  trim: string;
  price: number;
}

export interface UnderglowOption {
  id: string;
  name: string;
  color: string | null;
  price: number;
}

export interface DecalOption {
  id: DecalId;
  name: string;
  price: number;
}

export interface WheelOption {
  id: WheelStyleId;
  name: string;
  rimColor: string;
  spokeStyle: 'standard' | 'split' | 'solid' | 'star';
  price: number;
}

export interface LevelProgress {
  bestPercent: number;
  attempts: number;
  completed: boolean;
  practiceCompleted: boolean;
  flawlessCompleted?: boolean;
}

export interface AchievementDefinition {
  id: string;
  title: string;
  description: string;
  category: 'Course' | 'Maîtrise' | 'Collection' | 'Création';
  rewardPoints: number;
  tier: 'Bronze' | 'Argent' | 'Or';
  target: number;
  getProgress: (save: PlayerSaveData) => number;
}

export interface PlayerSaveData {
  points: number;
  selectedCar: CarBodyId;
  selectedPaint: string;
  selectedUnderglow: string;
  selectedDecal: DecalId;
  selectedWheel: WheelStyleId;
  unlockedCars: CarBodyId[];
  unlockedPaints: string[];
  unlockedUnderglows: string[];
  unlockedDecals: DecalId[];
  unlockedWheels: WheelStyleId[];
  unlockedAchievements: string[];
  flawlessLevelsCount: number;
  totalAttempts: number;
  levelProgress: Record<string, LevelProgress>;
  customLevels: LevelDefinition[];
  muted: boolean;
}

export interface CheckpointState {
  x: number;
  y: number;
  vy: number;
  mode: VehicleMode;
  gravityDir: 1 | -1;
  speedMult: number;
}
