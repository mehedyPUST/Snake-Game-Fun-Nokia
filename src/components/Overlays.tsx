import React, { useState } from 'react';
import { ArrowRight, Play, RotateCcw, Trophy, User, Users } from 'lucide-react';
import {
  ArenaMap,
  DisplayTheme,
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
import { PWAInstallButton } from './PWAInstallButton';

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
      <div className="absolute inset-0 bg-[#080A0F]/82 backdrop-blur-md flex items-center justify-center p-4 sm:p-6 z-20">
        <div className="w-full max-w-md bg-[#111622] border border-white/[0.1] rounded-xl p-5 sm:p-6 shadow-2xl">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Trophy className="w-4 h-4 text-amber-400" />
              <h2 className="font-display text-lg font-bold text-white">Solo Leaderboard</h2>
            </div>
            <button
              type="button"
              onClick={onCloseLeaderboard}
              className="px-3 py-1.5 text-xs font-medium bg-white/[0.06] hover:bg-white/[0.1] text-slate-200 border border-white/[0.08] rounded-lg cursor-pointer transition-colors"
            >
              Close
            </button>
          </div>

          <div className="divide-y divide-white/[0.06] border-y border-white/[0.06]">
            {highScores.map((entry, idx) => (
              <div
                key={entry.id}
                className="py-2.5 flex items-center justify-between text-xs font-mono"
              >
                <div className="flex items-center gap-3">
                  <span className="text-slate-500 w-5 tabular-nums">{idx + 1}.</span>
                  <span className="font-display text-sm font-bold text-amber-300 tracking-wider">
                    {entry.initials}
                  </span>
                  <span className="text-slate-400">
                    {entry.speed === 'CHILL'
                      ? 'Chill'
                      : entry.speed === 'ARCADE'
                      ? 'Standard'
                      : 'Turbo'}{' '}
                    · {entry.walls === 'SOLID' ? 'Solid' : 'Wrap'}
                  </span>
                </div>
                <span className="font-display text-sm font-bold text-white tabular-nums">
                  {entry.score}
                </span>
              </div>
            ))}
          </div>

          <div className="mt-4 pt-3 border-t border-white/[0.06] flex items-center justify-between text-xs text-slate-400 font-mono">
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
      <div className="absolute inset-0 bg-black/25 flex flex-col items-center justify-center p-4 z-10 pointer-events-none">
        <div className="font-display text-6xl sm:text-8xl font-extrabold text-white drop-shadow-[0_6px_24px_rgba(0,0,0,0.8)]">
          {countdownValue > 0 ? countdownValue : 'GO'}
        </div>
        <p className="mt-3 text-xs sm:text-sm font-medium text-white bg-[#0B0E16]/85 backdrop-blur-sm px-4 py-1.5 rounded-lg border border-white/[0.12]">
          {settings.mode === '2P'
            ? 'Swipe Left / Right Half or Use W A S D & Arrows'
            : 'Swipe Anywhere or Use Arrow Keys / W A S D'}
        </p>
      </div>
    );
  }

  if (gameState === 'TITLE_MENU') {
    return (
      <div className="absolute inset-0 bg-black/55 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6 z-10 overflow-y-auto">
        <div className="w-full max-w-xl bg-[#111622]/95 border border-white/[0.12] rounded-xl p-4 sm:p-6 my-auto shadow-2xl">
          <div className="pb-3.5 border-b border-white/[0.08]">
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white tracking-tight">
              Viper Grid
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Full-screen Nokia color display edition with realistic serpent physics and swipe controls.
            </p>
          </div>

          {/* Mode Selector */}
          <div className="mt-4">
            <div className="text-xs font-medium text-slate-400 mb-1.5">Game Mode</div>
            <div className="grid grid-cols-2 gap-2">
              {(
                [
                  { id: '1P', label: '1P Solo Run', icon: User },
                  { id: '2P', label: '2P Local Duel', icon: Users },
                ] as const
              ).map(({ id, label, icon: Icon }) => {
                const active = settings.mode === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onChangeSettings({ mode: id as GameMode })}
                    className={`flex items-center justify-center gap-2 px-3 py-2.5 text-xs sm:text-sm font-semibold border rounded-lg transition-colors cursor-pointer whitespace-nowrap ${
                      active
                        ? 'bg-amber-400/15 border-amber-400/70 text-amber-300'
                        : 'bg-white/[0.03] border-white/[0.08] text-slate-300 hover:text-white hover:bg-white/[0.06]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Display Theme */}
          <div className="mt-3.5">
            <div className="text-xs font-medium text-slate-400 mb-1.5">Color Display</div>
            <div className="grid grid-cols-3 gap-1.5 bg-[#090C13] p-1 border border-white/[0.07] rounded-lg">
              {(
                [
                  { id: 'NOKIA_CLASSIC', label: 'Nokia Color', swatch: 'bg-[#9AC03D]' },
                  { id: 'NOKIA_SAPPHIRE', label: 'Nokia TFT', swatch: 'bg-[#173A66]' },
                  { id: 'OBSIDIAN', label: 'Obsidian', swatch: 'bg-[#141A29]' },
                ] as { id: DisplayTheme; label: string; swatch: string }[]
              ).map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onChangeSettings({ theme: item.id })}
                  className={`flex items-center justify-center gap-1.5 py-1.5 px-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                    settings.theme === item.id
                      ? 'bg-white/[0.14] text-white'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <span className={`w-2.5 h-2.5 rounded-xs border border-white/25 ${item.swatch}`} aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Arena Options Grid */}
          <div className="mt-3.5 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {/* Speed */}
            <div>
              <div className="text-xs font-medium text-slate-400 mb-1.5">Speed</div>
              <div className="grid grid-cols-3 gap-1 bg-[#090C13] p-1 border border-white/[0.07] rounded-lg">
                {(
                  [
                    { id: 'CHILL', label: 'Chill' },
                    { id: 'ARCADE', label: 'Standard' },
                    { id: 'TURBO', label: 'Turbo' },
                  ] as { id: SpeedPreset; label: string }[]
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onChangeSettings({ speed: item.id })}
                    className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      settings.speed === item.id
                        ? 'bg-white/[0.12] text-white'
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
              <div className="text-xs font-medium text-slate-400 mb-1.5">Arena Edges</div>
              <div className="grid grid-cols-2 gap-1 bg-[#090C13] p-1 border border-white/[0.07] rounded-lg">
                {(
                  [
                    { id: 'SOLID', label: 'Solid Walls' },
                    { id: 'WRAP', label: 'Wrap-Around' },
                  ] as { id: WallMode; label: string }[]
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onChangeSettings({ walls: item.id })}
                    className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      settings.walls === item.id
                        ? 'bg-white/[0.12] text-white'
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
              <div className="text-xs font-medium text-slate-400 mb-1.5">Arena Layout</div>
              <div className="grid grid-cols-2 gap-1 bg-[#090C13] p-1 border border-white/[0.07] rounded-lg">
                {(
                  [
                    { id: 'OPEN', label: 'Open Arena' },
                    { id: 'PILLARS', label: 'Pillars' },
                  ] as { id: ArenaMap; label: string }[]
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onChangeSettings({ map: item.id })}
                    className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                      settings.map === item.id
                        ? 'bg-white/[0.12] text-white'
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
                <div className="grid grid-cols-3 gap-1 bg-[#090C13] p-1 border border-white/[0.07] rounded-lg">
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
                      className={`py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${
                        settings.matchTarget === item.id
                          ? 'bg-white/[0.12] text-white'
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
                <div className="bg-[#090C13] border border-white/[0.07] rounded-lg px-3 py-2 flex items-center justify-between text-xs">
                  <span className="text-slate-400">High Score</span>
                  <span className="font-mono font-semibold text-amber-300 tabular-nums">
                    {highScores[0]?.initials ?? 'ACE'} · {highScores[0]?.score ?? 0}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Controls Summary */}
          <div className="mt-4 pt-3 border-t border-white/[0.07] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-300">
            {settings.mode === '2P' ? (
              <>
                <span>
                  <span className="text-blue-400 font-semibold">P1</span> Swipe Left or W A S D
                </span>
                <span>
                  <span className="text-rose-400 font-semibold">P2</span> Swipe Right or Arrows
                </span>
              </>
            ) : (
              <>
                <span>Steer: Swipe screen, drag mouse, or Arrow / W A S D keys</span>
                <span className="text-slate-400 font-mono">Golden Orb +30</span>
              </>
            )}
          </div>

          {/* Primary CTA */}
          <div className="mt-4 flex flex-wrap items-center justify-between gap-2.5">
            <div>
              <PWAInstallButton variant="menu" />
            </div>
            <button
              type="button"
              onClick={onStartGame}
              className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-amber-400 hover:bg-amber-300 text-[#080A0F] font-display font-bold text-sm rounded-lg transition-colors cursor-pointer whitespace-nowrap ml-auto"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>Start Match</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (gameState === 'PAUSED') {
    return (
      <div className="absolute inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4 z-10">
        <div className="w-full max-w-xs bg-[#111622] border border-white/[0.1] rounded-xl p-5 text-center shadow-2xl">
          <h2 className="font-display text-xl font-bold text-white">Game Paused</h2>
          <p className="text-xs text-slate-400 mt-1">Press Space or P to resume</p>
          <div className="mt-5 flex flex-col gap-2">
            <button
              type="button"
              onClick={onResume}
              className="w-full py-2.5 bg-amber-400 hover:bg-amber-300 text-[#080A0F] font-semibold text-sm rounded-lg transition-colors cursor-pointer"
            >
              Resume
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="w-full py-2 bg-white/[0.06] hover:bg-white/[0.1] text-slate-200 border border-white/[0.08] text-sm rounded-lg transition-colors cursor-pointer"
            >
              Restart
            </button>
            <button
              type="button"
              onClick={onMainMenu}
              className="w-full py-2 bg-transparent hover:bg-white/[0.05] text-slate-400 hover:text-slate-200 text-sm rounded-lg transition-colors cursor-pointer"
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
        ? 'text-amber-300'
        : roundOutcome.winner === 2
        ? 'text-emerald-300'
        : 'text-slate-200';

    return (
      <div className="absolute inset-0 bg-black/65 backdrop-blur-sm flex items-center justify-center p-4 z-10">
        <div className="w-full max-w-sm bg-[#111622] border border-white/[0.1] rounded-xl p-5 text-center shadow-2xl">
          <h2 className={`font-display text-xl font-bold ${accent}`}>{headline}</h2>
          <p className="text-xs text-slate-300 mt-1.5">{roundOutcome.reason}</p>

          <div className="mt-4 py-3 px-4 bg-[#090C13] border border-white/[0.07] rounded-lg flex items-center justify-center gap-6 font-display text-2xl font-bold tabular-nums">
            <span className="text-amber-400">{p1RoundWins}</span>
            <span className="text-slate-500 text-sm">—</span>
            <span className="text-emerald-400">{p2RoundWins}</span>
          </div>

          <button
            type="button"
            onClick={onNextRound}
            className="mt-5 w-full inline-flex items-center justify-center gap-2 py-2.5 bg-amber-400 hover:bg-amber-300 text-[#080A0F] font-semibold text-sm rounded-lg transition-colors cursor-pointer"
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
        <div className="absolute inset-0 bg-black/68 backdrop-blur-sm flex items-center justify-center p-4 z-10">
          <div className="w-full max-w-sm bg-[#111622] border border-white/[0.1] rounded-xl p-5 text-center shadow-2xl">
            <h2 className="font-display text-2xl font-bold text-rose-400">Run Ended</h2>
            <p className="text-xs text-slate-400 mt-1">{roundOutcome.reason}</p>

            <div className="mt-4 grid grid-cols-3 gap-2 bg-[#090C13] border border-white/[0.07] rounded-lg p-3">
              <div>
                <div className="text-[11px] text-slate-400">Score</div>
                <div className="font-display text-lg font-bold text-amber-300 tabular-nums mt-0.5">
                  {p1Score}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Length</div>
                <div className="font-display text-lg font-bold text-white tabular-nums mt-0.5">
                  {p1Length}
                </div>
              </div>
              <div>
                <div className="text-[11px] text-slate-400">Apples</div>
                <div className="font-display text-lg font-bold text-emerald-300 tabular-nums mt-0.5">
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
                className="mt-4 p-3 bg-amber-400/10 border border-amber-400/30 rounded-lg text-left"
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
                    className="w-24 px-3 py-1.5 bg-[#080A0F] border border-white/[0.15] rounded-lg font-display font-bold text-sm text-center text-white tracking-widest uppercase focus:outline-none focus:border-amber-400"
                    aria-label="3-letter player initials"
                    autoFocus
                  />
                  <button
                    type="submit"
                    className="flex-1 py-1.5 px-3 bg-amber-400 hover:bg-amber-300 text-[#080A0F] text-xs font-semibold rounded-lg cursor-pointer"
                  >
                    Save Score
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
                className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 bg-amber-400 hover:bg-amber-300 text-[#080A0F] font-semibold text-sm rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Play Again</span>
              </button>
              <button
                type="button"
                onClick={onMainMenu}
                className="px-4 py-2.5 bg-white/[0.06] hover:bg-white/[0.1] text-slate-200 border border-white/[0.08] text-sm rounded-lg transition-colors cursor-pointer whitespace-nowrap"
              >
                Main Menu
              </button>
            </div>
          </div>
        </div>
      );
    }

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
        ? 'text-amber-300'
        : matchWinner === 2
        ? 'text-emerald-300'
        : 'text-white';

    return (
      <div className="absolute inset-0 bg-black/68 backdrop-blur-sm flex items-center justify-center p-4 z-10">
        <div className="w-full max-w-sm bg-[#111622] border border-white/[0.1] rounded-xl p-5 text-center shadow-2xl">
          <h2 className={`font-display text-xl sm:text-2xl font-bold ${championColor}`}>
            {championText}
          </h2>
          <p className="text-xs text-slate-300 mt-1">{roundOutcome.reason}</p>

          <div className="mt-4 py-3 px-4 bg-[#090C13] border border-white/[0.07] rounded-lg">
            <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
              <span>Player 1</span>
              <span>Rounds</span>
              <span>Player 2</span>
            </div>
            <div className="flex items-center justify-between font-display text-2xl font-bold tabular-nums">
              <span className="text-amber-400">{p1RoundWins}</span>
              <span className="text-slate-600 text-sm">—</span>
              <span className="text-emerald-400">{p2RoundWins}</span>
            </div>
            <div className="mt-2 pt-2 border-t border-white/[0.06] flex items-center justify-between text-xs font-mono text-slate-400 tabular-nums">
              <span>Final Round: {p1Score}</span>
              <span>Final Round: {p2Score}</span>
            </div>
          </div>

          <div className="mt-5 flex items-center gap-2.5">
            <button
              type="button"
              onClick={onRestart}
              className="flex-1 inline-flex items-center justify-center gap-1.5 py-2.5 bg-amber-400 hover:bg-amber-300 text-[#080A0F] font-semibold text-sm rounded-lg transition-colors cursor-pointer whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              <span>Rematch</span>
            </button>
            <button
              type="button"
              onClick={onMainMenu}
              className="px-4 py-2.5 bg-white/[0.06] hover:bg-white/[0.1] text-slate-200 border border-white/[0.08] text-sm rounded-lg transition-colors cursor-pointer whitespace-nowrap"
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
