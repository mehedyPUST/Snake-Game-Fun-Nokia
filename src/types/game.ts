export type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export type GameMode = '1P' | '2P';

export type GameState =
  | 'TITLE_MENU'
  | 'COUNTDOWN'
  | 'PLAYING'
  | 'PAUSED'
  | 'ROUND_OVER'
  | 'GAME_OVER';

export type SpeedPreset = 'CHILL' | 'ARCADE' | 'TURBO';
export type WallMode = 'SOLID' | 'WRAP';
export type ArenaMap = 'OPEN' | 'PILLARS';
export type MatchTarget = 1 | 3 | 5;
export type DisplayTheme = 'NOKIA_CLASSIC' | 'NOKIA_SAPPHIRE' | 'OBSIDIAN';

export interface Point {
  x: number;
  y: number;
}

export interface GridSize {
  cols: number;
  rows: number;
}

export interface GameSettings {
  mode: GameMode;
  speed: SpeedPreset;
  walls: WallMode;
  map: ArenaMap;
  matchTarget: MatchTarget;
  theme: DisplayTheme;
}

export interface SnakeEntity {
  id: 1 | 2;
  name: string;
  body: Point[];
  prevBody: Point[];
  direction: Direction;
  inputQueue: Direction[];
  growPending: number;
  score: number;
  applesEaten: number;
  alive: boolean;
  deathReason?: string;
  eatPulses: number[];
}

export interface FoodItem {
  id: string;
  position: Point;
  kind: 'APPLE' | 'GOLDEN';
  expiresAtTick?: number;
  spawnTick: number;
}

export interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

export interface ScorePopup {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
}

export interface RoundOutcome {
  winner: 1 | 2 | 'DRAW' | null;
  reason: string;
}

export interface HighScoreEntry {
  id: string;
  initials: string;
  score: number;
  speed: SpeedPreset;
  walls: WallMode;
  date: string;
}

export interface DuelStats {
  p1MatchWins: number;
  p2MatchWins: number;
  draws: number;
}

export interface EngineWorld {
  cols: number;
  rows: number;
  tick: number;
  snakes: SnakeEntity[];
  foods: FoodItem[];
  obstacles: Point[];
  particles: Particle[];
  popups: ScorePopup[];
  roundOutcome: RoundOutcome;
}
