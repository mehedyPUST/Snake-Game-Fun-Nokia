import {
  ArenaMap,
  Direction,
  EngineWorld,
  FoodItem,
  GameSettings,
  GridSize,
  Particle,
  Point,
  ScorePopup,
  SnakeEntity,
  SpeedPreset,
} from '../types/game';

export const DEFAULT_GRID: GridSize = { cols: 32, rows: 20 };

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
  return Math.max(minMs, base - Math.floor(totalApplesEaten * 1.1));
}

export function getLevelNumber(totalApplesEaten: number): number {
  return 1 + Math.floor(totalApplesEaten / 5);
}

export function buildObstacles(map: ArenaMap, cols: number, rows: number): Point[] {
  if (map === 'OPEN') return [];

  // Place 4 symmetric 2x2 stone pillars well clear of the horizontal center spawn row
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

  // Ensure no pillar ever touches the spawn lane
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
  const { cols, rows } = gridSize;
  const obstacles = buildObstacles(settings.map, cols, rows);
  const midY = Math.floor(rows / 2);

  const p1HeadX = settings.mode === '1P' ? Math.max(5, Math.floor(cols * 0.3)) : Math.max(4, Math.floor(cols * 0.22));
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

export function queueSnakeTurn(snake: SnakeEntity, nextDir: Direction): boolean {
  if (!snake.alive) return false;
  const lastPlannedDir =
    snake.inputQueue.length > 0
      ? snake.inputQueue[snake.inputQueue.length - 1]
      : snake.direction;

  if (nextDir === lastPlannedDir || OPPOSITE_DIR[lastPlannedDir] === nextDir) {
    return false;
  }
  if (snake.inputQueue.length >= 2) {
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
  ateAppleBy: (1 | 2)[];
  ateGoldenBy: (1 | 2)[];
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

  const nextHeads = new Map<1 | 2, Point>();
  const willGrow = new Map<1 | 2, boolean>();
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

  const deathReasons = new Map<1 | 2, string>();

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
    if (world.obstacles.some((obs) => samePoint(obs, nh))) {
      deathReasons.set(snake.id, 'Hit Stone Pillar');
      continue;
    }
  }

  if (world.snakes.length === 2) {
    const s1 = world.snakes[0];
    const s2 = world.snakes[1];
    const nh1 = nextHeads.get(1);
    const nh2 = nextHeads.get(2);
    if (nh1 && nh2) {
      const sameCell = samePoint(nh1, nh2);
      const swappedHeads =
        samePoint(nh1, s2.body[0]) && samePoint(nh2, s1.body[0]);
      if (sameCell || swappedHeads) {
        if (!deathReasons.has(1)) deathReasons.set(1, 'Head-On Collision');
        if (!deathReasons.has(2)) deathReasons.set(2, 'Head-On Collision');
      }
    }
  }

  for (const snake of world.snakes) {
    if (!snake.alive || deathReasons.has(snake.id)) continue;
    const nh = nextHeads.get(snake.id)!;

    for (const other of world.snakes) {
      const otherWillGrow = willGrow.get(other.id) ?? false;
      const bodySlice = otherWillGrow
        ? other.body
        : other.body.slice(0, Math.max(0, other.body.length - 1));

      if (bodySlice.some((seg) => samePoint(seg, nh))) {
        deathReasons.set(
          snake.id,
          other.id === snake.id ? 'Self Collision' : `Hit ${other.name}`
        );
        break;
      }
    }
  }

  for (const snake of world.snakes) {
    if (!snake.alive) continue;
    const reason = deathReasons.get(snake.id);
    if (reason) {
      snake.alive = false;
      snake.deathReason = reason;
      events.crashed = true;
      const color = snake.id === 1 ? '#3B82F6' : '#EF4444';
      spawnBurst(world.particles, snake.body[0], color, 16);
      spawnBurst(world.particles, snake.body[0], '#FDE68A', 8);
    }
  }

  for (const snake of world.snakes) {
    snake.prevBody = snake.body.map((seg) => ({ x: seg.x, y: seg.y }));
    // Advance digestive pulses down the snake's body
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

  const desiredApples = settings.mode === '2P' ? 2 : 1;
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

  const hasGolden = world.foods.some((f) => f.kind === 'GOLDEN');
  if (!hasGolden && world.tick > 30 && world.tick % 65 === 0) {
    const pos = findFreeCell(
      world.cols,
      world.rows,
      world.snakes,
      world.foods,
      world.obstacles
    );
    if (pos) {
      world.foods.push({
        id: `golden-${world.tick}`,
        position: pos,
        kind: 'GOLDEN',
        spawnTick: world.tick,
        expiresAtTick: world.tick + 55,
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
  } else {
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
  }

  return events;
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
