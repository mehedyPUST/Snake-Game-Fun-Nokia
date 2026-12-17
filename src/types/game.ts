export type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';

export type GameMode = '1P' | '2P' | 'MEGA';

export type GameState =
  | 'TITLE_MENU'
  | 'LOBBY'
  | 'COUNTDOWN'
  | 'PLAYING'
  | 'PAUSED'
  | 'ROUND_OVER'
  | 'GAME_OVER';

export type SpeedPreset = 'CHILL' | 'ARCADE' | 'TURBO';
export type WallMode = 'SOLID' | 'WRAP';
export type ArenaMap = 'OPEN' | 'PILLARS' | 'PORTALS';
export type MatchTarget = 1 | 3 | 5;
export type DisplayTheme = 'NOKIA_CLASSIC' | 'NOKIA_SAPPHIRE' | 'OBSIDIAN' | 'CYBER_GRID';
export type MegaArenaSize = 'LARGE' | 'MASSIVE' | 'COLOSSAL';
export type MegaDuration = 90 | 120 | 180;
export type ControlScheme = 'SWIPE' | 'JOYSTICK' | 'DPAD';

export type ConcreteFruitType =
  | 'APPLE'
  | 'CHERRY'
  | 'STRAWBERRY'
  | 'BANANA'
  | 'WATERMELON'
  | 'GRAPES'
  | 'PINEAPPLE';

export type FruitType = ConcreteFruitType | 'MIXED';

export type SnakeSkinId =
  | 'LIME'
  | 'AZURE'
  | 'CRIMSON'
  | 'GOLD'
  | 'VIOLET'
  | 'CORAL'
  | 'TEAL'
  | 'BRONZE'
  | 'OBSIDIAN_FLAME'
  | 'FROST_PEARL';

export type SnakePatternId =
  | 'SPOTTED'
  | 'STRIPED'
  | 'DIAMOND'
  | 'NEON_SPINE'
  | 'CAMO'
  | 'SOLID_GLOSS';

export type SnakeHeadStyle = 'CLASSIC' | 'VIPER_HORNS' | 'CROWNED' | 'MECHA_VISOR';

export type SnakeEyeStyle = 'FIERCE' | 'CUTE' | 'CYBER' | 'SLIT';

export type SnakeTrailId = 'NONE' | 'SPARKLE' | 'EMBER' | 'FROST' | 'PLASMA';

export interface SnakeCustomization {
  skin: SnakeSkinId;
  pattern: SnakePatternId;
  headStyle: SnakeHeadStyle;
  eyeStyle: SnakeEyeStyle;
  trail: SnakeTrailId;
}

export type PowerUpKind = 'SHIELD' | 'MAGNET' | 'FRENZY' | 'GHOST';

export interface ActivePowerUps {
  shield: boolean;
  magnetTicks: number;
  frenzyTicks: number;
  ghostTicks: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface PortalPair {
  id: string;
  a: Point;
  b: Point;
  color: string;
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
  fruit: FruitType;
  megaSize: MegaArenaSize;
  megaDuration: MegaDuration;
  powerUpsEnabled: boolean;
  p2Skin: SnakeSkinId;
}

export interface SnakeEntity {
  id: number;
  playerId?: string;
  name: string;
  skin?: SnakeSkinId;
  customization?: SnakeCustomization;
  isBot?: boolean;
  body: Point[];
  prevBody: Point[];
  direction: Direction;
  inputQueue: Direction[];
  growPending: number;
  score: number;
  applesEaten: number;
  comboCount: number;
  comboTimerTicks: number;
  powerUps: ActivePowerUps;
  alive: boolean;
  deathReason?: string;
  eliminatedAtTick?: number;
  eatPulses: number[];
}

export interface FoodItem {
  id: string;
  position: Point;
  kind: 'APPLE' | 'GOLDEN' | 'LOOT' | PowerUpKind;
  fruit?: ConcreteFruitType;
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
  winner: number | 'DRAW' | null;
  reason: string;
}

export interface MegaStanding {
  rank: number;
  snakeId: number;
  playerId: string;
  name: string;
  skin: SnakeSkinId;
  isBot: boolean;
  score: number;
  applesEaten: number;
  length: number;
  alive: boolean;
  eliminatedAtTick?: number;
  deathReason?: string;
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

export interface MegaStats {
  firstPlace: number;
  secondPlace: number;
  thirdPlace: number;
  matchesPlayed: number;
}

export interface EngineWorld {
  cols: number;
  rows: number;
  tick: number;
  snakes: SnakeEntity[];
  foods: FoodItem[];
  obstacles: Point[];
  portals: PortalPair[];
  particles: Particle[];
  popups: ScorePopup[];
  screenShake: number;
  roundOutcome: RoundOutcome;
}

export interface BluetoothDeviceInfo {
  id: string;
  name: string;
  kind: 'BLE' | 'GAMEPAD';
  connected: boolean;
  batteryLevel?: number;
}

export interface RoomParticipant {
  playerId: string;
  name: string;
  skin: SnakeSkinId;
  customization?: SnakeCustomization;
  ready: boolean;
  isHost: boolean;
  bluetoothLabel?: string;
}

export interface RoomConfig {
  arenaSize: MegaArenaSize;
  speed: SpeedPreset;
  walls: WallMode;
  map: ArenaMap;
  durationSec: MegaDuration;
  botCount: number;
  powerUpsEnabled?: boolean;
  fruit?: FruitType;
}

export interface RoomLobbyState {
  code: string;
  hostId: string;
  status: 'LOBBY' | 'COUNTDOWN' | 'PLAYING' | 'GAME_OVER';
  countdownValue: number;
  remainingSeconds: number;
  config: RoomConfig;
  participants: RoomParticipant[];
  standings: MegaStanding[];
}

export interface NearbyRoomSummary {
  code: string;
  hostName: string;
  playerCount: number;
  maxPlayers: number;
  arenaSize: MegaArenaSize;
  status: 'LOBBY' | 'COUNTDOWN' | 'PLAYING' | 'GAME_OVER';
}
