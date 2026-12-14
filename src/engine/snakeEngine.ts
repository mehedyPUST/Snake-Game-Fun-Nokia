import {
  ArenaMap,
  Direction,
  EngineWorld,
  FoodItem,
  GameSettings,
  Particle,
  Point,
  ScorePopup,
  SnakeEntity,
  SpeedPreset,
} from '../types/game';

export const GRID_COLS = 28;
export const GRID_ROWS = 20;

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

export function getTickIntervalMs(speed: SpeedPreset, totalApplesEaten: number): number {
  const base = speed === 'CHILL' ? 128 : speed === 'ARCADE' ? 96 : 68;
  const minMs = speed === 'CHILL' ? 78 : speed === 'ARCADE' ? 56 : 44;
  // Gentle progressive speed-up every apple eaten
  return Math.max(minMs, base - Math.floor(totalApplesEaten * 1.15));
}

export function getLevelNumber(totalApplesEaten: number): number {
  return 1 + Math.floor(totalApplesEaten / 5);
}

export function buildObstacles(map: ArenaMap): Point[] {
  if (map === 'OPEN') return [];
  // 4 symmetric 2x2 arcade pillars well clear of center spawn lanes (rows 9-11)
  return [
    // Top-left pillar
    { x: 6, y: 4 },
    { x: 7, y: 4 },
    { x: 6, y: 5 },
    { x: 7, y: 5 },
    // Top-right pillar
    { x: 20, y: 4 },
    { x: 21, y: 4 },
    { x: 20, y: 5 },
    { x: 21, y: 5 },
    // Bottom-left pillar
    { x: 6, y: 14 },
    { x: 7, y: 14 },
    { x: 6, y: 15 },
    { x: 7, y: 15 },
    // Bottom-right pillar
    { x: 20, y: 14 },
    { x: 21, y: 14 },
    { x: 20, y: 15 },
    { x: 21, y: 15 },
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

export function createInitialWorld(settings: GameSettings): EngineWorld {
  const obstacles = buildObstacles(settings.map);
  const snakes: SnakeEntity[] =
    settings.mode === '1P'
      ? [
          {
            id: 1,
            name: 'Player 1',
            body: [
              { x: 8, y: 10 },
              { x: 7, y: 10 },
              { x: 6, y: 10 },
              { x: 5, y: 10 },
            ],
            prevBody: [
              { x: 8, y: 10 },
              { x: 7, y: 10 },
              { x: 6, y: 10 },
              { x: 5, y: 10 },
            ],
            direction: 'RIGHT',
            inputQueue: [],
            growPending: 0,
            score: 0,
            applesEaten: 0,
            alive: true,
          },
        ]
      : [
          {
            id: 1,
            name: 'Player 1',
            body: [
              { x: 5, y: 10 },
              { x: 4, y: 10 },
              { x: 3, y: 10 },
              { x: 2, y: 10 },
            ],
            prevBody: [
              { x: 5, y: 10 },
              { x: 4, y: 10 },
              { x: 3, y: 10 },
              { x: 2, y: 10 },
            ],
            direction: 'RIGHT',
            inputQueue: [],
            growPending: 0,
            score: 0,
            applesEaten: 0,
            alive: true,
          },
          {
            id: 2,
            name: 'Player 2',
            body: [
              { x: 22, y: 10 },
              { x: 23, y: 10 },
              { x: 24, y: 10 },
              { x: 25, y: 10 },
            ],
            prevBody: [
              { x: 22, y: 10 },
              { x: 23, y: 10 },
              { x: 24, y: 10 },
              { x: 25, y: 10 },
            ],
            direction: 'LEFT',
            inputQueue: [],
            growPending: 0,
            score: 0,
            applesEaten: 0,
            alive: true,
          },
        ];

  const foods: FoodItem[] = [];
  const targetApples = settings.mode === '2P' ? 2 : 1;
  for (let i = 0; i < targetApples; i++) {
    const pos = findFreeCell(GRID_COLS, GRID_ROWS, snakes, foods, obstacles);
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
    cols: GRID_COLS,
    rows: GRID_ROWS,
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
      size: 2 + Math.floor(Math.random() * 3),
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

  // Expire timed golden bonus food
  world.foods = world.foods.filter(
    (f) => f.expiresAtTick === undefined || world.tick < f.expiresAtTick
  );

  // 1. Resolve each alive snake's direction & proposed next head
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

    // Check if next head lands on food
    const foodHit = world.foods.find((f) => samePoint(f.position, headPoint));
    const grows = Boolean(foodHit) || snake.growPending > 0;
    willGrow.set(snake.id, grows);
  }

  // 2. Determine collisions cleanly and simultaneously
  const deathReasons = new Map<1 | 2, string>();

  // First check wall & obstacle collisions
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

  // Head-to-head collision check (both move into same square, or swap heads)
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

  // Body collision check (excluding each snake's vacating tail if it isn't growing)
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

  // 3. Apply deaths or advance movement
  for (const snake of world.snakes) {
    if (!snake.alive) continue;
    const reason = deathReasons.get(snake.id);
    if (reason) {
      snake.alive = false;
      snake.deathReason = reason;
      events.crashed = true;
      const color = snake.id === 1 ? '#F59E0B' : '#10B981';
      spawnBurst(world.particles, snake.body[0], color, 16);
      spawnBurst(world.particles, snake.body[0], '#FDE68A', 8);
    }
  }

  // Snapshot previous body positions before applying movement
  for (const snake of world.snakes) {
    snake.prevBody = snake.body.map((seg) => ({ x: seg.x, y: seg.y }));
  }

  // Advance surviving snakes
  for (const snake of world.snakes) {
    if (!snake.alive) continue;
    const nh = nextHeads.get(snake.id)!;
    snake.body.unshift(nh);

    const foodHit = world.foods.find(
      (f) => !eatenFoodIds.has(f.id) && samePoint(f.position, nh)
    );

    if (foodHit) {
      eatenFoodIds.add(foodHit.id);
      if (foodHit.kind === 'GOLDEN') {
        snake.score += 30;
        snake.applesEaten += 1;
        snake.growPending += 1; // +1 extra on top of keeping tail = +2 total
        events.ateGoldenBy.push(snake.id);
        spawnBurst(world.particles, nh, '#FBBF24', 14);
        world.popups.push({
          x: nh.x + 0.5,
          y: nh.y,
          text: '+30',
          color: '#FDE047',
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
          color: snake.id === 1 ? '#FCD34D' : '#6EE7B7',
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

  // Remove eaten foods & maintain apple count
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
      world.foods.push({
        id: `apple-${world.tick}-${i}-${Math.random().toString(36).slice(2, 6)}`,
        position: pos,
        kind: 'APPLE',
        spawnTick: world.tick,
      });
    }
  }

  // Periodically spawn a Golden Bonus Berry every ~60 ticks if none active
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

  // 4. Evaluate round end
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
        reason: s1.deathReason === s2.deathReason ? (s1.deathReason || 'Simultaneous Crash') : 'Simultaneous Crash',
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
