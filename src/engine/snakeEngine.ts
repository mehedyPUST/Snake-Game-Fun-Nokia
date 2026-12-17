import type {
  ActivePowerUps,
  ArenaMap,
  ConcreteFruitType,
  Direction,
  EngineWorld,
  FoodItem,
  FruitType,
  GameSettings,
  GridSize,
  MegaArenaSize,
  MegaStanding,
  Particle,
  Point,
  PortalPair,
  PowerUpKind,
  RoomConfig,
  RoomParticipant,
  ScorePopup,
  SnakeCustomization,
  SnakeEntity,
  SnakeSkinId,
  SpeedPreset,
  WallMode,
} from '../types/game.ts';

export const DEFAULT_GRID: GridSize = { cols: 32, rows: 20 };

export const MEGA_ARENA_DIMENSIONS: Record<MegaArenaSize, GridSize> = {
  LARGE: { cols: 76, rows: 52 },
  MASSIVE: { cols: 104, rows: 72 },
  COLOSSAL: { cols: 132, rows: 90 },
};

export const SNAKE_SKIN_ORDER: SnakeSkinId[] = [
  'LIME',
  'AZURE',
  'CRIMSON',
  'GOLD',
  'VIOLET',
  'CORAL',
  'TEAL',
  'BRONZE',
  'OBSIDIAN_FLAME',
  'FROST_PEARL',
];

const SKIN_BURST_COLOR: Record<SnakeSkinId, string> = {
  LIME: '#84CC16',
  AZURE: '#38BDF8',
  CRIMSON: '#F43F5E',
  GOLD: '#FBBF24',
  VIOLET: '#A855F7',
  CORAL: '#FB7185',
  TEAL: '#2DD4BF',
  BRONZE: '#F97316',
  OBSIDIAN_FLAME: '#F97316',
  FROST_PEARL: '#BAE6FD',
};

const OPPOSITE_DIR: Record<Direction, Direction> = {
  UP: 'DOWN',
  DOWN: 'UP',
  LEFT: 'RIGHT',
  RIGHT: 'LEFT',
};

const DIR_DELTA: Record<Direction, Point> = {
  UP: { x: 0, y: -1 },
  DOWN: { x: 0, y: 1 },
  LEFT: { x: -1, y: 0 },
  RIGHT: { x: 1, y: 0 },
};

const ALL_DIRS: Direction[] = ['UP', 'DOWN', 'LEFT', 'RIGHT'];
const POWER_UP_KINDS: PowerUpKind[] = ['SHIELD', 'MAGNET', 'FRENZY', 'GHOST'];
const COMBO_WINDOW_TICKS = 36;

export const CONCRETE_FRUITS: ConcreteFruitType[] = [
  'APPLE',
  'CHERRY',
  'STRAWBERRY',
  'BANANA',
  'WATERMELON',
  'GRAPES',
  'PINEAPPLE',
];

export const FRUIT_ORDER: FruitType[] = [...CONCRETE_FRUITS, 'MIXED'];

export const FRUIT_BURST_COLOR: Record<ConcreteFruitType, string> = {
  APPLE: '#EF4444',
  CHERRY: '#E11D48',
  STRAWBERRY: '#FB7185',
  BANANA: '#FACC15',
  WATERMELON: '#22C55E',
  GRAPES: '#A855F7',
  PINEAPPLE: '#F59E0B',
};

export function resolveFruitForSpawn(setting?: FruitType): ConcreteFruitType {
  if (!setting || setting === 'MIXED') {
    if (setting === 'MIXED') {
      return CONCRETE_FRUITS[Math.floor(Math.random() * CONCRETE_FRUITS.length)];
    }
    return 'APPLE';
  }
  return CONCRETE_FRUITS.includes(setting) ? setting : 'APPLE';
}

export function emptyPowerUps(): ActivePowerUps {
  return {
    shield: false,
    magnetTicks: 0,
    frenzyTicks: 0,
    ghostTicks: 0,
  };
}

export function defaultCustomization(skin: SnakeSkinId = 'AZURE'): SnakeCustomization {
  return {
    skin,
    pattern: 'SOLID_GLOSS',
    headStyle: 'CLASSIC',
    eyeStyle: 'CUTE',
    trail: 'NONE',
  };
}

export function computeResponsiveGrid(width: number, height: number): GridSize {
  if (width <= 0 || height <= 0) return DEFAULT_GRID;
  const targetCell = width < 640 ? 24 : 32;
  const cols = Math.max(16, Math.min(54, Math.floor(width / targetCell)));
  const rows = Math.max(12, Math.min(36, Math.floor(height / targetCell)));
  return { cols, rows };
}

export function getTickIntervalMs(speed: SpeedPreset, totalApplesEaten: number): number {
  const base = speed === 'CHILL' ? 128 : speed === 'ARCADE' ? 96 : 68;
  const minMs = speed === 'CHILL' ? 78 : speed === 'ARCADE' ? 56 : 44;
  return Math.max(minMs, base - Math.floor(totalApplesEaten * 0.85));
}

export function getLevelNumber(totalApplesEaten: number): number {
  return 1 + Math.floor(totalApplesEaten / 5);
}

export function buildObstacles(
  map: ArenaMap,
  cols: number,
  rows: number,
  isMega = false
): Point[] {
  if (map === 'OPEN') return [];

  if (isMega) {
    const obstacles: Point[] = [];
    const seen = new Set<string>();
    const addBlock = (bx: number, by: number, w: number, h: number) => {
      for (let dy = 0; dy < h; dy++) {
        for (let dx = 0; dx < w; dx++) {
          const x = bx + dx;
          const y = by + dy;
          if (x <= 3 || x >= cols - 4 || y <= 3 || y >= rows - 4) continue;
          const key = `${x},${y}`;
          if (!seen.has(key)) {
            seen.add(key);
            obstacles.push({ x, y });
          }
        }
      }
    };

    const sectorsX = map === 'PORTALS' ? [0.24, 0.76] : [0.2, 0.38, 0.62, 0.8];
    const sectorsY = map === 'PORTALS' ? [0.28, 0.72] : [0.22, 0.5, 0.78];
    for (const fx of sectorsX) {
      for (const fy of sectorsY) {
        if (Math.abs(fx - 0.5) < 0.15 && Math.abs(fy - 0.5) < 0.1) continue;
        const cx = Math.floor(cols * fx);
        const cy = Math.floor(rows * fy);
        addBlock(cx - 1, cy - 1, 2, 2);
      }
    }

    if (map === 'PILLARS') {
      const midX = Math.floor(cols / 2);
      const midY = Math.floor(rows / 2);
      addBlock(midX - 6, midY - 4, 2, 2);
      addBlock(midX + 4, midY - 4, 2, 2);
      addBlock(midX - 6, midY + 2, 2, 2);
      addBlock(midX + 4, midY + 2, 2, 2);
    }

    return obstacles;
  }

  if (map === 'PORTALS') {
    // Minimal 2 center guard stones for Portal Arena
    const midX = Math.floor(cols / 2);
    const midY = Math.floor(rows / 2);
    if (rows < 14 || cols < 20) return [];
    return [
      { x: midX - 1, y: Math.max(3, midY - 4) },
      { x: midX, y: Math.max(3, midY - 4) },
      { x: midX - 1, y: Math.min(rows - 4, midY + 4) },
      { x: midX, y: Math.min(rows - 4, midY + 4) },
    ];
  }

  // Standard 1P/2P PILLARS: 4 symmetric 2x2 stone pillars clear of horizontal center spawn row
  const leftX = Math.max(3, Math.floor(cols * 0.22));
  const rightX = Math.min(cols - 5, Math.ceil(cols * 0.78) - 2);
  const topY = Math.max(3, Math.floor(rows * 0.22));
  const bottomY = Math.min(rows - 5, Math.ceil(rows * 0.78) - 2);
  const midY = Math.floor(rows / 2);

  const candidates = [
    { x: leftX, y: topY },
    { x: leftX + 1, y: topY },
    { x: leftX, y: topY + 1 },
    { x: leftX + 1, y: topY + 1 },

    { x: rightX, y: topY },
    { x: rightX + 1, y: topY },
    { x: rightX, y: topY + 1 },
    { x: rightX + 1, y: topY + 1 },

    { x: leftX, y: bottomY },
    { x: leftX + 1, y: bottomY },
    { x: leftX, y: bottomY + 1 },
    { x: leftX + 1, y: bottomY + 1 },

    { x: rightX, y: bottomY },
    { x: rightX + 1, y: bottomY },
    { x: rightX, y: bottomY + 1 },
    { x: rightX + 1, y: bottomY + 1 },
  ];

  return candidates.filter((p) => Math.abs(p.y - midY) > 1);
}

export function buildPortals(
  map: ArenaMap,
  cols: number,
  rows: number,
  obstacles: Point[]
): PortalPair[] {
  if (map !== 'PORTALS' || cols < 16 || rows < 12) return [];

  const obsSet = new Set(obstacles.map((o) => `${o.x},${o.y}`));
  const nudgeFree = (p: Point): Point => {
    if (!obsSet.has(`${p.x},${p.y}`)) return p;
    for (let dy = -2; dy <= 2; dy++) {
      for (let dx = -2; dx <= 2; dx++) {
        const nx = Math.max(2, Math.min(cols - 3, p.x + dx));
        const ny = Math.max(2, Math.min(rows - 3, p.y + dy));
        if (!obsSet.has(`${nx},${ny}`)) return { x: nx, y: ny };
      }
    }
    return p;
  };

  const marginX = Math.max(3, Math.floor(cols * 0.16));
  const marginY = Math.max(3, Math.floor(rows * 0.2));

  return [
    {
      id: 'portal-cyan',
      a: nudgeFree({ x: marginX, y: marginY }),
      b: nudgeFree({ x: cols - 1 - marginX, y: rows - 1 - marginY }),
      color: '#38BDF8',
    },
    {
      id: 'portal-amber',
      a: nudgeFree({ x: cols - 1 - marginX, y: marginY }),
      b: nudgeFree({ x: marginX, y: rows - 1 - marginY }),
      color: '#F59E0B',
    },
  ];
}

function samePoint(a: Point, b: Point): boolean {
  return a.x === b.x && a.y === b.y;
}

function findFreeCell(
  cols: number,
  rows: number,
  snakes: SnakeEntity[],
  foods: FoodItem[],
  obstacles: Point[],
  portals: PortalPair[] = []
): Point | null {
  const occupied = new Set<string>();
  for (const obs of obstacles) occupied.add(`${obs.x},${obs.y}`);
  for (const pr of portals) {
    occupied.add(`${pr.a.x},${pr.a.y}`);
    occupied.add(`${pr.b.x},${pr.b.y}`);
  }
  for (const s of snakes) {
    for (const seg of s.body) occupied.add(`${seg.x},${seg.y}`);
  }
  for (const f of foods) {
    occupied.add(`${f.position.x},${f.position.y}`);
  }

  if (cols * rows > 1600) {
    for (let attempt = 0; attempt < 200; attempt++) {
      const x = Math.floor(Math.random() * cols);
      const y = Math.floor(Math.random() * rows);
      if (!occupied.has(`${x},${y}`)) {
        return { x, y };
      }
    }
  }

  const free: Point[] = [];
  for (let y = 0; y < rows; y++) {
    for (let x = 0; x < cols; x++) {
      if (!occupied.has(`${x},${y}`)) {
        free.push({ x, y });
      }
    }
  }
  if (free.length === 0) return null;
  return free[Math.floor(Math.random() * free.length)];
}

export function createInitialWorld(
  settings: GameSettings,
  gridSize: GridSize = DEFAULT_GRID,
  playerCustomization?: SnakeCustomization,
  playerName?: string
): EngineWorld {
  const p1Custom = playerCustomization ?? defaultCustomization('LIME');
  const p2Skin =
    settings.p2Skin && settings.p2Skin !== p1Custom.skin
      ? settings.p2Skin
      : p1Custom.skin === 'AZURE'
      ? 'CRIMSON'
      : 'AZURE';

  if (settings.mode === 'MEGA') {
    const megaDims = MEGA_ARENA_DIMENSIONS[settings.megaSize || 'MASSIVE'];
    return createMegaWorld(
      [
        {
          playerId: 'preview-1',
          name: playerName?.trim() || 'Viper 1',
          skin: p1Custom.skin,
          customization: p1Custom,
          ready: true,
          isHost: true,
        },
        {
          playerId: 'preview-2',
          name: 'Cobalt',
          skin: 'AZURE',
          customization: { ...defaultCustomization('AZURE'), pattern: 'STRIPED', headStyle: 'VIPER_HORNS' },
          ready: true,
          isHost: false,
        },
        {
          playerId: 'preview-3',
          name: 'Crimson',
          skin: 'CRIMSON',
          customization: { ...defaultCustomization('CRIMSON'), pattern: 'DIAMOND', headStyle: 'CROWNED' },
          ready: true,
          isHost: false,
        },
      ],
      {
        arenaSize: settings.megaSize || 'MASSIVE',
        speed: settings.speed,
        walls: settings.walls,
        map: settings.map,
        durationSec: settings.megaDuration || 120,
        botCount: 3,
        powerUpsEnabled: settings.powerUpsEnabled,
        fruit: settings.fruit || 'APPLE',
      },
      megaDims
    );
  }

  const { cols, rows } = gridSize;
  const obstacles = buildObstacles(settings.map, cols, rows, false);
  const portals = buildPortals(settings.map, cols, rows, obstacles);
  const midY = Math.floor(rows / 2);

  const p1HeadX =
    settings.mode === '1P'
      ? Math.max(5, Math.floor(cols * 0.3))
      : Math.max(4, Math.floor(cols * 0.22));
  const p2HeadX = Math.min(cols - 5, Math.floor(cols * 0.78));

  const p1Body: Point[] = [
    { x: p1HeadX, y: midY },
    { x: p1HeadX - 1, y: midY },
    { x: p1HeadX - 2, y: midY },
    { x: p1HeadX - 3, y: midY },
  ];

  const p2Body: Point[] = [
    { x: p2HeadX, y: midY },
    { x: p2HeadX + 1, y: midY },
    { x: p2HeadX + 2, y: midY },
    { x: p2HeadX + 3, y: midY },
  ];

  const p2Custom: SnakeCustomization = {
    skin: p2Skin,
    pattern: 'STRIPED',
    headStyle: 'CLASSIC',
    eyeStyle: 'FIERCE',
    trail: p1Custom.trail === 'NONE' ? 'NONE' : 'SPARKLE',
  };

  const snakes: SnakeEntity[] =
    settings.mode === '1P'
      ? [
          {
            id: 1,
            name: playerName?.trim() || 'Player 1',
            skin: p1Custom.skin,
            customization: p1Custom,
            body: p1Body,
            prevBody: p1Body.map((p) => ({ ...p })),
            direction: 'RIGHT',
            inputQueue: [],
            growPending: 0,
            score: 0,
            applesEaten: 0,
            comboCount: 0,
            comboTimerTicks: 0,
            powerUps: emptyPowerUps(),
            alive: true,
            eatPulses: [],
          },
        ]
      : [
          {
            id: 1,
            name: playerName?.trim() || 'Player 1',
            skin: p1Custom.skin,
            customization: p1Custom,
            body: p1Body,
            prevBody: p1Body.map((p) => ({ ...p })),
            direction: 'RIGHT',
            inputQueue: [],
            growPending: 0,
            score: 0,
            applesEaten: 0,
            comboCount: 0,
            comboTimerTicks: 0,
            powerUps: emptyPowerUps(),
            alive: true,
            eatPulses: [],
          },
          {
            id: 2,
            name: 'Player 2',
            skin: p2Custom.skin,
            customization: p2Custom,
            body: p2Body,
            prevBody: p2Body.map((p) => ({ ...p })),
            direction: 'LEFT',
            inputQueue: [],
            growPending: 0,
            score: 0,
            applesEaten: 0,
            comboCount: 0,
            comboTimerTicks: 0,
            powerUps: emptyPowerUps(),
            alive: true,
            eatPulses: [],
          },
        ];

  const foods: FoodItem[] = [];
  const targetApples = settings.mode === '2P' ? 2 : 1;
  for (let i = 0; i < targetApples; i++) {
    const pos = findFreeCell(cols, rows, snakes, foods, obstacles, portals);
    if (pos) {
      foods.push({
        id: `apple-init-${i}`,
        position: pos,
        kind: 'APPLE',
        fruit: resolveFruitForSpawn(settings.fruit),
        spawnTick: 0,
      });
    }
  }

  return {
    cols,
    rows,
    tick: 0,
    snakes,
    foods,
    obstacles,
    portals,
    particles: [],
    popups: [],
    screenShake: 0,
    roundOutcome: { winner: null, reason: '' },
  };
}

const BOT_NAMES = ['Kobra', 'Mamba', 'Taipan', 'Sidewinder', 'Basilisk', 'Adder', 'Python'];

export function createMegaWorld(
  participants: RoomParticipant[],
  config: RoomConfig,
  overrideDims?: GridSize
): EngineWorld {
  const dims = overrideDims ?? MEGA_ARENA_DIMENSIONS[config.arenaSize];
  const { cols, rows } = dims;
  const obstacles = buildObstacles(config.map, cols, rows, true);
  const obstacleSet = new Set(obstacles.map((o) => `${o.x},${o.y}`));

  const entries: {
    playerId: string;
    name: string;
    skin: SnakeSkinId;
    customization: SnakeCustomization;
    isBot: boolean;
  }[] = participants.map((p) => ({
    playerId: p.playerId,
    name: p.name,
    skin: p.customization?.skin || p.skin,
    customization: p.customization ?? defaultCustomization(p.skin),
    isBot: false,
  }));

  const usedSkins = new Set(entries.map((e) => e.skin));
  const maxTotal = 8;
  const botsToAdd = Math.max(0, Math.min(config.botCount, maxTotal - entries.length));
  const botPatterns: SnakeCustomization['pattern'][] = [
    'DIAMOND',
    'STRIPED',
    'NEON_SPINE',
    'CAMO',
    'SPOTTED',
  ];
  const botHeads: SnakeCustomization['headStyle'][] = [
    'VIPER_HORNS',
    'MECHA_VISOR',
    'CLASSIC',
    'CROWNED',
  ];

  for (let b = 0; b < botsToAdd; b++) {
    const skin =
      SNAKE_SKIN_ORDER.find((s) => !usedSkins.has(s)) ??
      SNAKE_SKIN_ORDER[(entries.length + b) % SNAKE_SKIN_ORDER.length];
    usedSkins.add(skin);
    entries.push({
      playerId: `bot-${b + 1}`,
      name: `${BOT_NAMES[b % BOT_NAMES.length]}`,
      skin,
      customization: {
        skin,
        pattern: botPatterns[b % botPatterns.length],
        headStyle: botHeads[b % botHeads.length],
        eyeStyle: b % 2 === 0 ? 'SLIT' : 'CYBER',
        trail: 'NONE',
      },
      isBot: true,
    });
  }

  const totalSnakes = entries.length;
  const cx = cols / 2;
  const cy = rows / 2;
  const rx = cols * 0.34;
  const ry = rows * 0.34;

  const snakes: SnakeEntity[] = entries.map((entry, idx) => {
    const angle = (Math.PI * 2 * idx) / Math.max(1, totalSnakes) - Math.PI / 2;
    const headX = Math.max(8, Math.min(cols - 9, Math.round(cx + Math.cos(angle) * rx)));
    const headY = Math.max(8, Math.min(rows - 9, Math.round(cy + Math.sin(angle) * ry)));

    const dx = cx - headX;
    const dy = cy - headY;
    let dir: Direction = 'RIGHT';
    if (Math.abs(dx) >= Math.abs(dy)) {
      dir = dx >= 0 ? 'RIGHT' : 'LEFT';
    } else {
      dir = dy >= 0 ? 'DOWN' : 'UP';
    }

    const delta = DIR_DELTA[dir];
    const body: Point[] = [];
    for (let s = 0; s < 4; s++) {
      const sx = headX - delta.x * s;
      const sy = headY - delta.y * s;
      obstacleSet.delete(`${sx},${sy}`);
      body.push({ x: sx, y: sy });
    }
    // Clear 3 cells ahead of spawn head so snakes never immediately crash into a pillar
    for (let ahead = 1; ahead <= 3; ahead++) {
      obstacleSet.delete(`${headX + delta.x * ahead},${headY + delta.y * ahead}`);
    }

    return {
      id: idx + 1,
      playerId: entry.playerId,
      name: entry.name,
      skin: entry.skin,
      customization: entry.customization,
      isBot: entry.isBot,
      body,
      prevBody: body.map((p) => ({ ...p })),
      direction: dir,
      inputQueue: [],
      growPending: 0,
      score: 0,
      applesEaten: 0,
      comboCount: 0,
      comboTimerTicks: 0,
      powerUps: emptyPowerUps(),
      alive: true,
      eatPulses: [],
    };
  });

  const cleanObstacles = obstacles.filter((o) => obstacleSet.has(`${o.x},${o.y}`));
  const portals = buildPortals(config.map, cols, rows, cleanObstacles);

  const foods: FoodItem[] = [];
  const targetApples = getDesiredAppleCount(cols, rows, 'MEGA');
  for (let i = 0; i < targetApples; i++) {
    const pos = findFreeCell(cols, rows, snakes, foods, cleanObstacles, portals);
    if (pos) {
      foods.push({
        id: `apple-mega-${i}`,
        position: pos,
        kind: 'APPLE',
        fruit: resolveFruitForSpawn(config.fruit),
        spawnTick: 0,
      });
    }
  }

  for (let g = 0; g < 2; g++) {
    const pos = findFreeCell(cols, rows, snakes, foods, cleanObstacles, portals);
    if (pos) {
      foods.push({
        id: `golden-mega-init-${g}`,
        position: pos,
        kind: 'GOLDEN',
        spawnTick: 0,
        expiresAtTick: 140,
      });
    }
  }

  return {
    cols,
    rows,
    tick: 0,
    snakes,
    foods,
    obstacles: cleanObstacles,
    portals,
    particles: [],
    popups: [],
    screenShake: 0,
    roundOutcome: { winner: null, reason: '' },
  };
}

function getDesiredAppleCount(cols: number, rows: number, mode: GameSettings['mode']): number {
  if (mode === 'MEGA') {
    return Math.max(18, Math.min(48, Math.floor((cols * rows) / 250)));
  }
  return mode === '2P' ? 2 : 1;
}

export function queueSnakeTurn(snake: SnakeEntity, nextDir: Direction): boolean {
  if (!snake.alive) return false;
  const lastPlannedDir =
    snake.inputQueue.length > 0
      ? snake.inputQueue[snake.inputQueue.length - 1]
      : snake.direction;

  if (nextDir === lastPlannedDir || OPPOSITE_DIR[lastPlannedDir] === nextDir) {
    return false;
  }
  if (snake.inputQueue.length >= 3) {
    return false;
  }
  snake.inputQueue.push(nextDir);
  return true;
}

function spawnBurst(
  particles: Particle[],
  cell: Point,
  color: string,
  count: number
) {
  for (let i = 0; i < count; i++) {
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.5;
    const speed = 0.08 + Math.random() * 0.16;
    particles.push({
      x: cell.x + 0.5,
      y: cell.y + 0.5,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      life: 1,
      maxLife: 18 + Math.floor(Math.random() * 10),
      color,
      size: 2.5 + Math.random() * 2.5,
    });
  }
}

export interface TickEvents {
  ateAppleBy: number[];
  ateGoldenBy: number[];
  powerUpPickedBy: number[];
  shieldSaved: boolean;
  warped: boolean;
  crashed: boolean;
  roundEnded: boolean;
  highestCombo: number;
}

function findPortalExit(portals: PortalPair[], point: Point): { exit: Point; color: string } | null {
  for (const pr of portals) {
    if (samePoint(pr.a, point)) return { exit: pr.b, color: pr.color };
    if (samePoint(pr.b, point)) return { exit: pr.a, color: pr.color };
  }
  return null;
}

function isPowerUpKind(kind: FoodItem['kind']): kind is PowerUpKind {
  return kind === 'SHIELD' || kind === 'MAGNET' || kind === 'FRENZY' || kind === 'GHOST';
}

export function stepWorld(world: EngineWorld, settings: GameSettings): TickEvents {
  world.tick += 1;
  const events: TickEvents = {
    ateAppleBy: [],
    ateGoldenBy: [],
    powerUpPickedBy: [],
    shieldSaved: false,
    warped: false,
    crashed: false,
    roundEnded: false,
    highestCombo: 1,
  };

  world.foods = world.foods.filter(
    (f) => f.expiresAtTick === undefined || world.tick < f.expiresAtTick
  );

  // Tick down active power-ups & combo timers, and apply Magnet pull
  const obstacleSet = new Set(world.obstacles.map((o) => `${o.x},${o.y}`));
  const portalMap = new Set<string>();
  for (const pr of world.portals) {
    portalMap.add(`${pr.a.x},${pr.a.y}`);
    portalMap.add(`${pr.b.x},${pr.b.y}`);
  }

  for (const snake of world.snakes) {
    if (!snake.alive) continue;
    if (snake.comboTimerTicks > 0) {
      snake.comboTimerTicks -= 1;
      if (snake.comboTimerTicks === 0) {
        snake.comboCount = 0;
      }
    }
    if (snake.powerUps.magnetTicks > 0) snake.powerUps.magnetTicks -= 1;
    if (snake.powerUps.frenzyTicks > 0) snake.powerUps.frenzyTicks -= 1;
    if (snake.powerUps.ghostTicks > 0) snake.powerUps.ghostTicks -= 1;

    // Magnet pulls nearby regular apples & loot toward head
    if (snake.powerUps.magnetTicks > 0 && snake.body.length > 0) {
      const head = snake.body[0];
      for (const f of world.foods) {
        if (f.kind !== 'APPLE' && f.kind !== 'LOOT') continue;
        const dx = head.x - f.position.x;
        const dy = head.y - f.position.y;
        const dist = Math.abs(dx) + Math.abs(dy);
        if (dist > 1 && dist <= 4) {
          const stepX = Math.abs(dx) >= Math.abs(dy) ? Math.sign(dx) : 0;
          const stepY = Math.abs(dy) > Math.abs(dx) ? Math.sign(dy) : 0;
          const tx = f.position.x + stepX;
          const ty = f.position.y + stepY;
          if (
            tx >= 0 &&
            tx < world.cols &&
            ty >= 0 &&
            ty < world.rows &&
            !obstacleSet.has(`${tx},${ty}`)
          ) {
            f.position = { x: tx, y: ty };
          }
        }
      }
    }
  }

  const nextHeads = new Map<number, Point>();
  const willGrow = new Map<number, boolean>();
  const eatenFoodIds = new Set<string>();

  for (const snake of world.snakes) {
    if (!snake.alive) continue;
    if (snake.inputQueue.length > 0) {
      snake.direction = snake.inputQueue.shift()!;
    }
    const delta = DIR_DELTA[snake.direction];
    let nx = snake.body[0].x + delta.x;
    let ny = snake.body[0].y + delta.y;

    if (settings.walls === 'WRAP') {
      nx = (nx + world.cols) % world.cols;
      ny = (ny + world.rows) % world.rows;
    }

    let headPoint = { x: nx, y: ny };

    // Portal warp check (only if inside arena bounds)
    if (
      headPoint.x >= 0 &&
      headPoint.x < world.cols &&
      headPoint.y >= 0 &&
      headPoint.y < world.rows &&
      world.portals.length > 0
    ) {
      const warp = findPortalExit(world.portals, headPoint);
      if (warp) {
        const outX = warp.exit.x + delta.x;
        const outY = warp.exit.y + delta.y;
        const wrappedOutX = settings.walls === 'WRAP' ? (outX + world.cols) % world.cols : outX;
        const wrappedOutY = settings.walls === 'WRAP' ? (outY + world.rows) % world.rows : outY;
        if (
          wrappedOutX >= 0 &&
          wrappedOutX < world.cols &&
          wrappedOutY >= 0 &&
          wrappedOutY < world.rows &&
          !obstacleSet.has(`${wrappedOutX},${wrappedOutY}`)
        ) {
          spawnBurst(world.particles, headPoint, warp.color, 10);
          headPoint = { x: wrappedOutX, y: wrappedOutY };
          spawnBurst(world.particles, headPoint, warp.color, 12);
          events.warped = true;
        }
      }
    }

    nextHeads.set(snake.id, headPoint);

    const foodHit = world.foods.find((f) => samePoint(f.position, headPoint));
    const grows = Boolean(foodHit && !isPowerUpKind(foodHit.kind)) || snake.growPending > 0;
    willGrow.set(snake.id, grows);
  }

  const deathReasons = new Map<number, string>();

  const checkCellHazard = (
    snake: SnakeEntity,
    pt: Point,
    aliveList: SnakeEntity[]
  ): string | null => {
    if (
      settings.walls === 'SOLID' &&
      (pt.x < 0 || pt.x >= world.cols || pt.y < 0 || pt.y >= world.rows)
    ) {
      return 'Hit Arena Wall';
    }
    const isGhost = snake.powerUps.ghostTicks > 0;
    if (!isGhost && obstacleSet.has(`${pt.x},${pt.y}`)) {
      return 'Hit Stone Pillar';
    }
    if (!isGhost) {
      for (const other of aliveList) {
        const otherWillGrow = willGrow.get(other.id) ?? false;
        const bodySlice = otherWillGrow
          ? other.body
          : other.body.slice(0, Math.max(0, other.body.length - 1));
        if (bodySlice.some((seg) => samePoint(seg, pt))) {
          return other.id === snake.id ? 'Self Collision' : `Hit ${other.name}`;
        }
      }
    }
    return null;
  };

  const aliveSnakes = world.snakes.filter((s) => s.alive);

  // Evaluate hazards + Shield deflection
  for (const snake of aliveSnakes) {
    const nh = nextHeads.get(snake.id)!;
    const hazard = checkCellHazard(snake, nh, aliveSnakes);
    if (hazard) {
      if (snake.powerUps.shield) {
        // Attempt safe deflection to a perpendicular direction
        const perpDirs: Direction[] =
          snake.direction === 'LEFT' || snake.direction === 'RIGHT'
            ? ['UP', 'DOWN']
            : ['LEFT', 'RIGHT'];
        let deflected = false;
        for (const candDir of perpDirs) {
          const d = DIR_DELTA[candDir];
          let cx = snake.body[0].x + d.x;
          let cy = snake.body[0].y + d.y;
          if (settings.walls === 'WRAP') {
            cx = (cx + world.cols) % world.cols;
            cy = (cy + world.rows) % world.rows;
          }
          const candPt = { x: cx, y: cy };
          if (!checkCellHazard(snake, candPt, aliveSnakes)) {
            snake.direction = candDir;
            snake.inputQueue = [];
            nextHeads.set(snake.id, candPt);
            deflected = true;
            break;
          }
        }
        if (deflected) {
          snake.powerUps.shield = false;
          events.shieldSaved = true;
          world.screenShake = Math.max(world.screenShake, 7);
          spawnBurst(world.particles, snake.body[0], '#38BDF8', 18);
          world.popups.push({
            x: snake.body[0].x + 0.5,
            y: snake.body[0].y,
            text: 'SHIELD!',
            color: '#7DD3FC',
            life: 0,
            maxLife: 24,
          });
          continue;
        }
      }
      deathReasons.set(snake.id, hazard);
    }
  }

  // Head-on collisions across all alive snake pairs
  for (let i = 0; i < aliveSnakes.length; i++) {
    for (let j = i + 1; j < aliveSnakes.length; j++) {
      const s1 = aliveSnakes[i];
      const s2 = aliveSnakes[j];
      if (s1.powerUps.ghostTicks > 0 || s2.powerUps.ghostTicks > 0) continue;
      const nh1 = nextHeads.get(s1.id);
      const nh2 = nextHeads.get(s2.id);
      if (!nh1 || !nh2) continue;

      const sameCell = samePoint(nh1, nh2);
      const swappedHeads = samePoint(nh1, s2.body[0]) && samePoint(nh2, s1.body[0]);
      if (sameCell || swappedHeads) {
        if (s1.powerUps.shield && !s2.powerUps.shield) {
          s1.powerUps.shield = false;
          events.shieldSaved = true;
          spawnBurst(world.particles, nh1, '#38BDF8', 16);
          deathReasons.set(s2.id, 'Shield Bash');
        } else if (s2.powerUps.shield && !s1.powerUps.shield) {
          s2.powerUps.shield = false;
          events.shieldSaved = true;
          spawnBurst(world.particles, nh2, '#38BDF8', 16);
          deathReasons.set(s1.id, 'Shield Bash');
        } else {
          if (!deathReasons.has(s1.id)) deathReasons.set(s1.id, 'Head-On Collision');
          if (!deathReasons.has(s2.id)) deathReasons.set(s2.id, 'Head-On Collision');
        }
      }
    }
  }

  // Award Mega takedown bonus if snake crashed into another snake
  for (const snake of aliveSnakes) {
    const reason = deathReasons.get(snake.id);
    if (reason && reason.startsWith('Hit ') && settings.mode === 'MEGA') {
      const killerName = reason.slice(4);
      const killer = aliveSnakes.find((o) => o.name === killerName && o.id !== snake.id);
      if (killer) killer.score += 25;
    }
  }

  // Apply deaths & drop loot orbs in MEGA mode
  for (const snake of world.snakes) {
    if (!snake.alive) continue;
    const reason = deathReasons.get(snake.id);
    if (reason) {
      snake.alive = false;
      snake.deathReason = reason;
      snake.eliminatedAtTick = world.tick;
      events.crashed = true;
      world.screenShake = Math.max(world.screenShake, 10);
      const burstColor = snake.skin ? SKIN_BURST_COLOR[snake.skin] : '#3B82F6';
      spawnBurst(world.particles, snake.body[0], burstColor, 16);
      spawnBurst(world.particles, snake.body[0], '#FDE68A', 8);

      if (settings.mode === 'MEGA') {
        let dropped = 0;
        for (let bIdx = 1; bIdx < snake.body.length && dropped < 10; bIdx += 2) {
          const seg = snake.body[bIdx];
          if (
            seg.x >= 0 &&
            seg.x < world.cols &&
            seg.y >= 0 &&
            seg.y < world.rows &&
            !obstacleSet.has(`${seg.x},${seg.y}`)
          ) {
            world.foods.push({
              id: `loot-${world.tick}-${snake.id}-${bIdx}`,
              position: { x: seg.x, y: seg.y },
              kind: 'LOOT',
              spawnTick: world.tick,
              expiresAtTick: world.tick + 110,
            });
            dropped += 1;
          }
        }
      }
    }
  }

  for (const snake of world.snakes) {
    snake.prevBody = snake.body.map((seg) => ({ x: seg.x, y: seg.y }));
    snake.eatPulses = snake.eatPulses
      .map((idx) => idx + 1)
      .filter((idx) => idx < snake.body.length);
  }

  for (const snake of world.snakes) {
    if (!snake.alive) continue;
    const nh = nextHeads.get(snake.id)!;
    snake.body.unshift(nh);

    const foodHit = world.foods.find(
      (f) => !eatenFoodIds.has(f.id) && samePoint(f.position, nh)
    );

    if (foodHit) {
      eatenFoodIds.add(foodHit.id);

      if (isPowerUpKind(foodHit.kind)) {
        events.powerUpPickedBy.push(snake.id);
        snake.score += 15;
        if (foodHit.kind === 'SHIELD') {
          snake.powerUps.shield = true;
          spawnBurst(world.particles, nh, '#38BDF8', 14);
          world.popups.push({
            x: nh.x + 0.5,
            y: nh.y,
            text: 'SHIELD',
            color: '#7DD3FC',
            life: 0,
            maxLife: 24,
          });
        } else if (foodHit.kind === 'MAGNET') {
          snake.powerUps.magnetTicks = 90;
          spawnBurst(world.particles, nh, '#A855F7', 14);
          world.popups.push({
            x: nh.x + 0.5,
            y: nh.y,
            text: 'MAGNET',
            color: '#D8B4FE',
            life: 0,
            maxLife: 24,
          });
        } else if (foodHit.kind === 'FRENZY') {
          snake.powerUps.frenzyTicks = 95;
          spawnBurst(world.particles, nh, '#F59E0B', 14);
          world.popups.push({
            x: nh.x + 0.5,
            y: nh.y,
            text: '2× FRENZY',
            color: '#FDE68A',
            life: 0,
            maxLife: 24,
          });
        } else if (foodHit.kind === 'GHOST') {
          snake.powerUps.ghostTicks = 75;
          spawnBurst(world.particles, nh, '#E2E8F0', 14);
          world.popups.push({
            x: nh.x + 0.5,
            y: nh.y,
            text: 'GHOST',
            color: '#F8FAFC',
            life: 0,
            maxLife: 24,
          });
        }
        // Power-up orbs don't force extra body length unless growPending > 0
        if (snake.growPending > 0) {
          snake.growPending -= 1;
        } else {
          snake.body.pop();
        }
      } else {
        snake.eatPulses.push(0);
        snake.comboCount = snake.comboTimerTicks > 0 ? Math.min(5, snake.comboCount + 1) : 1;
        snake.comboTimerTicks = COMBO_WINDOW_TICKS;
        events.highestCombo = Math.max(events.highestCombo, snake.comboCount);

        const frenzyMult = snake.powerUps.frenzyTicks > 0 ? 2 : 1;
        const comboBonus = snake.comboCount > 1 ? snake.comboCount : 1;

        if (foodHit.kind === 'GOLDEN') {
          const pts = 30 * frenzyMult;
          snake.score += pts;
          snake.applesEaten += 1;
          snake.growPending += 1;
          events.ateGoldenBy.push(snake.id);
          spawnBurst(world.particles, nh, '#FBBF24', 16);
          world.popups.push({
            x: nh.x + 0.5,
            y: nh.y,
            text: `+${pts}`,
            color: '#FEF08A',
            life: 0,
            maxLife: 24,
          });
        } else if (foodHit.kind === 'LOOT') {
          const pts = 20 * frenzyMult;
          snake.score += pts;
          snake.applesEaten += 1;
          events.ateGoldenBy.push(snake.id);
          spawnBurst(world.particles, nh, '#38BDF8', 10);
          world.popups.push({
            x: nh.x + 0.5,
            y: nh.y,
            text: `+${pts}`,
            color: '#BAE6FD',
            life: 0,
            maxLife: 20,
          });
        } else {
          const pts = 10 * comboBonus * frenzyMult;
          snake.score += pts;
          snake.applesEaten += 1;
          events.ateAppleBy.push(snake.id);
          const burstCol = foodHit.fruit ? FRUIT_BURST_COLOR[foodHit.fruit] : '#EF4444';
          spawnBurst(world.particles, nh, burstCol, 10);
          world.popups.push({
            x: nh.x + 0.5,
            y: nh.y,
            text: snake.comboCount > 1 ? `+${pts} ×${snake.comboCount}` : `+${pts}`,
            color: snake.comboCount >= 3 ? '#FDE047' : '#FFFFFF',
            life: 0,
            maxLife: 22,
          });
        }
      }
    } else if (snake.growPending > 0) {
      snake.growPending -= 1;
    } else {
      snake.body.pop();
    }
  }

  if (eatenFoodIds.size > 0) {
    world.foods = world.foods.filter((f) => !eatenFoodIds.has(f.id));
  }

  const desiredApples = getDesiredAppleCount(world.cols, world.rows, settings.mode);
  const activeApples = world.foods.filter((f) => f.kind === 'APPLE').length;
  for (let i = activeApples; i < desiredApples; i++) {
    const pos = findFreeCell(
      world.cols,
      world.rows,
      world.snakes,
      world.foods,
      world.obstacles,
      world.portals
    );
    if (pos) {
      foodsPush(world.foods, pos, world.tick, i, settings.fruit);
    }
  }

  const maxGoldens = settings.mode === 'MEGA' ? 3 : 1;
  const activeGoldens = world.foods.filter((f) => f.kind === 'GOLDEN').length;
  if (activeGoldens < maxGoldens && world.tick > 25 && world.tick % 55 === 0) {
    const pos = findFreeCell(
      world.cols,
      world.rows,
      world.snakes,
      world.foods,
      world.obstacles,
      world.portals
    );
    if (pos) {
      world.foods.push({
        id: `golden-${world.tick}-${activeGoldens}`,
        position: pos,
        kind: 'GOLDEN',
        spawnTick: world.tick,
        expiresAtTick: world.tick + (settings.mode === 'MEGA' ? 120 : 55),
      });
    }
  }

  // Spawn Ultra Power-Ups if enabled
  if (settings.powerUpsEnabled) {
    const maxPowerUps = settings.mode === 'MEGA' ? 3 : 1;
    const activePowerUps = world.foods.filter((f) => isPowerUpKind(f.kind)).length;
    if (activePowerUps < maxPowerUps && world.tick > 35 && world.tick % 72 === 0) {
      const pos = findFreeCell(
        world.cols,
        world.rows,
        world.snakes,
        world.foods,
        world.obstacles,
        world.portals
      );
      if (pos) {
        const kind = POWER_UP_KINDS[Math.floor(Math.random() * POWER_UP_KINDS.length)];
        world.foods.push({
          id: `pw-${world.tick}-${kind}`,
          position: pos,
          kind,
          spawnTick: world.tick,
          expiresAtTick: world.tick + (settings.mode === 'MEGA' ? 130 : 80),
        });
      }
    }
  }

  if (settings.mode === '1P') {
    if (!world.snakes[0].alive) {
      events.roundEnded = true;
      world.roundOutcome = {
        winner: null,
        reason: world.snakes[0].deathReason || 'Game Over',
      };
    }
  } else if (settings.mode === '2P') {
    const s1 = world.snakes[0];
    const s2 = world.snakes[1];
    if (!s1.alive && !s2.alive) {
      events.roundEnded = true;
      world.roundOutcome = {
        winner: 'DRAW',
        reason:
          s1.deathReason === s2.deathReason
            ? s1.deathReason || 'Simultaneous Crash'
            : 'Simultaneous Crash',
      };
    } else if (!s1.alive) {
      events.roundEnded = true;
      world.roundOutcome = {
        winner: 2,
        reason: `Player 1 · ${s1.deathReason}`,
      };
    } else if (!s2.alive) {
      events.roundEnded = true;
      world.roundOutcome = {
        winner: 1,
        reason: `Player 2 · ${s2.deathReason}`,
      };
    }
  } else {
    const remaining = world.snakes.filter((s) => s.alive);
    if (world.snakes.length >= 2 && remaining.length <= 1) {
      events.roundEnded = true;
      if (remaining.length === 1) {
        world.roundOutcome = {
          winner: remaining[0].id,
          reason: `${remaining[0].name} is the Last Viper Standing`,
        };
      } else {
        const standings = computeMegaStandings(world);
        world.roundOutcome = {
          winner: standings[0]?.snakeId ?? 'DRAW',
          reason: standings[0]
            ? `${standings[0].name} takes 1st Place`
            : 'All Vipers Crashed',
        };
      }
    } else if (world.snakes.length === 1 && remaining.length === 0) {
      events.roundEnded = true;
      world.roundOutcome = {
        winner: null,
        reason: world.snakes[0].deathReason || 'Run Ended',
      };
    }
  }

  return events;
}

export function computeMegaStandings(world: EngineWorld): MegaStanding[] {
  const sorted = [...world.snakes].sort((a, b) => {
    if (a.alive !== b.alive) return a.alive ? -1 : 1;
    if (a.alive && b.alive) {
      if (b.score !== a.score) return b.score - a.score;
      if (b.body.length !== a.body.length) return b.body.length - a.body.length;
      return b.applesEaten - a.applesEaten;
    }
    const tickA = a.eliminatedAtTick ?? 0;
    const tickB = b.eliminatedAtTick ?? 0;
    if (tickB !== tickA) return tickB - tickA;
    if (b.score !== a.score) return b.score - a.score;
    return b.body.length - a.body.length;
  });

  return sorted.map((s, idx) => ({
    rank: idx + 1,
    snakeId: s.id,
    playerId: s.playerId || `p-${s.id}`,
    name: s.name,
    skin: s.skin || 'LIME',
    isBot: Boolean(s.isBot),
    score: s.score,
    applesEaten: s.applesEaten,
    length: s.body.length,
    alive: s.alive,
    eliminatedAtTick: s.eliminatedAtTick,
    deathReason: s.deathReason,
  }));
}

export function pickBotDirection(
  world: EngineWorld,
  bot: SnakeEntity,
  walls: WallMode
): Direction | null {
  if (!bot.alive || bot.body.length === 0) return null;

  const head = bot.body[0];
  const occupied = new Set<string>();
  if (bot.powerUps.ghostTicks <= 0) {
    for (const obs of world.obstacles) occupied.add(`${obs.x},${obs.y}`);
    for (const s of world.snakes) {
      if (!s.alive) continue;
      for (let i = 0; i < s.body.length - 1; i++) {
        occupied.add(`${s.body[i].x},${s.body[i].y}`);
      }
    }
  }

  let targetFood: Point | null = null;
  let bestScore = Infinity;
  for (const f of world.foods) {
    let dx = Math.abs(f.position.x - head.x);
    let dy = Math.abs(f.position.y - head.y);
    if (walls === 'WRAP') {
      dx = Math.min(dx, world.cols - dx);
      dy = Math.min(dy, world.rows - dy);
    }
    const dist = dx + dy;
    const weight =
      f.kind === 'GOLDEN'
        ? dist * 0.55
        : isPowerUpKind(f.kind)
        ? dist * 0.62
        : f.kind === 'LOOT'
        ? dist * 0.7
        : dist;
    if (weight < bestScore) {
      bestScore = weight;
      targetFood = f.position;
    }
  }

  const validDirs = ALL_DIRS.filter((dir) => {
    if (dir === OPPOSITE_DIR[bot.direction]) return false;
    const d = DIR_DELTA[dir];
    let nx = head.x + d.x;
    let ny = head.y + d.y;
    if (walls === 'WRAP') {
      nx = (nx + world.cols) % world.cols;
      ny = (ny + world.rows) % world.rows;
    } else if (nx < 0 || nx >= world.cols || ny < 0 || ny >= world.rows) {
      return false;
    }
    if (occupied.has(`${nx},${ny}`)) return false;
    return true;
  });

  if (validDirs.length === 0) return null;

  let chosen = validDirs[0];
  let bestUtility = -Infinity;

  for (const dir of validDirs) {
    const d = DIR_DELTA[dir];
    let nx = head.x + d.x;
    let ny = head.y + d.y;
    if (walls === 'WRAP') {
      nx = (nx + world.cols) % world.cols;
      ny = (ny + world.rows) % world.rows;
    }

    let openNeighbors = 0;
    for (const nd of ALL_DIRS) {
      const dd = DIR_DELTA[nd];
      let cx = nx + dd.x;
      let cy = ny + dd.y;
      if (walls === 'WRAP') {
        cx = (cx + world.cols) % world.cols;
        cy = (cy + world.rows) % world.rows;
      } else if (cx < 0 || cx >= world.cols || cy < 0 || cy >= world.rows) {
        continue;
      }
      if (!occupied.has(`${cx},${cy}`)) openNeighbors += 1;
    }

    let foodTerm = 0;
    if (targetFood) {
      let fdx = Math.abs(targetFood.x - nx);
      let fdy = Math.abs(targetFood.y - ny);
      if (walls === 'WRAP') {
        fdx = Math.min(fdx, world.cols - fdx);
        fdy = Math.min(fdy, world.rows - fdy);
      }
      foodTerm = -(fdx + fdy);
    }

    const inertiaBonus = dir === bot.direction ? 0.35 : 0;
    const utility = openNeighbors * 8 + foodTerm + inertiaBonus + (Math.random() - 0.5) * 0.4;
    if (utility > bestUtility) {
      bestUtility = utility;
      chosen = dir;
    }
  }

  return chosen === bot.direction ? null : chosen;
}

function foodsPush(
  foods: FoodItem[],
  pos: Point,
  tick: number,
  idx: number,
  fruitSetting?: FruitType
) {
  foods.push({
    id: `apple-${tick}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    position: pos,
    kind: 'APPLE',
    fruit: resolveFruitForSpawn(fruitSetting),
    spawnTick: tick,
  });
}

export function stepVisualEffects(world: EngineWorld): void {
  if (world.screenShake > 0) {
    world.screenShake = Math.max(0, world.screenShake * 0.8 - 0.25);
  }

  const nextParticles: Particle[] = [];
  for (const p of world.particles) {
    p.x += p.vx;
    p.y += p.vy;
    p.vx *= 0.92;
    p.vy *= 0.92;
    p.life += 1;
    if (p.life < p.maxLife) {
      nextParticles.push(p);
    }
  }
  world.particles = nextParticles;

  const nextPopups: ScorePopup[] = [];
  for (const pop of world.popups) {
    pop.y -= 0.035;
    pop.life += 1;
    if (pop.life < pop.maxLife) {
      nextPopups.push(pop);
    }
  }
  world.popups = nextPopups;
}
