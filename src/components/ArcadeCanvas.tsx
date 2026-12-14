import React, { useEffect, useRef } from 'react';
import { EngineWorld, GameSettings, GameState, Point } from '../types/game';

interface ArcadeCanvasProps {
  worldRef: React.MutableRefObject<EngineWorld>;
  settings: GameSettings;
  gameState: GameState;
  crtEnabled: boolean;
  frameTrigger: number;
}

const CELL = 28;

export const ArcadeCanvas: React.FC<ArcadeCanvasProps> = ({
  worldRef,
  settings,
  gameState,
  crtEnabled,
  frameTrigger,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    let rafId = 0;
    let animTick = 0;

    const render = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const world = worldRef.current;
      const width = world.cols * CELL;
      const height = world.rows * CELL;

      if (canvas.width !== width || canvas.height !== height) {
        canvas.width = width;
        canvas.height = height;
      }

      animTick += 1;

      // 1. Deep CRT phosphor canvas background
      ctx.fillStyle = '#07090E';
      ctx.fillRect(0, 0, width, height);

      // 2. Subtle grid crosshairs / dots
      ctx.fillStyle = '#151B29';
      for (let y = 0; y < world.rows; y++) {
        for (let x = 0; x < world.cols; x++) {
          ctx.fillRect(x * CELL + CELL / 2 - 1, y * CELL + CELL / 2 - 1, 2, 2);
        }
      }

      // 3. Arena perimeter cues (Solid wall frame vs Wrap-around portal ticks)
      if (settings.walls === 'SOLID') {
        ctx.strokeStyle = '#2A3347';
        ctx.lineWidth = 4;
        ctx.strokeRect(2, 2, width - 4, height - 4);
        // Corner rivets
        ctx.fillStyle = '#475569';
        ctx.fillRect(4, 4, 4, 4);
        ctx.fillRect(width - 8, 4, 4, 4);
        ctx.fillRect(4, height - 8, 4, 4);
        ctx.fillRect(width - 8, height - 8, 4, 4);
      } else {
        ctx.fillStyle = '#1E293B';
        for (let x = 0; x < width; x += 16) {
          ctx.fillRect(x + 2, 0, 8, 2);
          ctx.fillRect(x + 2, height - 2, 8, 2);
        }
        for (let y = 0; y < height; y += 16) {
          ctx.fillRect(0, y + 2, 2, 8);
          ctx.fillRect(width - 2, y + 2, 2, 8);
        }
      }

      // 4. Stone pillar obstacles
      for (const obs of world.obstacles) {
        drawObstacle(ctx, obs);
      }

      // 5. Food items (Apple & Golden Berry)
      for (const food of world.foods) {
        if (food.kind === 'APPLE') {
          drawApple(ctx, food.position, animTick);
        } else {
          const remainingRatio =
            food.expiresAtTick !== undefined
              ? Math.max(
                  0,
                  (food.expiresAtTick - world.tick) /
                    Math.max(1, food.expiresAtTick - food.spawnTick)
                )
              : 1;
          drawGoldenBerry(ctx, food.position, animTick, remainingRatio);
        }
      }

      // 6. Snakes
      for (const snake of world.snakes) {
        drawSnake(ctx, snake, animTick, gameState === 'COUNTDOWN');
      }

      // 7. Particles
      for (const p of world.particles) {
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.fillRect(
          Math.round(p.x * CELL - p.size / 2),
          Math.round(p.y * CELL - p.size / 2),
          p.size,
          p.size
        );
      }
      ctx.globalAlpha = 1;

      // 8. Floating pixel score popups
      if (world.popups.length > 0) {
        ctx.font = 'bold 12px "Silkscreen", monospace';
        ctx.textAlign = 'center';
        for (const pop of world.popups) {
          const alpha = Math.max(0, 1 - pop.life / pop.maxLife);
          ctx.globalAlpha = alpha;
          ctx.fillStyle = '#07090E';
          ctx.fillText(pop.text, Math.round(pop.x * CELL) + 1, Math.round(pop.y * CELL) + 1);
          ctx.fillStyle = pop.color;
          ctx.fillText(pop.text, Math.round(pop.x * CELL), Math.round(pop.y * CELL));
        }
        ctx.globalAlpha = 1;
      }

      if (
        gameState === 'PLAYING' ||
        gameState === 'COUNTDOWN' ||
        world.particles.length > 0 ||
        world.popups.length > 0
      ) {
        rafId = requestAnimationFrame(render);
      }
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [worldRef, settings, gameState, frameTrigger]);

  return (
    <div className="relative w-full aspect-[28/20] bg-[#07090E] overflow-hidden">
      <canvas
        ref={canvasRef}
        className="w-full h-full block pixel-canvas"
      />
      {crtEnabled && (
        <>
          <div className="pointer-events-none absolute inset-0 crt-scanlines opacity-55" />
          <div className="pointer-events-none absolute inset-0 crt-vignette" />
        </>
      )}
    </div>
  );
};

function drawObstacle(ctx: CanvasRenderingContext2D, pos: Point) {
  const px = pos.x * CELL;
  const py = pos.y * CELL;
  // Base block
  ctx.fillStyle = '#334155';
  ctx.fillRect(px + 2, py + 2, CELL - 4, CELL - 4);
  // Top & Left highlight
  ctx.fillStyle = '#64748B';
  ctx.fillRect(px + 2, py + 2, CELL - 4, 3);
  ctx.fillRect(px + 2, py + 2, 3, CELL - 4);
  // Bottom & Right shadow
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(px + 2, py + CELL - 5, CELL - 4, 3);
  ctx.fillRect(px + CELL - 5, py + 2, 3, CELL - 4);
  // Inner brick detail
  ctx.fillStyle = '#475569';
  ctx.fillRect(px + 8, py + 8, CELL - 16, CELL - 16);
}

function drawApple(ctx: CanvasRenderingContext2D, pos: Point, animTick: number) {
  const px = pos.x * CELL;
  const py = pos.y * CELL;
  const bob = Math.sin(animTick * 0.12) > 0.35 ? -1 : 0;

  // Stem & leaf
  ctx.fillStyle = '#92400E';
  ctx.fillRect(px + 13, py + 3 + bob, 2, 4);
  ctx.fillStyle = '#22C55E';
  ctx.fillRect(px + 15, py + 3 + bob, 5, 3);

  // Pixel apple body
  ctx.fillStyle = '#DC2626';
  ctx.fillRect(px + 6, py + 8 + bob, 16, 14);
  ctx.fillRect(px + 8, py + 6 + bob, 12, 18);
  ctx.fillRect(px + 4, py + 10 + bob, 20, 10);

  // Bright core + specular shine
  ctx.fillStyle = '#EF4444';
  ctx.fillRect(px + 8, py + 9 + bob, 10, 10);
  ctx.fillStyle = '#FCA5A5';
  ctx.fillRect(px + 8, py + 9 + bob, 4, 4);
}

function drawGoldenBerry(
  ctx: CanvasRenderingContext2D,
  pos: Point,
  animTick: number,
  remainingRatio: number
) {
  const px = pos.x * CELL;
  const py = pos.y * CELL;
  const blink = animTick % 16 < 8;

  // Star/Diamond golden fruit
  ctx.fillStyle = blink ? '#F59E0B' : '#FBBF24';
  ctx.fillRect(px + 10, py + 4, 8, 18);
  ctx.fillRect(px + 5, py + 9, 18, 8);
  ctx.fillStyle = '#FEF08A';
  ctx.fillRect(px + 9, py + 9, 10, 8);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(px + 11, py + 10, 4, 4);

  // Timer bar underneath
  const barW = Math.round((CELL - 6) * remainingRatio);
  ctx.fillStyle = '#1E293B';
  ctx.fillRect(px + 3, py + CELL - 4, CELL - 6, 3);
  ctx.fillStyle = '#FBBF24';
  ctx.fillRect(px + 3, py + CELL - 4, barW, 3);
}

function drawSnake(
  ctx: CanvasRenderingContext2D,
  snake: EngineWorld['snakes'][number],
  animTick: number,
  showSpawnLabel: boolean
) {
  const isP1 = snake.id === 1;
  const palette = snake.alive
    ? isP1
      ? {
          head: '#FBBF24',
          body: '#F59E0B',
          border: '#B45309',
          stripe: '#FDE68A',
          eye: '#0B0D12',
        }
      : {
          head: '#34D399',
          body: '#10B981',
          border: '#047857',
          stripe: '#A7F3D0',
          eye: '#0B0D12',
        }
    : {
        head: '#64748B',
        body: '#475569',
        border: '#334155',
        stripe: '#94A3B8',
        eye: '#0B0D12',
      };

  // Draw from tail to head so head sits cleanly on top
  for (let i = snake.body.length - 1; i >= 0; i--) {
    const seg = snake.body[i];
    const px = seg.x * CELL;
    const py = seg.y * CELL;
    const isHead = i === 0;
    const isTail = i === snake.body.length - 1;

    if (isHead) {
      // Head frame
      ctx.fillStyle = palette.border;
      ctx.fillRect(px + 1, py + 1, CELL - 2, CELL - 2);
      ctx.fillStyle = palette.head;
      ctx.fillRect(px + 3, py + 3, CELL - 6, CELL - 6);

      // Flickering forked pixel tongue when alive
      if (snake.alive && animTick % 28 < 12) {
        ctx.fillStyle = '#EF4444';
        if (snake.direction === 'RIGHT') {
          ctx.fillRect(px + CELL - 1, py + 13, 5, 2);
          ctx.fillRect(px + CELL + 3, py + 11, 2, 2);
          ctx.fillRect(px + CELL + 3, py + 15, 2, 2);
        } else if (snake.direction === 'LEFT') {
          ctx.fillRect(px - 4, py + 13, 5, 2);
          ctx.fillRect(px - 5, py + 11, 2, 2);
          ctx.fillRect(px - 5, py + 15, 2, 2);
        } else if (snake.direction === 'UP') {
          ctx.fillRect(px + 13, py - 4, 2, 5);
          ctx.fillRect(px + 11, py - 5, 2, 2);
          ctx.fillRect(px + 15, py - 5, 2, 2);
        } else {
          ctx.fillRect(px + 13, py + CELL - 1, 2, 5);
          ctx.fillRect(px + 11, py + CELL + 3, 2, 2);
          ctx.fillRect(px + 15, py + CELL + 3, 2, 2);
        }
      }

      // Directional eyes
      ctx.fillStyle = palette.eye;
      if (snake.direction === 'RIGHT') {
        drawEye(ctx, px + 17, py + 6, !snake.alive);
        drawEye(ctx, px + 17, py + 17, !snake.alive);
      } else if (snake.direction === 'LEFT') {
        drawEye(ctx, px + 6, py + 6, !snake.alive);
        drawEye(ctx, px + 6, py + 17, !snake.alive);
      } else if (snake.direction === 'UP') {
        drawEye(ctx, px + 6, py + 6, !snake.alive);
        drawEye(ctx, px + 17, py + 6, !snake.alive);
      } else {
        drawEye(ctx, px + 6, py + 17, !snake.alive);
        drawEye(ctx, px + 17, py + 17, !snake.alive);
      }
    } else if (isTail) {
      ctx.fillStyle = palette.border;
      ctx.fillRect(px + 5, py + 5, CELL - 10, CELL - 10);
      ctx.fillStyle = palette.body;
      ctx.fillRect(px + 7, py + 7, CELL - 14, CELL - 14);
    } else {
      ctx.fillStyle = palette.border;
      ctx.fillRect(px + 2, py + 2, CELL - 4, CELL - 4);
      ctx.fillStyle = palette.body;
      ctx.fillRect(px + 4, py + 4, CELL - 8, CELL - 8);

      // Distinct pattern per player for instant colorblind & visual distinction
      ctx.fillStyle = palette.stripe;
      if (isP1) {
        if (i % 2 === 1) {
          ctx.fillRect(px + 8, py + 11, CELL - 16, 6);
        }
      } else {
        if (i % 2 === 1) {
          ctx.fillRect(px + 11, py + 8, 6, CELL - 16);
        }
      }
    }
  }

  // Spawn tag during 3-2-1 countdown
  if (showSpawnLabel && snake.body.length > 0) {
    const head = snake.body[0];
    ctx.font = 'bold 11px "Silkscreen", monospace';
    ctx.textAlign = 'center';
    const tag = isP1 ? 'P1' : 'P2';
    const tx = head.x * CELL + CELL / 2;
    const ty = head.y * CELL - 8;
    ctx.fillStyle = '#07090E';
    ctx.fillRect(tx - 14, ty - 11, 28, 14);
    ctx.fillStyle = isP1 ? '#FBBF24' : '#34D399';
    ctx.fillText(tag, tx, ty);
  }
}

function drawEye(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dead: boolean
) {
  if (!dead) {
    ctx.fillRect(x, y, 5, 5);
  } else {
    // Classic X pixel eyes on crash
    ctx.fillRect(x, y, 2, 2);
    ctx.fillRect(x + 3, y, 2, 2);
    ctx.fillRect(x + 1, y + 2, 3, 2);
    ctx.fillRect(x, y + 4, 2, 2);
    ctx.fillRect(x + 3, y + 4, 2, 2);
  }
}
