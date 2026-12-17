import React, { useEffect, useRef } from 'react';
import {
  ConcreteFruitType,
  Direction,
  DisplayTheme,
  EngineWorld,
  FoodItem,
  GameSettings,
  GameState,
  Point,
  PortalPair,
  PowerUpKind,
  SnakeCustomization,
  SnakeSkinId,
} from '../types/game';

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
  pivotX: number;
  pivotY: number;
  currentX: number;
  currentY: number;
  player: 1 | 2;
  lastDir: Direction | null;
  hasTurned: boolean;
  trail: { x: number; y: number; ts: number }[];
}

interface SwipeRipple {
  x: number;
  y: number;
  dir: Direction;
  player: 1 | 2;
  life: number;
  maxLife: number;
}

interface WorldShockwave {
  x: number;
  y: number;
  color: string;
  life: number;
  maxLife: number;
  radiusCells: number;
}

export interface SnakeThemeColors {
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

export interface DisplayPalette {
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

export const SNAKE_SKINS: Record<SnakeSkinId, SnakeThemeColors> = {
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
    dorsalTop: '#7BA3FC',
    dorsalMid: '#3C6BE0',
    dorsalBottom: '#2349AD',
    bellyLight: '#93C5FD',
    bellyDark: '#3B82F6',
    bellyStripe: 'rgba(30, 58, 138, 0.45)',
    spotColor: 'rgba(15, 35, 95, 0.65)',
    snoutLight: '#739DFC',
    snoutMid: '#5683F8',
    irisOuter: '#1E293B',
    irisInner: '#1D4ED8',
    rippleRgb: '60, 107, 224',
    minimapColor: '#4E7CF6',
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
  OBSIDIAN_FLAME: {
    dorsalTop: '#FB923C',
    dorsalMid: '#27272A',
    dorsalBottom: '#09090B',
    bellyLight: '#FED7AA',
    bellyDark: '#F97316',
    bellyStripe: 'rgba(194, 65, 12, 0.55)',
    spotColor: 'rgba(249, 115, 22, 0.85)',
    snoutLight: '#FDBA74',
    snoutMid: '#3F3F46',
    irisOuter: '#9A3412',
    irisInner: '#FBBF24',
    rippleRgb: '249, 115, 22',
    minimapColor: '#F97316',
  },
  FROST_PEARL: {
    dorsalTop: '#F8FAFC',
    dorsalMid: '#94A3B8',
    dorsalBottom: '#334155',
    bellyLight: '#E0F2FE',
    bellyDark: '#7DD3FC',
    bellyStripe: 'rgba(14, 116, 144, 0.45)',
    spotColor: 'rgba(56, 189, 248, 0.72)',
    snoutLight: '#FFFFFF',
    snoutMid: '#CBD5E1',
    irisOuter: '#0369A1',
    irisInner: '#38BDF8',
    rippleRgb: '186, 230, 253',
    minimapColor: '#E2E8F0',
  },
};

export const PALETTES: Record<DisplayTheme, DisplayPalette> = {
  NOKIA_CLASSIC: {
    bgCenter: '#B3DF58',
    bgEdge: '#9FD044',
    gridLine: 'rgba(65, 108, 20, 0.08)',
    lcdDot: 'rgba(65, 108, 20, 0.025)',
    solidBorder: '#4A752C',
    wrapBorder: 'rgba(58, 96, 30, 0.5)',
    shadowColor: 'rgba(35, 62, 12, 0.22)',
    p1: SNAKE_SKINS.LIME,
    p2: SNAKE_SKINS.AZURE,
    obstacleTop: '#475569',
    obstacleBottom: '#1E293B',
    obstacleRim: 'rgba(255, 255, 255, 0.35)',
    obstacleCenter: 'rgba(15, 23, 42, 0.68)',
    popupBg: 'rgba(20, 42, 8, 0.85)',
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
  CYBER_GRID: {
    bgCenter: '#0D2129',
    bgEdge: '#050C12',
    gridLine: 'rgba(45, 212, 191, 0.085)',
    lcdDot: 'rgba(45, 212, 191, 0.03)',
    solidBorder: 'rgba(45, 212, 191, 0.45)',
    wrapBorder: 'rgba(245, 158, 11, 0.45)',
    shadowColor: 'rgba(0, 0, 0, 0.5)',
    p1: SNAKE_SKINS.LIME,
    p2: SNAKE_SKINS.AZURE,
    obstacleTop: '#0F766E',
    obstacleBottom: '#134E4A',
    obstacleRim: 'rgba(94, 234, 212, 0.35)',
    obstacleCenter: 'rgba(4, 47, 46, 0.75)',
    popupBg: 'rgba(5, 15, 22, 0.85)',
  },
};

const SWIPE_FIRST_PX = 6;
const SWIPE_TURN_PX = 8;
const JOYSTICK_MAX_RADIUS = 32;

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
  const shockwavesRef = useRef<WorldShockwave[]>([]);
  const prevSnakeStatusRef = useRef<Map<number, { score: number; alive: boolean }>>(new Map());
  const animTickRef = useRef<number>(0);
  const cameraRef = useRef<{ x: number; y: number; initialized: boolean }>({
    x: 0,
    y: 0,
    initialized: false,
  });
  const bgCacheRef = useRef<{
    canvas: HTMLCanvasElement | null;
    w: number;
    h: number;
    theme: DisplayTheme | null;
  }>({ canvas: null, w: 0, h: 0, theme: null });

  const settingsRef = useRef(settings);
  const gameStateRef = useRef(gameState);
  const localPlayerIdRef = useRef(localPlayerId);
  const drawFrameRef = useRef<() => void>(() => {});

  settingsRef.current = settings;
  gameStateRef.current = gameState;
  localPlayerIdRef.current = localPlayerId;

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

    const renderFrame = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const world = worldRef.current;
      const curSettings = settingsRef.current;
      const curState = gameStateRef.current;
      const curLocalPid = localPlayerIdRef.current;
      const { width: viewW, height: viewH } = sizeRef.current;
      const isMegaCamera = curSettings.mode === 'MEGA' && world.cols > 56;
      const maxDpr = isMegaCamera ? 1.5 : 2;
      const dpr = Math.min(window.devicePixelRatio || 1, maxDpr);

      const targetW = Math.round(viewW * dpr);
      const targetH = Math.round(viewH * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      const palette = PALETTES[curSettings.theme];
      const cell = isMegaCamera
        ? viewW < 640
          ? 24
          : 28
        : Math.min(viewW / world.cols, viewH / world.rows);
      const gridW = world.cols * cell;
      const gridH = world.rows * cell;

      animTickRef.current += 1;
      const animTick = animTickRef.current;

      // Freeze exact sub-tick interpolation when paused so the snake doesn't jump
      const t =
        curState === 'PLAYING' || curState === 'PAUSED'
          ? Math.max(0, Math.min(1, tickProgressRef.current))
          : 1;

      let offsetX = (viewW - gridW) / 2;
      let offsetY = (viewH - gridH) / 2;

      if (isMegaCamera) {
        const localSnake =
          (curLocalPid && world.snakes.find((s) => s.playerId === curLocalPid)) ||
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

          if (spectateTarget.alive) {
            const lead = cell * 1.4;
            if (spectateTarget.direction === 'RIGHT') targetWorldX += lead;
            else if (spectateTarget.direction === 'LEFT') targetWorldX -= lead;
            else if (spectateTarget.direction === 'DOWN') targetWorldY += lead;
            else if (spectateTarget.direction === 'UP') targetWorldY -= lead;
          }
        }

        const margin = cell * 3;
        const minCamX = Math.min(0, -margin);
        const maxCamX = Math.max(gridW - viewW + margin, 0);
        const minCamY = Math.min(0, -margin);
        const maxCamY = Math.max(gridH - viewH + margin, 0);

        const desiredCamX = Math.max(minCamX, Math.min(maxCamX, targetWorldX - viewW / 2));
        const desiredCamY = Math.max(minCamY, Math.min(maxCamY, targetWorldY - viewH / 2));

        if (!cameraRef.current.initialized || curState === 'TITLE_MENU') {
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

      // Subtle screen shake on crash or shield deflection
      const shakeMag = world.screenShake || 0;
      const shakeX = shakeMag > 0.2 ? (Math.random() - 0.5) * shakeMag : 0;
      const shakeY = shakeMag > 0.2 ? (Math.random() - 0.5) * shakeMag : 0;

      const minVisCol = Math.max(0, Math.floor(-offsetX / cell) - 2);
      const maxVisCol = Math.min(world.cols, Math.ceil((viewW - offsetX) / cell) + 2);
      const minVisRow = Math.max(0, Math.floor(-offsetY / cell) - 2);
      const maxVisRow = Math.min(world.rows, Math.ceil((viewH - offsetY) / cell) + 2);

      // Build or reuse cached background + LCD grid
      const cache = bgCacheRef.current;
      if (
        !cache.canvas ||
        cache.w !== viewW ||
        cache.h !== viewH ||
        cache.theme !== curSettings.theme
      ) {
        const off = cache.canvas || document.createElement('canvas');
        off.width = viewW;
        off.height = viewH;
        const octx = off.getContext('2d');
        if (octx) {
          const bgGrad = octx.createRadialGradient(
            viewW * 0.5,
            viewH * 0.46,
            Math.min(viewW, viewH) * 0.08,
            viewW * 0.5,
            viewH * 0.5,
            Math.max(viewW, viewH) * 0.72
          );
          bgGrad.addColorStop(0, palette.bgCenter);
          bgGrad.addColorStop(1, palette.bgEdge);
          octx.fillStyle = bgGrad;
          octx.fillRect(0, 0, viewW, viewH);

          if (curSettings.theme !== 'OBSIDIAN') {
            octx.fillStyle = palette.lcdDot;
            for (let y = 0; y < viewH; y += 4) {
              octx.fillRect(0, y, viewW, 1);
            }
            for (let x = 0; x < viewW; x += 4) {
              octx.fillRect(x, 0, 1, viewH);
            }
          }
        }
        cache.canvas = off;
        cache.w = viewW;
        cache.h = viewH;
        cache.theme = curSettings.theme;
      }

      ctx.save();
      ctx.scale(dpr, dpr);

      if (cache.canvas) {
        ctx.drawImage(cache.canvas, 0, 0, viewW, viewH);
      }

      ctx.save();
      ctx.translate(offsetX + shakeX, offsetY + shakeY);

      // 2. Arena checkerboard & micro-grid (culled to visible viewport)
      if (curSettings.theme === 'NOKIA_CLASSIC') {
        ctx.fillStyle = 'rgba(115, 165, 25, 0.26)';
        const cStart = Math.max(0, minVisCol);
        const cEnd = Math.min(world.cols - 1, maxVisCol);
        const rStart = Math.max(0, minVisRow);
        const rEnd = Math.min(world.rows - 1, maxVisRow);
        for (let r = rStart; r <= rEnd; r++) {
          for (let c = cStart + ((r + cStart) % 2); c <= cEnd; c += 2) {
            ctx.fillRect(c * cell, r * cell, cell, cell);
          }
        }
      }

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
      if (curSettings.walls === 'SOLID') {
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

      if (curSettings.mode === '2P' && curState === 'COUNTDOWN') {
        ctx.save();
        ctx.strokeStyle =
          curSettings.theme === 'NOKIA_CLASSIC'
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

      // 4. Dimensional Portals
      if (world.portals && world.portals.length > 0) {
        for (const portal of world.portals) {
          drawPortalNode(ctx, portal.a, portal.color, cell, animTick);
          drawPortalNode(ctx, portal.b, portal.color, cell, animTick);
        }
      }

      // 5. Obstacles (culled)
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

      // 6. Food & Ultra Power-Up Orbs (culled)
      for (const food of world.foods) {
        if (
          food.position.x < minVisCol ||
          food.position.x > maxVisCol ||
          food.position.y < minVisRow ||
          food.position.y > maxVisRow
        ) {
          continue;
        }
        const remainingRatio =
          food.expiresAtTick !== undefined
            ? Math.max(
                0,
                (food.expiresAtTick - world.tick) /
                  Math.max(1, food.expiresAtTick - food.spawnTick)
              )
            : 1;

        if (food.kind === 'APPLE') {
          const fruitKind: ConcreteFruitType =
            food.fruit ??
            (curSettings.fruit && curSettings.fruit !== 'MIXED' ? curSettings.fruit : 'APPLE');
          drawFruit(ctx, food.position, fruitKind, cell, animTick, palette.shadowColor);
        } else if (food.kind === 'LOOT') {
          drawLootOrb(ctx, food.position, cell, animTick);
        } else if (food.kind === 'GOLDEN') {
          drawGoldenNectar(ctx, food.position, cell, animTick, remainingRatio);
        } else {
          drawPowerUpOrb(ctx, food, cell, animTick, remainingRatio);
        }
      }

      // Emit custom snake trail particles gently during active play
      if (curState === 'PLAYING' && animTick % 3 === 0) {
        for (const snake of world.snakes) {
          if (!snake.alive || snake.body.length === 0) continue;
          const trail = snake.customization?.trail ?? 'NONE';
          if (trail === 'NONE') continue;
          const tail = snake.body[snake.body.length - 1];
          const trailColors: Record<Exclude<SnakeCustomization['trail'], 'NONE'>, string> = {
            SPARKLE: '#FDE047',
            EMBER: '#FB923C',
            FROST: '#BAE6FD',
            PLASMA: '#C084FC',
          };
          if (world.particles.length < 180) {
            world.particles.push({
              x: tail.x + 0.5 + (Math.random() - 0.5) * 0.25,
              y: tail.y + 0.5 + (Math.random() - 0.5) * 0.25,
              vx: (Math.random() - 0.5) * 0.03,
              vy: (Math.random() - 0.5) * 0.03,
              life: 1,
              maxLife: 16,
              color: trailColors[trail],
              size: trail === 'SPARKLE' ? 2.4 : 3,
            });
          }
        }
      }

      // Lightweight rank computation for MEGA mode
      const rankBySnakeId = new Map<number, number>();
      if (curSettings.mode === 'MEGA') {
        const sortedIds = [...world.snakes].sort((a, b) => {
          if (a.alive !== b.alive) return a.alive ? -1 : 1;
          if (a.alive && b.alive) return b.score - a.score || b.body.length - a.body.length;
          return (b.eliminatedAtTick ?? 0) - (a.eliminatedAtTick ?? 0) || b.score - a.score;
        });
        sortedIds.forEach((s, idx) => rankBySnakeId.set(s.id, idx + 1));
      }

      // 7. Illustrated 3D Articulated Custom Snakes
      const nearestFoodPos = world.foods[0]?.position ?? null;
      for (const snake of world.snakes) {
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
          curSettings.mode === 'MEGA'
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
          curState === 'COUNTDOWN' || curSettings.mode === 'MEGA',
          customTag,
          Boolean(curLocalPid && snake.playerId === curLocalPid),
          isMegaCamera
        );
      }

      // Track score gains and crashes to trigger crisp world shockwave rings
      if (curState === 'PLAYING') {
        const nextStatus = new Map<number, { score: number; alive: boolean }>();
        for (const s of world.snakes) {
          const prevStatus = prevSnakeStatusRef.current.get(s.id);
          if (prevStatus && s.body.length > 0) {
            const head = s.body[0];
            if (prevStatus.alive && !s.alive) {
              shockwavesRef.current.push({
                x: head.x + 0.5,
                y: head.y + 0.5,
                color: '#FB7185',
                life: 0,
                maxLife: 20,
                radiusCells: 2.3,
              });
            } else if (s.score > prevStatus.score) {
              const delta = s.score - prevStatus.score;
              shockwavesRef.current.push({
                x: head.x + 0.5,
                y: head.y + 0.5,
                color: delta >= 25 ? '#FBBF24' : '#34D399',
                life: 0,
                maxLife: 16,
                radiusCells: delta >= 25 ? 2.0 : 1.35,
              });
            }
          }
          nextStatus.set(s.id, { score: s.score, alive: s.alive });
        }
        prevSnakeStatusRef.current = nextStatus;
      } else if (curState === 'TITLE_MENU' || curState === 'COUNTDOWN') {
        prevSnakeStatusRef.current.clear();
        shockwavesRef.current = [];
      }

      // 8. Particles & Expanding Shockwave Rings
      if (shockwavesRef.current.length > 0) {
        const activeWaves: WorldShockwave[] = [];
        for (const wv of shockwavesRef.current) {
          wv.life += 1;
          if (wv.life < wv.maxLife) {
            activeWaves.push(wv);
            const prog = wv.life / wv.maxLife;
            const eased = 1 - Math.pow(1 - prog, 2);
            const rad = (0.35 + eased * wv.radiusCells) * cell;
            ctx.save();
            ctx.globalAlpha = (1 - prog) * 0.72;
            ctx.strokeStyle = wv.color;
            ctx.lineWidth = Math.max(1.5, cell * 0.09 * (1 - prog * 0.6));
            ctx.beginPath();
            ctx.arc(wv.x * cell, wv.y * cell, rad, 0, Math.PI * 2);
            ctx.stroke();
            ctx.restore();
          }
        }
        shockwavesRef.current = activeWaves;
      }

      for (const p of world.particles) {
        const alpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.globalAlpha = alpha;
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x * cell, p.y * cell, p.size * (cell / 32) * 0.72, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // 9. Floating score & power-up popups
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

      // 10. Tactical Radar Minimap + Top 3 Live Podium Tracker for Mega Royale
      if (isMegaCamera && curState !== 'TITLE_MENU') {
        drawMegaMinimap(
          ctx,
          world,
          viewW,
          viewH,
          offsetX,
          offsetY,
          cell,
          animTick,
          curLocalPid
        );
        if (curState === 'PLAYING') {
          drawMegaTopThree(ctx, world, viewW, curLocalPid);
        }
      }

      // 11. Active Flow Swipe neon ribbon, 4-quadrant compass HUD & turn burst ripples
      const nowMs = performance.now();
      for (const joy of joysticksRef.current.values()) {
        joy.trail = joy.trail.filter((pt) => nowMs - pt.ts <= 230);
        drawVirtualJoystick(ctx, joy, palette, nowMs);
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
        curState === 'PLAYING' ||
        curState === 'COUNTDOWN' ||
        world.particles.length > 0 ||
        world.popups.length > 0 ||
        world.screenShake > 0.2 ||
        (world.portals && world.portals.length > 0) ||
        swipeRipplesRef.current.length > 0 ||
        shockwavesRef.current.length > 0 ||
        joysticksRef.current.size > 0
      ) {
        rafId = requestAnimationFrame(renderFrame);
      }
    };

    drawFrameRef.current = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(renderFrame);
    };

    rafId = requestAnimationFrame(renderFrame);
    return () => cancelAnimationFrame(rafId);
  }, [worldRef, tickProgressRef, settings, gameState]);

  useEffect(() => {
    if (gameState !== 'PLAYING' && gameState !== 'COUNTDOWN') {
      drawFrameRef.current();
    }
  }, [frameTrigger, gameState, localPlayerId]);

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
    const now = performance.now();
    joysticksRef.current.set(e.pointerId, {
      anchorX: localX,
      anchorY: localY,
      pivotX: localX,
      pivotY: localY,
      currentX: localX,
      currentY: localY,
      player: resolvePlayerForPointer(e.clientX),
      lastDir: null,
      hasTurned: false,
      trail: [{ x: localX, y: localY, ts: now }],
    });
  };

  const processSwipePoint = (joy: ActiveJoystick, localX: number, localY: number) => {
    joy.currentX = localX;
    joy.currentY = localY;
    const now = performance.now();
    const lastPt = joy.trail[joy.trail.length - 1];
    if (!lastPt || Math.hypot(localX - lastPt.x, localY - lastPt.y) >= 3) {
      joy.trail.push({ x: localX, y: localY, ts: now });
      if (joy.trail.length > 22) joy.trail.shift();
    }

    const dx = localX - joy.pivotX;
    const dy = localY - joy.pivotY;
    const dist = Math.hypot(dx, dy);
    const threshold = joy.hasTurned ? SWIPE_TURN_PX : SWIPE_FIRST_PX;

    if (dist >= threshold) {
      let dir: Direction;
      if (Math.abs(dx) >= Math.abs(dy)) {
        dir = dx > 0 ? 'RIGHT' : 'LEFT';
      } else {
        dir = dy > 0 ? 'DOWN' : 'UP';
      }

      if (dir !== joy.lastDir) {
        onSwipeTurn(joy.player, dir);
        triggerSwipeRipple(localX, localY, joy.player, dir);
        try {
          navigator.vibrate?.(8);
        } catch {
          // Ignore on unsupported devices
        }
        joy.lastDir = dir;
        joy.hasTurned = true;
        joy.pivotX = localX;
        joy.pivotY = localY;
      } else if (dist > 11) {
        // Slide turn pivot closely behind finger so perpendicular corner turns trigger immediately
        const keep = 4;
        const ratio = (dist - keep) / dist;
        joy.pivotX += dx * ratio;
        joy.pivotY += dy * ratio;
      }
    }

    const adx = localX - joy.anchorX;
    const ady = localY - joy.anchorY;
    const adist = Math.hypot(adx, ady);
    if (adist > JOYSTICK_MAX_RADIUS) {
      const ratio = (adist - JOYSTICK_MAX_RADIUS) / adist;
      joy.anchorX += adx * ratio;
      joy.anchorY += ady * ratio;
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (gameState !== 'PLAYING') return;
    const joy = joysticksRef.current.get(e.pointerId);
    const rect = containerRef.current?.getBoundingClientRect();
    if (!joy || !rect) return;

    const events = e.nativeEvent.getCoalescedEvents?.() ?? [e.nativeEvent];
    for (const ev of events) {
      processSwipePoint(joy, ev.clientX - rect.left, ev.clientY - rect.top);
    }
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    const joy = joysticksRef.current.get(e.pointerId);
    if (e.type === 'pointerup' && joy && !joy.hasTurned && gameState === 'PLAYING') {
      const rect = containerRef.current?.getBoundingClientRect();
      if (rect) {
        const localX = e.clientX - rect.left;
        const localY = e.clientY - rect.top;
        const dx = localX - joy.pivotX;
        const dy = localY - joy.pivotY;
        if (Math.hypot(dx, dy) >= 5) {
          const dir: Direction =
            Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'RIGHT' : 'LEFT') : dy > 0 ? 'DOWN' : 'UP';
          onSwipeTurn(joy.player, dir);
          triggerSwipeRipple(localX, localY, joy.player, dir);
        }
      }
    }
    joysticksRef.current.delete(e.pointerId);
  };

  return (
    <div
      ref={containerRef}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onContextMenu={(e) => e.preventDefault()}
      className="relative w-full h-full overflow-hidden touch-none select-none cursor-grab active:cursor-grabbing"
    >
      <canvas ref={canvasRef} className="w-full h-full block" />
    </div>
  );
};

function drawPortalNode(
  ctx: CanvasRenderingContext2D,
  pos: Point,
  color: string,
  cell: number,
  animTick: number
) {
  const cx = pos.x * cell + cell * 0.5;
  const cy = pos.y * cell + cell * 0.5;
  const r = cell * 0.42;

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(animTick * 0.06);

  ctx.fillStyle = color === '#38BDF8' ? 'rgba(56, 189, 248, 0.18)' : 'rgba(245, 158, 11, 0.18)';
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.18, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = color;
  ctx.lineWidth = Math.max(2, cell * 0.08);
  ctx.setLineDash([r * 0.65, r * 0.35]);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.9, 0, Math.PI * 2);
  ctx.stroke();

  ctx.rotate(-animTick * 0.11);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = Math.max(1.2, cell * 0.05);
  ctx.setLineDash([r * 0.4, r * 0.4]);
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.52, 0, Math.PI * 2);
  ctx.stroke();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawPowerUpOrb(
  ctx: CanvasRenderingContext2D,
  food: FoodItem,
  cell: number,
  animTick: number,
  remainingRatio: number
) {
  const kind = food.kind as PowerUpKind;
  const cx = food.position.x * cell + cell * 0.5;
  const cy = food.position.y * cell + cell * 0.5 + Math.sin(animTick * 0.11) * (cell * 0.04);
  const r = cell * 0.35;

  const meta: Record<PowerUpKind, { glow: string; fill: string; ring: string; label: string }> = {
    SHIELD: {
      glow: 'rgba(56, 189, 248, 0.28)',
      fill: '#0284C7',
      ring: '#38BDF8',
      label: 'S',
    },
    MAGNET: {
      glow: 'rgba(168, 85, 247, 0.28)',
      fill: '#7E22CE',
      ring: '#C084FC',
      label: 'M',
    },
    FRENZY: {
      glow: 'rgba(245, 158, 11, 0.28)',
      fill: '#D97706',
      ring: '#FBBF24',
      label: '2×',
    },
    GHOST: {
      glow: 'rgba(226, 232, 240, 0.28)',
      fill: '#475569',
      ring: '#F8FAFC',
      label: 'G',
    },
  };

  const m = meta[kind];
  const pulse = 1.35 + Math.sin(animTick * 0.14) * 0.14;

  ctx.save();
  ctx.fillStyle = m.glow;
  ctx.beginPath();
  ctx.arc(cx, cy, r * pulse, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = 'rgba(255,255,255,0.22)';
  ctx.lineWidth = Math.max(1.5, cell * 0.06);
  ctx.beginPath();
  ctx.arc(cx, cy, r + cell * 0.1, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = m.ring;
  ctx.lineWidth = Math.max(1.8, cell * 0.07);
  ctx.beginPath();
  ctx.arc(cx, cy, r + cell * 0.1, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * remainingRatio);
  ctx.stroke();

  ctx.fillStyle = m.fill;
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `800 ${Math.round(Math.max(9, cell * 0.32))}px "JetBrains Mono", monospace`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(m.label, cx, cy + 0.5);
  ctx.restore();
}

function drawMegaMinimap(
  ctx: CanvasRenderingContext2D,
  world: EngineWorld,
  viewW: number,
  viewH: number,
  offsetX: number,
  offsetY: number,
  cell: number,
  animTick: number,
  localPlayerId?: string
) {
  const maxMapW = viewW < 640 ? 112 : 160;
  const scale = maxMapW / world.cols;
  const mapW = Math.round(world.cols * scale);
  const mapH = Math.round(world.rows * scale);
  const pad = 12;
  const mx = pad;
  const my = viewH - mapH - pad;

  ctx.save();
  ctx.fillStyle = 'rgba(8, 12, 20, 0.78)';
  roundRectPath(ctx, mx - 4, my - 4, mapW + 8, mapH + 8, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
  ctx.lineWidth = 1;
  ctx.stroke();

  ctx.fillStyle = 'rgba(148, 163, 184, 0.45)';
  for (const obs of world.obstacles) {
    ctx.fillRect(mx + obs.x * scale, my + obs.y * scale, Math.max(1.5, scale), Math.max(1.5, scale));
  }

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
      const ping = ((animTick % 45) / 45);
      ctx.strokeStyle = `rgba(255, 255, 255, ${(1 - ping) * 0.7})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(hx, hy, 4 + ping * 6, 0, Math.PI * 2);
      ctx.stroke();

      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.arc(hx, hy, 5.2, 0, Math.PI * 2);
      ctx.stroke();
    }
  }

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

function drawMegaTopThree(
  ctx: CanvasRenderingContext2D,
  world: EngineWorld,
  viewW: number,
  localPlayerId?: string
) {
  if (world.snakes.length === 0) return;

  const sorted = [...world.snakes]
    .sort((a, b) => {
      if (a.alive !== b.alive) return a.alive ? -1 : 1;
      if (a.alive && b.alive) return b.score - a.score || b.body.length - a.body.length;
      return (b.eliminatedAtTick ?? 0) - (a.eliminatedAtTick ?? 0) || b.score - a.score;
    })
    .slice(0, 3);

  const boxW = viewW < 640 ? 156 : 190;
  const rowH = 19;
  const boxH = 14 + sorted.length * rowH;
  const x = 12;
  const y = 12;

  ctx.save();
  ctx.fillStyle = 'rgba(8, 12, 20, 0.78)';
  roundRectPath(ctx, x, y, boxW, boxH, 8);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.14)';
  ctx.lineWidth = 1;
  ctx.stroke();

  const rankColors = ['#FBBF24', '#CBD5E1', '#FB923C'];
  sorted.forEach((s, idx) => {
    const ry = y + 18 + idx * rowH;
    const isMe = Boolean(localPlayerId && s.playerId === localPlayerId);
    const skin = s.skin ? SNAKE_SKINS[s.skin] : SNAKE_SKINS.LIME;

    ctx.font = '700 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'left';
    ctx.fillStyle = rankColors[idx] ?? '#94A3B8';
    ctx.fillText(`${idx + 1}.`, x + 9, ry);

    ctx.fillStyle = skin.minimapColor;
    ctx.fillRect(x + 28, ry - 8, 7, 7);

    const maxChars = viewW < 640 ? 8 : 11;
    const rawName = s.name.length > maxChars ? `${s.name.slice(0, maxChars - 1)}…` : s.name;
    ctx.font = `${isMe ? '700' : '500'} 11px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = isMe ? '#FDE68A' : s.alive ? '#F8FAFC' : '#94A3B8';
    ctx.fillText(rawName, x + 40, ry);

    ctx.font = '600 11px "JetBrains Mono", monospace';
    ctx.textAlign = 'right';
    ctx.fillStyle = '#E2E8F0';
    ctx.fillText(`${s.score}`, x + boxW - 9, ry);
  });

  ctx.restore();
}

function drawVirtualJoystick(
  ctx: CanvasRenderingContext2D,
  joy: ActiveJoystick,
  palette: DisplayPalette,
  nowMs: number
) {
  const rgb = joy.player === 1 ? palette.p1.rippleRgb : palette.p2.rippleRgb;
  const accentHex = joy.player === 1 ? '#FBBF24' : '#38BDF8';

  ctx.save();

  // 1. Tapered Neon Flow Swipe Ribbon
  if (joy.trail.length >= 2) {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let i = 1; i < joy.trail.length; i++) {
      const p0 = joy.trail[i - 1];
      const p1 = joy.trail[i];
      const age = Math.max(0, Math.min(1, 1 - (nowMs - p1.ts) / 230));
      const frac = i / joy.trail.length;
      ctx.strokeStyle = `rgba(${rgb}, ${age * frac * 0.65})`;
      ctx.lineWidth = 2 + frac * 7;
      ctx.beginPath();
      ctx.moveTo(p0.x, p0.y);
      ctx.lineTo(p1.x, p1.y);
      ctx.stroke();
    }
  }

  // 2. 4-Quadrant Compass Dial around sliding anchor
  ctx.fillStyle = `rgba(${rgb}, 0.08)`;
  ctx.strokeStyle = `rgba(${rgb}, 0.34)`;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.arc(joy.anchorX, joy.anchorY, JOYSTICK_MAX_RADIUS, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  const sectors: { dir: Direction; start: number; end: number }[] = [
    { dir: 'RIGHT', start: -Math.PI / 4, end: Math.PI / 4 },
    { dir: 'DOWN', start: Math.PI / 4, end: (3 * Math.PI) / 4 },
    { dir: 'LEFT', start: (3 * Math.PI) / 4, end: (5 * Math.PI) / 4 },
    { dir: 'UP', start: (-3 * Math.PI) / 4, end: -Math.PI / 4 },
  ];

  for (const s of sectors) {
    const active = joy.lastDir === s.dir;
    ctx.strokeStyle = active ? accentHex : `rgba(${rgb}, 0.28)`;
    ctx.lineWidth = active ? 3.5 : 1.5;
    ctx.beginPath();
    ctx.arc(joy.anchorX, joy.anchorY, JOYSTICK_MAX_RADIUS - 3, s.start + 0.14, s.end - 0.14);
    ctx.stroke();
  }

  // 3. Glowing Touch Thumb Puck
  ctx.fillStyle = `rgba(${rgb}, 0.26)`;
  ctx.beginPath();
  ctx.arc(joy.currentX, joy.currentY, 15, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = accentHex;
  ctx.beginPath();
  ctx.arc(joy.currentX, joy.currentY, 7.5, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(joy.currentX, joy.currentY, 3, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawSwipeRipple(
  ctx: CanvasRenderingContext2D,
  r: SwipeRipple,
  palette: DisplayPalette
) {
  const progress = r.life / r.maxLife;
  const alpha = (1 - progress) * 0.85;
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

  // Expanding shockwave ring
  ctx.strokeStyle = `rgba(${rgb}, ${alpha * 0.55})`;
  ctx.lineWidth = Math.max(1.2, 2.8 * (1 - progress));
  ctx.beginPath();
  ctx.arc(0, 0, 8 + progress * 24, 0, Math.PI * 2);
  ctx.stroke();

  // Double directional chevron burst
  ctx.rotate(angle);
  ctx.strokeStyle = `rgba(${rgb}, ${alpha})`;
  ctx.lineWidth = 2.8;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';

  const shift = progress * 22;
  ctx.beginPath();
  ctx.moveTo(-5 + shift, -9);
  ctx.lineTo(6 + shift, 0);
  ctx.lineTo(-5 + shift, 9);
  ctx.stroke();

  ctx.globalAlpha = alpha * 0.5;
  ctx.beginPath();
  ctx.moveTo(-11 + shift * 0.75, -6);
  ctx.lineTo(-2 + shift * 0.75, 0);
  ctx.lineTo(-11 + shift * 0.75, 6);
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

  ctx.fillStyle = palette.obstacleBottom;
  roundRectPath(ctx, px + pad, py + pad, size, size, r);
  ctx.fill();

  ctx.fillStyle = palette.obstacleTop;
  roundRectPath(ctx, px + pad + 1, py + pad + 1, size - 2, size * 0.6, r * 0.8);
  ctx.fill();

  ctx.strokeStyle = palette.obstacleRim;
  ctx.lineWidth = 1;
  roundRectPath(ctx, px + pad + 0.5, py + pad + 0.5, size - 1, size - 1, r - 0.5);
  ctx.stroke();

  ctx.fillStyle = palette.obstacleCenter;
  roundRectPath(ctx, px + cell * 0.26, py + cell * 0.26, cell * 0.48, cell * 0.48, r * 0.5);
  ctx.fill();
}

function drawFruit(
  ctx: CanvasRenderingContext2D,
  pos: Point,
  fruit: ConcreteFruitType,
  cell: number,
  animTick: number,
  shadowColor: string
) {
  if (fruit === 'CHERRY') {
    drawCherry(ctx, pos, cell, animTick, shadowColor);
    return;
  }
  if (fruit === 'STRAWBERRY') {
    drawStrawberry(ctx, pos, cell, animTick, shadowColor);
    return;
  }
  if (fruit === 'BANANA') {
    drawBanana(ctx, pos, cell, animTick, shadowColor);
    return;
  }
  if (fruit === 'WATERMELON') {
    drawWatermelon(ctx, pos, cell, animTick, shadowColor);
    return;
  }
  if (fruit === 'GRAPES') {
    drawGrapes(ctx, pos, cell, animTick, shadowColor);
    return;
  }
  if (fruit === 'PINEAPPLE') {
    drawPineapple(ctx, pos, cell, animTick, shadowColor);
    return;
  }
  drawRealisticApple(ctx, pos, cell, animTick, shadowColor);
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

  ctx.fillStyle = '#B91C1C';
  ctx.beginPath();
  ctx.arc(cx, cy + radius * 0.05, radius * 0.96, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#EF4444';
  ctx.beginPath();
  ctx.arc(cx - radius * 0.12, cy - radius * 0.08, radius * 0.78, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
  ctx.beginPath();
  ctx.ellipse(
    cx - radius * 0.32,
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

  ctx.fillStyle = '#22C55E';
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

function drawCherry(
  ctx: CanvasRenderingContext2D,
  pos: Point,
  cell: number,
  animTick: number,
  shadowColor: string
) {
  const cx = pos.x * cell + cell * 0.5;
  const bob = Math.sin(animTick * 0.08) * (cell * 0.03);
  const cy = pos.y * cell + cell * 0.54 + bob;
  const r = cell * 0.22;

  ctx.fillStyle = shadowColor;
  ctx.beginPath();
  ctx.ellipse(cx, pos.y * cell + cell * 0.87, cell * 0.34, cell * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();

  // Stems
  ctx.strokeStyle = '#15803D';
  ctx.lineWidth = Math.max(1.6, cell * 0.06);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.75, cy - r * 0.1);
  ctx.quadraticCurveTo(cx - r * 0.2, cy - cell * 0.36, cx + cell * 0.04, cy - cell * 0.38);
  ctx.moveTo(cx + r * 0.82, cy + r * 0.05);
  ctx.quadraticCurveTo(cx + r * 0.55, cy - cell * 0.28, cx + cell * 0.04, cy - cell * 0.38);
  ctx.stroke();

  // Leaf
  ctx.fillStyle = '#22C55E';
  ctx.beginPath();
  ctx.ellipse(cx + cell * 0.14, cy - cell * 0.35, cell * 0.12, cell * 0.06, -0.35, 0, Math.PI * 2);
  ctx.fill();

  // Twin cherries
  const cherries = [
    { x: cx - r * 0.82, y: cy + r * 0.2 },
    { x: cx + r * 0.82, y: cy + r * 0.35 },
  ];
  for (const ch of cherries) {
    ctx.fillStyle = '#9F1239';
    ctx.beginPath();
    ctx.arc(ch.x, ch.y, r, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#F43F5E';
    ctx.beginPath();
    ctx.arc(ch.x - r * 0.14, ch.y - r * 0.14, r * 0.76, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.arc(ch.x - r * 0.32, ch.y - r * 0.32, r * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawStrawberry(
  ctx: CanvasRenderingContext2D,
  pos: Point,
  cell: number,
  animTick: number,
  shadowColor: string
) {
  const cx = pos.x * cell + cell * 0.5;
  const bob = Math.sin(animTick * 0.08) * (cell * 0.03);
  const cy = pos.y * cell + cell * 0.53 + bob;
  const r = cell * 0.36;

  ctx.fillStyle = shadowColor;
  ctx.beginPath();
  ctx.ellipse(cx + cell * 0.03, pos.y * cell + cell * 0.87, r * 0.75, r * 0.28, 0, 0, Math.PI * 2);
  ctx.fill();

  // Berry silhouette
  ctx.fillStyle = '#BE123C';
  ctx.beginPath();
  ctx.moveTo(cx, cy + r * 1.02);
  ctx.bezierCurveTo(cx + r * 0.95, cy + r * 0.45, cx + r * 0.95, cy - r * 0.75, cx, cy - r * 0.68);
  ctx.bezierCurveTo(cx - r * 0.95, cy - r * 0.75, cx - r * 0.95, cy + r * 0.45, cx, cy + r * 1.02);
  ctx.fill();

  ctx.fillStyle = '#FB7185';
  ctx.beginPath();
  ctx.ellipse(cx - r * 0.14, cy - r * 0.15, r * 0.52, r * 0.44, -0.3, 0, Math.PI * 2);
  ctx.fill();

  // Golden seeds
  ctx.fillStyle = '#FEF08A';
  const seeds = [
    [-0.32, -0.18],
    [0.24, -0.2],
    [0.0, 0.05],
    [-0.24, 0.28],
    [0.22, 0.26],
    [0.0, 0.52],
  ];
  for (const [sx, sy] of seeds) {
    ctx.beginPath();
    ctx.arc(cx + sx * r, cy + sy * r, Math.max(1, cell * 0.032), 0, Math.PI * 2);
    ctx.fill();
  }

  // Leafy crown
  ctx.fillStyle = '#16A34A';
  ctx.beginPath();
  ctx.moveTo(cx - r * 0.62, cy - r * 0.58);
  ctx.lineTo(cx - r * 0.2, cy - r * 0.96);
  ctx.lineTo(cx, cy - r * 0.7);
  ctx.lineTo(cx + r * 0.22, cy - r * 0.96);
  ctx.lineTo(cx + r * 0.62, cy - r * 0.58);
  ctx.quadraticCurveTo(cx, cy - r * 0.36, cx - r * 0.62, cy - r * 0.58);
  ctx.fill();
}

function drawBanana(
  ctx: CanvasRenderingContext2D,
  pos: Point,
  cell: number,
  animTick: number,
  shadowColor: string
) {
  const cx = pos.x * cell + cell * 0.5;
  const bob = Math.sin(animTick * 0.08) * (cell * 0.03);
  const cy = pos.y * cell + cell * 0.52 + bob;
  const r = cell * 0.4;

  ctx.fillStyle = shadowColor;
  ctx.beginPath();
  ctx.ellipse(cx, pos.y * cell + cell * 0.86, r * 0.76, r * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(-0.35);

  // Curved crescent banana body
  ctx.fillStyle = '#CA8A04';
  ctx.beginPath();
  ctx.moveTo(-r * 0.86, -r * 0.25);
  ctx.quadraticCurveTo(0, r * 0.95, r * 0.88, -r * 0.15);
  ctx.quadraticCurveTo(0, r * 0.38, -r * 0.86, -r * 0.25);
  ctx.fill();

  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.moveTo(-r * 0.82, -r * 0.28);
  ctx.quadraticCurveTo(0, r * 0.82, r * 0.84, -r * 0.18);
  ctx.quadraticCurveTo(0, r * 0.26, -r * 0.82, -r * 0.28);
  ctx.fill();

  // Stem & tip
  ctx.fillStyle = '#713F12';
  ctx.beginPath();
  ctx.arc(-r * 0.84, -r * 0.26, cell * 0.055, 0, Math.PI * 2);
  ctx.arc(r * 0.85, -r * 0.17, cell * 0.045, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawWatermelon(
  ctx: CanvasRenderingContext2D,
  pos: Point,
  cell: number,
  animTick: number,
  shadowColor: string
) {
  const cx = pos.x * cell + cell * 0.5;
  const bob = Math.sin(animTick * 0.08) * (cell * 0.03);
  const cy = pos.y * cell + cell * 0.5 + bob;
  const r = cell * 0.4;

  ctx.fillStyle = shadowColor;
  ctx.beginPath();
  ctx.ellipse(cx, pos.y * cell + cell * 0.86, r * 0.84, r * 0.24, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(cx, cy - r * 0.18);

  // Outer green rind arc
  ctx.fillStyle = '#15803D';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.96, 0.12 * Math.PI, 0.88 * Math.PI);
  ctx.closePath();
  ctx.fill();

  // Crisp pale rind edge
  ctx.fillStyle = '#DCFCE7';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.82, 0.12 * Math.PI, 0.88 * Math.PI);
  ctx.closePath();
  ctx.fill();

  // Juicy red flesh
  ctx.fillStyle = '#EF4444';
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.74, 0.13 * Math.PI, 0.87 * Math.PI);
  ctx.closePath();
  ctx.fill();

  // Dark seeds
  ctx.fillStyle = '#1E293B';
  for (const [sx, sy] of [
    [-0.28, 0.28],
    [0, 0.42],
    [0.28, 0.28],
  ]) {
    ctx.beginPath();
    ctx.arc(sx * r, sy * r, Math.max(1.1, cell * 0.034), 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawGrapes(
  ctx: CanvasRenderingContext2D,
  pos: Point,
  cell: number,
  animTick: number,
  shadowColor: string
) {
  const cx = pos.x * cell + cell * 0.5;
  const bob = Math.sin(animTick * 0.08) * (cell * 0.03);
  const cy = pos.y * cell + cell * 0.54 + bob;
  const br = cell * 0.135;

  ctx.fillStyle = shadowColor;
  ctx.beginPath();
  ctx.ellipse(cx, pos.y * cell + cell * 0.88, cell * 0.28, cell * 0.1, 0, 0, Math.PI * 2);
  ctx.fill();

  // Stem & leaf
  ctx.strokeStyle = '#65A30D';
  ctx.lineWidth = Math.max(1.6, cell * 0.06);
  ctx.beginPath();
  ctx.moveTo(cx, cy - cell * 0.22);
  ctx.lineTo(cx + cell * 0.04, cy - cell * 0.42);
  ctx.stroke();

  ctx.fillStyle = '#22C55E';
  ctx.beginPath();
  ctx.ellipse(cx + cell * 0.14, cy - cell * 0.34, cell * 0.11, cell * 0.055, -0.35, 0, Math.PI * 2);
  ctx.fill();

  // Cluster berries
  const berries = [
    [-0.18, -0.14],
    [0.0, -0.15],
    [0.18, -0.14],
    [-0.1, 0.03],
    [0.1, 0.03],
    [0.0, 0.2],
  ];
  for (const [bx, by] of berries) {
    const gx = cx + bx * cell;
    const gy = cy + by * cell;
    ctx.fillStyle = '#6B21A8';
    ctx.beginPath();
    ctx.arc(gx, gy, br, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = '#A855F7';
    ctx.beginPath();
    ctx.arc(gx - br * 0.16, gy - br * 0.16, br * 0.72, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = 'rgba(255,255,255,0.5)';
    ctx.beginPath();
    ctx.arc(gx - br * 0.3, gy - br * 0.3, br * 0.22, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawPineapple(
  ctx: CanvasRenderingContext2D,
  pos: Point,
  cell: number,
  animTick: number,
  shadowColor: string
) {
  const cx = pos.x * cell + cell * 0.5;
  const bob = Math.sin(animTick * 0.08) * (cell * 0.03);
  const cy = pos.y * cell + cell * 0.58 + bob;
  const rx = cell * 0.27;
  const ry = cell * 0.31;

  ctx.fillStyle = shadowColor;
  ctx.beginPath();
  ctx.ellipse(cx, pos.y * cell + cell * 0.88, rx * 0.9, cell * 0.09, 0, 0, Math.PI * 2);
  ctx.fill();

  // Spiky green crown
  ctx.fillStyle = '#16A34A';
  ctx.beginPath();
  ctx.moveTo(cx - rx * 0.7, cy - ry * 0.75);
  ctx.lineTo(cx - rx * 0.85, cy - ry * 1.45);
  ctx.lineTo(cx - rx * 0.25, cy - ry * 1.05);
  ctx.lineTo(cx, cy - ry * 1.65);
  ctx.lineTo(cx + rx * 0.25, cy - ry * 1.05);
  ctx.lineTo(cx + rx * 0.85, cy - ry * 1.45);
  ctx.lineTo(cx + rx * 0.7, cy - ry * 0.75);
  ctx.closePath();
  ctx.fill();

  // Golden pineapple body
  ctx.fillStyle = '#D97706';
  ctx.beginPath();
  ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FBBF24';
  ctx.beginPath();
  ctx.ellipse(cx - rx * 0.1, cy - ry * 0.08, rx * 0.82, ry * 0.82, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cross-hatch texture
  ctx.strokeStyle = 'rgba(146, 64, 14, 0.5)';
  ctx.lineWidth = Math.max(1, cell * 0.035);
  ctx.beginPath();
  ctx.moveTo(cx - rx * 0.55, cy - ry * 0.4);
  ctx.lineTo(cx + rx * 0.55, cy + ry * 0.4);
  ctx.moveTo(cx + rx * 0.55, cy - ry * 0.4);
  ctx.lineTo(cx - rx * 0.55, cy + ry * 0.4);
  ctx.stroke();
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

  ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
  ctx.beginPath();
  ctx.arc(cx, cy, r * 1.55, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#0284C7';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#7DD3FC';
  ctx.beginPath();
  ctx.arc(cx - r * 0.18, cy - r * 0.18, r * 0.55, 0, Math.PI * 2);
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
  ctx.fillStyle = 'rgba(245, 158, 11, 0.22)';
  ctx.beginPath();
  ctx.arc(cx, cy, r * pulse * 1.25, 0, Math.PI * 2);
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

  ctx.fillStyle = '#D97706';
  ctx.beginPath();
  ctx.arc(cx, cy, r, 0, Math.PI * 2);
  ctx.fill();

  ctx.fillStyle = '#FEF08A';
  ctx.beginPath();
  ctx.arc(cx - r * 0.22, cy - r * 0.22, r * 0.58, 0, Math.PI * 2);
  ctx.fill();
}

export function drawCartoonSnake(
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
  isLocalPlayer?: boolean,
  fastRender = false
) {
  const len = snake.body.length;
  if (len === 0) return;

  const custom: SnakeCustomization = snake.customization ?? {
    skin: snake.skin || (snake.id === 1 ? 'AZURE' : 'CRIMSON'),
    pattern: 'SOLID_GLOSS',
    headStyle: 'CLASSIC',
    eyeStyle: 'CUTE',
    trail: 'NONE',
  };

  const skinColors = SNAKE_SKINS[custom.skin] ?? (snake.id === 1 ? palette.p1 : palette.p2);

  const colors: SnakeThemeColors = snake.alive
    ? skinColors
    : {
        dorsalTop: '#94A3B8',
        dorsalMid: '#64748B',
        dorsalBottom: '#334155',
        bellyLight: '#E2E8F0',
        bellyDark: '#94A3B8',
        bellyStripe: 'rgba(51, 65, 85, 0.45)',
        spotColor: 'rgba(15, 23, 42, 0.55)',
        snoutLight: '#CBD5E1',
        snoutMid: '#64748B',
        irisOuter: '#475569',
        irisInner: '#94A3B8',
        rippleRgb: '100, 116, 139',
        minimapColor: '#64748B',
      };

  const isGhost = Boolean(snake.alive && snake.powerUps?.ghostTicks > 0);
  const isFrenzy = Boolean(snake.alive && snake.powerUps?.frenzyTicks > 0);
  const hasShield = Boolean(snake.alive && snake.powerUps?.shield);
  const hasMagnet = Boolean(snake.alive && snake.powerUps?.magnetTicks > 0);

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

  // Subtle organic wave only on longer bodies without distorting clean lines
  const slithered = spine.map((pt, i) => {
    if (i === 0 || i >= len - 2 || !snake.alive) return pt;
    const prev = spine[i - 1];
    const next = spine[i + 1];
    if (pt.jump || next.jump) return pt;
    const tx = next.x - prev.x;
    const ty = next.y - prev.y;
    const mag = Math.hypot(tx, ty) || 1;
    const nx = -ty / mag;
    const ny = tx / mag;
    const edgeDamp = Math.sin((i / (len - 1)) * Math.PI);
    const wave = Math.sin(animTick * 0.12 - i * 0.85) * (cell * 0.025) * edgeDamp;
    return { x: pt.x + nx * wave, y: pt.y + ny * wave, jump: pt.jump };
  });

  // Group spine into contiguous chains (split across portal/wall wraps)
  const chains: { x: number; y: number }[][] = [];
  let currentChain: { x: number; y: number }[] = [];
  for (let i = 0; i < slithered.length; i++) {
    const pt = slithered[i];
    if (pt.jump && currentChain.length > 0) {
      chains.push(currentChain);
      currentChain = [];
    }
    currentChain.push({ x: pt.x, y: pt.y });
  }
  if (currentChain.length > 0) chains.push(currentChain);

  const traceSmoothChain = (pts: { x: number; y: number }[], ox = 0, oy = 0) => {
    if (pts.length === 0) return;
    ctx.beginPath();
    ctx.moveTo(pts[0].x + ox, pts[0].y + oy);
    if (pts.length === 1) {
      ctx.lineTo(pts[0].x + ox + 0.1, pts[0].y + oy);
      return;
    }
    if (pts.length === 2) {
      ctx.lineTo(pts[1].x + ox, pts[1].y + oy);
      return;
    }
    for (let i = 1; i < pts.length - 1; i++) {
      const mx = (pts[i].x + pts[i + 1].x) * 0.5 + ox;
      const my = (pts[i].y + pts[i + 1].y) * 0.5 + oy;
      ctx.quadraticCurveTo(pts[i].x + ox, pts[i].y + oy, mx, my);
    }
    const last = pts[pts.length - 1];
    ctx.lineTo(last.x + ox, last.y + oy);
  };

  // Smooth clean cylindrical body with subtle head-to-tail gradient (matching reference)
  const bodyWidth = cell * 0.72;

  ctx.save();
  if (isGhost) {
    ctx.globalAlpha = 0.54;
  }

  // Pass 1: Clean unified ground shadow (plus Frenzy / Combo Aura)
  const hasComboAura = Boolean(snake.alive && !isFrenzy && snake.comboCount >= 2);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  if (isFrenzy || hasComboAura) {
    const auraAlpha = isFrenzy
      ? 0.34 + Math.sin(animTick * 0.22) * 0.08
      : Math.min(0.32, 0.14 + snake.comboCount * 0.04);
    ctx.strokeStyle = isFrenzy
      ? `rgba(245, 158, 11, ${auraAlpha})`
      : `rgba(${colors.rippleRgb}, ${auraAlpha})`;
    ctx.lineWidth = isFrenzy ? cell * 0.98 : cell * 0.92;
    for (const chain of chains) {
      traceSmoothChain(chain, 0, 0);
      ctx.stroke();
    }
  }
  ctx.strokeStyle = isFrenzy ? 'rgba(245, 158, 11, 0.36)' : palette.shadowColor;
  ctx.lineWidth = isFrenzy ? cell * 0.94 : bodyWidth * 1.02;
  const shX = isFrenzy ? 0 : cell * 0.03;
  const shY = isFrenzy ? 0 : cell * 0.1;
  for (const chain of chains) {
    traceSmoothChain(chain, shX, shY);
    ctx.stroke();
  }

  // Pass 2: Subtle underside depth rim
  ctx.strokeStyle = colors.dorsalBottom;
  ctx.lineWidth = bodyWidth * 1.02;
  for (const chain of chains) {
    traceSmoothChain(chain, 0, cell * 0.035);
    ctx.stroke();
  }

  // Pass 3: Main sleek continuous body with smooth head-to-tail color gradient
  for (const chain of chains) {
    if (chain.length >= 2) {
      const pFirst = chain[0];
      const pLast = chain[chain.length - 1];
      if (Math.hypot(pLast.x - pFirst.x, pLast.y - pFirst.y) > 1) {
        const grad = ctx.createLinearGradient(pFirst.x, pFirst.y, pLast.x, pLast.y);
        grad.addColorStop(0, colors.snoutMid);
        grad.addColorStop(1, colors.dorsalMid);
        ctx.strokeStyle = grad;
      } else {
        ctx.strokeStyle = colors.dorsalMid;
      }
    } else {
      ctx.strokeStyle = colors.dorsalMid;
    }
    ctx.lineWidth = bodyWidth;
    traceSmoothChain(chain, 0, 0);
    ctx.stroke();
  }

  // Pass 4: Sleek top sheen (or Neon Spine) + Eat bulge pulses
  if (custom.pattern === 'NEON_SPINE' && snake.alive) {
    ctx.save();
    ctx.globalAlpha = isGhost ? 0.35 : 0.72;
    ctx.strokeStyle = colors.bellyLight;
    ctx.lineWidth = cell * 0.22;
    for (const chain of chains) {
      traceSmoothChain(chain, 0, 0);
      ctx.stroke();
    }
    ctx.restore();
  } else if (custom.pattern === 'SOLID_GLOSS') {
    ctx.save();
    ctx.globalAlpha = isGhost ? 0.14 : 0.22;
    ctx.strokeStyle = colors.dorsalTop;
    ctx.lineWidth = cell * 0.2;
    for (const chain of chains) {
      traceSmoothChain(chain, -cell * 0.02, -cell * 0.11);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Traveling food bulge pulses
  if (snake.eatPulses.length > 0 && slithered.length > 1) {
    ctx.fillStyle = colors.dorsalMid;
    for (const pIdx of snake.eatPulses) {
      const fIdx = Math.max(0, Math.min(slithered.length - 1, pIdx + t));
      const i0 = Math.floor(fIdx);
      const i1 = Math.min(slithered.length - 1, i0 + 1);
      const frac = fIdx - i0;
      const p0 = slithered[i0];
      const p1 = slithered[i1];
      if (p1.jump) continue;
      const bx = p0.x + (p1.x - p0.x) * frac;
      const by = p0.y + (p1.y - p0.y) * frac;
      ctx.beginPath();
      ctx.arc(bx, by, cell * 0.44, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Pass 5: Crisp vector custom patterns (when non-smooth pattern is chosen in Snake Studio)
  if (snake.alive && custom.pattern !== 'SOLID_GLOSS' && custom.pattern !== 'NEON_SPINE') {
    const subSteps = fastRender ? 2 : 3;
    let sampleCounter = 0;
    for (let i = 0; i < slithered.length - 1; i++) {
      const curr = slithered[i];
      const next = slithered[i + 1];
      if (next.jump) continue;
      const segAngle = Math.atan2(next.y - curr.y, next.x - curr.x);
      for (let s = 0; s < subSteps; s++) {
        sampleCounter++;
        const u = s / subSteps;
        const px = curr.x + (next.x - curr.x) * u;
        const py = curr.y + (next.y - curr.y) * u;
        const r = bodyWidth * 0.48;
        if (i === 0 && s === 0) continue;

        if (custom.pattern === 'SPOTTED' && sampleCounter % 2 === 1) {
          const side = (sampleCounter % 4 === 1 ? 1 : -1) * 0.34;
          const sx = px - Math.sin(segAngle) * (r * side);
          const sy = py + Math.cos(segAngle) * (r * side);
          ctx.fillStyle = colors.spotColor;
          ctx.beginPath();
          ctx.ellipse(sx, sy, r * 0.3, r * 0.22, segAngle, 0, Math.PI * 2);
          ctx.fill();
        } else if (custom.pattern === 'STRIPED' && sampleCounter % 3 === 0) {
          ctx.strokeStyle = colors.spotColor;
          ctx.lineWidth = Math.max(1.5, r * 0.28);
          ctx.lineCap = 'round';
          const nx = -Math.sin(segAngle);
          const ny = Math.cos(segAngle);
          ctx.beginPath();
          ctx.moveTo(px - nx * r * 0.56, py - ny * r * 0.56);
          ctx.lineTo(px + nx * r * 0.56, py + ny * r * 0.56);
          ctx.stroke();
        } else if (custom.pattern === 'DIAMOND' && sampleCounter % 3 === 1) {
          ctx.save();
          ctx.translate(px, py);
          ctx.rotate(segAngle);
          ctx.fillStyle = colors.spotColor;
          const d = r * 0.46;
          ctx.beginPath();
          ctx.moveTo(d, 0);
          ctx.lineTo(0, -d * 0.72);
          ctx.lineTo(-d, 0);
          ctx.lineTo(0, d * 0.72);
          ctx.closePath();
          ctx.fill();
          ctx.restore();
        } else if (custom.pattern === 'CAMO' && sampleCounter % 2 === 0) {
          const offsetAng = segAngle + (sampleCounter % 4 === 0 ? 0.55 : -0.55);
          const sx = px + Math.cos(offsetAng) * r * 0.28;
          const sy = py + Math.sin(offsetAng) * r * 0.28;
          ctx.fillStyle = sampleCounter % 6 === 0 ? colors.dorsalTop : colors.spotColor;
          ctx.beginPath();
          ctx.ellipse(sx, sy, r * 0.34, r * 0.22, offsetAng, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  // Pass 6: Rounded Head + Expressive Bulging Eyes + Forked Red Tongue
  const head = slithered[0];
  const dirToAngle = (d: Direction) =>
    d === 'RIGHT' ? 0 : d === 'DOWN' ? Math.PI / 2 : d === 'LEFT' ? Math.PI : -Math.PI / 2;

  let headAngle = dirToAngle(snake.direction);
  if (slithered.length > 1 && !slithered[1].jump) {
    const dx = head.x - slithered[1].x;
    const dy = head.y - slithered[1].y;
    if (Math.hypot(dx, dy) > 1) {
      headAngle = Math.atan2(dy, dx);
    }
  }

  // Instant visual turn anticipation when a turn is buffered
  if (snake.alive && snake.inputQueue.length > 0) {
    const qAng = dirToAngle(snake.inputQueue[0]);
    let diff = qAng - headAngle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    headAngle += diff * 0.22;
  }

  let lookAngle = headAngle;
  if (nearestFood) {
    const fx = (nearestFood.x + 0.5) * cell;
    const fy = (nearestFood.y + 0.5) * cell;
    lookAngle = Math.atan2(fy - head.y, fx - head.x);
  }

  // Magnet ring around head
  if (hasMagnet) {
    const magR = cell * (0.85 + Math.sin(animTick * 0.2) * 0.15);
    ctx.strokeStyle = 'rgba(192, 132, 252, 0.55)';
    ctx.lineWidth = Math.max(1.5, cell * 0.06);
    ctx.beginPath();
    ctx.arc(head.x, head.y, magR, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Shield bubble around head
  if (hasShield) {
    ctx.fillStyle = 'rgba(56, 189, 248, 0.18)';
    ctx.strokeStyle = 'rgba(125, 211, 252, 0.85)';
    ctx.lineWidth = Math.max(1.8, cell * 0.07);
    ctx.beginPath();
    ctx.arc(head.x, head.y, cell * 0.78, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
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
    snake.alive,
    animTick,
    custom
  );

  ctx.restore();

  if (showLabel) {
    ctx.save();
    ctx.font = `700 ${Math.round(Math.max(10, cell * 0.34))}px "JetBrains Mono", monospace`;
    ctx.textAlign = 'center';
    const tag = customTag ?? (snake.id === 1 ? 'P1' : 'P2');
    const textWidth = ctx.measureText(tag).width;
    const boxW = Math.max(28, textWidth + 12);
    const ty = head.y - cell * 0.96;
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
  alive: boolean,
  _animTick: number,
  custom: SnakeCustomization
) {
  const r = cell * 0.45;

  ctx.save();
  ctx.translate(hx, hy);
  ctx.rotate(angle);

  // Soft head shadow
  ctx.fillStyle = shadowColor;
  ctx.beginPath();
  ctx.ellipse(r * 0.18, cell * 0.1, r * 1.1, r * 0.96, 0, 0, Math.PI * 2);
  ctx.fill();

  // Optional Viper Horns behind head
  if (custom.headStyle === 'VIPER_HORNS') {
    ctx.fillStyle = colors.bellyDark;
    ctx.strokeStyle = colors.dorsalBottom;
    ctx.lineWidth = Math.max(1.2, cell * 0.04);
    for (const side of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(-r * 0.18, side * r * 0.65);
      ctx.lineTo(-r * 0.95, side * r * 1.12);
      ctx.lineTo(-r * 0.56, side * r * 0.42);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }
  }

  // Subtle underside shade on rounded snout/head
  ctx.fillStyle = colors.dorsalBottom;
  ctx.beginPath();
  ctx.ellipse(r * 0.18, cell * 0.035, r * 1.06, r * 0.94, 0, 0, Math.PI * 2);
  ctx.fill();

  // Cute rounded snout/head matching reference silhouette
  ctx.fillStyle = colors.snoutMid;
  ctx.beginPath();
  ctx.ellipse(r * 0.18, 0, r * 1.04, r * 0.91, 0, 0, Math.PI * 2);
  ctx.fill();

  // Light front lip/snout highlight crescent
  ctx.fillStyle = colors.snoutLight;
  ctx.beginPath();
  ctx.arc(r * 0.52, 0, r * 0.54, -Math.PI * 0.48, Math.PI * 0.48);
  ctx.fill();

  // Crisp subtle front mouth curve & vertical oval nostrils
  ctx.strokeStyle = colors.dorsalBottom;
  ctx.lineWidth = Math.max(1.1, cell * 0.036);
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(r * 0.46, 0, r * 0.68, -0.58, 0.58);
  ctx.stroke();

  ctx.fillStyle = colors.dorsalBottom;
  ctx.beginPath();
  ctx.ellipse(r * 0.72, -r * 0.24, Math.max(1.2, cell * 0.036), Math.max(1.8, cell * 0.058), 0, 0, Math.PI * 2);
  ctx.ellipse(r * 0.72, r * 0.24, Math.max(1.2, cell * 0.036), Math.max(1.8, cell * 0.058), 0, 0, Math.PI * 2);
  ctx.fill();

  // Prominent bulging rounded eyes perched cleanly on top/bottom of head
  const eyePositions = [
    { ex: -r * 0.06, ey: -r * 0.64 },
    { ex: -r * 0.06, ey: r * 0.64 },
  ];
  const eyeScale = custom.eyeStyle === 'CUTE' ? 1.08 : 1;
  const socketR = r * 0.48 * eyeScale;
  const scleraR = r * 0.34 * eyeScale;

  const relLook = lookAngle - angle;
  const pupilShiftX = Math.cos(relLook) * (scleraR * 0.32);
  const pupilShiftY = Math.sin(relLook) * (scleraR * 0.32);

  if (custom.headStyle === 'MECHA_VISOR' && alive) {
    ctx.fillStyle = '#0F172A';
    roundRectPath(ctx, -r * 0.26, -r * 0.84, r * 0.5, r * 1.68, r * 0.22);
    ctx.fill();
    ctx.fillStyle = '#38BDF8';
    roundRectPath(ctx, -r * 0.15, -r * 0.72, r * 0.28, r * 1.44, r * 0.14);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.fillRect(-r * 0.07, -r * 0.58, r * 0.08, r * 0.48);
  } else {
    for (const { ex, ey } of eyePositions) {
      // Colored outer eye-dome socket
      ctx.fillStyle = colors.snoutMid;
      ctx.beginPath();
      ctx.arc(ex, ey, socketR, 0, Math.PI * 2);
      ctx.fill();

      // Subtle darker socket rim on inner/back curve
      ctx.strokeStyle = colors.dorsalBottom;
      ctx.lineWidth = Math.max(1.1, cell * 0.035);
      ctx.beginPath();
      ctx.arc(ex, ey, socketR * 0.94, Math.PI * 0.65, Math.PI * 1.35);
      ctx.stroke();

      if (alive) {
        if (custom.eyeStyle === 'CYBER') {
          ctx.fillStyle = '#090D16';
          ctx.beginPath();
          ctx.arc(ex, ey, scleraR, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#38BDF8';
          ctx.beginPath();
          ctx.arc(ex + pupilShiftX, ey + pupilShiftY, scleraR * 0.58, 0, Math.PI * 2);
          ctx.fill();

          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(ex + pupilShiftX, ey + pupilShiftY, scleraR * 0.24, 0, Math.PI * 2);
          ctx.fill();
        } else {
          // Crisp white eyeball
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(ex, ey, scleraR, 0, Math.PI * 2);
          ctx.fill();

          const ix = ex + pupilShiftX;
          const iy = ey + pupilShiftY;

          if (custom.eyeStyle === 'FIERCE') {
            ctx.fillStyle = colors.irisInner;
            ctx.beginPath();
            ctx.arc(ix, iy, scleraR * 0.62, 0, Math.PI * 2);
            ctx.fill();
          }

          ctx.fillStyle = '#0F1C3F';
          ctx.beginPath();
          if (custom.eyeStyle === 'SLIT') {
            ctx.ellipse(ix, iy, scleraR * 0.24, scleraR * 0.62, 0, 0, Math.PI * 2);
          } else {
            ctx.arc(ix, iy, scleraR * (custom.eyeStyle === 'CUTE' ? 0.54 : 0.38), 0, Math.PI * 2);
          }
          ctx.fill();
        }
      } else {
        ctx.fillStyle = '#F1F5F9';
        ctx.beginPath();
        ctx.arc(ex, ey, scleraR, 0, Math.PI * 2);
        ctx.fill();

        ctx.strokeStyle = '#0F172A';
        ctx.lineWidth = Math.max(1.5, cell * 0.055);
        ctx.beginPath();
        ctx.moveTo(ex - scleraR * 0.45, ey - scleraR * 0.45);
        ctx.lineTo(ex + scleraR * 0.45, ey + scleraR * 0.45);
        ctx.moveTo(ex + scleraR * 0.45, ey - scleraR * 0.45);
        ctx.lineTo(ex - scleraR * 0.45, ey + scleraR * 0.45);
        ctx.stroke();
      }
    }
  }

  // Optional Royal Crown crest
  if (custom.headStyle === 'CROWNED') {
    ctx.save();
    ctx.translate(-r * 0.45, 0);
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#92400E';
    ctx.lineWidth = Math.max(1, cell * 0.035);
    ctx.beginPath();
    ctx.moveTo(-r * 0.18, -r * 0.36);
    ctx.lineTo(-r * 0.46, -r * 0.24);
    ctx.lineTo(-r * 0.32, 0);
    ctx.lineTo(-r * 0.46, r * 0.24);
    ctx.lineTo(-r * 0.18, r * 0.36);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();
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
  const safeR = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + safeR, y);
  ctx.lineTo(x + w - safeR, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + safeR);
  ctx.lineTo(x + w, y + h - safeR);
  ctx.quadraticCurveTo(x + w, y + h, x + w - safeR, y + h);
  ctx.lineTo(x + safeR, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - safeR);
  ctx.lineTo(x, y + safeR);
  ctx.quadraticCurveTo(x, y, x + safeR, y);
  ctx.closePath();
}
