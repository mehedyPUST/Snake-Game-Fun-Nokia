import React, { useEffect, useRef } from 'react';
import { Direction, EngineWorld, GameSettings, GameState, Point } from '../types/game';

interface ArcadeCanvasProps {
  worldRef: React.MutableRefObject<EngineWorld>;
  tickProgressRef: React.MutableRefObject<number>;
  settings: GameSettings;
  gameState: GameState;
  frameTrigger: number;
  onSwipeTurn: (player: 1 | 2, dir: Direction) => void;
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

const CELL = 32;
const SWIPE_THRESHOLD_PX = 20;

export const ArcadeCanvas: React.FC<ArcadeCanvasProps> = ({
  worldRef,
  tickProgressRef,
  settings,
  gameState,
  frameTrigger,
  onSwipeTurn,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const pointersRef = useRef<Map<number, ActivePointer>>(new Map());
  const swipeRipplesRef = useRef<SwipeRipple[]>([]);

  useEffect(() => {
    let rafId = 0;
    let animTick = 0;

    const render = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const world = worldRef.current;
      const logicalW = world.cols * CELL;
      const logicalH = world.rows * CELL;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);

      if (canvas.width !== logicalW * dpr || canvas.height !== logicalH * dpr) {
        canvas.width = logicalW * dpr;
        canvas.height = logicalH * dpr;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      animTick += 1;
      const t = gameState === 'PLAYING' ? Math.max(0, Math.min(1, tickProgressRef.current)) : 1;

      // 1. Modern dark carbon arena floor with subtle radial lighting
      const bgGrad = ctx.createRadialGradient(
        logicalW * 0.5,
        logicalH * 0.45,
        40,
        logicalW * 0.5,
        logicalH * 0.5,
        logicalW * 0.72
      );
      bgGrad.addColorStop(0, '#101521');
      bgGrad.addColorStop(1, '#080A0F');
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, logicalW, logicalH);

      // 2. Crisp minimal micro-grid lines
      ctx.strokeStyle = 'rgba(148, 163, 184, 0.045)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 1; x < world.cols; x++) {
        ctx.moveTo(x * CELL + 0.5, 0);
        ctx.lineTo(x * CELL + 0.5, logicalH);
      }
      for (let y = 1; y < world.rows; y++) {
        ctx.moveTo(0, y * CELL + 0.5);
        ctx.lineTo(logicalW, y * CELL + 0.5);
      }
      ctx.stroke();

      // 3. Arena perimeter cues (Solid rim vs Wrap portal glow)
      if (settings.walls === 'SOLID') {
        ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
        ctx.lineWidth = 3;
        ctx.strokeRect(1.5, 1.5, logicalW - 3, logicalH - 3);
      } else {
        ctx.save();
        ctx.strokeStyle = 'rgba(56, 189, 248, 0.22)';
        ctx.lineWidth = 2;
        ctx.setLineDash([10, 10]);
        ctx.strokeRect(1, 1, logicalW - 2, logicalH - 2);
        ctx.restore();
      }

      // 2P split-screen subtle swipe divider during countdown
      if (settings.mode === '2P' && gameState === 'COUNTDOWN') {
        ctx.save();
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(logicalW / 2, 16);
        ctx.lineTo(logicalW / 2, logicalH - 16);
        ctx.stroke();
        ctx.restore();
      }

      // 4. Modern beveled stone monolith obstacles
      for (const obs of world.obstacles) {
        drawModernObstacle(ctx, obs);
      }

      // 5. Realistic shaded food items
      for (const food of world.foods) {
        if (food.kind === 'APPLE') {
          drawRealisticApple(ctx, food.position, animTick);
        } else {
          const remainingRatio =
            food.expiresAtTick !== undefined
              ? Math.max(
                  0,
                  (food.expiresAtTick - world.tick) /
                    Math.max(1, food.expiresAtTick - food.spawnTick)
                )
              : 1;
          drawGoldenNectar(ctx, food.position, animTick, remainingRatio);
        }
      }

      // 6. Realistic articulated serpents
      for (const snake of world.snakes) {
        drawRealisticSnake(
          ctx,
          snake,
          t,
          animTick,
          world.cols,
          world.rows,
          gameState === 'COUNTDOWN'
        );
      }

      // 7. Smooth glowing impact/eat particles
      for (const p of world.particles) {
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x * CELL, p.y * CELL, p.size * 0.65, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 8. Swipe feedback ripples
      if (swipeRipplesRef.current.length > 0) {
        const nextRipples: SwipeRipple[] = [];
        for (const r of swipeRipplesRef.current) {
          r.life += 1;
          if (r.life < r.maxLife) {
            nextRipples.push(r);
            drawSwipeRipple(ctx, r);
          }
        }
        swipeRipplesRef.current = nextRipples;
      }

      // 9. Floating modern score popups
      if (world.popups.length > 0) {
        ctx.font = '700 13px "JetBrains Mono", monospace';
        ctx.textAlign = 'center';
        for (const pop of world.popups) {
          const alpha = Math.max(0, 1 - pop.life / pop.maxLife);
          ctx.globalAlpha = alpha;
          ctx.fillStyle = 'rgba(0,0,0,0.65)';
          ctx.fillText(pop.text, pop.x * CELL, pop.y * CELL + 1.5);
          ctx.fillStyle = pop.color;
          ctx.fillText(pop.text, pop.x * CELL, pop.y * CELL);
        }
        ctx.globalAlpha = 1;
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
    const world = worldRef.current;
    const x = ((clientX - rect.left) / rect.width) * world.cols * CELL;
    const y = ((clientY - rect.top) / rect.height) * world.rows * CELL;
    swipeRipplesRef.current.push({
      x,
      y,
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
      // Reset anchor for continuous fluid multi-turn swipes without lifting finger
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
      className="relative w-full aspect-[28/20] bg-[#080A0F] overflow-hidden touch-none select-none cursor-grab active:cursor-grabbing"
    >
      <canvas ref={canvasRef} className="w-full h-full block" />
    </div>
  );
};

function drawSwipeRipple(ctx: CanvasRenderingContext2D, r: SwipeRipple) {
  const progress = r.life / r.maxLife;
  const alpha = (1 - progress) * 0.55;
  const color = r.player === 1 ? `rgba(245, 158, 11, ${alpha})` : `rgba(16, 185, 129, ${alpha})`;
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
  ctx.strokeStyle = color;
  ctx.lineWidth = 2.5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const shift = progress * 18;
  ctx.beginPath();
  ctx.moveTo(-6 + shift, -9);
  ctx.lineTo(5 + shift, 0);
  ctx.lineTo(-6 + shift, 9);
  ctx.stroke();
  ctx.restore();
}

function drawModernObstacle(ctx: CanvasRenderingContext2D, pos: Point) {
  const px = pos.x * CELL;
  const py = pos.y * CELL;
  const pad = 2.5;
  const size = CELL - pad * 2;
  const r = 6;

  // Soft cast shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.45)';
  roundRectPath(ctx, px + pad + 2, py + pad + 3.5, size, size, r);
  ctx.fill();

  // Slate body gradient
  const grad = ctx.createLinearGradient(px, py, px + CELL, py + CELL);
  grad.addColorStop(0, '#475569');
  grad.addColorStop(1, '#1E293B');
  ctx.fillStyle = grad;
  roundRectPath(ctx, px + pad, py + pad, size, size, r);
  ctx.fill();

  // Subtle top bevel rim
  ctx.strokeStyle = 'rgba(226, 232, 240, 0.22)';
  ctx.lineWidth = 1;
  roundRectPath(ctx, px + pad + 0.5, py + pad + 0.5, size - 1, size - 1, r - 0.5);
  ctx.stroke();

  // Recessed inner cap
  ctx.fillStyle = 'rgba(15, 23, 42, 0.55)';
  roundRectPath(ctx, px + 8, py + 8, CELL - 16, CELL - 16, 3);
  ctx.fill();
}

function drawRealisticApple(ctx: CanvasRenderingContext2D, pos: Point, animTick: number) {
  const cx = pos.x * CELL + CELL * 0.5;
  const cy = pos.y * CELL + CELL * 0.53 + Math.sin(animTick * 0.08) * 1.1;
  const radius = CELL * 0.36;

  // Floor shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
  ctx.beginPath();
  ctx.ellipse(cx + 1.5, pos.y * CELL + CELL * 0.86, radius * 0.85, radius * 0.32, 0, 0, Math.PI * 2);
  ctx.fill();

  // Ambient crimson glow
  const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, radius * 1.7);
  glow.addColorStop(0, 'rgba(239, 68, 68, 0.22)');
  glow.addColorStop(1, 'rgba(239, 68, 68, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 1.7, 0, Math.PI * 2);
  ctx.fill();

  // Organic apple silhouette (slightly wider at top shoulders)
  const appleGrad = ctx.createRadialGradient(
    cx - radius * 0.35,
    cy - radius * 0.35,
    radius * 0.1,
    cx,
    cy,
    radius * 1.1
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

  // Specular glossy highlight
  ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
  ctx.beginPath();
  ctx.ellipse(cx - radius * 0.34, cy - radius * 0.3, radius * 0.22, radius * 0.12, -0.55, 0, Math.PI * 2);
  ctx.fill();

  // Woody stem
  ctx.strokeStyle = '#78350F';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy - radius * 0.7);
  ctx.quadraticCurveTo(cx + 1, cy - radius * 1.1, cx + 3.5, cy - radius * 1.2);
  ctx.stroke();

  // Leaf
  const leafGrad = ctx.createLinearGradient(cx, cy - radius, cx + 9, cy - radius - 4);
  leafGrad.addColorStop(0, '#4ADE80');
  leafGrad.addColorStop(1, '#15803D');
  ctx.fillStyle = leafGrad;
  ctx.beginPath();
  ctx.moveTo(cx + 1.5, cy - radius * 0.9);
  ctx.quadraticCurveTo(cx + 7, cy - radius * 1.35, cx + 10, cy - radius * 0.85);
  ctx.quadraticCurveTo(cx + 5.5, cy - radius * 0.58, cx + 1.5, cy - radius * 0.9);
  ctx.fill();
}

function drawGoldenNectar(
  ctx: CanvasRenderingContext2D,
  pos: Point,
  animTick: number,
  remainingRatio: number
) {
  const cx = pos.x * CELL + CELL * 0.5;
  const cy = pos.y * CELL + CELL * 0.5 + Math.sin(animTick * 0.1) * 1.2;
  const r = CELL * 0.33;

  // Aura
  const pulse = 1.45 + Math.sin(animTick * 0.14) * 0.18;
  const glow = ctx.createRadialGradient(cx, cy, 2, cx, cy, r * pulse * 1.4);
  glow.addColorStop(0, 'rgba(251, 191, 36, 0.38)');
  glow.addColorStop(1, 'rgba(251, 191, 36, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, r * pulse * 1.4, 0, Math.PI * 2);
  ctx.fill();

  // Countdown ring around fruit
  ctx.strokeStyle = 'rgba(251, 191, 36, 0.2)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = '#FBBF24';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(cx, cy, r + 4, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * remainingRatio);
  ctx.stroke();

  // Shaded golden orb
  const orbGrad = ctx.createRadialGradient(cx - 3, cy - 3, 1, cx, cy, r);
  orbGrad.addColorStop(0, '#FEF9C3');
  orbGrad.addColorStop(0.4, '#FBBF24');
  orbGrad.addColorStop(1, '#B45309');
  ctx.fillStyle = orbGrad;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();
}

function drawRealisticSnake(
  ctx: CanvasRenderingContext2D,
  snake: EngineWorld['snakes'][number],
  t: number,
  animTick: number,
  cols: number,
  rows: number,
  showLabel: boolean
) {
  const len = snake.body.length;
  if (len === 0) return;

  const isP1 = snake.id === 1;
  const colors = snake.alive
    ? isP1
      ? {
          baseLight: '#FCD34D',
          baseMid: '#D97706',
          baseDark: '#78350F',
          pattern: '#451A03',
          belly: '#FEF3C7',
          iris: '#F59E0B',
        }
      : {
          baseLight: '#6EE7B7',
          baseMid: '#059669',
          baseDark: '#064E3B',
          pattern: '#022C22',
          belly: '#D1FAE5',
          iris: '#34D399',
        }
    : {
        baseLight: '#94A3B8',
        baseMid: '#475569',
        baseDark: '#1E293B',
        pattern: '#0F172A',
        belly: '#CBD5E1',
        iris: '#64748B',
      };

  // Compute smoothly interpolated spine coordinates in pixels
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
      // Smoothly exit/enter edge across wrap boundary
      let vdx = dx;
      let vdy = dy;
      if (vdx > 1) vdx -= cols;
      if (vdx < -1) vdx += cols;
      if (vdy > 1) vdy -= rows;
      if (vdy < -1) vdy += rows;
      ix = (curr.x - vdx * (1 - t) + 0.5) * CELL;
      iy = (curr.y - vdy * (1 - t) + 0.5) * CELL;
    } else {
      ix = (prev.x + dx * t + 0.5) * CELL;
      iy = (prev.y + dy * t + 0.5) * CELL;
    }

    // Check continuity with previous spine point (to detect wrap seam)
    let jump = false;
    if (i > 0) {
      const prevPt = spine[i - 1];
      if (Math.hypot(ix - prevPt.x, iy - prevPt.y) > CELL * 2.1) {
        jump = true;
      }
    }

    spine.push({ x: ix, y: iy, jump });
  }

  // Add subtle natural slither undulation along mid-body perpendicular to spine
  const slithered: { x: number; y: number; jump: boolean }[] = spine.map((pt, i) => {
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
    const wave = Math.sin(animTick * 0.16 - i * 1.05) * 2.4 * edgeDamp;
    return { x: pt.x + nx * wave, y: pt.y + ny * wave, jump: pt.jump };
  });

  // Build dense interpolated samples along continuous spine segments
  const samples: { x: number; y: number; tNorm: number; angle: number; jump: boolean }[] = [];
  const SUB_STEPS = 5;
  for (let i = 0; i < slithered.length - 1; i++) {
    const a = slithered[i];
    const b = slithered[i + 1];
    if (b.jump) {
      samples.push({ x: a.x, y: a.y, tNorm: i / Math.max(1, len - 1), angle: 0, jump: true });
      continue;
    }
    const angle = Math.atan2(a.y - b.y, a.x - b.x);
    for (let s = 0; s < SUB_STEPS; s++) {
      const u = s / SUB_STEPS;
      const tNorm = (i + u) / Math.max(1, len - 1);
      samples.push({
        x: a.x + (b.x - a.x) * u,
        y: a.y + (b.y - a.y) * u,
        tNorm,
        angle,
        jump: false,
      });
    }
  }
  const tailPt = slithered[slithered.length - 1];
  const prevTailPt = slithered[Math.max(0, slithered.length - 2)];
  samples.push({
    x: tailPt.x,
    y: tailPt.y,
    tNorm: 1,
    angle: Math.atan2(prevTailPt.y - tailPt.y, prevTailPt.x - tailPt.x),
    jump: tailPt.jump,
  });

  const radiusAt = (tNorm: number): number => {
    // Slightly narrower neck, muscular mid-body, graceful taper to tail tip
    if (tNorm < 0.12) {
      return CELL * (0.31 + 0.09 * (tNorm / 0.12));
    }
    const tailFactor = Math.pow((tNorm - 0.12) / 0.88, 1.35);
    return CELL * (0.4 - 0.29 * tailFactor);
  };

  // Pass 1: Soft ambient ground shadow beneath body
  ctx.save();
  for (let i = samples.length - 1; i >= 0; i--) {
    const s = samples[i];
    const r = radiusAt(s.tNorm);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.24)';
    ctx.beginPath();
    ctx.arc(s.x + 2.5, s.y + 4.5, r * 1.02, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // Pass 2: Layered 3D cylindrical snake scales from tail to neck
  for (let i = samples.length - 1; i >= 2; i--) {
    const s = samples[i];
    const r = radiusAt(s.tNorm);

    // 3D lit cylindrical cross-section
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

    // Organic diamond/saddle dorsal scale markings every ~1/2 cell
    if (i % 4 === 0 && s.tNorm > 0.06 && s.tNorm < 0.94) {
      ctx.save();
      ctx.translate(s.x, s.y);
      ctx.rotate(s.angle);
      ctx.fillStyle = colors.pattern;
      ctx.globalAlpha = 0.42;
      ctx.beginPath();
      ctx.moveTo(r * 0.45, 0);
      ctx.quadraticCurveTo(0, r * 0.72, -r * 0.52, 0);
      ctx.quadraticCurveTo(0, -r * 0.72, r * 0.45, 0);
      ctx.closePath();
      ctx.fill();

      // Subtle glossy scale highlight ridge
      ctx.globalAlpha = 0.22;
      ctx.fillStyle = colors.belly;
      ctx.beginPath();
      ctx.ellipse(-r * 0.1, -r * 0.22, r * 0.35, r * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Pass 3: Sculpted realistic Viper Head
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

  drawViperHead(ctx, head.x, head.y, headAngle, colors, snake.alive, animTick);

  // Spawn label during 3-2-1 countdown
  if (showLabel) {
    ctx.save();
    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'center';
    const tag = isP1 ? 'P1' : 'P2';
    const ty = head.y - CELL * 0.75;
    ctx.fillStyle = 'rgba(8, 10, 15, 0.85)';
    roundRectPath(ctx, head.x - 14, ty - 11, 28, 16, 4);
    ctx.fill();
    ctx.strokeStyle = isP1 ? 'rgba(245, 158, 11, 0.6)' : 'rgba(16, 185, 129, 0.6)';
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = isP1 ? '#FCD34D' : '#6EE7B7';
    ctx.fillText(tag, head.x, ty + 1);
    ctx.restore();
  }
}

function drawViperHead(
  ctx: CanvasRenderingContext2D,
  hx: number,
  hy: number,
  angle: number,
  colors: {
    baseLight: string;
    baseMid: string;
    baseDark: string;
    pattern: string;
    belly: string;
    iris: string;
  },
  alive: boolean,
  animTick: number
) {
  const r = CELL * 0.48;

  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(angle);

  // Flickering forked tongue
  if (alive) {
    const cycle = animTick % 72;
    if (cycle < 22) {
      const ext = Math.sin((cycle / 22) * Math.PI) * 11;
      ctx.strokeStyle = '#FB7185';
      ctx.lineWidth = 1.6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(r * 0.85, 0);
      ctx.lineTo(r * 0.85 + ext, 0);
      // Fork tips
      ctx.moveTo(r * 0.85 + ext, 0);
      ctx.lineTo(r * 0.85 + ext + 3.5, -2.6);
      ctx.moveTo(r * 0.85 + ext, 0);
      ctx.lineTo(r * 0.85 + ext + 3.5, 2.6);
      ctx.stroke();
    }
  }

  // Head shadow
  ctx.fillStyle = 'rgba(0, 0, 0, 0.38)';
  ctx.beginPath();
  ctx.ellipse(2, 4, r * 1.05, r * 0.85, 0, 0, Math.PI * 2);
  ctx.fill();

  // Anatomical triangular viper head silhouette
  const headGrad = ctx.createRadialGradient(-r * 0.15, -r * 0.25, 2, 0, 0, r * 1.15);
  headGrad.addColorStop(0, colors.baseLight);
  headGrad.addColorStop(0.55, colors.baseMid);
  headGrad.addColorStop(1, colors.baseDark);

  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.moveTo(r * 1.05, 0); // Snout tip
  ctx.bezierCurveTo(r * 0.95, -r * 0.45, r * 0.3, -r * 0.92, -r * 0.35, -r * 0.88); // Upper cheek
  ctx.bezierCurveTo(-r * 0.85, -r * 0.84, -r * 0.95, -r * 0.35, -r * 0.88, 0); // Back of skull
  ctx.bezierCurveTo(-r * 0.95, r * 0.35, -r * 0.85, r * 0.84, -r * 0.35, r * 0.88); // Lower cheek
  ctx.bezierCurveTo(r * 0.3, r * 0.92, r * 0.95, r * 0.45, r * 1.05, 0);
  ctx.closePath();
  ctx.fill();

  // Subtle crown/brow scale marking
  ctx.fillStyle = colors.pattern;
  ctx.globalAlpha = 0.35;
  ctx.beginPath();
  ctx.moveTo(r * 0.25, 0);
  ctx.quadraticCurveTo(-r * 0.25, -r * 0.42, -r * 0.68, -r * 0.22);
  ctx.quadraticCurveTo(-r * 0.42, 0, -r * 0.68, r * 0.22);
  ctx.quadraticCurveTo(-r * 0.25, r * 0.42, r * 0.25, 0);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Nostril pits
  ctx.fillStyle = 'rgba(0,0,0,0.45)';
  ctx.beginPath();
  ctx.arc(r * 0.72, -r * 0.2, 1.1, 0, Math.PI * 2);
  ctx.arc(r * 0.72, r * 0.2, 1.1, 0, Math.PI * 2);
  ctx.fill();

  // Reptile eyes with vertical slit pupils & specular glint
  const eyePositions = [
    { ex: r * 0.22, ey: -r * 0.52 },
    { ex: r * 0.22, ey: r * 0.52 },
  ];

  for (const { ex, ey } of eyePositions) {
    if (alive) {
      // Eye socket rim
      ctx.fillStyle = colors.baseDark;
      ctx.beginPath();
      ctx.ellipse(ex, ey, 3.8, 2.7, ey < 0 ? 0.2 : -0.2, 0, Math.PI * 2);
      ctx.fill();

      // Iris
      ctx.fillStyle = colors.iris;
      ctx.beginPath();
      ctx.ellipse(ex, ey, 3.1, 2.1, ey < 0 ? 0.2 : -0.2, 0, Math.PI * 2);
      ctx.fill();

      // Vertical slit pupil
      ctx.fillStyle = '#05070B';
      ctx.beginPath();
      ctx.ellipse(ex + 0.3, ey, 0.9, 1.9, 0, 0, Math.PI * 2);
      ctx.fill();

      // Glossy specular catchlight
      ctx.fillStyle = 'rgba(255, 255, 255, 0.88)';
      ctx.beginPath();
      ctx.arc(ex - 0.8, ey - 0.7, 0.85, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Closed slit on crash
      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(ex - 2.2, ey - 1.4);
      ctx.lineTo(ex + 2.2, ey + 1.4);
      ctx.moveTo(ex + 2.2, ey - 1.4);
      ctx.lineTo(ex - 2.2, ey + 1.4);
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
