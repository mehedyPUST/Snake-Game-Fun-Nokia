import React from 'react';
import {
  Bluetooth,
  Maximize,
  Minimize,
  Pause,
  Play,
  RotateCcw,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { BluetoothDeviceInfo, GameSettings, GameState } from '../types/game';
import { PWAInstallButton } from './PWAInstallButton';

interface TopHudBarProps {
  gameState: GameState;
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
  muted: boolean;
  isFullscreen: boolean;
  bluetoothDevice: BluetoothDeviceInfo | null;
  megaRank: number;
  megaTotal: number;
  megaAliveCount: number;
  megaTimeLeft: number;
  megaRoomCode: string | null;
  onToggleMute: () => void;
  onToggleFullscreen: () => void;
  onTogglePause: () => void;
  onOpenMenu: () => void;
  onOpenLeaderboard: () => void;
}

function formatClock(totalSec: number): string {
  const s = Math.max(0, Math.floor(totalSec));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const TopHudBar: React.FC<TopHudBarProps> = ({
  gameState,
  settings,
  p1Score,
  p1Length,
  p2Score,
  p1RoundWins,
  p2RoundWins,
  currentRound,
  level,
  bestScore,
  muted,
  isFullscreen,
  bluetoothDevice,
  megaRank,
  megaTotal,
  megaAliveCount,
  megaTimeLeft,
  megaRoomCode,
  onToggleMute,
  onToggleFullscreen,
  onTogglePause,
  onOpenMenu,
  onOpenLeaderboard,
}) => {
  const inActiveMatch = gameState === 'PLAYING' || gameState === 'PAUSED';
  const isMenuOrLobby = gameState === 'TITLE_MENU' || gameState === 'LOBBY';
  const isNokiaClassic = settings.theme === 'NOKIA_CLASSIC';

  const barBg = isNokiaClassic
    ? 'bg-[#172808] border-[#2C4711] text-[#E6F4C7]'
    : 'bg-[#0B0E16] border-white/[0.08] text-slate-100';

  const btnBase = isNokiaClassic
    ? 'bg-[#233B0E] hover:bg-[#2E4D13] border-[#3B5E1A] text-[#DCF0B4]'
    : 'bg-white/[0.05] hover:bg-white/[0.1] border-white/[0.09] text-slate-200';

  const focusRing =
    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/80';

  const arenaLabel =
    settings.megaSize === 'LARGE'
      ? '76×52 Arena'
      : settings.megaSize === 'MASSIVE'
      ? '104×72 Arena'
      : '132×90 Arena';

  return (
    <header
      className={`w-full h-12 shrink-0 border-b px-2.5 sm:px-5 flex items-center justify-between gap-2 sm:gap-4 ${barBg}`}
    >
      {/* Zone 1: Brand Title */}
      <button
        type="button"
        onClick={onOpenMenu}
        className={`inline-flex items-center gap-2 font-display text-sm sm:text-base font-bold tracking-tight whitespace-nowrap shrink-0 hover:opacity-85 transition-opacity cursor-pointer rounded-md py-1 pr-1 ${focusRing}`}
      >
        <img
          src="/game-icon.png"
          alt="Nokia's Vipper icon"
          className="w-6 h-6 sm:w-7 sm:h-7 object-contain shrink-0 drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]"
        />
        <span>Nokia's Vipper</span>
      </button>

      {/* Zone 2: Live Compact Telemetry (1P, 2P, or MEGA) */}
      <div className="flex-1 min-w-0 flex items-center justify-center overflow-hidden">
        {isMenuOrLobby ? (
          <div className="hidden sm:flex items-center gap-2.5 text-xs text-slate-300/85 truncate">
            {settings.mode === '1P' ? (
              <>
                <span>Solo Classic</span>
                <span className="opacity-35" aria-hidden="true">·</span>
                <span className="font-mono font-semibold text-amber-300 tabular-nums">
                  Best {bestScore}
                </span>
              </>
            ) : settings.mode === '2P' ? (
              <>
                <span>2P Local Duel</span>
                <span className="opacity-35" aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  First to {settings.matchTarget}
                </span>
              </>
            ) : (
              <>
                <span className="font-medium text-amber-300">Mega Royale</span>
                <span className="opacity-35" aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {megaRoomCode ? `Room ${megaRoomCode}` : arenaLabel}
                </span>
              </>
            )}
          </div>
        ) : settings.mode === '1P' ? (
          <div className="flex items-center gap-2 sm:gap-4 text-xs sm:text-sm min-w-0">
            <div className="flex items-baseline gap-1.5">
              <span className="opacity-70 text-xs hidden sm:inline">Score</span>
              <span className="font-display font-bold text-sm sm:text-base tabular-nums">
                {p1Score}
              </span>
            </div>
            <span className="opacity-30 hidden sm:inline" aria-hidden="true">·</span>
            <span className="font-mono text-xs opacity-80 tabular-nums hidden sm:inline">
              Len {p1Length}
            </span>
            <span className="opacity-30 hidden md:inline" aria-hidden="true">·</span>
            <span className="font-mono text-xs opacity-80 tabular-nums hidden md:inline">
              Lv {level}
            </span>
            <span className="opacity-30" aria-hidden="true">·</span>
            <span className="font-mono text-xs font-semibold tabular-nums text-amber-300 whitespace-nowrap">
              Best {bestScore}
            </span>
          </div>
        ) : settings.mode === '2P' ? (
          <div className="flex items-center gap-2 sm:gap-4 min-w-0">
            <div className="flex items-center gap-1.5 sm:gap-2">
              <span
                className={`w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-xs shrink-0 ${
                  isNokiaClassic ? 'bg-blue-500' : 'bg-amber-400'
                }`}
                aria-hidden="true"
              />
              <span className="text-xs font-semibold hidden sm:inline">P1</span>
              <span className="font-display font-bold text-sm sm:text-base tabular-nums">
                {p1Score}
              </span>
              <div className="flex items-center gap-0.5" aria-label={`P1 wins ${p1RoundWins}`}>
                {Array.from({ length: settings.matchTarget }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-[1px] ${
                      idx < p1RoundWins
                        ? isNokiaClassic
                          ? 'bg-blue-400'
                          : 'bg-amber-400'
                        : 'bg-white/15'
                    }`}
                  />
                ))}
              </div>
            </div>

            <span className="text-[11px] font-mono opacity-75 whitespace-nowrap tabular-nums">
              R{currentRound}
            </span>

            <div className="flex items-center gap-1.5 sm:gap-2">
              <div className="flex items-center gap-0.5" aria-label={`P2 wins ${p2RoundWins}`}>
                {Array.from({ length: settings.matchTarget }).map((_, idx) => (
                  <span
                    key={idx}
                    className={`w-1.5 h-1.5 sm:w-2 sm:h-2 rounded-[1px] ${
                      idx < p2RoundWins
                        ? isNokiaClassic
                          ? 'bg-red-400'
                          : 'bg-emerald-400'
                        : 'bg-white/15'
                    }`}
                  />
                ))}
              </div>
              <span className="font-display font-bold text-sm sm:text-base tabular-nums">
                {p2Score}
              </span>
              <span className="text-xs font-semibold hidden sm:inline">P2</span>
              <span
                className={`w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-xs shrink-0 ${
                  isNokiaClassic ? 'bg-red-500' : 'bg-emerald-400'
                }`}
                aria-hidden="true"
              />
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-1.5 sm:gap-3.5 text-xs sm:text-sm min-w-0">
            {megaRoomCode && (
              <>
                <span className="font-mono text-xs font-semibold text-sky-300 hidden sm:inline whitespace-nowrap">
                  Room {megaRoomCode}
                </span>
                <span className="opacity-30 hidden sm:inline" aria-hidden="true">·</span>
              </>
            )}
            <span className="font-display font-bold text-xs sm:text-base tabular-nums text-amber-300 whitespace-nowrap">
              #{megaRank || 1}/{megaTotal || 1}
            </span>
            <span className="opacity-30" aria-hidden="true">·</span>
            <span className="font-mono text-xs tabular-nums whitespace-nowrap">
              {p1Score} pts
            </span>
            <span className="opacity-30 hidden md:inline" aria-hidden="true">·</span>
            <span className="font-mono text-xs opacity-80 tabular-nums hidden md:inline whitespace-nowrap">
              Alive {megaAliveCount}/{megaTotal}
            </span>
            <span className="opacity-30" aria-hidden="true">·</span>
            <span className="font-mono text-xs font-semibold tabular-nums whitespace-nowrap">
              {formatClock(megaTimeLeft)}
            </span>
          </div>
        )}
      </div>

      {/* Zone 3: Compact Utility & Match Controls */}
      <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
        {bluetoothDevice?.connected && (
          <span
            className="hidden lg:inline-flex items-center gap-1 text-[11px] font-medium text-sky-300 whitespace-nowrap mr-1"
            title={`Bluetooth Paired: ${bluetoothDevice.name}`}
          >
            <Bluetooth className="w-3 h-3 shrink-0" />
            <span className="max-w-[96px] truncate">{bluetoothDevice.name}</span>
          </span>
        )}

        {!inActiveMatch && (
          <PWAInstallButton variant="header" isNokiaClassic={isNokiaClassic} />
        )}

        {!inActiveMatch && (
          <button
            type="button"
            onClick={onOpenLeaderboard}
            className={`inline-flex items-center justify-center gap-1.5 min-h-[34px] px-2.5 py-1.5 text-xs font-medium border rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${btnBase} ${focusRing}`}
            title="Leaderboard"
            aria-label="Open Leaderboard"
          >
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden md:inline">Scores</span>
          </button>
        )}

        <button
          type="button"
          onClick={onToggleMute}
          aria-pressed={!muted}
          className={`inline-flex items-center justify-center min-h-[34px] min-w-[34px] p-1.5 sm:px-2.5 text-xs font-medium border rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${btnBase} ${focusRing}`}
          title={muted ? 'Unmute Sound' : 'Mute Sound'}
          aria-label={muted ? 'Unmute Sound' : 'Mute Sound'}
        >
          {muted ? <VolumeX className="w-3.5 h-3.5" /> : <Volume2 className="w-3.5 h-3.5" />}
        </button>

        <button
          type="button"
          onClick={onToggleFullscreen}
          className={`hidden sm:inline-flex items-center justify-center min-h-[34px] min-w-[34px] p-1.5 sm:px-2.5 text-xs font-medium border rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${btnBase} ${focusRing}`}
          title={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
          aria-label={isFullscreen ? 'Exit Fullscreen' : 'Enter Fullscreen'}
        >
          {isFullscreen ? <Minimize className="w-3.5 h-3.5" /> : <Maximize className="w-3.5 h-3.5" />}
        </button>

        {inActiveMatch && settings.mode !== 'MEGA' && (
          <button
            type="button"
            onClick={onTogglePause}
            className={`inline-flex items-center gap-1 min-h-[34px] px-2.5 sm:px-3 py-1.5 text-xs font-semibold bg-amber-400 hover:bg-amber-300 text-[#0B0E16] rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${focusRing}`}
          >
            {gameState === 'PAUSED' ? (
              <>
                <Play className="w-3.5 h-3.5 fill-current" />
                <span className="hidden sm:inline">Resume</span>
              </>
            ) : (
              <>
                <Pause className="w-3.5 h-3.5 fill-current" />
                <span className="hidden sm:inline">Pause</span>
              </>
            )}
          </button>
        )}

        {inActiveMatch && (
          <button
            type="button"
            onClick={onOpenMenu}
            className={`inline-flex items-center justify-center min-h-[34px] min-w-[34px] p-1.5 sm:px-2.5 text-xs font-medium border rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${btnBase} ${focusRing}`}
            title="Leave Match / Main Menu"
            aria-label="Leave Match to Main Menu"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
    </header>
  );
};
