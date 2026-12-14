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
      <div className="w-full bg-[#0F131D] border border-white/[0.08] rounded-t-xl px-4 sm:px-5 py-2.5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3 sm:gap-4">
          <div className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-xs bg-amber-400 inline-block" aria-hidden="true" />
            <span className="text-xs font-semibold text-amber-300">Player 1</span>
          </div>
          <span className="font-display text-xl sm:text-2xl font-bold text-white tabular-nums tracking-tight">
            {p1Score}
          </span>
          <span className="text-xs text-slate-400 font-mono tabular-nums hidden sm:inline">
            Length {p1Length}
          </span>
        </div>

        <div className="flex items-center gap-3 text-xs text-slate-400 font-mono tabular-nums">
          <span>Level {level}</span>
          <span aria-hidden="true">·</span>
          <span>{settings.speed === 'CHILL' ? 'Chill' : settings.speed === 'ARCADE' ? 'Standard' : 'Turbo'}</span>
          <span aria-hidden="true">·</span>
          <span className="text-amber-300 font-semibold">Best {bestScore}</span>
        </div>
      </div>
    );
  }

  const targetWins = settings.matchTarget;

  return (
    <div className="w-full bg-[#0F131D] border border-white/[0.08] rounded-t-xl px-3.5 sm:px-5 py-2.5 grid grid-cols-3 items-center gap-2">
      {/* Player 1 */}
      <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
        <span className="w-2.5 h-2.5 rounded-xs bg-amber-400 shrink-0" aria-hidden="true" />
        <div className="min-w-0">
          <div className="flex items-baseline gap-2">
            <span className="text-xs font-semibold text-amber-300 whitespace-nowrap">P1</span>
            <span className="font-display text-lg sm:text-xl font-bold text-white tabular-nums">
              {p1Score}
            </span>
          </div>
          <div
            className="flex items-center gap-1 mt-0.5"
            aria-label={`Player 1 round wins: ${p1RoundWins} of ${targetWins}`}
          >
            {Array.from({ length: targetWins }).map((_, idx) => (
              <span
                key={idx}
                className={`h-1.5 w-3.5 rounded-xs transition-colors ${
                  idx < p1RoundWins ? 'bg-amber-400' : 'bg-white/[0.08]'
                }`}
              />
            ))}
            <span className="text-[11px] font-mono text-slate-400 ml-1.5 tabular-nums hidden sm:inline">
              Len {p1Length}
            </span>
          </div>
        </div>
      </div>

      {/* Match Center */}
      <div className="text-center">
        <div className="font-display text-xs sm:text-sm font-semibold text-slate-200 tabular-nums">
          Round {currentRound}
        </div>
        <div className="text-[11px] text-slate-400 font-mono mt-0.5 whitespace-nowrap">
          {targetWins === 1 ? 'Single Round' : `First to ${targetWins}`}
          <span className="hidden sm:inline"> · {settings.walls === 'SOLID' ? 'Solid' : 'Wrap'}</span>
        </div>
      </div>

      {/* Player 2 */}
      <div className="flex items-center justify-end gap-2.5 sm:gap-3 min-w-0">
        <div className="min-w-0 text-right">
          <div className="flex items-baseline justify-end gap-2">
            <span className="font-display text-lg sm:text-xl font-bold text-white tabular-nums">
              {p2Score}
            </span>
            <span className="text-xs font-semibold text-emerald-300 whitespace-nowrap">P2</span>
          </div>
          <div
            className="flex items-center justify-end gap-1 mt-0.5"
            aria-label={`Player 2 round wins: ${p2RoundWins} of ${targetWins}`}
          >
            <span className="text-[11px] font-mono text-slate-400 mr-1.5 tabular-nums hidden sm:inline">
              Len {p2Length}
            </span>
            {Array.from({ length: targetWins }).map((_, idx) => (
              <span
                key={idx}
                className={`h-1.5 w-3.5 rounded-xs transition-colors ${
                  idx < p2RoundWins ? 'bg-emerald-400' : 'bg-white/[0.08]'
                }`}
              />
            ))}
          </div>
        </div>
        <span className="w-2.5 h-2.5 rounded-xs bg-emerald-400 shrink-0" aria-hidden="true" />
      </div>
    </div>
  );
};
