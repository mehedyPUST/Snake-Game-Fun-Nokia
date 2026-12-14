import React from 'react';
import { GameSettings } from '../types/game';

interface ScoreHudProps {
  settings: GameSettings;
  p1Score: number;
  p1Length: number;
  p2Score: number;
  p2Length: number;
  p1RoundWins: number;
  p2RoundWins: number;
  currentRound: number;
  level: number;
  bestScore: number;
}

export const ScoreHud: React.FC<ScoreHudProps> = ({
  settings,
  p1Score,
  p1Length,
  p2Score,
  p2Length,
  p1RoundWins,
  p2RoundWins,
  currentRound,
  level,
  bestScore,
}) => {
  if (settings.mode === '1P') {
    return (
      <div className="w-full bg-[#121621] border border-[#22293A] rounded-t-md px-4 py-2.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2">
            <span className="w-3 h-3 bg-amber-400 inline-block border border-amber-700" aria-hidden="true" />
            <span className="text-xs font-semibold tracking-wide text-amber-300">Player 1</span>
          </div>
          <span className="font-arcade text-lg sm:text-xl text-white tabular-nums">
            {String(p1Score).padStart(4, '0')}
          </span>
          <span className="text-xs text-slate-400 font-mono tabular-nums hidden sm:inline">
            Length {p1Length}
          </span>
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-400 font-mono tabular-nums">
          <span>Level {level}</span>
          <span aria-hidden="true">·</span>
          <span>{settings.speed === 'CHILL' ? 'Chill' : settings.speed === 'ARCADE' ? 'Arcade' : 'Turbo'}</span>
          <span aria-hidden="true">·</span>
          <span className="text-amber-300 font-semibold">Best {String(bestScore).padStart(4, '0')}</span>
        </div>
      </div>
    );
  }

  const targetWins = settings.matchTarget;

  return (
    <div className="w-full bg-[#121621] border border-[#22293A] rounded-t-md px-3 sm:px-4 py-2.5 grid grid-cols-3 items-center gap-2">
      {/* Player 1 */}
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
        <span className="w-3 h-3 bg-amber-400 border border-amber-700 shrink-0" aria-hidden="true" />
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold text-amber-300 whitespace-nowrap">P1</span>
            <span className="text-[11px] font-mono text-slate-400 hidden md:inline">WASD</span>
            <span className="font-arcade text-sm sm:text-base text-white tabular-nums">
              {String(p1Score).padStart(3, '0')}
            </span>
          </div>
          <div className="flex items-center gap-1 mt-1" aria-label={`Player 1 round wins: ${p1RoundWins} of ${targetWins}`}>
            {Array.from({ length: targetWins }).map((_, idx) => (
              <span
                key={idx}
                className={`h-2 w-3.5 border ${
                  idx < p1RoundWins
                    ? 'bg-amber-400 border-amber-300'
                    : 'bg-[#1A202E] border-[#2C354A]'
                }`}
              />
            ))}
            <span className="text-[11px] font-mono text-slate-400 ml-1 tabular-nums hidden sm:inline">
              Len {p1Length}
            </span>
          </div>
        </div>
      </div>

      {/* Match Center */}
      <div className="text-center">
        <div className="font-arcade text-xs sm:text-sm text-slate-200 tabular-nums">
          Round {currentRound}
        </div>
        <div className="text-[11px] text-slate-400 font-mono mt-0.5 whitespace-nowrap">
          {targetWins === 1 ? 'Sudden Death' : `First to ${targetWins}`}
          <span className="hidden sm:inline"> · {settings.walls === 'SOLID' ? 'Solid' : 'Wrap'}</span>
        </div>
      </div>

      {/* Player 2 */}
      <div className="flex items-center justify-end gap-2.5 sm:gap-3 min-w-0">
        <div className="min-w-0 text-right">
          <div className="flex items-center justify-end gap-2">
            <span className="font-arcade text-sm sm:text-base text-white tabular-nums">
              {String(p2Score).padStart(3, '0')}
            </span>
            <span className="text-[11px] font-mono text-slate-400 hidden md:inline">Arrows</span>
            <span className="text-xs font-semibold text-emerald-300 whitespace-nowrap">P2</span>
          </div>
          <div className="flex items-center justify-end gap-1 mt-1" aria-label={`Player 2 round wins: ${p2RoundWins} of ${targetWins}`}>
            <span className="text-[11px] font-mono text-slate-400 mr-1 tabular-nums hidden sm:inline">
              Len {p2Length}
            </span>
            {Array.from({ length: targetWins }).map((_, idx) => (
              <span
                key={idx}
                className={`h-2 w-3.5 border ${
                  idx < p2RoundWins
                    ? 'bg-emerald-400 border-emerald-300'
                    : 'bg-[#1A202E] border-[#2C354A]'
                }`}
              />
            ))}
          </div>
        </div>
        <span className="w-3 h-3 bg-emerald-400 border border-emerald-700 shrink-0" aria-hidden="true" />
      </div>
    </div>
  );
};
