import React, { useState } from 'react';
import { ArrowRight, Play, RotateCcw, Trophy, Users, User } from 'lucide-react';
import {
  ArenaMap,
  DuelStats,
  GameMode,
  GameSettings,
  GameState,
  HighScoreEntry,
  MatchTarget,
  RoundOutcome,
  SpeedPreset,
  WallMode,
} from '../types/game';

interface OverlaysProps {
  gameState: GameState;
  settings: GameSettings;
  countdownValue: number;
  roundOutcome: RoundOutcome;
  p1Score: number;
  p1Length: number;
  p1Apples: number;
  p2Score: number;
  p1RoundWins: number;
  p2RoundWins: number;
  highScores: HighScoreEntry[];
  duelStats: DuelStats;
  showLeaderboard: boolean;
  qualifiesHighScore: boolean;
  scoreSaved: boolean;
  onCloseLeaderboard: () => void;
  onChangeSettings: (next: Partial<GameSettings>) => void;
  onStartGame: () => void;
  onNextRound: () => void;
  onResume: () => void;
  onRestart: () => void;
  onMainMenu: () => void;
  onSaveInitials: (initials: string) => void;
}

export const Overlays: React.FC<OverlaysProps> = ({
  gameState,
  settings,
  countdownValue,
  roundOutcome,
  p1Score,
  p1Length,
  p1Apples,
  p2Score,
  p1RoundWins,
  p2RoundWins,
  highScores,
  duelStats,
  showLeaderboard,
  qualifiesHighScore,
  scoreSaved,
  onCloseLeaderboard,
  onChangeSettings,
  onStartGame,
  onNextRound,
  onResume,
  onRestart,
  onMainMenu,
  onSaveInitials,
}) => {
  const [initials, setInitials] = useState('ACE');

  if (showLeaderboard) {
    return (
      <div className="absolute inset-0 bg-[#07090E]/95 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6 z-20">
        <div className="w-full max-w-md bg-[#121621] border border-[#262E40] rounded-md p-5 sm:p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-400" />
              <h2 className="font-arcade text-base text-white">1P High Scores</h2>
            </div>
            <button
              type="button"
              onClick={onCloseLeaderboard}
              className="px-3 py-1 text-xs font-medium bg-[#1C2232] hover:bg-[#262F45] text-slate-200 border border-[#2D374E] rounded cursor-pointer"
            >
              Close
            </button>
          </div>

          <div className="divide-y divide-[#1E2433] border-y border-[#1E2433]">
            {highScores.map((entry, idx) => (
              <div
                key={entry.id}
                className="py-2.5 flex items-center justify-between text-xs font-mono"
              >
                <div className="flex items-center gap-3">
                  <span className="text-slate-500 w-5 tabular-nums">
                    {idx + 1}.
                  </span>
                  <span className="font-arcade text-sm text-amber-300 tracking-widest">
                    {entry.initials}
                  </span>
                  <span className="text-slate-400">
                    {entry.speed === 'CHILL'
                      ? 'Chill'
                      : entry.speed === 'ARCADE'
                      ? 'Arcade'
                      : 'Turbo'}{' '}
                    · {entry.walls === 'SOLID' ? 'Solid' : 'Wrap'}
                  </span>
                </div>
                <span className="font-arcade text-sm text-white tabular-nums">
                  {String(entry.score).padStart(4, '0')}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-4 pt-3 border-t border-[#1E2433] flex items-center justify-between text-xs text-slate-400 font-mono">
            <span>Local 2P Matches</span>
            <span className="tabular-nums text-slate-300">
              P1 {duelStats.p1MatchWins} · P2 {duelStats.p2MatchWins} · Draws {duelStats.draws}
            </span>
          </div>
        </div>
      </div>
    );
  }

  if (gameState === 'COUNTDOWN') {
    return (
      <div className="absolute inset-0 bg-[#07090E]/55 flex flex-col items-center justify-center p-4 z-10 pointer-events-none">
        <div className="font-arcade text-5xl sm:text-6xl text-amber-400 drop-shadow-[0_4px_0_rgba(0,0,0,0.9)]">
          {countdownValue > 0 ? countdownValue : 'GO!'}
        </div>
        <p className="mt-3 text-xs sm:text-sm font-mono text-slate-200 bg-[#0B0D12]/85 px-3 py-1 border border-[#262E40]">
          {settings.mode === '2P'
            ? 'P1: W A S D  ·  P2: Arrow Keys'
            : 'Use Arrow Keys or W A S D'}
        </p>
      </div>
    );
  }

  if (gameState === 'TITLE_MENU') {
    return (
      <div className="absolute inset-0 bg-[#07090E]/92 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 z-10 overflow-y-auto">
        <div className="w-full max-w-xl bg-[#121621] border border-[#262E40] rounded-md p-4 sm:p-6 my-auto">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-[#1E2433]">
            <div>
              <h1 className="font-arcade text-xl sm:text-2xl text-amber-400 tracking-wide">
                VIPER GRID
              </h1>
              <p className="text-xs sm:text-sm text-slate-300 mt-1">
                Retro arcade snake for solo high-score runs or head-to-head local duels.
              </p>
            </div>
          </div>

          {/* Mode Selector */}
          <div className="mt-4">
            <div className="text-xs font-medium text-slate-400 mb-2">Game Mode</div>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: '1P', label: '1P Solo Arcade', icon: User },
                  { id: '2P', label: '2P Local Duel', icon: Users },
                ] as const
              ).map(({ id, label, icon: Icon }) => {
                const active = settings.mode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onChangeSettings({ mode: id as GameMode })}
                    className={`flex items-center justify-center gap-2 px-3 py-2.5 text-xs sm:text-sm font-semibold border rounded transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-amber-500/15 border-amber-400 text-amber-300'
                        : 'bg-[#171C28] border-[#262E40] text-slate-300 hover:text-white hover:border-[#37435E]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Arena Options Grid */}
          <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Speed */}
            <div>
              <div className="text-xs font-medium text-slate-400 mb-1.5">Speed</div>
              <div className="grid grid-cols-3 gap-1 bg-[#0C0F17] p-1 border border-[#1E2433] rounded">
                {(
                  [
                    { id: 'CHILL', label: 'Chill' },
                    { id: 'ARCADE', label: 'Arcade' },
                    { id: 'TURBO', label: 'Turbo' },
                  ] as { id: SpeedPreset; label: string }[]
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onChangeSettings({ speed: item.id })}
                    className={`py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                      settings.speed === item.id
                        ? 'bg-[#22293A] text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Walls */}
            <div>
              <div className="text-xs font-medium text-slate-400 mb-1.5">Arena Walls</div>
              <div className="grid grid-cols-2 gap-1 bg-[#0C0F17] p-1 border border-[#1E2433] rounded">
                {(
                  [
                    { id: 'SOLID', label: 'Solid' },
                    { id: 'WRAP', label: 'Wrap-Around' },
                  ] as { id: WallMode; label: string }[]
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onChangeSettings({ walls: item.id })}
                    className={`py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                      settings.walls === item.id
                        ? 'bg-[#22293A] text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Map Obstacles */}
            <div>
              <div className="text-xs font-medium text-slate-400 mb-1.5">Layout</div>
              <div className="grid grid-cols-2 gap-1 bg-[#0C0F17] p-1 border border-[#1E2433] rounded">
                {(
                  [
                    { id: 'OPEN', label: 'Open Grid' },
                    { id: 'PILLARS', label: 'Pillars' },
                  ] as { id: ArenaMap; label: string }[]
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onChangeSettings({ map: item.id })}
                    className={`py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                      settings.map === item.id
                        ? 'bg-[#22293A] text-white'
                        : 'text-slate-400 hover:text-slate-200'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </div>

            {/* 2P Match Target */}
            {settings.mode === '2P' ? (
              <div>
                <div className="text-xs font-medium text-slate-400 mb-1.5">Match Format</div>
                <div className="grid grid-cols-3 gap-1 bg-[#0C0F17] p-1 border border-[#1E2433] rounded">
                  {(
                    [
                      { id: 1, label: '1 Round' },
                      { id: 3, label: 'First to 3' },
                      { id: 5, label: 'First to 5' },
                    ] as { id: MatchTarget; label: string }[]
                  ).map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onChangeSettings({ matchTarget: item.id })}
                      className={`py-1.5 text-xs font-medium rounded transition-colors cursor-pointer ${
                        settings.matchTarget === item.id
                          ? 'bg-[#22293A] text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              <div className="flex flex-col justify-end">
                <div className="bg-[#0C0F17] border border-[#1E2433] rounded px-3 py-2 flex items-center justify-between text-xs">
                  <span className="text-slate-400">Record to Beat</span>
                  <span className="font-arcade text-amber-300 tabular-nums">
                    {highScores[0]?.initials ?? 'ACE'} · {String(highScores[0]?.score ?? 0).padStart(4, '0')}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Controls Summary */}
          <div className="mt-4 pt-3 border-t border-[#1E2433] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300 font-mono">
            {settings.mode === '2P' ? (
              <>
                <span>
                  <span className="text-amber-300 font-semibold">P1</span> W A S D
                </span>
                <span>
                  <span className="text-emerald-300 font-semibold">P2</span> Arrow Keys
                </span>
                <span className="text-slate-400">Space to Pause</span>
              </>
            ) : (
              <>
                <span>Move: Arrow Keys or W A S D</span>
                <span className="text-slate-400">Golden Star: +30 pts</span>
              </>
            )}
          </div>

          {/* Primary CTA */}
          <div className="mt-4 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onStartGame}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-amber-500 hover:bg-amber-400 text-[#0B0D12] font-arcade text-sm rounded transition-colors cursor-pointer whitespace-nowrap"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Start Game</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (gameState === 'PAUSED') {
    return (
      <div className="absolute inset-0 bg-[#07090E]/82 backdrop-blur-xs flex items-center justify-center p-4 z-10">
        <div className="w-full max-w-xs bg-[#121621] border border-[#262E40] rounded-md p-5 text-center">
          <h2 className="font-arcade text-lg text-white">Game Paused</h2>
          <p className="text-xs text-slate-400 mt-1">Press Space or P to resume</p>
          <div className="mt-5 flex flex-col gap-2">
            <button
              type="button"
              onClick={onResume}
              className="w-full py-2.5 bg-amber-500 hover:bg-amber-400 text-[#0B0D12] font-semibold text-sm rounded transition-colors cursor-pointer"
            >
              Resume
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="w-full py-2 bg-[#1A202E] hover:bg-[#232B3D] text-slate-200 border border-[#2B344A] text-sm rounded transition-colors cursor-pointer"
            >
              Restart
            </button>
            <button
              type="button"
              onClick={onMainMenu}
              className="w-full py-2 bg-transparent hover:bg-[#1A202E] text-slate-400 hover:text-slate-200 text-sm rounded transition-colors cursor-pointer"
            >
              Main Menu
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (gameState === 'ROUND_OVER') {
    const headline =
      roundOutcome.winner === 1
        ? 'Player 1 Wins Round'
        : roundOutcome.winner === 2
        ? 'Player 2 Wins Round'
        : 'Round Draw';
    const accent =
      roundOutcome.winner === 1
        ? 'text-amber-400'
        : roundOutcome.winner === 2
        ? 'text-emerald-400'
        : 'text-slate-200';

    return (
      <div className="absolute inset-0 bg-[#07090E]/85 backdrop-blur-xs flex items-center justify-center p-4 z-10">
        <div className="w-full max-w-sm bg-[#121621] border border-[#262E40] rounded-md p-5 text-center">
          <h2 className={`font-arcade text-lg ${accent}`}>{headline}</h2>
          <p className="text-xs text-slate-300 mt-1.5">{roundOutcome.reason}</p>

          <div className="mt-4 py-3 px-4 bg-[#0B0E15] border border-[#1E2433] rounded flex items-center justify-center gap-6 font-arcade text-xl tabular-nums">
            <span className="text-amber-400">{p1RoundWins}</span>
            <span className="text-slate-500 text-sm">—</span>
            <span className="text-emerald-400">{p2RoundWins}</span>
          </div>

          <button
            type="button"
            onClick={onNextRound}
            className="mt-5 w-full inline-flex items-center justify-center gap-2 py-2.5 bg-amber-500 hover:bg-amber-400 text-[#0B0D12] font-semibold text-sm rounded transition-colors cursor-pointer"
          >
            <span>Next Round</span>
            <ArrowRight className="w-4 h-4" />
          </button>
          <p className="text-[11px] font-mono text-slate-400 mt-2">
            Press Space or Enter
          </p>
        </div>
      </div>
    );
  }

  if (gameState === 'GAME_OVER') {
    if (settings.mode === '1P') {
      return (
        <div className="absolute inset-0 bg-[#07090E]/88 backdrop-blur-xs flex items-center justify-center p-4 z-10">
          <div className="w-full max-w-sm bg-[#121621] border border-[#262E40] rounded-md p-5 text-center">
            <h2 className="font-arcade text-xl text-red-400">Game Over</h2>
            <p className="text-xs text-slate-400 mt-1">{roundOutcome.reason}</p>

            <div className="mt-4 grid grid-cols-3 gap-2 bg-[#0B0E15] border border-[#1E2433] rounded p-3">
              <div>
                <div className="text-[11px] text-slate-400">Score</div>
                <div className="font-arcade text-base text-amber-300 tabular-nums mt-0.5">
                  {p1Score}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Length</div>
                <div className="font-arcade text-base text-white tabular-nums mt-0.5">
                  {p1Length}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Fruit</div>
                <div className="font-arcade text-base text-emerald-300 tabular-nums mt-0.5">
                  {p1Apples}
                </div>
              </div>
            </div>

            {qualifiesHighScore && !scoreSaved && (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  onSaveInitials(initials);
                }}
                className="mt-4 p-3 bg-[#171C28] border border-amber-500/40 rounded text-left"
              >
                <div className="text-xs font-semibold text-amber-300">
                  New Top 5 Score — Enter Initials
                </div>
                <div className="mt-2 flex items-center gap-2">
                  <input
                    type="text"
                    maxLength={3}
                    value={initials}
                    onChange={(e) =>
                      setInitials(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
                    }
                    className="w-24 px-3 py-1.5 bg-[#0B0D12] border border-[#2D374E] rounded font-arcade text-sm text-center text-white tracking-widest uppercase focus:outline-none focus:border-amber-400"
                    aria-label="3-letter arcade initials"
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="flex-1 py-1.5 px-3 bg-amber-500 hover:bg-amber-400 text-[#0B0D12] text-xs font-semibold rounded cursor-pointer"
                  >
                    Save Record
                  </button>
                </div>
              </form>
            )}

            {scoreSaved && (
              <div className="mt-3 text-xs font-mono text-emerald-400">
                Score saved to local leaderboard.
              </div>
            )}

            <div className="mt-5 flex items-center gap-2.5">
              <button
                type="button"
                onClick={onRestart}
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 bg-amber-500 hover:bg-amber-400 text-[#0B0D12] font-semibold text-sm rounded transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Play Again</span>
              </button>
              <button
                type="button"
                onClick={onMainMenu}
                className="px-4 py-2.5 bg-[#1A202E] hover:bg-[#232B3D] text-slate-200 border border-[#2B344A] text-sm rounded transition-colors cursor-pointer whitespace-nowrap"
              >
                Main Menu
              </button>
            </div>
          </div>
        </div>
      );
    }

    // 2P Match Over
    const matchWinner =
      p1RoundWins > p2RoundWins ? 1 : p2RoundWins > p1RoundWins ? 2 : roundOutcome.winner;
    const championText =
      matchWinner === 1
        ? 'Player 1 Champion'
        : matchWinner === 2
        ? 'Player 2 Champion'
        : 'Match Tied';
    const championColor =
      matchWinner === 1
        ? 'text-amber-400'
        : matchWinner === 2
        ? 'text-emerald-400'
        : 'text-white';

    return (
      <div className="absolute inset-0 bg-[#07090E]/88 backdrop-blur-xs flex items-center justify-center p-4 z-10">
        <div className="w-full max-w-sm bg-[#121621] border border-[#262E40] rounded-md p-5 text-center">
          <h2 className={`font-arcade text-lg sm:text-xl ${championColor}`}>
            {championText}
          </h2>
          <p className="text-xs text-slate-300 mt-1">{roundOutcome.reason}</p>

          <div className="mt-4 py-3 px-4 bg-[#0B0E15] border border-[#1E2433] rounded">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
              <span>Player 1</span>
              <span>Rounds</span>
              <span>Player 2</span>
            </div>
            <div className="flex items-center justify-between font-arcade text-xl tabular-nums">
              <span className="text-amber-400">{p1RoundWins}</span>
              <span className="text-slate-600 text-sm">—</span>
              <span className="text-emerald-400">{p2RoundWins}</span>
            </div>
            <div className="mt-2 pt-2 border-t border-[#1E2433] flex items-center justify-between text-xs font-mono text-slate-400 tabular-nums">
              <span>Final Round: {p1Score}</span>
              <span>Final Round: {p2Score}</span>
            </div>
          </div>

          <div className="mt-5 flex items-center gap-2.5">
            <button
              type="button"
              onClick={onRestart}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 bg-amber-500 hover:bg-amber-400 text-[#0B0D12] font-semibold text-sm rounded transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Rematch</span>
            </button>
            <button
              type="button"
              onClick={onMainMenu}
              className="px-4 py-2.5 bg-[#1A202E] hover:bg-[#232B3D] text-slate-200 border border-[#2B344A] text-sm rounded transition-colors cursor-pointer whitespace-nowrap"
            >
              Main Menu
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};
