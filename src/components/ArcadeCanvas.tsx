import React, { useEffect, useRef } from 'react';
import {
  Direction,
  DisplayTheme,
  EngineWorld,
  GameSettings,
  GameState,
  Point,
  SnakeSkinId,
} from '../types/game';
import { computeMegaStandings } from '../engine/snakeEngine';

interface ArcadeCanvasProps {
  worldRef: React.MutableRefObject<EngineWorld>;
  tickProgressRef: React.MutableRefObject<number>;
  settings: GameSettings;
  gameState: GameState;
  frameTrigger: number;
  localPlayerId?: string;
  onSwipeTurn: (player: 1 | 2, dir: Direction) => void;
  onContainerResize: (width: number, height: number) => void;
}

interface ActiveJoystick {
  anchorX: number;
  anchorY: number;
  currentX: number;
  currentY: number;
  player: 1 | 2;
  lastDir: Direction | null;
  lastTurnTime: number;
}

interface SwipeRipple {
  x: number;
  y: number;
  dir: Direction;
  player: 1 | 2;
  life: number;
  maxLife: number;
}

interface SnakeThemeColors {
  dorsalTop: string;
  dorsalMid: string;
  dorsalBottom: string;
  bellyLight: string;
  bellyDark: string;
  bellyStripe: string;
  spotColor: string;
  snoutLight: string;
  snoutMid: string;
  irisOuter: string;
  irisInner: string;
  rippleRgb: string;
  minimapColor: string;
}

interface DisplayPalette {
  bgCenter: string;
  bgEdge: string;
  gridLine: string;
  lcdDot: string;
  solidBorder: string;
  wrapBorder: string;
  shadowColor: string;
  p1: SnakeThemeColors;
  p2: SnakeThemeColors;
  obstacleTop: string;
  obstacleBottom: string;
  obstacleRim: string;
  obstacleCenter: string;
  popupBg: string;
}

const SNAKE_SKINS: Record<SnakeSkinId, SnakeThemeColors> = {
  LIME: {
    dorsalTop: '#9BE824',
    dorsalMid: '#5BB805',
    dorsalBottom: '#2B6E00',
    bellyLight: '#ECFA52',
    bellyDark: '#A8D916',
    bellyStripe: 'rgba(63, 118, 8, 0.55)',
    spotColor: 'rgba(15, 40, 2, 0.78)',
    snoutLight: '#D4F542',
    snoutMid: '#7CD113',
    irisOuter: '#7C2D12',
    irisInner: '#D97706',
    rippleRgb: '34, 139, 34',
    minimapColor: '#84CC16',
  },
  AZURE: {
    dorsalTop: '#67E8F9',
    dorsalMid: '#0284C7',
    dorsalBottom: '#0C4A6E',
    bellyLight: '#FEF08A',
    bellyDark: '#FACC15',
    bellyStripe: 'rgba(161, 98, 7, 0.5)',
    spotColor: 'rgba(8, 47, 73, 0.8)',
    snoutLight: '#7DD3FC',
    snoutMid: '#0EA5E9',
    irisOuter: '#9A3412',
    irisInner: '#F59E0B',
    rippleRgb: '2, 132, 199',
    minimapColor: '#38BDF8',
  },
  CRIMSON: {
    dorsalTop: '#FDA4AF',
    dorsalMid: '#E11D48',
    dorsalBottom: '#881337',
    bellyLight: '#FDE68A',
    bellyDark: '#F59E0B',
    bellyStripe: 'rgba(120, 53, 15, 0.5)',
    spotColor: 'rgba(76, 5, 25, 0.78)',
    snoutLight: '#FB7185',
    snoutMid: '#F43F5E',
    irisOuter: '#451A03',
    irisInner: '#FBBF24',
    rippleRgb: '225, 29, 72',
    minimapColor: '#FB7185',
  },
  GOLD: {
    dorsalTop: '#FEF08A',
    dorsalMid: '#EAB308',
    dorsalBottom: '#854D0E',
    bellyLight: '#FFFBEB',
    bellyDark: '#FDE047',
    bellyStripe: 'rgba(133, 77, 14, 0.45)',
    spotColor: 'rgba(66, 32, 6, 0.75)',
    snoutLight: '#FEF9C3',
    snoutMid: '#FACC15',
    irisOuter: '#7C2D12',
    irisInner: '#EA580C',
    rippleRgb: '234, 179, 8',
    minimapColor: '#FACC15',
  },
  VIOLET: {
    dorsalTop: '#D8B4FE',
    dorsalMid: '#9333EA',
    dorsalBottom: '#4C1D95',
    bellyLight: '#FDE68A',
    bellyDark: '#F59E0B',
    bellyStripe: 'rgba(107, 33, 168, 0.45)',
    spotColor: 'rgba(46, 16, 101, 0.8)',
    snoutLight: '#E9D5FF',
    snoutMid: '#A855F7',
    irisOuter: '#831843',
    irisInner: '#F472B6',
    rippleRgb: '147, 51, 234',
    minimapColor: '#C084FC',
  },
  CORAL: {
    dorsalTop: '#FDBA74',
    dorsalMid: '#EA580C',
    dorsalBottom: '#7C2D12',
    bellyLight: '#FEF3C7',
    bellyDark: '#FCD34D',
    bellyStripe: 'rgba(124, 45, 18, 0.5)',
    spotColor: 'rgba(67, 20, 7, 0.78)',
    snoutLight: '#FED7AA',
    snoutMid: '#F97316',
    irisOuter: '#1E293B',
    irisInner: '#38BDF8',
    rippleRgb: '234, 88, 12',
    minimapColor: '#FB923C',
  },
  TEAL: {
    dorsalTop: '#5EEAD4',
    dorsalMid: '#0D9488',
    dorsalBottom: '#134E4A',
    bellyLight: '#ECFCCB',
    bellyDark: '#BEF264',
    bellyStripe: 'rgba(19, 78, 74, 0.5)',
    spotColor: 'rgba(4, 47, 46, 0.8)',
    snoutLight: '#99F6E4',
    snoutMid: '#14B8A6',
    irisOuter: '#7C2D12',
    irisInner: '#FBBF24',
    rippleRgb: '13, 148, 136',
    minimapColor: '#2DD4BF',
  },
  BRONZE: {
    dorsalTop: '#E7E5E4',
    dorsalMid: '#A8A29E',
    dorsalBottom: '#44403C',
    bellyLight: '#FDE68A',
    bellyDark: '#D97706',
    bellyStripe: 'rgba(68, 64, 60, 0.5)',
    spotColor: 'rgba(28, 25, 23, 0.78)',
    snoutLight: '#F5F5F4',
    snoutMid: '#D6D3D1',
    irisOuter: '#991B1B',
    irisInner: '#EF4444',
    rippleRgb: '168, 162, 158',
    minimapColor: '#D6D3D1',
  },
};

const PALETTES: Record<DisplayTheme, DisplayPalette> = {
  NOKIA_CLASSIC: {
    bgCenter: '#E2F0B6',
    bgEdge: '#BED878',
    gridLine: 'rgba(26, 52, 8, 0.065)',
    lcdDot: 'rgba(22, 46, 6, 0.045)',
    solidBorder: '#1E3A08',
    wrapBorder: 'rgba(30, 58, 8, 0.45)',
    shadowColor: 'rgba(20, 42, 6, 0.24)',
    p1: SNAKE_SKINS.LIME,
    p2: SNAKE_SKINS.AZURE,
    obstacleTop: '#475569',
    obstacleBottom: '#1E293B',
    obstacleRim: 'rgba(255, 255, 255, 0.35)',
    obstacleCenter: 'rgba(15, 23, 42, 0.68)',
    popupBg: 'rgba(15, 32, 5, 0.82)',
  },
  NOKIA_SAPPHIRE: {
    bgCenter: '#16355C',
    bgEdge: '#0B1D35',
    gridLine: 'rgba(147, 197, 253, 0.06)',
    lcdDot: 'rgba(191, 219, 254, 0.035)',
    solidBorder: 'rgba(125, 211, 252, 0.4)',
    wrapBorder: 'rgba(56, 189, 248, 0.38)',
    shadowColor: 'rgba(2, 6, 15, 0.42)',
    p1: SNAKE_SKINS.LIME,
    p2: SNAKE_SKINS.AZURE,
    obstacleTop: '#475569',
    obstacleBottom: '#1E293B',
    obstacleRim: 'rgba(226, 232, 240, 0.25)',
    obstacleCenter: 'rgba(15, 23, 42, 0.6)',
    popupBg: 'rgba(8, 16, 32, 0.78)',
  },
  OBSIDIAN: {
    bgCenter: '#131926',
    bgEdge: '#080A0F',
    gridLine: 'rgba(148, 163, 184, 0.05)',
    lcdDot: 'rgba(255, 255, 255, 0)',
    solidBorder: 'rgba(148, 163, 184, 0.28)',
    wrapBorder: 'rgba(56, 189, 248, 0.28)',
    shadowColor: 'rgba(0, 0, 0, 0.45)',
    p1: SNAKE_SKINS.LIME,
    p2: SNAKE_SKINS.AZURE,
    obstacleTop: '#475569',
    obstacleBottom: '#1E293B',
    obstacleRim: 'rgba(226, 232, 240, 0.22)',
    obstacleCenter: 'rgba(15, 23, 42, 0.55)',
    popupBg: 'rgba(8, 10, 15, 0.78)',
  },
};

const SWIPE_TRIGGER_PX = 13;
const JOYSTICK_MAX_RADIUS = 30;

export const ArcadeCanvas: React.FC<ArcadeCanvasProps> = ({
  worldRef,
  tickProgressRef,
  settings,
  gameState,
  frameTrigger,
  localPlayerId,
  onSwipeTurn,
  onContainerResize,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const sizeRef = useRef<{ width: number; height: number }>({ width: 960, height: 600 });
  const joysticksRef = useRef<Map<number, ActiveJoystick>>(new Map());
  const swipeRipplesRef = useRef<SwipeRipple[]>([]);
  const cameraRef = useRef<{ x: number; y: number; initialized: boolean }>({
    x: 0,
    y: 0,
    initialized: false,
  });

  useEffect(() => {
    cameraRef.current.initialized = false;
  }, [settings.mode, gameState]);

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
      const isMegaCamera = settings.mode === 'MEGA' && world.cols > 56;
      const cell = isMegaCamera
        ? viewW < 640
          ? 24
          : 28
        : Math.min(viewW / world.cols, viewH / world.rows);
      const gridW = world.cols * cell;
      const gridH = world.rows * cell;

      animTick += 1;
      const t = gameState === 'PLAYING' ? Math.max(0, Math.min(1, tickProgressRef.current)) : 1;

      let offsetX = (viewW - gridW) / 2;
      let offsetY = (viewH - gridH) / 2;

      if (isMegaCamera) {
        const localSnake =
          (localPlayerId && world.snakes.find((s) => s.playerId === localPlayerId)) ||
          world.snakes.find((s) => s.alive) ||
          world.snakes[0];

        const spectateTarget =
          localSnake && !localSnake.alive
            ? world.snakes.find((s) => s.alive) ?? localSnake
            : localSnake;

        let targetWorldX = gridW * 0.5;
        let targetWorldY = gridH * 0.5;

        if (spectateTarget && spectateTarget.body.length > 0) {
          const head = spectateTarget.body[0];
          const prev = spectateTarget.prevBody[0] || head;
          const dx = head.x - prev.x;
          const dy = head.y - prev.y;
          if (Math.abs(dx) <= 1 && Math.abs(dy) <= 1) {
            targetWorldX = (prev.x + dx * t + 0.5) * cell;
            targetWorldY = (prev.y + dy * t + 0.5) * cell;
          } else {
            targetWorldX = (head.x + 0.5) * cell;
            targetWorldY = (head.y + 0.5) * cell;
          }
        }

        const margin = cell * 3;
        const minCamX = Math.min(0, -margin);
        const maxCamX = Math.max(gridW - viewW + margin, 0);
        const minCamY = Math.min(0, -margin);
        const maxCamY = Math.max(gridH - viewH + margin, 0);

        const desiredCamX = Math.max(minCamX, Math.min(maxCamX, targetWorldX - viewW / 2));
        const desiredCamY = Math.max(minCamY, Math.min(maxCamY, targetWorldY - viewH / 2));

        if (!cameraRef.current.initialized || gameState === 'TITLE_MENU') {
          cameraRef.current.x = desiredCamX;
          cameraRef.current.y = desiredCamY;
          cameraRef.current.initialized = true;
        } else {
          cameraRef.current.x += (desiredCamX - cameraRef.current.x) * 0.16;
          cameraRef.current.y += (desiredCamY - cameraRef.current.y) * 0.16;
        }

        offsetX = -cameraRef.current.x;
        offsetY = -cameraRef.current.y;
      }

      const minVisCol = Math.max(0, Math.floor(-offsetX / cell) - 2);
      const maxVisCol = Math.min(world.cols, Math.ceil((viewW - offsetX) / cell) + 2);
      const minVisRow = Math.max(0, Math.floor(-offsetY / cell) - 2);
      const maxVisRow = Math.min(world.rows, Math.ceil((viewH - offsetY) / cell) + 2);

      ctx.save();
      ctx.scale(dpr, dpr);

      // 1. Full-screen backlit Nokia Color Display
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

      if (settings.theme !== 'OBSIDIAN') {
        ctx.fillStyle = palette.lcdDot;
        for (let y = 0; y < viewH; y += 4) {
          ctx.fillRect(0, y, viewW, 1);
        }
        for (let x = 0; x < viewW; x += 4) {
          ctx.fillRect(x, 0, 1, viewH);
        }
      }

      ctx.save();
      ctx.translate(offsetX, offsetY);

      // 2. Arena micro-grid (culled to visible viewport)
      ctx.strokeStyle = palette.gridLine;
      ctx.lineWidth = 1;
      ctx.beginPath();
      const startGridX = Math.max(1, minVisCol);
      const endGridX = Math.min(world.cols - 1, maxVisCol);
      const startGridY = Math.max(1, minVisRow);
      const endGridY = Math.min(world.rows - 1, maxVisRow);
      const drawMinY = Math.max(0, minVisRow * cell);
      const drawMaxY = Math.min(gridH, maxVisRow * cell);
      const drawMinX = Math.max(0, minVisCol * cell);
      const drawMaxX = Math.min(gridW, maxVisCol * cell);

      for (let x = startGridX; x <= endGridX; x++) {
        const px = Math.round(x * cell) + 0.5;
        ctx.moveTo(px, drawMinY);
        ctx.lineTo(px, drawMaxY);
      }
      for (let y = startGridY; y <= endGridY; y++) {
        const py = Math.round(y * cell) + 0.5;
        ctx.moveTo(drawMinX, py);
        ctx.lineTo(drawMaxX, py);
      }
      ctx.stroke();

      // 3. Perimeter walls / portals
      if (settings.walls === 'SOLID') {
        ctx.strokeStyle = palette.solidBorder;
        ctx.lineWidth = Math.max(3, cell * 0.13);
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

      // 2P split-screen touch indicator during countdown
      if (settings.mode === '2P' && gameState === 'COUNTDOWN') {
        ctx.save();
        ctx.strokeStyle =
          settings.theme === 'NOKIA_CLASSIC'
            ? 'rgba(26, 46, 5, 0.25)'
            : 'rgba(255, 255, 255, 0.18)';
        ctx.lineWidth = 1.5;
        ctx.setLineDash([6, 6]);
        ctx.beginPath();
        ctx.moveTo(gridW / 2, 16);
        ctx.lineTo(gridW / 2, gridH - 16);
        ctx.stroke();
        ctx.restore();
      }

      // 4. Obstacles (culled)
      for (const obs of world.obstacles) {
        if (
          obs.x >= minVisCol &&
          obs.x <= maxVisCol &&
          obs.y >= minVisRow &&
          obs.y <= maxVisRow
        ) {
          drawObstacle(ctx, obs, cell, palette);
        }
      }

      // 5. Realistic food (culled)
      for (const food of world.foods) {
        if (
          food.position.x < minVisCol ||
          food.position.x > maxVisCol ||
          food.position.y < minVisRow ||
          food.position.y > maxVisRow
        ) {
          continue;
        }
        if (food.kind === 'APPLE') {
          drawRealisticApple(ctx, food.position, cell, animTick, palette.shadowColor);
        } else if (food.kind === 'LOOT') {
          drawLootOrb(ctx, food.position, cell, animTick);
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

      // Compute rank badges for MEGA mode
      const rankBySnakeId = new Map<number, number>();
      if (settings.mode === 'MEGA') {
        const standings = computeMegaStandings(world);
        for (const st of standings) {
          rankBySnakeId.set(st.snakeId, st.rank);
        }
      }

      // 6. Illustrated 3D Cartoon Spotted Snakes
      const nearestFoodPos = world.foods[0]?.position ?? null;
      for (const snake of world.snakes) {
        // Quick viewport bounds check for huge arenas
        if (isMegaCamera) {
          const anyVisible = snake.body.some(
            (seg) =>
              seg.x >= minVisCol - 2 &&
              seg.x <= maxVisCol + 2 &&
              seg.y >= minVisRow - 2 &&
              seg.y <= maxVisRow + 2
          );
          if (!anyVisible) continue;
        }

        const customTag =
          settings.mode === 'MEGA'
            ? `#${rankBySnakeId.get(snake.id) ?? snake.id} ${snake.name}`
            : undefined;

        drawCartoonSnake(
          ctx,
          snake,
          cell,
          t,
          animTick,
          world.cols,
          world.rows,
          palette,
          nearestFoodPos,
          gameState === 'COUNTDOWN' || settings.mode === 'MEGA',
          customTag,
          Boolean(localPlayerId && snake.playerId === localPlayerId)
        );
      }

      // 7. Particles
      for (const p of world.particles) {
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x * cell, p.y * cell, p.size * (cell / 32) * 0.72, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 8. Floating score popups
      if (world.popups.length > 0) {
        ctx.font = `700 ${Math.round(Math.max(12, cell * 0.44))}px "JetBrains Mono", monospace`;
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

      ctx.restore();

      // 9. Tactical Radar Minimap for Mega Royale huge arena
      if (isMegaCamera && gameState !== 'TITLE_MENU') {
        drawMegaMinimap(
          ctx,
          world,
          viewW,
          viewH,
          offsetX,
          offsetY,
          cell,
          localPlayerId
        );
      }

      // 10. Active sliding-anchor virtual joystick indicator & swipe ripples
      for (const joy of joysticksRef.current.values()) {
        drawVirtualJoystick(ctx, joy, palette);
      }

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
        swipeRipplesRef.current.length > 0 ||
        joysticksRef.current.size > 0
      ) {
        rafId = requestAnimationFrame(render);
      }
    };

    rafId = requestAnimationFrame(render);
    return () => cancelAnimationFrame(rafId);
  }, [worldRef, tickProgressRef, settings, gameState, frameTrigger, localPlayerId]);

  const resolvePlayerForPointer = (clientX: number): 1 | 2 => {
    if (settings.mode !== '2P') return 1;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return 1;
    return clientX - rect.left < rect.width / 2 ? 1 : 2;
  };

  const triggerSwipeRipple = (x: number, y: number, player: 1 | 2, dir: Direction) => {
    swipeRipplesRef.current.push({
      x,
      y,
      dir,
      player,
      life: 0,
      maxLife: 14,
    });
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (gameState !== 'PLAYING') return;
    const rect = containerRef.current?.getBoundingClientRect();
    if (!rect) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    const localX = e.clientX - rect.left;
    const localY = e.clientY - rect.top;
    joysticksRef.current.set(e.pointerId, {
      anchorX: localX,
      anchorY: localY,
      currentX: localX,
      currentY: localY,
      player: resolvePlayerForPointer(e.clientX),
      lastDir: null,
      lastTurnTime: 0,
    });
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (gameState !== 'PLAYING') return;
    const joy = joysticksRef.current.get(e.pointerId);
    const rect = containerRef.current?.getBoundingClientRect();
    if (!joy || !rect) return;

    const localX = e.clientX - rect.left;
    const localY = e.clientY - rect.top;
    joy.currentX = localX;
    joy.currentY = localY;

    const dx = localX - joy.anchorX;
    const dy = localY - joy.anchorY;
    const dist = Math.hypot(dx, dy);

    if (dist >= SWIPE_TRIGGER_PX) {
      let dir: Direction;
      if (Math.abs(dx) >= Math.abs(dy)) {
        dir = dx > 0 ? 'RIGHT' : 'LEFT';
      } else {
        dir = dy > 0 ? 'DOWN' : 'UP';
      }

      const now = performance.now();
      if (dir !== joy.lastDir || now - joy.lastTurnTime > 120) {
        onSwipeTurn(joy.player, dir);
        triggerSwipeRipple(localX, localY, joy.player, dir);
        joy.lastDir = dir;
        joy.lastTurnTime = now;
      }

      if (dist > JOYSTICK_MAX_RADIUS) {
        const ratio = (dist - JOYSTICK_MAX_RADIUS) / dist;
        joy.anchorX += dx * ratio;
        joy.anchorY += dy * ratio;
      }
    }
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    joysticksRef.current.delete(e.pointerId);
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

function drawMegaMinimap(
  ctx: CanvasRenderingContext2D,
  world: EngineWorld,
  viewW: number,
  viewH: number,
  offsetX: number,
  offsetY: number,
  cell: number,
  localPlayerId?: string
) {
  const maxMapW = viewW < 640 ? 116 : 164;
  const scale = maxMapW / world.cols;
  const mapW = Math.round(world.cols * scale);
  const mapH = Math.round(world.rows * scale);
  const pad = 12;
  const mx = viewW - mapW - pad;
  const my = viewH - mapH - pad;

  ctx.save();
  ctx.fillStyle = 'rgba(8, 12, 20, 0.78)';
  roundRectPath(ctx, mx - 4, my - 4, mapW + 8, mapH + 8, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1;
  ctx.stroke();

  // Obstacles
  ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
  for (const obs of world.obstacles) {
    ctx.fillRect(mx + obs.x * scale, my + obs.y * scale, Math.max(1.5, scale), Math.max(1.5, scale));
  }

  // Golden & Loot foods
  for (const f of world.foods) {
    if (f.kind === 'GOLDEN') {
      ctx.fillStyle = '#FBBF24';
      ctx.beginPath();
      ctx.arc(mx + (f.position.x + 0.5) * scale, my + (f.position.y + 0.5) * scale, 2.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (f.kind === 'LOOT') {
      ctx.fillStyle = '#38BDF8';
      ctx.fillRect(mx + f.position.x * scale, my + f.position.y * scale, 1.5, 1.5);
    }
  }

  // Snakes
  for (const s of world.snakes) {
    if (!s.alive || s.body.length === 0) continue;
    const skin = s.skin ? SNAKE_SKINS[s.skin] : SNAKE_SKINS.LIME;
    const isLocal = Boolean(localPlayerId && s.playerId === localPlayerId);

    ctx.fillStyle = skin.minimapColor;
    for (let i = s.body.length - 1; i >= 1; i--) {
      const seg = s.body[i];
      ctx.fillRect(mx + seg.x * scale, my + seg.y * scale, Math.max(1.5, scale), Math.max(1.5, scale));
    }

    const head = s.body[0];
    const hx = mx + (head.x + 0.5) * scale;
    const hy = my + (head.y + 0.5) * scale;
    ctx.beginPath();
    ctx.arc(hx, hy, isLocal ? 3.2 : 2.3, 0, Math.PI * 2);
    ctx.fill();

    if (isLocal) {
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(hx, hy, 5.2, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

  // Camera viewport indicator
  const camLeft = Math.max(0, -offsetX / cell);
  const camTop = Math.max(0, -offsetY / cell);
  const camCols = Math.min(world.cols - camLeft, viewW / cell);
  const camRows = Math.min(world.rows - camTop, viewH / cell);

  ctx.strokeStyle = 'rgba(251, 191, 36, 0.72)';
  ctx.lineWidth = 1;
  ctx.strokeRect(
    mx + camLeft * scale,
    my + camTop * scale,
    Math.max(4, camCols * scale),
    Math.max(4, camRows * scale)
  );

  ctx.restore();
}

function drawVirtualJoystick(
  ctx: CanvasRenderingContext2D,
  joy: ActiveJoystick,
  palette: DisplayPalette
) {
  const rgb = joy.player === 1 ? palette.p1.rippleRgb : palette.p2.rippleRgb;

  ctx.save();
  ctx.strokeStyle = `rgba(${rgb}, 0.35)`;
  ctx.fillStyle = `rgba(${rgb}, 0.08)`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(joy.anchorX, joy.anchorY, JOYSTICK_MAX_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  ctx.fillStyle = `rgba(${rgb}, 0.55)`;
  ctx.beginPath();
  ctx.arc(joy.currentX, joy.currentY, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawSwipeRipple(
  ctx: CanvasRenderingContext2D,
  r: SwipeRipple,
  palette: DisplayPalette
) {
  const progress = r.life / r.maxLife;
  const alpha = (1 - progress) * 0.72;
  const rgb = r.player === 1 ? palette.p1.rippleRgb : palette.p2.rippleRgb;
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

  const shift = progress * 20;
  ctx.beginPath();
  ctx.moveTo(-6 + shift, -10);
  ctx.lineTo(6 + shift, 0);
  ctx.lineTo(-6 + shift, 10);
  ctx.stroke();
  ctx.restore();
}

function drawObstacle(
  ctx: CanvasRenderingContext2D,
  pos: Point,
  cell: number,
  palette: DisplayPalette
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
  leafGrad.addColorStop(0, '#22C55E');
  leafGrad.addColorStop(1, '#15803D');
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

function drawLootOrb(
  ctx: CanvasRenderingContext2D,
  pos: Point,
  cell: number,
  animTick: number
) {
  const cx = pos.x * cell + cell * 0.5;
  const cy = pos.y * cell + cell * 0.5 + Math.sin(animTick * 0.12) * (cell * 0.03);
  const r = cell * 0.29;

  const glow = ctx.createRadialGradient(cx, cy, 1, cx, cy, r * 1.8);
  glow.addColorStop(0, 'rgba(56, 189, 248, 0.45)');
  glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.8, 0, Math.PI * 2);
  ctx.fill();

  const orb = ctx.createRadialGradient(cx - r * 0.3, cy - r * 0.3, 1, cx, cy, r);
  orb.addColorStop(0, '#E0F2FE');
  orb.addColorStop(0.5, '#38BDF8');
  orb.addColorStop(1, '#0369A1');
  ctx.fillStyle = orb;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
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

function drawCartoonSnake(
  ctx: CanvasRenderingContext2D,
  snake: EngineWorld['snakes'][number],
  cell: number,
  t: number,
  animTick: number,
  cols: number,
  rows: number,
  palette: DisplayPalette,
  nearestFood: Point | null,
  showLabel: boolean,
  customTag?: string,
  isLocalPlayer?: boolean
) {
  const len = snake.body.length;
  if (len === 0) return;

  const skinColors = snake.skin
    ? SNAKE_SKINS[snake.skin]
    : snake.id === 1
    ? palette.p1
    : palette.p2;

  const colors: SnakeThemeColors = snake.alive
    ? skinColors
    : {
        dorsalTop: '#94A3B8',
        dorsalMid: '#64748B',
        dorsalBottom: '#334155',
        bellyLight: '#E2E8F0',
        bellyDark: '#94A3B8',
        bellyStripe: 'rgba(51, 65, 85, 0.45)',
        spotColor: 'rgba(15, 23, 42, 0.6)',
        snoutLight: '#CBD5E1',
        snoutMid: '#64748B',
        irisOuter: '#475569',
        irisInner: '#94A3B8',
        rippleRgb: '100, 116, 139',
        minimapColor: '#64748B',
      };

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
    const wave = Math.sin(animTick * 0.14 - i * 0.95) * (cell * 0.08) * edgeDamp;
    return { x: pt.x + nx * wave, y: pt.y + ny * wave, jump: pt.jump };
  });

  const samples: { x: number; y: number; segIndex: number; tNorm: number; angle: number }[] = [];
  const SUB_STEPS = 5;

  for (let i = 0; i < slithered.length - 1; i++) {
    const curr = slithered[i];
    const next = slithered[i + 1];
    if (next.jump) continue;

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
      base = cell * (0.31 + 0.105 * (tNorm / 0.12));
    } else {
      const tailFactor = Math.pow((tNorm - 0.12) / 0.88, 1.4);
      base = cell * (0.415 - 0.305 * tailFactor);
    }

    let pulseBoost = 0;
    for (const pIdx of snake.eatPulses) {
      const interpPulse = pIdx + t;
      const dist = Math.abs(segIndex - interpPulse);
      if (dist < 1.35) {
        pulseBoost = Math.max(pulseBoost, (1 - dist / 1.35) * cell * 0.085);
      }
    }
    return base + pulseBoost;
  };

  // Pass 1: Soft ambient ground shadow
  for (let i = samples.length - 1; i >= 0; i--) {
    const s = samples[i];
    const r = radiusAt(s.segIndex, s.tNorm);
    ctx.fillStyle = palette.shadowColor;
    ctx.beginPath();
    ctx.arc(s.x + cell * 0.07, s.y + cell * 0.14, r * 1.04, 0, Math.PI * 2);
    ctx.fill();
  }

  // Pass 2: 3D tubular body + belly + spots
  for (let i = samples.length - 1; i >= 2; i--) {
    const s = samples[i];
    const r = radiusAt(s.segIndex, s.tNorm);

    const bodyGrad = ctx.createRadialGradient(
      s.x - r * 0.28,
      s.y - r * 0.36,
      r * 0.08,
      s.x,
      s.y,
      r * 1.05
    );
    bodyGrad.addColorStop(0, colors.dorsalTop);
    bodyGrad.addColorStop(0.55, colors.dorsalMid);
    bodyGrad.addColorStop(1, colors.dorsalBottom);

    ctx.fillStyle = bodyGrad;
    ctx.beginPath();
    ctx.arc(s.x, s.y, r, 0, Math.PI * 2);
    ctx.fill();

    if (s.tNorm < 0.96) {
      const bellyR = r * 0.56;
      const bx = s.x + Math.sin(s.angle) * (r * 0.36);
      const by = s.y - Math.cos(s.angle) * (r * 0.36) + r * 0.16;

      const bellyGrad = ctx.createLinearGradient(bx, by - bellyR, bx, by + bellyR);
      bellyGrad.addColorStop(0, colors.bellyLight);
      bellyGrad.addColorStop(1, colors.bellyDark);

      ctx.fillStyle = bellyGrad;
      ctx.beginPath();
      ctx.ellipse(bx, by, r * 0.48, bellyR * 0.72, s.angle, 0, Math.PI * 2);
      ctx.fill();

      if (i % 2 === 0) {
        ctx.strokeStyle = colors.bellyStripe;
        ctx.lineWidth = Math.max(1, cell * 0.038);
        ctx.beginPath();
        const nx = -Math.sin(s.angle);
        const ny = Math.cos(s.angle);
        ctx.moveTo(bx - nx * bellyR * 0.45, by - ny * bellyR * 0.45);
        ctx.lineTo(bx + nx * bellyR * 0.45, by + ny * bellyR * 0.45);
        ctx.stroke();
      }
    }

    if (i % 4 === 1 && s.tNorm > 0.06 && s.tNorm < 0.9) {
      const side = (Math.floor(i / 4) % 2 === 0 ? 1 : -1) * 0.32;
      const spotSize = r * (0.24 + ((i * 7) % 3) * 0.06);
      const sx = s.x - Math.sin(s.angle) * (r * side);
      const sy = s.y + Math.cos(s.angle) * (r * side) - r * 0.18;

      ctx.save();
      ctx.translate(sx, sy);
      ctx.rotate(s.angle);
      ctx.fillStyle = colors.spotColor;
      ctx.beginPath();
      ctx.ellipse(0, 0, spotSize * 1.25, spotSize * 0.85, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Pass 3: 3D Cartoon Head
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

  let lookAngle = headAngle;
  if (nearestFood) {
    const fx = (nearestFood.x + 0.5) * cell;
    const fy = (nearestFood.y + 0.5) * cell;
    lookAngle = Math.atan2(fy - head.y, fx - head.x);
  }

  drawCartoonHead(
    ctx,
    head.x,
    head.y,
    cell,
    headAngle,
    lookAngle,
    colors,
    palette.shadowColor,
    snake.alive
  );

  if (showLabel) {
    ctx.save();
    ctx.font = `700 ${Math.round(Math.max(10, cell * 0.34))}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    const tag = customTag ?? (snake.id === 1 ? 'P1' : 'P2');
    const textWidth = ctx.measureText(tag).width;
    const boxW = Math.max(28, textWidth + 12);
    const ty = head.y - cell * 0.92;
    ctx.fillStyle = isLocalPlayer ? 'rgba(245, 158, 11, 0.94)' : 'rgba(10, 14, 22, 0.86)';
    roundRectPath(ctx, head.x - boxW / 2, ty - 11, boxW, 16, 4);
    ctx.fill();
    ctx.fillStyle = isLocalPlayer
      ? '#080A0F'
      : customTag
      ? colors.minimapColor
      : snake.id === 1
      ? '#A3E635'
      : '#38BDF8';
    ctx.fillText(tag, head.x, ty + 1);
    ctx.restore();
  }
}

function drawCartoonHead(
  ctx: CanvasRenderingContext2D,
  hx: number,
  hy: number,
  cell: number,
  angle: number,
  lookAngle: number,
  colors: SnakeThemeColors,
  shadowColor: string,
  alive: boolean
) {
  const r = cell * 0.54;

  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(angle);

  ctx.fillStyle = shadowColor;
  ctx.beginPath();
  ctx.ellipse(cell * 0.06, cell * 0.14, r * 1.15, r * 0.94, 0, 0, Math.PI * 2);
  ctx.fill();

  const headGrad = ctx.createRadialGradient(-r * 0.15, -r * 0.25, 2, r * 0.15, 0, r * 1.25);
  headGrad.addColorStop(0, colors.dorsalTop);
  headGrad.addColorStop(0.58, colors.dorsalMid);
  headGrad.addColorStop(1, colors.dorsalBottom);

  ctx.fillStyle = headGrad;
  ctx.beginPath();
  ctx.moveTo(r * 1.18, 0);
  ctx.bezierCurveTo(r * 1.15, -r * 0.56, r * 0.45, -r * 0.96, -r * 0.28, -r * 0.92);
  ctx.bezierCurveTo(-r * 0.82, -r * 0.88, -r * 0.96, -r * 0.36, -r * 0.85, 0);
  ctx.bezierCurveTo(-r * 0.96, r * 0.36, -r * 0.82, r * 0.88, -r * 0.28, r * 0.92);
  ctx.bezierCurveTo(r * 0.45, r * 0.96, r * 1.15, r * 0.56, r * 1.18, 0);
  ctx.closePath();
  ctx.fill();

  const snoutGrad = ctx.createRadialGradient(r * 0.65, -r * 0.12, 1, r * 0.62, 0, r * 0.62);
  snoutGrad.addColorStop(0, colors.snoutLight);
  snoutGrad.addColorStop(0.75, colors.snoutMid);
  snoutGrad.addColorStop(1, colors.dorsalMid);
  ctx.fillStyle = snoutGrad;
  ctx.beginPath();
  ctx.ellipse(r * 0.62, 0, r * 0.52, r * 0.64, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = colors.spotColor;
  ctx.beginPath();
  ctx.arc(-r * 0.15, -r * 0.68, r * 0.08, 0, Math.PI * 2);
  ctx.arc(-r * 0.15, r * 0.68, r * 0.08, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = colors.dorsalBottom;
  ctx.lineWidth = Math.max(1.3, cell * 0.045);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(r * 0.64, 0, r * 0.46, -0.78, 0.78);
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.moveTo(r * 0.94, -r * 0.32);
  ctx.lineTo(r * 1.07, -r * 0.26);
  ctx.lineTo(r * 0.92, -r * 0.19);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(r * 0.94, r * 0.32);
  ctx.lineTo(r * 1.07, r * 0.26);
  ctx.lineTo(r * 0.92, r * 0.19);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = colors.dorsalBottom;
  ctx.beginPath();
  ctx.ellipse(r * 0.88, -r * 0.17, r * 0.065, r * 0.045, 0.25, 0, Math.PI * 2);
  ctx.ellipse(r * 0.88, r * 0.17, r * 0.065, r * 0.045, -0.25, 0, Math.PI * 2);
  ctx.fill();

  const eyePositions = [
    { ex: r * 0.08, ey: -r * 0.4 },
    { ex: r * 0.08, ey: r * 0.4 },
  ];
  const eyeRx = r * 0.34;
  const eyeRy = r * 0.28;

  const relLook = lookAngle - angle;
  const pupilShiftX = Math.cos(relLook) * (eyeRx * 0.24);
  const pupilShiftY = Math.sin(relLook) * (eyeRy * 0.24);

  for (const { ex, ey } of eyePositions) {
    ctx.fillStyle = colors.dorsalBottom;
    ctx.beginPath();
    ctx.ellipse(ex, ey, eyeRx * 1.15, eyeRy * 1.18, 0, 0, Math.PI * 2);
    ctx.fill();

    if (alive) {
      const scleraGrad = ctx.createRadialGradient(ex + 1, ey - 1, 1, ex, ey, eyeRx);
      scleraGrad.addColorStop(0, '#FFFFFF');
      scleraGrad.addColorStop(0.85, '#F1F5F9');
      scleraGrad.addColorStop(1, '#CBD5E1');
      ctx.fillStyle = scleraGrad;
      ctx.beginPath();
      ctx.ellipse(ex, ey, eyeRx, eyeRy, 0, 0, Math.PI * 2);
      ctx.fill();

      const ix = ex + pupilShiftX;
      const iy = ey + pupilShiftY;
      const irisGrad = ctx.createRadialGradient(ix, iy, 0.5, ix, iy, eyeRy * 0.65);
      irisGrad.addColorStop(0, colors.irisInner);
      irisGrad.addColorStop(1, colors.irisOuter);
      ctx.fillStyle = irisGrad;
      ctx.beginPath();
      ctx.arc(ix, iy, eyeRy * 0.64, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#090D16';
      ctx.beginPath();
      ctx.arc(ix, iy, eyeRy * 0.36, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.arc(ix - eyeRy * 0.18, iy - eyeRy * 0.2, Math.max(1, cell * 0.036), 0, Math.PI * 2);
      ctx.fill();
    } else {
      ctx.fillStyle = '#F1F5F9';
      ctx.beginPath();
      ctx.ellipse(ex, ey, eyeRx, eyeRy, 0, 0, Math.PI * 2);
      ctx.fill();

      ctx.strokeStyle = '#0F172A';
      ctx.lineWidth = Math.max(1.5, cell * 0.055);
      ctx.beginPath();
      ctx.moveTo(ex - eyeRx * 0.45, ey - eyeRy * 0.45);
      ctx.lineTo(ex + eyeRx * 0.45, ey + eyeRy * 0.45);
      ctx.moveTo(ex + eyeRx * 0.45, ey - eyeRy * 0.45);
      ctx.lineTo(ex - eyeRx * 0.45, ey + eyeRy * 0.45);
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
