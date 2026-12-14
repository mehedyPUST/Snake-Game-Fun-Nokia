import React from 'react';
import { Pause, Play, RotateCcw, Trophy, Volume2, VolumeX } from 'lucide-react';
import { GameState } from '../types/game';

interface HeaderBarProps {
  gameState: GameState;
  muted: boolean;
  onToggleMute: () => void;
  onTogglePause: () => void;
  onOpenMenu: () => void;
  onOpenLeaderboard: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  gameState,
  muted,
  onToggleMute,
  onTogglePause,
  onOpenMenu,
  onOpenLeaderboard,
}) => {
  const inActiveMatch = gameState === 'PLAYING' || gameState === 'PAUSED';

  return (
    <header className="w-full border-b border-white/[0.07] bg-[#0B0E16]/90 backdrop-blur-md">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onOpenMenu}
          className="font-display text-lg sm:text-xl font-bold tracking-tight text-white hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-400 cursor-pointer"
        >
          Viper Grid
        </button>

        <div className="flex items-center gap-2 sm:gap-2.5 shrink-0">
          {!inActiveMatch && (
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="View Leaderboard"
            >
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Leaderboard</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleMute}
            aria-pressed={!muted}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              !muted
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : 'bg-white/[0.04] border-white/[0.08] text-slate-400 hover:text-slate-200'
            }`}
            title={muted ? 'Unmute Sound FX' : 'Mute Sound FX'}
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{muted ? 'Muted' : 'Sound'}</span>
          </button>

          {inActiveMatch && (
            <>
              <button
                type="button"
                onClick={onTogglePause}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-[#080A0F] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {gameState === 'PAUSED' ? (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <span>Resume</span>
                  </>
                ) : (
                  <>
                    <Pause className="w-3.5 h-3.5 fill-current" />
                    <span>Pause</span>
                  </>
                )}
              </button>

              <button
                type="button"
                onClick={onOpenMenu}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-white/[0.04] hover:bg-white/[0.08] text-slate-300 hover:text-white border border-white/[0.08] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                title="Return to Main Menu"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Menu</span>
              </button>
            </>
          )}
        </div>
      </div>
    </header>
  );
};
