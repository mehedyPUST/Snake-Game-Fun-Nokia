import { useCallback, useEffect, useRef, useState } from 'react';
import { ArcadeCanvas } from './components/ArcadeCanvas';
import { HeaderBar } from './components/HeaderBar';
import { Overlays } from './components/Overlays';
import { ScoreHud } from './components/ScoreHud';
import { TouchControls } from './components/TouchControls';
import {
  createInitialWorld,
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

  const [settings, setSettings] = useState<GameSettings>(initialPrefs.current.settings);
  const [muted, setMuted] = useState<boolean>(initialPrefs.current.muted);
  const [crtEnabled, setCrtEnabled] = useState<boolean>(initialPrefs.current.crtEnabled);
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [countdownValue, setCountdownValue] = useState<number>(3);

  const [highScores, setHighScores] = useState<HighScoreEntry[]>(() => loadHighScores());
  const [duelStats, setDuelStats] = useState<DuelStats>(() => loadDuelStats());
  const [showLeaderboard, setShowLeaderboard] = useState<boolean>(false);
  const [scoreSaved, setScoreSaved] = useState<boolean>(false);

  // Match / HUD state synced from engine world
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

  const worldRef = useRef<EngineWorld>(createInitialWorld(initialPrefs.current.settings));
  const settingsRef = useRef<GameSettings>(settings);
  const gameStateRef = useRef<GameState>(gameState);
  const p1WinsRef = useRef<number>(0);
  const p2WinsRef = useRef<number>(0);
  const duelStatsRef = useRef<DuelStats>(duelStats);

  useEffect(() => {
    settingsRef.current = settings;
    savePrefs({ muted, crtEnabled, settings });
  }, [settings, muted, crtEnabled]);

  useEffect(() => {
    soundFX.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  useEffect(() => {
    duelStatsRef.current = duelStats;
  }, [duelStats]);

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

      worldRef.current = createInitialWorld(activeSettings);
      syncHudFromWorld();
      setCountdownValue(3);
      setGameState('COUNTDOWN');
      soundFX.playCountdownTick(false);
    },
    [syncHudFromWorld]
  );

  // Countdown sequence: 3 -> 2 -> 1 -> PLAYING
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
        setGameState('PLAYING');
      }
    }, 520);

    return () => window.clearTimeout(timer);
  }, [gameState, countdownValue]);

  // Main fixed-timestep simulation + particle animation loop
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
          worldRef.current = createInitialWorld(next);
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

  const handleOpenMenu = useCallback(() => {
    soundFX.playMenuClick();
    setShowLeaderboard(false);
    worldRef.current = createInitialWorld(settingsRef.current);
    p1WinsRef.current = 0;
    p2WinsRef.current = 0;
    setP1RoundWins(0);
    setP2RoundWins(0);
    setCurrentRound(1);
    syncHudFromWorld();
    setGameState('TITLE_MENU');
  }, [syncHudFromWorld]);

  // Global keyboard shortcuts & controls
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

      // Pause / Resume shortcuts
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

      // Menu / Round / Game Over quick-confirm shortcuts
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
        if (state === 'GAME_OVER' && !(mode === '1P' && qualifiesForHighScore(p1Score, highScores) && !scoreSaved)) {
          soundFX.playMenuClick();
          beginRound(settingsRef.current, true);
          return;
        }
      }

      if (state !== 'PLAYING') return;

      // Player 1 WASD
      if (lower === 'w') handlePlayerTurn(1, 'UP');
      else if (lower === 's') handlePlayerTurn(1, 'DOWN');
      else if (lower === 'a') handlePlayerTurn(1, 'LEFT');
      else if (lower === 'd') handlePlayerTurn(1, 'RIGHT');

      // Arrow keys -> P1 in 1P mode, P2 in 2P mode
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
    <div className="min-h-screen flex flex-col bg-[#0B0D12] text-[#F3F4F6]">
      <HeaderBar
        gameState={gameState}
        muted={muted}
        crtEnabled={crtEnabled}
        onToggleMute={() => setMuted((m) => !m)}
        onToggleCrt={() => setCrtEnabled((c) => !c)}
        onTogglePause={handleTogglePause}
        onOpenMenu={handleOpenMenu}
        onOpenLeaderboard={() => {
          soundFX.playMenuClick();
          setShowLeaderboard((v) => !v);
        }}
      />

      <main className="flex-1 flex flex-col items-center justify-center px-3 sm:px-6 py-3 sm:py-4">
        <div className="w-full max-w-[min(56rem,calc((100dvh-12.5rem)*1.4))] min-w-[290px] flex flex-col">
          <ScoreHud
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
          />

          {/* Arcade Monitor Bezel */}
          <div className="relative w-full bg-[#131723] p-2 sm:p-3 border-x border-b border-[#22293A] rounded-b-md shadow-[0_20px_50px_rgba(0,0,0,0.65)]">
            <div className="relative w-full border border-[#2A3246] bg-[#07090E] overflow-hidden">
              <ArcadeCanvas
                worldRef={worldRef}
                settings={settings}
                gameState={gameState}
                crtEnabled={crtEnabled}
                frameTrigger={frameTrigger}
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
            </div>
          </div>

          <TouchControls mode={settings.mode} onTurn={handlePlayerTurn} />

          {/* Clean single-line control hint strip below cabinet on desktop */}
          <div className="hidden md:flex items-center justify-between px-1 pt-2.5 text-xs font-mono text-slate-400">
            <span>
              {settings.mode === '2P'
                ? 'Player 1: W A S D · Player 2: Arrow Keys'
                : 'Move: Arrow Keys or W A S D'}
            </span>
            <span>Space / P: Pause · Red Apple +10 · Golden Star +30</span>
          </div>
        </div>
      </main>
    </div>
  );
}
