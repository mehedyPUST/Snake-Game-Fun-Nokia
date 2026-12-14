import { useCallback, useEffect, useRef, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from './hooks/usePWAInstall';
import { ArcadeCanvas } from './components/ArcadeCanvas';
import { Overlays } from './components/Overlays';
import { TopHudBar } from './components/TopHudBar';
import {
  computeResponsiveGrid,
  createInitialWorld,
  DEFAULT_GRID,
  getLevelNumber,
  getTickIntervalMs,
  queueSnakeTurn,
  stepVisualEffects,
  stepWorld,
} from './engine/snakeEngine';
import {
  Direction,
  DuelStats,
  EngineWorld,
  GameSettings,
  GameState,
  GridSize,
  HighScoreEntry,
} from './types/game';
import { soundFX } from './utils/sound';
import {
  loadDuelStats,
  loadHighScores,
  loadPrefs,
  qualifiesForHighScore,
  saveDuelStats,
  saveHighScore,
  savePrefs,
} from './utils/storage';

export default function App() {
  const initialPrefs = useRef(loadPrefs());
  const isOnline = useOnlineStatus();

  const [settings, setSettings] = useState<GameSettings>(initialPrefs.current.settings);
  const [muted, setMuted] = useState<boolean>(initialPrefs.current.muted);
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [countdownValue, setCountdownValue] = useState<number>(3);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  const [highScores, setHighScores] = useState<HighScoreEntry[]>(() => loadHighScores());
  const [duelStats, setDuelStats] = useState<DuelStats>(() => loadDuelStats());
  const [showLeaderboard, setShowLeaderboard] = useState<boolean>(false);
  const [scoreSaved, setScoreSaved] = useState<boolean>(false);

  const [p1Score, setP1Score] = useState<number>(0);
  const [p1Length, setP1Length] = useState<number>(4);
  const [p1Apples, setP1Apples] = useState<number>(0);
  const [p2Score, setP2Score] = useState<number>(0);
  const [p2Length, setP2Length] = useState<number>(4);
  const [p1RoundWins, setP1RoundWins] = useState<number>(0);
  const [p2RoundWins, setP2RoundWins] = useState<number>(0);
  const [currentRound, setCurrentRound] = useState<number>(1);
  const [level, setLevel] = useState<number>(1);
  const [frameTrigger, setFrameTrigger] = useState<number>(0);

  const gridSizeRef = useRef<GridSize>(DEFAULT_GRID);
  const worldRef = useRef<EngineWorld>(
    createInitialWorld(initialPrefs.current.settings, DEFAULT_GRID)
  );
  const tickProgressRef = useRef<number>(1);
  const settingsRef = useRef<GameSettings>(settings);
  const gameStateRef = useRef<GameState>(gameState);
  const p1WinsRef = useRef<number>(0);
  const p2WinsRef = useRef<number>(0);
  const duelStatsRef = useRef<DuelStats>(duelStats);

  useEffect(() => {
    settingsRef.current = settings;
    savePrefs({ muted, crtEnabled: false, settings });
  }, [settings, muted]);

  useEffect(() => {
    soundFX.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  useEffect(() => {
    duelStatsRef.current = duelStats;
  }, [duelStats]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const syncHudFromWorld = useCallback(() => {
    const w = worldRef.current;
    const s1 = w.snakes[0];
    const s2 = w.snakes[1];
    const totalApples = w.snakes.reduce((acc, s) => acc + s.applesEaten, 0);

    setP1Score(s1 ? s1.score : 0);
    setP1Length(s1 ? s1.body.length : 0);
    setP1Apples(s1 ? s1.applesEaten : 0);
    setP2Score(s2 ? s2.score : 0);
    setP2Length(s2 ? s2.body.length : 0);
    setLevel(getLevelNumber(totalApples));
    setFrameTrigger((n) => n + 1);
  }, []);

  const handleContainerResize = useCallback(
    (width: number, height: number) => {
      const nextGrid = computeResponsiveGrid(width, height);
      const changed =
        nextGrid.cols !== gridSizeRef.current.cols ||
        nextGrid.rows !== gridSizeRef.current.rows;
      gridSizeRef.current = nextGrid;

      if (changed && gameStateRef.current === 'TITLE_MENU') {
        worldRef.current = createInitialWorld(settingsRef.current, nextGrid);
        tickProgressRef.current = 1;
        syncHudFromWorld();
      } else {
        setFrameTrigger((n) => n + 1);
      }
    },
    [syncHudFromWorld]
  );

  const beginRound = useCallback(
    (activeSettings: GameSettings, resetMatch: boolean) => {
      if (resetMatch) {
        p1WinsRef.current = 0;
        p2WinsRef.current = 0;
        setP1RoundWins(0);
        setP2RoundWins(0);
        setCurrentRound(1);
      } else {
        setCurrentRound((r) => r + 1);
      }
      setScoreSaved(false);
      setShowLeaderboard(false);

      worldRef.current = createInitialWorld(activeSettings, gridSizeRef.current);
      tickProgressRef.current = 1;
      syncHudFromWorld();
      setCountdownValue(3);
      setGameState('COUNTDOWN');
      soundFX.playCountdownTick(false);
    },
    [syncHudFromWorld]
  );

  useEffect(() => {
    if (gameState !== 'COUNTDOWN') return;

    const timer = window.setTimeout(() => {
      if (countdownValue > 1) {
        const next = countdownValue - 1;
        setCountdownValue(next);
        soundFX.playCountdownTick(false);
      } else {
        setCountdownValue(0);
        soundFX.playCountdownTick(true);
        tickProgressRef.current = 0;
        setGameState('PLAYING');
      }
    }, 500);

    return () => window.clearTimeout(timer);
  }, [gameState, countdownValue]);

  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let accumulator = 0;

    const loop = (now: number) => {
      const dt = Math.min(100, now - lastTime);
      lastTime = now;

      const state = gameStateRef.current;
      const world = worldRef.current;

      if (state === 'PLAYING') {
        accumulator += dt;
        const totalApples = world.snakes.reduce((acc, s) => acc + s.applesEaten, 0);
        const tickMs = getTickIntervalMs(settingsRef.current.speed, totalApples);

        let stepped = false;
        while (accumulator >= tickMs && gameStateRef.current === 'PLAYING') {
          accumulator -= tickMs;
          const events = stepWorld(world, settingsRef.current);
          stepped = true;

          if (events.ateGoldenBy.length > 0) {
            soundFX.playGoldenEat();
          } else if (events.ateAppleBy.length > 0) {
            soundFX.playEat(events.ateAppleBy.includes(2));
          }

          if (events.crashed) {
            soundFX.playCrash();
          }

          if (events.roundEnded) {
            tickProgressRef.current = 1;
            if (settingsRef.current.mode === '1P') {
              gameStateRef.current = 'GAME_OVER';
              setGameState('GAME_OVER');
            } else {
              const winner = world.roundOutcome.winner;
              let nextP1 = p1WinsRef.current;
              let nextP2 = p2WinsRef.current;

              if (winner === 1) {
                nextP1 += 1;
                p1WinsRef.current = nextP1;
                setP1RoundWins(nextP1);
              } else if (winner === 2) {
                nextP2 += 1;
                p2WinsRef.current = nextP2;
                setP2RoundWins(nextP2);
              }

              const target = settingsRef.current.matchTarget;
              if (nextP1 >= target || nextP2 >= target) {
                soundFX.playVictory();
                const currentStats = duelStatsRef.current;
                const updatedStats: DuelStats = {
                  p1MatchWins: currentStats.p1MatchWins + (nextP1 > nextP2 ? 1 : 0),
                  p2MatchWins: currentStats.p2MatchWins + (nextP2 > nextP1 ? 1 : 0),
                  draws: currentStats.draws + (nextP1 === nextP2 ? 1 : 0),
                };
                setDuelStats(updatedStats);
                saveDuelStats(updatedStats);
                gameStateRef.current = 'GAME_OVER';
                setGameState('GAME_OVER');
              } else {
                gameStateRef.current = 'ROUND_OVER';
                setGameState('ROUND_OVER');
              }
            }
            break;
          }
        }

        if (gameStateRef.current === 'PLAYING') {
          tickProgressRef.current = Math.min(1, accumulator / tickMs);
        }

        stepVisualEffects(world);
        if (stepped || world.particles.length > 0 || world.popups.length > 0) {
          syncHudFromWorld();
        }
      } else if (
        (state === 'ROUND_OVER' || state === 'GAME_OVER') &&
        (world.particles.length > 0 || world.popups.length > 0)
      ) {
        stepVisualEffects(world);
        setFrameTrigger((n) => n + 1);
      } else {
        accumulator = 0;
      }

      rafId = requestAnimationFrame(loop);
    };

    rafId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(rafId);
  }, [syncHudFromWorld]);

  const handlePlayerTurn = useCallback((playerId: 1 | 2, dir: Direction) => {
    if (gameStateRef.current !== 'PLAYING') return;
    const snake = worldRef.current.snakes.find((s) => s.id === playerId);
    if (!snake) return;
    if (queueSnakeTurn(snake, dir)) {
      soundFX.playTurn();
    }
  }, []);

  const handleChangeSettings = useCallback(
    (patch: Partial<GameSettings>) => {
      soundFX.playMenuClick();
      setSettings((prev) => {
        const next = { ...prev, ...patch };
        if (gameStateRef.current === 'TITLE_MENU') {
          worldRef.current = createInitialWorld(next, gridSizeRef.current);
          tickProgressRef.current = 1;
          syncHudFromWorld();
        }
        return next;
      });
    },
    [syncHudFromWorld]
  );

  const handleTogglePause = useCallback(() => {
    if (gameStateRef.current === 'PLAYING') {
      soundFX.playMenuClick();
      setGameState('PAUSED');
    } else if (gameStateRef.current === 'PAUSED') {
      soundFX.playMenuClick();
      setGameState('PLAYING');
    }
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }, []);

  const handleOpenMenu = useCallback(() => {
    soundFX.playMenuClick();
    setShowLeaderboard(false);
    worldRef.current = createInitialWorld(settingsRef.current, gridSizeRef.current);
    tickProgressRef.current = 1;
    p1WinsRef.current = 0;
    p2WinsRef.current = 0;
    setP1RoundWins(0);
    setP2RoundWins(0);
    setCurrentRound(1);
    syncHudFromWorld();
    setGameState('TITLE_MENU');
  }, [syncHudFromWorld]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA')) {
        return;
      }

      const key = e.key;
      const lower = key.toLowerCase();
      const state = gameStateRef.current;
      const mode = settingsRef.current.mode;

      if (
        key === 'ArrowUp' ||
        key === 'ArrowDown' ||
        key === 'ArrowLeft' ||
        key === 'ArrowRight' ||
        key === ' '
      ) {
        e.preventDefault();
      }

      if (key === ' ' || lower === 'p' || key === 'Escape') {
        if (state === 'PLAYING') {
          setGameState('PAUSED');
          soundFX.playMenuClick();
          return;
        }
        if (state === 'PAUSED') {
          setGameState('PLAYING');
          soundFX.playMenuClick();
          return;
        }
      }

      if (key === 'Enter' || key === ' ') {
        if (state === 'TITLE_MENU' && !showLeaderboard) {
          soundFX.playMenuClick();
          beginRound(settingsRef.current, true);
          return;
        }
        if (state === 'ROUND_OVER') {
          soundFX.playMenuClick();
          beginRound(settingsRef.current, false);
          return;
        }
        if (
          state === 'GAME_OVER' &&
          !(mode === '1P' && qualifiesForHighScore(p1Score, highScores) && !scoreSaved)
        ) {
          soundFX.playMenuClick();
          beginRound(settingsRef.current, true);
          return;
        }
      }

      if (state !== 'PLAYING') return;

      if (lower === 'w') handlePlayerTurn(1, 'UP');
      else if (lower === 's') handlePlayerTurn(1, 'DOWN');
      else if (lower === 'a') handlePlayerTurn(1, 'LEFT');
      else if (lower === 'd') handlePlayerTurn(1, 'RIGHT');

      const arrowTarget: 1 | 2 = mode === '1P' ? 1 : 2;
      if (key === 'ArrowUp') handlePlayerTurn(arrowTarget, 'UP');
      else if (key === 'ArrowDown') handlePlayerTurn(arrowTarget, 'DOWN');
      else if (key === 'ArrowLeft') handlePlayerTurn(arrowTarget, 'LEFT');
      else if (key === 'ArrowRight') handlePlayerTurn(arrowTarget, 'RIGHT');
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    beginRound,
    handlePlayerTurn,
    highScores,
    p1Score,
    scoreSaved,
    showLeaderboard,
  ]);

  const handleSaveInitials = (initials: string) => {
    const updated = saveHighScore({
      initials,
      score: p1Score,
      speed: settings.speed,
      walls: settings.walls,
    });
    setHighScores(updated);
    setScoreSaved(true);
    soundFX.playVictory();
  };

  const bestScore = highScores[0]?.score ?? 0;
  const qualifies = settings.mode === '1P' && qualifiesForHighScore(p1Score, highScores);

  return (
    <div className="h-dvh w-screen overflow-hidden flex flex-col bg-[#080A0F] text-[#F3F4F6]">
      <TopHudBar
        gameState={gameState}
        settings={settings}
        p1Score={p1Score}
        p1Length={p1Length}
        p2Score={p2Score}
        p2Length={p2Length}
        p1RoundWins={p1RoundWins}
        p2RoundWins={p2RoundWins}
        currentRound={currentRound}
        level={level}
        bestScore={bestScore}
        muted={muted}
        isFullscreen={isFullscreen}
        onToggleMute={() => setMuted((m) => !m)}
        onToggleFullscreen={handleToggleFullscreen}
        onTogglePause={handleTogglePause}
        onOpenMenu={handleOpenMenu}
        onOpenLeaderboard={() => {
          soundFX.playMenuClick();
          setShowLeaderboard((v) => !v);
        }}
      />

      <main className="relative flex-1 w-full h-full overflow-hidden">
        <ArcadeCanvas
          worldRef={worldRef}
          tickProgressRef={tickProgressRef}
          settings={settings}
          gameState={gameState}
          frameTrigger={frameTrigger}
          onSwipeTurn={handlePlayerTurn}
          onContainerResize={handleContainerResize}
        />

        <Overlays
          gameState={gameState}
          settings={settings}
          countdownValue={countdownValue}
          roundOutcome={worldRef.current.roundOutcome}
          p1Score={p1Score}
          p1Length={p1Length}
          p1Apples={p1Apples}
          p2Score={p2Score}
          p1RoundWins={p1RoundWins}
          p2RoundWins={p2RoundWins}
          highScores={highScores}
          duelStats={duelStats}
          showLeaderboard={showLeaderboard}
          qualifiesHighScore={qualifies}
          scoreSaved={scoreSaved}
          onCloseLeaderboard={() => setShowLeaderboard(false)}
          onChangeSettings={handleChangeSettings}
          onStartGame={() => {
            soundFX.playMenuClick();
            beginRound(settings, true);
          }}
          onNextRound={() => {
            soundFX.playMenuClick();
            beginRound(settings, false);
          }}
          onResume={handleTogglePause}
          onRestart={() => {
            soundFX.playMenuClick();
            beginRound(settings, true);
          }}
          onMainMenu={handleOpenMenu}
          onSaveInitials={handleSaveInitials}
        />
      </main>

      {!isOnline && (
        <div className="fixed bottom-3 left-3 z-40 flex items-center gap-2 rounded-lg bg-[#111622]/95 border border-white/[0.12] px-3 py-1.5 text-xs font-medium text-amber-300 shadow-lg">
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>Offline Mode · Ready to Play</span>
        </div>
      )}
    </div>
  );
}
