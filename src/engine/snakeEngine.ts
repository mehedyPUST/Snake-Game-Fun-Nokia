import type {
  ArenaMap,
  Direction,
  EngineWorld,
  FoodItem,
  GameSettings,
  GridSize,
  MegaArenaSize,
  MegaStanding,
  Particle,
  Point,
  RoomConfig,
  RoomParticipant,
  ScorePopup,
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
  return Math.max(minMs, base - Math.floor(totalApplesEaten * 0.9));
}

export function getLevelNumber(totalApplesEaten: number): number {
  return 1 + Math.floor(totalApplesEaten / 5);
}

export function buildObstacles(map: ArenaMap, cols: number, rows: number, isMega = false): Point[] {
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

    // Symmetric tactical monoliths across the mega arena sectors
    const sectorsX = [0.2, 0.38, 0.62, 0.8];
    const sectorsY = [0.22, 0.5, 0.78];
    for (const fx of sectorsX) {
      for (const fy of sectorsY) {
        // Leave dead-center cross lane slightly more open
        if (Math.abs(fx - 0.5) < 0.15 && Math.abs(fy - 0.5) < 0.1) continue;
        const cx = Math.floor(cols * fx);
        const cy = Math.floor(rows * fy);
        addBlock(cx - 1, cy - 1, 2, 2);
      }
    }

    // Center cross-guard pillars around the Golden Orb zone
    const midX = Math.floor(cols / 2);
    const midY = Math.floor(rows / 2);
    addBlock(midX - 6, midY - 4, 2, 2);
    addBlock(midX + 4, midY - 4, 2, 2);
    addBlock(midX - 6, midY + 2, 2, 2);
    addBlock(midX + 4, midY + 2, 2, 2);

    return obstacles;
  }

  // Standard 1P/2P: 4 symmetric 2x2 stone pillars clear of horizontal center spawn row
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

function samePoint(a: Point, b: Point): boolean {
  return a.x === b.x && a.y === b.y;
}

function findFreeCell(
  cols: number,
  rows: number,
  snakes: SnakeEntity[],
  foods: FoodItem[],
  obstacles: Point[]
): Point | null {
  const occupied = new Set<string>();
  for (const obs of obstacles) occupied.add(`${obs.x},${obs.y}`);
  for (const s of snakes) {
    for (const seg of s.body) occupied.add(`${seg.x},${seg.y}`);
  }
  for (const f of foods) {
    occupied.add(`${f.position.x},${f.position.y}`);
  }

  // Fast random probe first for massive arenas (100x70+)
  if (cols * rows > 1600) {
    for (let attempt = 0; attempt < 180; attempt++) {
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
  gridSize: GridSize = DEFAULT_GRID
): EngineWorld {
  if (settings.mode === 'MEGA') {
    const megaDims = MEGA_ARENA_DIMENSIONS[settings.megaSize || 'MASSIVE'];
    return createMegaWorld(
      [
        { playerId: 'preview-1', name: 'Viper 1', skin: 'LIME', ready: true, isHost: true },
        { playerId: 'preview-2', name: 'Cobalt', skin: 'AZURE', ready: true, isHost: false },
        { playerId: 'preview-3', name: 'Crimson', skin: 'CRIMSON', ready: true, isHost: false },
      ],
      {
        arenaSize: settings.megaSize || 'MASSIVE',
        speed: settings.speed,
        walls: settings.walls,
        map: settings.map,
        durationSec: settings.megaDuration || 120,
        botCount: 3,
      },
      megaDims
    );
  }

  const { cols, rows } = gridSize;
  const obstacles = buildObstacles(settings.map, cols, rows, false);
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

  const snakes: SnakeEntity[] =
    settings.mode === '1P'
      ? [
          {
            id: 1,
            name: 'Player 1',
            skin: 'LIME',
            body: p1Body,
            prevBody: p1Body.map((p) => ({ ...p })),
            direction: 'RIGHT',
            inputQueue: [],
            growPending: 0,
            score: 0,
            applesEaten: 0,
            alive: true,
            eatPulses: [],
          },
        ]
      : [
          {
            id: 1,
            name: 'Player 1',
            skin: 'LIME',
            body: p1Body,
            prevBody: p1Body.map((p) => ({ ...p })),
            direction: 'RIGHT',
            inputQueue: [],
            growPending: 0,
            score: 0,
            applesEaten: 0,
            alive: true,
            eatPulses: [],
          },
          {
            id: 2,
            name: 'Player 2',
            skin: 'AZURE',
            body: p2Body,
            prevBody: p2Body.map((p) => ({ ...p })),
            direction: 'LEFT',
            inputQueue: [],
            growPending: 0,
            score: 0,
            applesEaten: 0,
            alive: true,
            eatPulses: [],
          },
        ];

  const foods: FoodItem[] = [];
  const targetApples = settings.mode === '2P' ? 2 : 1;
  for (let i = 0; i < targetApples; i++) {
    const pos = findFreeCell(cols, rows, snakes, foods, obstacles);
    if (pos) {
      foods.push({
        id: `apple-init-${i}`,
        position: pos,
        kind: 'APPLE',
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
    particles: [],
    popups: [],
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
    isBot: boolean;
  }[] = participants.map((p) => ({
    playerId: p.playerId,
    name: p.name,
    skin: p.skin,
    isBot: false,
  }));

  const usedSkins = new Set(entries.map((e) => e.skin));
  const maxTotal = 8;
  const botsToAdd = Math.max(0, Math.min(config.botCount, maxTotal - entries.length));
  for (let b = 0; b < botsToAdd; b++) {
    const skin =
      SNAKE_SKIN_ORDER.find((s) => !usedSkins.has(s)) ??
      SNAKE_SKIN_ORDER[(entries.length + b) % SNAKE_SKIN_ORDER.length];
    usedSkins.add(skin);
    entries.push({
      playerId: `bot-${b + 1}`,
      name: `${BOT_NAMES[b % BOT_NAMES.length]}`,
      skin,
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

    // Point inward toward center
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

    return {
      id: idx + 1,
      playerId: entry.playerId,
      name: entry.name,
      skin: entry.skin,
      isBot: entry.isBot,
      body,
      prevBody: body.map((p) => ({ ...p })),
      direction: dir,
      inputQueue: [],
      growPending: 0,
      score: 0,
      applesEaten: 0,
      alive: true,
      eatPulses: [],
    };
  });

  // Clear any obstacle touching spawn heads
  const cleanObstacles = obstacles.filter((o) => obstacleSet.has(`${o.x},${o.y}`));

  const foods: FoodItem[] = [];
  const targetApples = getDesiredAppleCount(cols, rows, 'MEGA');
  for (let i = 0; i < targetApples; i++) {
    const pos = findFreeCell(cols, rows, snakes, foods, cleanObstacles);
    if (pos) {
      foods.push({
        id: `apple-mega-${i}`,
        position: pos,
        kind: 'APPLE',
        spawnTick: 0,
      });
    }
  }

  for (let g = 0; g < 2; g++) {
    const pos = findFreeCell(cols, rows, snakes, foods, cleanObstacles);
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
    particles: [],
    popups: [],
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
  crashed: boolean;
  roundEnded: boolean;
}

export function stepWorld(world: EngineWorld, settings: GameSettings): TickEvents {
  world.tick += 1;
  const events: TickEvents = {
    ateAppleBy: [],
    ateGoldenBy: [],
    crashed: false,
    roundEnded: false,
  };

  world.foods = world.foods.filter(
    (f) => f.expiresAtTick === undefined || world.tick < f.expiresAtTick
  );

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

    const headPoint = { x: nx, y: ny };
    nextHeads.set(snake.id, headPoint);

    const foodHit = world.foods.find((f) => samePoint(f.position, headPoint));
    const grows = Boolean(foodHit) || snake.growPending > 0;
    willGrow.set(snake.id, grows);
  }

  const obstacleSet = new Set(world.obstacles.map((o) => `${o.x},${o.y}`));
  const deathReasons = new Map<number, string>();

  for (const snake of world.snakes) {
    if (!snake.alive) continue;
    const nh = nextHeads.get(snake.id)!;
    if (
      settings.walls === 'SOLID' &&
      (nh.x < 0 || nh.x >= world.cols || nh.y < 0 || nh.y >= world.rows)
    ) {
      deathReasons.set(snake.id, 'Hit Arena Wall');
      continue;
    }
    if (obstacleSet.has(`${nh.x},${nh.y}`)) {
      deathReasons.set(snake.id, 'Hit Stone Pillar');
      continue;
    }
  }

  // Head-on collisions across all alive snake pairs
  const aliveSnakes = world.snakes.filter((s) => s.alive);
  for (let i = 0; i < aliveSnakes.length; i++) {
    for (let j = i + 1; j < aliveSnakes.length; j++) {
      const s1 = aliveSnakes[i];
      const s2 = aliveSnakes[j];
      const nh1 = nextHeads.get(s1.id);
      const nh2 = nextHeads.get(s2.id);
      if (!nh1 || !nh2) continue;

      const sameCell = samePoint(nh1, nh2);
      const swappedHeads = samePoint(nh1, s2.body[0]) && samePoint(nh2, s1.body[0]);
      if (sameCell || swappedHeads) {
        if (!deathReasons.has(s1.id)) deathReasons.set(s1.id, 'Head-On Collision');
        if (!deathReasons.has(s2.id)) deathReasons.set(s2.id, 'Head-On Collision');
      }
    }
  }

  // Body collisions across all snakes
  for (const snake of aliveSnakes) {
    if (deathReasons.has(snake.id)) continue;
    const nh = nextHeads.get(snake.id)!;

    for (const other of aliveSnakes) {
      const otherWillGrow = willGrow.get(other.id) ?? false;
      const bodySlice = otherWillGrow
        ? other.body
        : other.body.slice(0, Math.max(0, other.body.length - 1));

      if (bodySlice.some((seg) => samePoint(seg, nh))) {
        deathReasons.set(
          snake.id,
          other.id === snake.id ? 'Self Collision' : `Hit ${other.name}`
        );
        if (other.id !== snake.id && settings.mode === 'MEGA') {
          other.score += 25;
        }
        break;
      }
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
      snake.eatPulses.push(0);
      if (foodHit.kind === 'GOLDEN') {
        snake.score += 30;
        snake.applesEaten += 1;
        snake.growPending += 1;
        events.ateGoldenBy.push(snake.id);
        spawnBurst(world.particles, nh, '#FBBF24', 14);
        world.popups.push({
          x: nh.x + 0.5,
          y: nh.y,
          text: '+30',
          color: '#FEF08A',
          life: 0,
          maxLife: 24,
        });
      } else if (foodHit.kind === 'LOOT') {
        snake.score += 20;
        snake.applesEaten += 1;
        events.ateGoldenBy.push(snake.id);
        spawnBurst(world.particles, nh, '#38BDF8', 10);
        world.popups.push({
          x: nh.x + 0.5,
          y: nh.y,
          text: '+20',
          color: '#BAE6FD',
          life: 0,
          maxLife: 20,
        });
      } else {
        snake.score += 10;
        snake.applesEaten += 1;
        events.ateAppleBy.push(snake.id);
        spawnBurst(world.particles, nh, '#EF4444', 10);
        world.popups.push({
          x: nh.x + 0.5,
          y: nh.y,
          text: '+10',
          color: '#FFFFFF',
          life: 0,
          maxLife: 20,
        });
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
      world.obstacles
    );
    if (pos) {
      foodsPush(world.foods, pos, world.tick, i);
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
      world.obstacles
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
    // MEGA mode: ends when 1 or 0 snakes survive (if started with >=2 snakes)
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
  for (const obs of world.obstacles) occupied.add(`${obs.x},${obs.y}`);
  for (const s of world.snakes) {
    if (!s.alive) continue;
    for (let i = 0; i < s.body.length - 1; i++) {
      occupied.add(`${s.body[i].x},${s.body[i].y}`);
    }
  }

  // Find nearest high-value or regular food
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
    const weight = f.kind === 'GOLDEN' ? dist * 0.55 : f.kind === 'LOOT' ? dist * 0.7 : dist;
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

  // Score each safe move by lookahead space + food proximity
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

    // Count open neighbor cells (avoid dead ends)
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

function foodsPush(foods: FoodItem[], pos: Point, tick: number, idx: number) {
  foods.push({
    id: `apple-${tick}-${idx}-${Math.random().toString(36).slice(2, 6)}`,
    position: pos,
    kind: 'APPLE',
    spawnTick: tick,
  });
}

export function stepVisualEffects(world: EngineWorld): void {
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
