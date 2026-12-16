import React, { useEffect, useRef } from 'react';
import { DisplayTheme, Particle, Point, SnakeCustomization, SnakeEntity } from '../types/game';
import { drawCartoonSnake, PALETTES } from './ArcadeCanvas';

interface SnakePreviewCanvasProps {
  customization: SnakeCustomization;
  theme: DisplayTheme;
  playerName: string;
}

export const SnakePreviewCanvas: React.FC<SnakePreviewCanvasProps> = ({
  customization,
  theme,
  playerName,
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const customRef = useRef(customization);
  const themeRef = useRef(theme);
  const nameRef = useRef(playerName);

  customRef.current = customization;
  themeRef.current = theme;
  nameRef.current = playerName;

  useEffect(() => {
    let rafId = 0;
    let tick = 0;
    const trailParticles: Particle[] = [];

    const draw = () => {
      const canvas = canvasRef.current;
      if (!canvas) return;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const cssW = canvas.clientWidth || 360;
      const cssH = canvas.clientHeight || 156;
      const targetW = Math.round(cssW * dpr);
      const targetH = Math.round(cssH * dpr);
      if (canvas.width !== targetW || canvas.height !== targetH) {
        canvas.width = targetW;
        canvas.height = targetH;
      }

      tick += 1;
      const curCustom = customRef.current;
      const palette = PALETTES[themeRef.current] ?? PALETTES.OBSIDIAN;

      ctx.save();
      ctx.scale(dpr, dpr);

      const bgGrad = ctx.createRadialGradient(
        cssW * 0.5,
        cssH * 0.5,
        12,
        cssW * 0.5,
        cssH * 0.5,
        cssW * 0.72
      );
      bgGrad.addColorStop(0, palette.bgCenter);
      bgGrad.addColorStop(1, palette.bgEdge);
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, cssW, cssH);

      const cell = Math.max(20, Math.min(28, cssH / 5.4));
      ctx.strokeStyle = palette.gridLine;
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let x = 0; x < cssW; x += cell) {
        ctx.moveTo(Math.round(x) + 0.5, 0);
        ctx.lineTo(Math.round(x) + 0.5, cssH);
      }
      for (let y = 0; y < cssH; y += cell) {
        ctx.moveTo(0, Math.round(y) + 0.5);
        ctx.lineTo(cssW, Math.round(y) + 0.5);
      }
      ctx.stroke();

      // Build a smooth figure-8 / wave snake body in grid space
      const cols = cssW / cell;
      const rows = cssH / cell;
      const segCount = 9;
      const phase = tick * 0.045;
      const body: Point[] = [];
      for (let i = 0; i < segCount; i++) {
        const p = phase - i * 0.34;
        const gx = cols * 0.5 + Math.cos(p) * (cols * 0.3) - 0.5;
        const gy = rows * 0.52 + Math.sin(p * 2) * (rows * 0.22) - 0.5;
        body.push({ x: gx, y: gy });
      }

      if (curCustom.trail !== 'NONE' && tick % 3 === 0) {
        const tail = body[body.length - 1];
        const trailColors: Record<Exclude<SnakeCustomization['trail'], 'NONE'>, string> = {
          SPARKLE: '#FDE047',
          EMBER: '#FB923C',
          FROST: '#BAE6FD',
          PLASMA: '#C084FC',
        };
        trailParticles.push({
          x: tail.x + 0.5 + (Math.random() - 0.5) * 0.25,
          y: tail.y + 0.5 + (Math.random() - 0.5) * 0.25,
          vx: (Math.random() - 0.5) * 0.025,
          vy: (Math.random() - 0.5) * 0.025,
          life: 1,
          maxLife: 18,
          color: trailColors[curCustom.trail],
          size: 2.8,
        });
      }

      for (let i = trailParticles.length - 1; i >= 0; i--) {
        const p = trailParticles[i];
        p.x += p.vx;
        p.y += p.vy;
        p.life += 1;
        if (p.life >= p.maxLife) {
          trailParticles.splice(i, 1);
          continue;
        }
        ctx.globalAlpha = Math.max(0, 1 - p.life / p.maxLife);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x * cell, p.y * cell, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      const previewSnake: SnakeEntity = {
        id: 1,
        name: nameRef.current || 'Viper',
        skin: curCustom.skin,
        customization: curCustom,
        body,
        prevBody: body,
        direction: 'RIGHT',
        inputQueue: [],
        growPending: 0,
        score: 0,
        applesEaten: 0,
        comboCount: 0,
        comboTimerTicks: 0,
        powerUps: { shield: false, magnetTicks: 0, frenzyTicks: 0, ghostTicks: 0 },
        alive: true,
        eatPulses: [],
      };

      const targetFood: Point = { x: cols * 0.78, y: rows * 0.35 };
      drawCartoonSnake(
        ctx,
        previewSnake,
        cell,
        1,
        tick,
        Math.ceil(cols),
        Math.ceil(rows),
        palette,
        targetFood,
        false,
        undefined,
        false,
        false
      );

      ctx.restore();
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, []);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-36 sm:h-40 rounded-xl border border-white/[0.1] block"
    />
  );
};
