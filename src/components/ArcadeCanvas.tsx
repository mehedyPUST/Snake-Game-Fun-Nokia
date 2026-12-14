import React, { useEffect, useRef } from 'react';
import {
  Direction,
  DisplayTheme,
  EngineWorld,
  GameSettings,
  GameState,
  Point,
} from '../types/game';

interface ArcadeCanvasProps {
  worldRef: React.MutableRefObject<EngineWorld>;
  tickProgressRef: React.MutableRefObject<number>;
  settings: GameSettings;
  gameState: GameState;
  frameTrigger: number;
  onSwipeTurn: (player: 1 | 2, dir: Direction) => void;
  onContainerResize: (width: number, height: number) => void;
}

interface SwipeRipple {
  x: number;
  y: number;
  dir: Direction;
  player: 1 | 2;
  life: number;
  maxLife: number;
}

interface ActivePointer {
  startX: number;
  startY: number;
  player: 1 | 2;
}

interface ThemePalette {
  bgCenter: string;
  bgEdge: string;
  gridLine: string;
  lcdDot: string;
  solidBorder: string;
  wrapBorder: string;
  shadowColor: string;
  p1: SnakePalette;
  p2: SnakePalette;
  obstacleTop: string;
  obstacleBottom: string;
  obstacleRim: string;
  obstacleCenter: string;
  popupBg: string;
}

interface SnakePalette {
  baseLight: string;
  baseMid: string;
  baseDark: string;
  pattern: string;
  belly: string;
  iris: string;
  ripple: string;
}

const PALETTES: Record<DisplayTheme, ThemePalette> = {
  NOKIA_CLASSIC: {
    bgCenter: '#A9CE49',
    bgEdge: '#7EA328',
    gridLine: 'rgba(20, 42, 6, 0.075)',
    lcdDot: 'rgba(18, 38, 4, 0.055)',
    solidBorder: '#1A2E05',
    wrapBorder: 'rgba(26, 46, 5, 0.45)',
    shadowColor: 'rgba(18, 36, 4, 0.34)',
    p1: {
      baseLight: '#60A5FA',
      baseMid: '#1D4ED8',
      baseDark: '#0F172A',
      pattern: '#090D16',
      belly: '#DBEAFE',
      iris: '#FBBF24',
      ripple: '29, 78, 216',
    },
    p2: {
      baseLight: '#FCA5A5',
      baseMid: '#DC2626',
      baseDark: '#7F1D1D',
      pattern: '#450A0A',
      belly: '#FEE2E2',
      iris: '#FDE047',
      ripple: '220, 38, 38',
    },
    obstacleTop: '#334155',
    obstacleBottom: '#0F172A',
    obstacleRim: 'rgba(255, 255, 255, 0.28)',
    obstacleCenter: 'rgba(15, 23, 42, 0.72)',
    popupBg: 'rgba(15, 30, 5, 0.8)',
  },
  NOKIA_SAPPHIRE: {
    bgCenter: '#16355C',
    bgEdge: '#0B1D35',
    gridLine: 'rgba(147, 197, 253, 0.06)',
    lcdDot: 'rgba(191, 219, 254, 0.035)',
    solidBorder: 'rgba(125, 211, 252, 0.38)',
    wrapBorder: 'rgba(56, 189, 248, 0.38)',
    shadowColor: 'rgba(2, 6, 15, 0.42)',
    p1: {
      baseLight: '#FDE047',
      baseMid: '#D97706',
      baseDark: '#78350F',
      pattern: '#451A03',
      belly: '#FEF3C7',
      iris: '#F59E0B',
      ripple: '245, 158, 11',
    },
    p2: {
      baseLight: '#6EE7B7',
      baseMid: '#059669',
      baseDark: '#064E3B',
      pattern: '#022C22',
      belly: '#D1FAE5',
      iris: '#34D399',
      ripple: '16, 185, 129',
    },
    obstacleTop: '#475569',
    obstacleBottom: '#1E293B',
    obstacleRim: 'rgba(226, 232, 240, 0.25)',
    obstacleCenter: 'rgba(15, 23, 42, 0.6)',
    popupBg: 'rgba(8, 16, 32, 0.78)',
  },
  OBSIDIAN: {
    bgCenter: '#111622',
    bgEdge: '#080A0F',
    gridLine: 'rgba(148, 163, 184, 0.048)',
    lcdDot: 'rgba(255, 255, 255, 0)',
    solidBorder: 'rgba(148, 163, 184, 0.26)',
    wrapBorder: 'rgba(56, 189, 248, 0.28)',
    shadowColor: 'rgba(0, 0, 0, 0.45)',
    p1: {
      baseLight: '#FCD34D',
      baseMid: '#D97706',
      baseDark: '#78350F',
      pattern: '#451A03',
      belly: '#FEF3C7',
      iris: '#F59E0B',
      ripple: '245, 158, 11',
    },
    p2: {
      baseLight: '#6EE7B7',
      baseMid: '#059669',
      baseDark: '#064E3B',
      pattern: '#022C22',
      belly: '#D1FAE5',
      iris: '#34D399',
      ripple: '16, 185, 129',
    },
    obstacleTop: '#475569',
    obstacleBottom: '#1E293B',
    obstacleRim: 'rgba(226, 232, 240, 0.22)',
    obstacleCenter: 'rgba(15, 23, 42, 0.55)',
    popupBg: 'rgba(8, 10, 15, 0.78)',
  },
};

const SWIPE_THRESHOLD_PX = 18;

export const ArcadeCanvas: React.FC<ArcadeCanvasProps> = ({
  worldRef,
  tickProgressRef,
  settings,
  gameState,
  frameTrigger,
  onSwipeTurn,
  onContainerResize,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sizeRef = useRef<{ width: number; height: number }>({ width: 960, height: 600 });
  const pointersRef = useRef<Map<number, ActivePointer>>(new Map());
  const swipeRipplesRef = useRef<SwipeRipple[]>([]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const updateSize = () => {
      const rect = el.getBoundingClientRect();
      const w = Math.max(300, Math.floor(rect.width));
      const h = Math.max(240, Math.floor(rect.height));
      sizeRef.current = { width: w, height: h };
      onContainerResize(w, h);
    };

    updateSize();
    const observer = new ResizeObserver(updateSize);
    observer.observe(el);
    return () => observer.disconnect();
  }, [onContainerResize]);

  useEffect(() => {
    let rafId = 0;
    let animTick = 0;

    const render = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const world = worldRef.current;
      const { width: viewW, height: viewH } = sizeRef.current;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (canvas.width !== viewW * dpr || canvas.height !== viewH * dpr) {
        canvas.width = viewW * dpr;
        canvas.height = viewH * dpr;
      }

      const palette = PALETTES[settings.theme];
      const cell = Math.min(viewW / world.cols, viewH / world.rows);
      const gridW = world.cols * cell;
      const gridH = world.rows * cell;
      const offsetX = (viewW - gridW) / 2;
      const offsetY = (viewH - gridH) / 2;

      ctx.save();
      ctx.scale(dpr, dpr);

      animTick += 1;
      const t = gameState === 'PLAYING' ? Math.max(0, Math.min(1, tickProgressRef.current)) : 1;

      // 1. Full-screen backlit Nokia Color LCD surface
      const bgGrad = ctx.createRadialGradient(
        viewW * 0.5,
        viewH * 0.46,
        Math.min(viewW, viewH) * 0.08,
        viewW * 0.5,
        viewH * 0.5,
        Math.max(viewW, viewH) * 0.72
      );
      bgGrad.addColorStop(0, palette.bgCenter);
      bgGrad.addColorStop(1, palette.bgEdge);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, viewW, viewH);

      // Subtle Nokia color LCD subpixel texture across the entire screen
      if (settings.theme !== 'OBSIDIAN') {
        ctx.fillStyle = palette.lcdDot;
        for (let y = 0; y < viewH; y += 4) {
          ctx.fillRect(0, y, viewW, 1);
        }
        for (let x = 0; x < viewW; x += 4) {
          ctx.fillRect(x, 0, 1, viewH);
        }
      }

      // Translate into centered full-bleed arena coordinate space
      ctx.save();
      ctx.translate(offsetX, offsetY);

      // 2. Crisp arena cell grid
      ctx.strokeStyle = palette.gridLine;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 1; x < world.cols; x++) {
        const px = Math.round(x * cell) + 0.5;
        ctx.moveTo(px, 0);
        ctx.lineTo(px, gridH);
      }
      for (let y = 1; y < world.rows; y++) {
        const py = Math.round(y * cell) + 0.5;
        ctx.moveTo(0, py);
        ctx.lineTo(gridW, py);
      }
      ctx.stroke();

      // 3. Arena perimeter frame
      if (settings.walls === 'SOLID') {
        ctx.strokeStyle = palette.solidBorder;
        ctx.lineWidth = Math.max(3, cell * 0.12);
        const halfB = ctx.lineWidth / 2;
        ctx.strokeRect(halfB, halfB, gridW - ctx.lineWidth, gridH - ctx.lineWidth);
      } else {
        ctx.save();
        ctx.strokeStyle = palette.wrapBorder;
        ctx.lineWidth = 2;
        ctx.setLineDash([8, 8]);
        ctx.strokeRect(1, 1, gridW - 2, gridH - 2);
        ctx.restore();
      }

      // 2P split-screen subtle swipe divider during countdown
      if (settings.mode === '2P' && gameState === 'COUNTDOWN') {
        ctx.save();
        ctx.strokeStyle =
          settings.theme === 'NOKIA_CLASSIC'
            ? 'rgba(26, 46, 5, 0.25)'
            : 'rgba(255, 255, 255, 0.16)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(gridW / 2, 16);
        ctx.lineTo(gridW / 2, gridH - 16);
        ctx.stroke();
        ctx.restore();
      }

      // 4. Obstacles
      for (const obs of world.obstacles) {
        drawObstacle(ctx, obs, cell, palette);
      }

      // 5. Realistic shaded food items
      for (const food of world.foods) {
        if (food.kind === 'APPLE') {
          drawRealisticApple(ctx, food.position, cell, animTick, palette.shadowColor);
        } else {
          const remainingRatio =
            food.expiresAtTick !== undefined
              ? Math.max(
                  0,
                  (food.expiresAtTick - world.tick) /
                    Math.max(1, food.expiresAtTick - food.spawnTick)
                )
              : 1;
          drawGoldenNectar(ctx, food.position, cell, animTick, remainingRatio);
        }
      }

      // 6. Realistic articulated serpents
      for (const snake of world.snakes) {
        drawRealisticSnake(
          ctx,
          snake,
          cell,
          t,
          animTick,
          world.cols,
          world.rows,
          palette,
          gameState === 'COUNTDOWN'
        );
      }

      // 7. Particles
      for (const p of world.particles) {
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x * cell, p.y * cell, p.size * (cell / 32) * 0.7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 8. Floating score popups
      if (world.popups.length > 0) {
        ctx.font = `700 ${Math.round(Math.max(12, cell * 0.42))}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        for (const pop of world.popups) {
          const alpha = Math.max(0, 1 - pop.life / pop.maxLife);
          ctx.globalAlpha = alpha;
          ctx.fillStyle = palette.popupBg;
          ctx.fillText(pop.text, pop.x * cell, pop.y * cell + 1.5);
          ctx.fillStyle = pop.color;
          ctx.fillText(pop.text, pop.x * cell, pop.y * cell);
        }
        ctx.globalAlpha = 1;
      }

      ctx.restore(); // end grid offset

      // 9. Screen-space swipe ripples
      if (swipeRipplesRef.current.length > 0) {
        const nextRipples: SwipeRipple[] = [];
        for (const r of swipeRipplesRef.current) {
          r.life += 1;
          if (r.life < r.maxLife) {
            nextRipples.push(r);
            drawSwipeRipple(ctx, r, palette);
          }
        }
        swipeRipplesRef.current = nextRipples;
      }

      ctx.restore();

      if (
        gameState === 'PLAYING' ||
        gameState === 'COUNTDOWN' ||
        world.particles.length > 0 ||
        world.popups.length > 0 ||
        swipeRipplesRef.current.length > 0
      ) {
        rafId = requestAnimationFrame(render);
      }
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [worldRef, tickProgressRef, settings, gameState, frameTrigger]);

  const resolvePlayerForPointer = (clientX: number): 1 | 2 => {
    if (settings.mode === '1P') return 1;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return 1;
    return clientX - rect.left < rect.width / 2 ? 1 : 2;
  };

  const triggerSwipeRipple = (clientX: number, clientY: number, player: 1 | 2, dir: Direction) => {
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    swipeRipplesRef.current.push({
      x: clientX - rect.left,
      y: clientY - rect.top,
      dir,
      player,
      life: 0,
      maxLife: 16,
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (gameState !== 'PLAYING') return;
    e.currentTarget.setPointerCapture(e.pointerId);
    pointersRef.current.set(e.pointerId, {
      startX: e.clientX,
      startY: e.clientY,
      player: resolvePlayerForPointer(e.clientX),
    });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (gameState !== 'PLAYING') return;
    const tracked = pointersRef.current.get(e.pointerId);
    if (!tracked) return;

    const dx = e.clientX - tracked.startX;
    const dy = e.clientY - tracked.startY;
    const dist = Math.hypot(dx, dy);

    if (dist >= SWIPE_THRESHOLD_PX) {
      let dir: Direction;
      if (Math.abs(dx) > Math.abs(dy)) {
        dir = dx > 0 ? 'RIGHT' : 'LEFT';
      } else {
        dir = dy > 0 ? 'DOWN' : 'UP';
      }
      onSwipeTurn(tracked.player, dir);
      triggerSwipeRipple(e.clientX, e.clientY, tracked.player, dir);
      tracked.startX = e.clientX;
      tracked.startY = e.clientY;
    }
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    pointersRef.current.delete(e.pointerId);
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      className="relative w-full h-full overflow-hidden touch-none select-none cursor-grab active:cursor-grabbing"
    >
      <canvas ref={canvasRef} className="w-full h-full block" />
    </div>
  );
};

function drawSwipeRipple(
  ctx: CanvasRenderingContext2D,
  r: SwipeRipple,
  palette: ThemePalette
) {
  const progress = r.life / r.maxLife;
  const alpha = (1 - progress) * 0.7;
  const rgb = r.player === 1 ? palette.p1.ripple : palette.p2.ripple;
  const angle =
    r.dir === 'RIGHT'
      ? 0
      : r.dir === 'DOWN'
      ? Math.PI / 2
      : r.dir === 'LEFT'
      ? Math.PI
      : -Math.PI / 2;

  ctx.save();
  ctx.translate(r.x, r.y);
  ctx.rotate(angle);
  ctx.strokeStyle = `rgba(${rgb}, ${alpha})`;
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const shift = progress * 22;
  ctx.beginPath();
  ctx.moveTo(-7 + shift, -11);
  ctx.lineTo(6 + shift, 0);
  ctx.lineTo(-7 + shift, 11);
  ctx.stroke();
  ctx.restore();
}

function drawObstacle(
  ctx: CanvasRenderingContext2D,
  pos: Point,
  cell: number,
  palette: ThemePalette
) {
  const px = pos.x * cell;
  const py = pos.y * cell;
  const pad = Math.max(2, cell * 0.08);
  const size = cell - pad * 2;
  const r = Math.max(4, cell * 0.18);

  ctx.fillStyle = palette.shadowColor;
  roundRectPath(ctx, px + pad + 2, py + pad + 3, size, size, r);
  ctx.fill();

  const grad = ctx.createLinearGradient(px, py, px + cell, py + cell);
  grad.addColorStop(0, palette.obstacleTop);
  grad.addColorStop(1, palette.obstacleBottom);
  ctx.fillStyle = grad;
  roundRectPath(ctx, px + pad, py + pad, size, size, r);
  ctx.fill();

  ctx.strokeStyle = palette.obstacleRim;
  ctx.lineWidth = 1;
  roundRectPath(ctx, px + pad + 0.5, py + pad + 0.5, size - 1, size - 1, r - 0.5);
  ctx.stroke();

  ctx.fillStyle = palette.obstacleCenter;
  roundRectPath(ctx, px + cell * 0.26, py + cell * 0.26, cell * 0.48, cell * 0.48, r * 0.5);
  ctx.fill();
}

function drawRealisticApple(
  ctx: CanvasRenderingContext2D,
  pos: Point,
  cell: number,
  animTick: number,
  shadowColor: string
) {
  const cx = pos.x * cell + cell * 0.5;
  const cy = pos.y * cell + cell * 0.53 + Math.sin(animTick * 0.08) * (cell * 0.03);
  const radius = cell * 0.37;

  ctx.fillStyle = shadowColor;
  ctx.beginPath();
  ctx.ellipse(
    cx + cell * 0.05,
    pos.y * cell + cell * 0.86,
    radius * 0.88,
    radius * 0.32,
    0,
    0,
    Math.PI * 2
  );
  ctx.fill();

  const appleGrad = ctx.createRadialGradient(
    cx - radius * 0.34,
    cy - radius * 0.34,
    radius * 0.1,
    cx,
    cy,
    radius * 1.12
  );
  appleGrad.addColorStop(0, '#FCA5A5');
  appleGrad.addColorStop(0.28, '#EF4444');
  appleGrad.addColorStop(0.75, '#B91C1C');
  appleGrad.addColorStop(1, '#7F1D1D');

  ctx.fillStyle = appleGrad;
  ctx.beginPath();
  ctx.moveTo(cx, cy - radius * 0.72);
  ctx.bezierCurveTo(
    cx + radius * 0.65,
    cy - radius * 1.15,
    cx + radius * 1.15,
    cy - radius * 0.2,
    cx + radius * 0.78,
    cy + radius * 0.62
  );
  ctx.bezierCurveTo(
    cx + radius * 0.45,
    cy + radius * 1.05,
    cx + radius * 0.12,
    cy + radius * 0.92,
    cx,
    cy + radius * 0.84
  );
  ctx.bezierCurveTo(
    cx - radius * 0.12,
    cy + radius * 0.92,
    cx - radius * 0.45,
    cy + radius * 1.05,
    cx - radius * 0.78,
    cy + radius * 0.62
  );
  ctx.bezierCurveTo(
    cx - radius * 1.15,
    cy - radius * 0.2,
    cx - radius * 0.65,
    cy - radius * 1.15,
    cx,
    cy - radius * 0.72
  );
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.beginPath();
  ctx.ellipse(
    cx - radius * 0.34,
    cy - radius * 0.3,
    radius * 0.22,
    radius * 0.12,
    -0.55,
    0,
    Math.PI * 2
  );
  ctx.fill();

  ctx.strokeStyle = '#451A03';
  ctx.lineWidth = Math.max(1.8, cell * 0.065);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy - radius * 0.7);
  ctx.quadraticCurveTo(cx + cell * 0.03, cy - radius * 1.1, cx + cell * 0.1, cy - radius * 1.18);
  ctx.stroke();

  const leafGrad = ctx.createLinearGradient(cx, cy - radius, cx + cell * 0.28, cy - radius - cell * 0.12);
  leafGrad.addColorStop(0, '#166534');
  leafGrad.addColorStop(1, '#14532D');
  ctx.fillStyle = leafGrad;
  ctx.beginPath();
  ctx.moveTo(cx + cell * 0.04, cy - radius * 0.88);
  ctx.quadraticCurveTo(
    cx + cell * 0.22,
    cy - radius * 1.35,
    cx + cell * 0.32,
    cy - radius * 0.82
  );
  ctx.quadraticCurveTo(
    cx + cell * 0.16,
    cy - radius * 0.56,
    cx + cell * 0.04,
    cy - radius * 0.88
  );
  ctx.fill();
}

function drawGoldenNectar(
  ctx: CanvasRenderingContext2D,
  pos: Point,
  cell: number,
  animTick: number,
  remainingRatio: number
) {
  const cx = pos.x * cell + cell * 0.5;
  const cy = pos.y * cell + cell * 0.5 + Math.sin(animTick * 0.1) * (cell * 0.035);
  const r = cell * 0.34;

  const pulse = 1.45 + Math.sin(animTick * 0.14) * 0.18;
  const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, r * pulse * 1.4);
  glow.addColorStop(0, 'rgba(245, 158, 11, 0.42)');
  glow.addColorStop(1, 'rgba(245, 158, 11, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, r * pulse * 1.4, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(180, 83, 9, 0.28)';
  ctx.lineWidth = Math.max(2, cell * 0.07);
  ctx.beginPath();
  ctx.arc(cx, cy, r + cell * 0.12, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = Math.max(2, cell * 0.075);
  ctx.beginPath();
  ctx.arc(
    cx,
    cy,
    r + cell * 0.12,
    -Math.PI / 2,
    -Math.PI / 2 + Math.PI * 2 * remainingRatio
  );
  ctx.stroke();

  const orbGrad = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, 1, cx, cy, r);
  orbGrad.addColorStop(0, '#FEF9C3');
  orbGrad.addColorStop(0.45, '#F59E0B');
  orbGrad.addColorStop(1, '#92400E');
  ctx.fillStyle = orbGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawRealisticSnake(
  ctx: CanvasRenderingContext2D,
  snake: EngineWorld['snakes'][number],
  cell: number,
  t: number,
  animTick: number,
  cols: number,
  rows: number,
  palette: ThemePalette,
  showLabel: boolean
) {
  const len = snake.body.length;
  if (len === 0) return;

  const isP1 = snake.id === 1;
  const colors: SnakePalette = snake.alive
    ? isP1
      ? palette.p1
      : palette.p2
    : {
        baseLight: '#94A3B8',
        baseMid: '#475569',
        baseDark: '#1E293B',
        pattern: '#0F172A',
        belly: '#CBD5E1',
        iris: '#64748B',
        ripple: '100, 116, 139',
      };

  // Compute interpolated spine points
  const spine: { x: number; y: number; jump: boolean }[] = [];
  for (let i = 0; i < len; i++) {
    const curr = snake.body[i];
    const prev = snake.prevBody[Math.min(i, snake.prevBody.length - 1)] || curr;
    const dx = curr.x - prev.x;
    const dy = curr.y - prev.y;

    const wrappedMove = Math.abs(dx) > 1 || Math.abs(dy) > 1;
    let ix: number;
    let iy: number;

    if (wrappedMove) {
      let vdx = dx;
      let vdy = dy;
      if (vdx > 1) vdx -= cols;
      if (vdx < -1) vdx += cols;
      if (vdy > 1) vdy -= rows;
      if (vdy < -1) vdy += rows;
      ix = (curr.x - vdx * (1 - t) + 0.5) * cell;
      iy = (curr.y - vdy * (1 - t) + 0.5) * cell;
    } else {
      ix = (prev.x + dx * t + 0.5) * cell;
      iy = (prev.y + dy * t + 0.5) * cell;
    }

    let jump = false;
    if (i > 0) {
      const prevPt = spine[i - 1];
      if (Math.hypot(ix - prevPt.x, iy - prevPt.y) > cell * 2.1) {
        jump = true;
      }
    }

    spine.push({ x: ix, y: iy, jump });
  }

  // Natural sinusoidal slither along mid-body
  const slithered = spine.map((pt, i) => {
    if (i === 0 || i === len - 1 || !snake.alive) return pt;
    const prev = spine[i - 1];
    const next = spine[i + 1];
    if (pt.jump || next.jump) return pt;
    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const mag = Math.hypot(tx, ty) || 1;
    const nx = -ty / mag;
    const ny = tx / mag;
    const edgeDamp = Math.sin((i / (len - 1)) * Math.PI);
    const wave = Math.sin(animTick * 0.16 - i * 1.05) * (cell * 0.075) * edgeDamp;
    return { x: pt.x + nx * wave, y: pt.y + ny * wave, jump: pt.jump };
  });

  // Quadratic midpoint corner rounding for silky organic curves on 90-degree turns
  const samples: { x: number; y: number; segIndex: number; tNorm: number; angle: number }[] = [];
  const SUB_STEPS = 5;

  for (let i = 0; i < slithered.length - 1; i++) {
    const curr = slithered[i];
    const next = slithered[i + 1];
    if (next.jump) continue;

    // Determine quadratic Bezier endpoints (midpoint to midpoint around corner)
    const pStart =
      i === 0 || slithered[i].jump
        ? curr
        : { x: (slithered[i - 1].x + curr.x) * 0.5, y: (slithered[i - 1].y + curr.y) * 0.5 };
    const pCtrl = curr;
    const pEnd =
      i === slithered.length - 2 || slithered[i + 2]?.jump
        ? next
        : { x: (curr.x + next.x) * 0.5, y: (curr.y + next.y) * 0.5 };

    for (let s = 0; s < SUB_STEPS; s++) {
      const u = s / SUB_STEPS;
      const inv = 1 - u;
      const qx = inv * inv * pStart.x + 2 * inv * u * pCtrl.x + u * u * pEnd.x;
      const qy = inv * inv * pStart.y + 2 * inv * u * pCtrl.y + u * u * pEnd.y;
      const dtx = 2 * inv * (pCtrl.x - pStart.x) + 2 * u * (pEnd.x - pCtrl.x);
      const dty = 2 * inv * (pCtrl.y - pStart.y) + 2 * u * (pEnd.y - pCtrl.y);
      const angle = Math.atan2(-dty, -dtx);
      const segIndex = i + u;
      const tNorm = segIndex / Math.max(1, len - 1);
      samples.push({ x: qx, y: qy, segIndex, tNorm, angle });
    }
  }

  const tailPt = slithered[slithered.length - 1];
  const prevTailPt = slithered[Math.max(0, slithered.length - 2)];
  samples.push({
    x: tailPt.x,
    y: tailPt.y,
    segIndex: len - 1,
    tNorm: 1,
    angle: Math.atan2(prevTailPt.y - tailPt.y, prevTailPt.x - tailPt.x),
  });

  const radiusAt = (segIndex: number, tNorm: number): number => {
    let base: number;
    if (tNorm < 0.12) {
      base = cell * (0.31 + 0.095 * (tNorm / 0.12));
    } else {
      const tailFactor = Math.pow((tNorm - 0.12) / 0.88, 1.35);
      base = cell * (0.405 - 0.29 * tailFactor);
    }

    // Digestive bulge wave traveling down body after eating
    let pulseBoost = 0;
    for (const pIdx of snake.eatPulses) {
      const interpPulse = pIdx + t;
      const dist = Math.abs(segIndex - interpPulse);
      if (dist < 1.35) {
        pulseBoost = Math.max(pulseBoost, (1 - dist / 1.35) * cell * 0.08);
      }
    }
    return base + pulseBoost;
  };

  // Pass 1: Soft ground shadow
  for (let i = samples.length - 1; i >= 0; i--) {
    const s = samples[i];
    const r = radiusAt(s.segIndex, s.tNorm);
    ctx.fillStyle = palette.shadowColor;
    ctx.beginPath();
    ctx.arc(s.x + cell * 0.07, s.y + cell * 0.13, r * 1.02, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pass 2: Layered 3D cylindrical scales from tail to neck
  for (let i = samples.length - 1; i >= 2; i--) {
    const s = samples[i];
    const r = radiusAt(s.segIndex, s.tNorm);

    const grad = ctx.createRadialGradient(
      s.x - r * 0.28,
      s.y - r * 0.32,
      r * 0.1,
      s.x,
      s.y,
      r * 1.05
    );
    grad.addColorStop(0, colors.baseLight);
    grad.addColorStop(0.5, colors.baseMid);
    grad.addColorStop(1, colors.baseDark);

    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
    ctx.fill();

    if (i % 4 === 0 && s.tNorm > 0.06 && s.tNorm < 0.94) {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);
      ctx.fillStyle = colors.pattern;
      ctx.globalAlpha = 0.44;
      ctx.beginPath();
      ctx.moveTo(r * 0.45, 0);
      ctx.quadraticCurveTo(0, r * 0.74, -r * 0.54, 0);
      ctx.quadraticCurveTo(0, -r * 0.74, r * 0.45, 0);
      ctx.closePath();
      ctx.fill();

      ctx.globalAlpha = 0.24;
      ctx.fillStyle = colors.belly;
      ctx.beginPath();
      ctx.ellipse(-r * 0.1, -r * 0.22, r * 0.35, r * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Pass 3: Sculpted Viper Head
  const head = slithered[0];
  let headAngle =
    snake.direction === 'RIGHT'
      ? 0
      : snake.direction === 'DOWN'
      ? Math.PI / 2
      : snake.direction === 'LEFT'
      ? Math.PI
      : -Math.PI / 2;

  if (slithered.length > 1 && !slithered[1].jump) {
    const dx = head.x - slithered[1].x;
    const dy = head.y - slithered[1].y;
    if (Math.hypot(dx, dy) > 1) {
      headAngle = Math.atan2(dy, dx);
    }
  }

  drawViperHead(ctx, head.x, head.y, cell, headAngle, colors, palette.shadowColor, snake.alive, animTick);

  if (showLabel) {
    ctx.save();
    ctx.font = `700 ${Math.round(Math.max(10, cell * 0.35))}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    const tag = isP1 ? 'P1' : 'P2';
    const ty = head.y - cell * 0.78;
    ctx.fillStyle = 'rgba(10, 14, 22, 0.85)';
    roundRectPath(ctx, head.x - 14, ty - 11, 28, 16, 4);
    ctx.fill();
    ctx.fillStyle = isP1 ? '#93C5FD' : '#FCA5A5';
    ctx.fillText(tag, head.x, ty + 1);
    ctx.restore();
  }
}

function drawViperHead(
  ctx: CanvasRenderingContext2D,
  hx: number,
  hy: number,
  cell: number,
  angle: number,
  colors: SnakePalette,
  shadowColor: string,
  alive: boolean,
  animTick: number
) {
  const r = cell * 0.48;

  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(angle);

  if (alive) {
    const cycle = animTick % 70;
    if (cycle < 22) {
      const ext = Math.sin((cycle / 22) * Math.PI) * (cell * 0.35);
      ctx.strokeStyle = '#F43F5E';
      ctx.lineWidth = Math.max(1.4, cell * 0.05);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(r * 0.85, 0);
      ctx.lineTo(r * 0.85 + ext, 0);
      ctx.moveTo(r * 0.85 + ext, 0);
      ctx.lineTo(r * 0.85 + ext + cell * 0.11, -cell * 0.08);
      ctx.moveTo(r * 0.85 + ext, 0);
      ctx.lineTo(r * 0.85 + ext + cell * 0.11, cell * 0.08);
      ctx.stroke();
    }
  }

  ctx.fillStyle = shadowColor;
  ctx.beginPath();
  ctx.ellipse(cell * 0.06, cell * 0.12, r * 1.05, r * 0.86, 0, 0, Math.PI * 2);
  ctx.fill();

  const headGrad = ctx.createRadialGradient(-r * 0.15, -r * 0.25, 2, 0, 0, r * 1.15);
  headGrad.addColorStop(0, colors.baseLight);
  headGrad.addColorStop(0.55, colors.baseMid);
  headGrad.addColorStop(1, colors.baseDark);

  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.moveTo(r * 1.05, 0);
  ctx.bezierCurveTo(r * 0.95, -r * 0.45, r * 0.3, -r * 0.92, -r * 0.35, -r * 0.88);
  ctx.bezierCurveTo(-r * 0.85, -r * 0.84, -r * 0.95, -r * 0.35, -r * 0.88, 0);
  ctx.bezierCurveTo(-r * 0.95, r * 0.35, -r * 0.85, r * 0.84, -r * 0.35, r * 0.88);
  ctx.bezierCurveTo(r * 0.3, r * 0.92, r * 0.95, r * 0.45, r * 1.05, 0);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = colors.pattern;
  ctx.globalAlpha = 0.36;
  ctx.beginPath();
  ctx.moveTo(r * 0.25, 0);
  ctx.quadraticCurveTo(-r * 0.25, -r * 0.42, -r * 0.68, -r * 0.22);
  ctx.quadraticCurveTo(-r * 0.42, 0, -r * 0.68, r * 0.22);
  ctx.quadraticCurveTo(-r * 0.25, r * 0.42, r * 0.25, 0);
  ctx.fill();
  ctx.globalAlpha = 1;

  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  ctx.beginPath();
  ctx.arc(r * 0.72, -r * 0.2, Math.max(1, cell * 0.035), 0, Math.PI * 2);
  ctx.arc(r * 0.72, r * 0.2, Math.max(1, cell * 0.035), 0, Math.PI * 2);
  ctx.fill();

  const eyePositions = [
    { ex: r * 0.22, ey: -r * 0.52 },
    { ex: r * 0.22, ey: r * 0.52 },
  ];

  const eyeW = cell * 0.12;
  const eyeH = cell * 0.085;

  for (const { ex, ey } of eyePositions) {
    if (alive) {
      ctx.fillStyle = colors.baseDark;
      ctx.beginPath();
      ctx.ellipse(ex, ey, eyeW * 1.2, eyeH * 1.25, ey < 0 ? 0.2 : -0.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = colors.iris;
      ctx.beginPath();
      ctx.ellipse(ex, ey, eyeW, eyeH, ey < 0 ? 0.2 : -0.2, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#05070B';
      ctx.beginPath();
      ctx.ellipse(ex + eyeW * 0.1, ey, eyeW * 0.28, eyeH * 0.88, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = 'rgba(255, 255, 255, 0.9)';
      ctx.beginPath();
      ctx.arc(ex - eyeW * 0.25, ey - eyeH * 0.3, Math.max(0.7, cell * 0.025), 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = Math.max(1.4, cell * 0.05);
      ctx.beginPath();
      ctx.moveTo(ex - eyeW * 0.7, ey - eyeH * 0.6);
      ctx.lineTo(ex + eyeW * 0.7, ey + eyeH * 0.6);
      ctx.moveTo(ex + eyeW * 0.7, ey - eyeH * 0.6);
      ctx.lineTo(ex - eyeW * 0.7, ey + eyeH * 0.6);
      ctx.stroke();
    }
  }

  ctx.restore();
}

function roundRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
