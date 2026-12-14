import React from 'react';
import { Monitor, Pause, Play, RotateCcw, Trophy, Volume2, VolumeX } from 'lucide-react';
import { GameState } from '../types/game';

interface HeaderBarProps {
  gameState: GameState;
  muted: boolean;
  crtEnabled: boolean;
  onToggleMute: () => void;
  onToggleCrt: () => void;
  onTogglePause: () => void;
  onOpenMenu: () => void;
  onOpenLeaderboard: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  gameState,
  muted,
  crtEnabled,
  onToggleMute,
  onToggleCrt,
  onTogglePause,
  onOpenMenu,
  onOpenLeaderboard,
}) => {
  const inActiveMatch = gameState === 'PLAYING' || gameState === 'PAUSED';

  return (
    <header className="w-full border-b border-[#1E2433] bg-[#0E1118]">
      <div className="max-w-5xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={onOpenMenu}
          className="font-arcade text-base sm:text-lg tracking-wider text-amber-400 hover:text-amber-300 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-amber-400 cursor-pointer"
        >
          VIPER GRID
        </button>

        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {!inActiveMatch && (
            <button
              type="button"
              onClick={onOpenLeaderboard}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-300 hover:text-white bg-[#171C28] hover:bg-[#1F2636] border border-[#262E40] rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              title="View Arcade High Scores"
            >
              <Trophy className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">High Scores</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleCrt}
            aria-pressed={crtEnabled}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              crtEnabled
                ? 'bg-[#171C28] border-amber-500/40 text-amber-300'
                : 'bg-[#171C28] border-[#262E40] text-slate-400 hover:text-slate-200'
            }`}
            title="Toggle CRT Scanlines"
          >
            <Monitor className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">CRT {crtEnabled ? 'On' : 'Off'}</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-pressed={!muted}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              !muted
                ? 'bg-[#171C28] border-emerald-500/40 text-emerald-300'
                : 'bg-[#171C28] border-[#262E40] text-slate-400 hover:text-slate-200'
            }`}
            title={muted ? 'Unmute Sound FX' : 'Mute Sound FX'}
          >
            {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
            <span className="hidden sm:inline">{muted ? 'Muted' : 'Audio'}</span>
          </button>

          {inActiveMatch && (
            <>
              <button
                type="button"
                onClick={onTogglePause}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold bg-amber-500 hover:bg-amber-400 text-[#0B0D12] rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-[#171C28] hover:bg-[#1F2636] text-slate-300 hover:text-white border border-[#262E40] rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer"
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
