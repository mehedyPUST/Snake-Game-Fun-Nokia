import { useCallback, useEffect, useRef, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from './hooks/usePWAInstall';
import { ArcadeCanvas } from './components/ArcadeCanvas';
import { Overlays } from './components/Overlays';
import { TopHudBar } from './components/TopHudBar';
import {
  computeMegaStandings,
  computeResponsiveGrid,
  createInitialWorld,
  createMegaWorld,
  DEFAULT_GRID,
  emptyPowerUps,
  getLevelNumber,
  getTickIntervalMs,
  pickBotDirection,
  queueSnakeTurn,
  stepVisualEffects,
  stepWorld,
} from './engine/snakeEngine';
import {
  ActivePowerUps,
  BluetoothDeviceInfo,
  ControlScheme,
  Direction,
  DuelStats,
  EngineWorld,
  GameSettings,
  GameState,
  GridSize,
  HighScoreEntry,
  MegaStanding,
  MegaStats,
  NearbyRoomSummary,
  RoomConfig,
  RoomLobbyState,
  SnakeCustomization,
} from './types/game';
import {
  disconnectBluetoothDevice,
  getConnectedBluetoothGamepads,
  pairBluetoothDevice,
  pollGamepadDirections,
} from './utils/bluetooth';
import { ConnectionPhase, multiplayerClient } from './utils/multiplayerClient';
import { soundFX } from './utils/sound';
import {
  loadDuelStats,
  loadHighScores,
  loadMegaStats,
  loadPlayerProfile,
  loadPrefs,
  qualifiesForHighScore,
  saveDuelStats,
  saveHighScore,
  saveMegaStats,
  savePlayerProfile,
  savePrefs,
} from './utils/storage';

export default function App() {
  const initialPrefs = useRef(loadPrefs());
  const initialProfile = useRef(loadPlayerProfile());
  const isOnline = useOnlineStatus();

  const [settings, setSettings] = useState<GameSettings>(initialPrefs.current.settings);
  const [muted, setMuted] = useState<boolean>(initialPrefs.current.muted);
  const [controlScheme, setControlScheme] = useState<ControlScheme>(
    initialPrefs.current.controlScheme
  );
  const [gameState, setGameState] = useState<GameState>('TITLE_MENU');
  const [countdownValue, setCountdownValue] = useState<number>(3);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);

  const [highScores, setHighScores] = useState<HighScoreEntry[]>(() => loadHighScores());
  const [duelStats, setDuelStats] = useState<DuelStats>(() => loadDuelStats());
  const [megaStats, setMegaStats] = useState<MegaStats>(() => loadMegaStats());
  const [showLeaderboard, setShowLeaderboard] = useState<boolean>(false);
  const [scoreSaved, setScoreSaved] = useState<boolean>(false);

  // Mega Royale, Customization & Bluetooth state
  const [playerName, setPlayerName] = useState<string>(initialProfile.current.name);
  const [playerCustomization, setPlayerCustomization] = useState<SnakeCustomization>(
    initialProfile.current.customization
  );
  const [localPlayerId, setLocalPlayerId] = useState<string>('');
  const [wsConnected, setWsConnected] = useState<boolean>(false);
  const [connectionPhase, setConnectionPhase] = useState<ConnectionPhase>('idle');
  const [roomBusy, setRoomBusy] = useState<boolean>(false);
  const [roomState, setRoomState] = useState<RoomLobbyState | null>(null);
  const [nearbyRooms, setNearbyRooms] = useState<NearbyRoomSummary[]>([]);
  const [roomError, setRoomError] = useState<string | null>(null);
  const [bluetoothGamepads, setBluetoothGamepads] = useState<BluetoothDeviceInfo[]>(() =>
    getConnectedBluetoothGamepads()
  );
  const [bleDevice, setBleDevice] = useState<BluetoothDeviceInfo | null>(null);
  const bluetoothDevice = bleDevice ?? bluetoothGamepads[0] ?? null;
  const [bluetoothStatusMsg, setBluetoothStatusMsg] = useState<string | null>(null);
  const [bluetoothScanning, setBluetoothScanning] = useState<boolean>(false);

  const [p1Score, setP1Score] = useState<number>(0);
  const [p1Length, setP1Length] = useState<number>(4);
  const [p1Apples, setP1Apples] = useState<number>(0);
  const [p1Combo, setP1Combo] = useState<number>(0);
  const [p1PowerUps, setP1PowerUps] = useState<ActivePowerUps>(() => emptyPowerUps());
  const [p2Score, setP2Score] = useState<number>(0);
  const [p2Length, setP2Length] = useState<number>(4);
  const [p1RoundWins, setP1RoundWins] = useState<number>(0);
  const [p2RoundWins, setP2RoundWins] = useState<number>(0);
  const [currentRound, setCurrentRound] = useState<number>(1);
  const [level, setLevel] = useState<number>(1);
  const [megaRank, setMegaRank] = useState<number>(1);
  const [megaTotal, setMegaTotal] = useState<number>(1);
  const [megaAliveCount, setMegaAliveCount] = useState<number>(1);
  const [megaTimeLeft, setMegaTimeLeft] = useState<number>(120);
  const [localEliminatedInMega, setLocalEliminatedInMega] = useState<{
    rank: number;
    reason: string;
  } | null>(null);
  const [megaStandings, setMegaStandings] = useState<MegaStanding[]>([]);
  const [frameTrigger, setFrameTrigger] = useState<number>(0);

  const gridSizeRef = useRef<GridSize>(DEFAULT_GRID);
  const worldRef = useRef<EngineWorld>(
    createInitialWorld(
      initialPrefs.current.settings,
      DEFAULT_GRID,
      initialProfile.current.customization,
      initialProfile.current.name
    )
  );
  const tickProgressRef = useRef<number>(1);
  const lastServerTickAtRef = useRef<number>(performance.now());
  const settingsRef = useRef<GameSettings>(settings);
  const gameStateRef = useRef<GameState>(gameState);
  const localPlayerIdRef = useRef<string>(localPlayerId);
  const roomStateRef = useRef<RoomLobbyState | null>(roomState);
  const playerCustomizationRef = useRef<SnakeCustomization>(playerCustomization);
  const playerNameRef = useRef<string>(playerName);
  const localMegaEndAtRef = useRef<number>(0);
  const p1WinsRef = useRef<number>(0);
  const p2WinsRef = useRef<number>(0);
  const duelStatsRef = useRef<DuelStats>(duelStats);
  const megaStatsRef = useRef<MegaStats>(megaStats);
  const megaRecordedForMatchRef = useRef<boolean>(false);
  const lastGamepadDirRef = useRef<Direction | null>(null);
  const lastGamepad2DirRef = useRef<Direction | null>(null);
  const profileSyncTimerRef = useRef<number | null>(null);

  useEffect(() => {
    settingsRef.current = settings;
    savePrefs({ muted, crtEnabled: false, controlScheme, settings });
  }, [settings, muted, controlScheme]);

  useEffect(() => {
    playerCustomizationRef.current = playerCustomization;
    playerNameRef.current = playerName;
    savePlayerProfile({
      name: playerName,
      skin: playerCustomization.skin,
      customization: playerCustomization,
    });
  }, [playerName, playerCustomization]);

  useEffect(() => {
    soundFX.setMuted(muted);
  }, [muted]);

  useEffect(() => {
    gameStateRef.current = gameState;
  }, [gameState]);

  useEffect(() => {
    localPlayerIdRef.current = localPlayerId;
  }, [localPlayerId]);

  useEffect(() => {
    roomStateRef.current = roomState;
  }, [roomState]);

  useEffect(() => {
    duelStatsRef.current = duelStats;
  }, [duelStats]);

  useEffect(() => {
    megaStatsRef.current = megaStats;
  }, [megaStats]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Detect OS-paired Bluetooth wireless gamepads (including dual 2P controllers)
  useEffect(() => {
    const refreshPads = () => {
      const pads = getConnectedBluetoothGamepads();
      setBluetoothGamepads((prev) => {
        if (
          prev.length === pads.length &&
          prev.every((p, idx) => p.id === pads[idx]?.id && p.name === pads[idx]?.name)
        ) {
          return prev;
        }
        return pads;
      });
      return pads;
    };

    const onGamepadConnected = () => {
      const pads = refreshPads();
      if (pads.length >= 2) {
        setBluetoothStatusMsg(`2 Bluetooth controllers ready for P1 & P2.`);
      } else if (pads[0]) {
        setBluetoothStatusMsg(`Bluetooth controller active: ${pads[0].name}`);
      }
    };
    const onGamepadDisconnected = () => {
      refreshPads();
    };

    window.addEventListener('gamepadconnected', onGamepadConnected);
    window.addEventListener('gamepaddisconnected', onGamepadDisconnected);

    const pollTimer =
      gameState === 'TITLE_MENU' || gameState === 'LOBBY'
        ? window.setInterval(refreshPads, 650)
        : null;

    return () => {
      window.removeEventListener('gamepadconnected', onGamepadConnected);
      window.removeEventListener('gamepaddisconnected', onGamepadDisconnected);
      if (pollTimer !== null) window.clearInterval(pollTimer);
    };
  }, [gameState]);

  // Auto-scan nearby open rooms while on Multiplayer tab & keep lobby/match synced if WS/SSE is offline
  useEffect(() => {
    if (gameState !== 'TITLE_MENU' || settings.mode !== 'MEGA' || !isOnline) return;
    multiplayerClient.requestNearbyRooms();
    const timer = window.setInterval(() => {
      multiplayerClient.requestNearbyRooms();
    }, 3000);
    return () => window.clearInterval(timer);
  }, [gameState, settings.mode, isOnline]);

  useEffect(() => {
    if (!roomState || wsConnected || !isOnline) return;
    if (gameState !== 'LOBBY' && gameState !== 'COUNTDOWN' && gameState !== 'PLAYING') return;
    const intervalMs = gameState === 'PLAYING' ? 160 : 1200;
    const timer = window.setInterval(() => {
      multiplayerClient.syncRoomState(roomState.code);
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [roomState, wsConnected, isOnline, gameState]);

  const syncHudFromWorld = useCallback(() => {
    const w = worldRef.current;
    if (settingsRef.current.mode === 'MEGA') {
      const pid = roomStateRef.current
        ? localPlayerIdRef.current || 'local-player'
        : 'local-player';
      const standings = computeMegaStandings(w);
      const localStanding = standings.find((s) => s.playerId === pid) ?? standings[0];
      const localSnake = w.snakes.find((s) => s.playerId === pid) ?? w.snakes[0];
      const aliveCount = w.snakes.filter((s) => s.alive).length;

      setP1Score(localStanding?.score ?? 0);
      setP1Length(localStanding?.length ?? 0);
      setP1Apples(localStanding?.applesEaten ?? 0);
      setP1Combo(localSnake?.comboCount ?? 0);
      setP1PowerUps(localSnake?.powerUps ?? emptyPowerUps());
      setMegaRank(localStanding?.rank ?? 1);
      setMegaTotal(w.snakes.length);
      setMegaAliveCount(aliveCount);

      if (localStanding && !localStanding.alive && gameStateRef.current === 'PLAYING') {
        setLocalEliminatedInMega({
          rank: localStanding.rank,
          reason: localStanding.deathReason || 'Eliminated',
        });
      } else {
        setLocalEliminatedInMega(null);
      }

      if (gameStateRef.current !== 'PLAYING' && gameStateRef.current !== 'COUNTDOWN') {
        setFrameTrigger((n) => n + 1);
      }
      return;
    }

    const s1 = w.snakes[0];
    const s2 = w.snakes[1];
    const totalApples = w.snakes.reduce((acc, s) => acc + s.applesEaten, 0);

    setP1Score(s1 ? s1.score : 0);
    setP1Length(s1 ? s1.body.length : 0);
    setP1Apples(s1 ? s1.applesEaten : 0);
    setP1Combo(s1 ? s1.comboCount : 0);
    setP1PowerUps(s1 ? s1.powerUps : emptyPowerUps());
    setP2Score(s2 ? s2.score : 0);
    setP2Length(s2 ? s2.body.length : 0);
    setLevel(getLevelNumber(totalApples));
    if (gameStateRef.current !== 'PLAYING' && gameStateRef.current !== 'COUNTDOWN') {
      setFrameTrigger((n) => n + 1);
    }
  }, []);

  // Keep title screen preview synced with live snake customization changes
  useEffect(() => {
    if (gameStateRef.current === 'TITLE_MENU') {
      worldRef.current = createInitialWorld(
        settingsRef.current,
        gridSizeRef.current,
        playerCustomization,
        playerName
      );
      tickProgressRef.current = 1;
      syncHudFromWorld();
    }
  }, [playerCustomization, playerName, syncHudFromWorld]);

  // Wire WebSocket Multiplayer Client
  useEffect(() => {
    multiplayerClient.setCallbacks({
      onWelcome: (pid) => {
        setLocalPlayerId(pid);
        localPlayerIdRef.current = pid;
      },
      onConnectionChange: (connected, phase) => {
        setWsConnected(connected);
        if (phase) {
          setConnectionPhase(phase);
        } else {
          setConnectionPhase(connected ? 'connected' : 'error');
        }
      },
      onNearbyRooms: (rooms) => {
        setNearbyRooms(rooms);
      },
      onError: (msg) => {
        setRoomError(msg);
      },
      onRoomState: (room) => {
        setRoomError(null);
        setRoomBusy(false);
        setRoomState(room);
        setMegaTimeLeft(room.remainingSeconds);

        setSettings((prev) => ({
          ...prev,
          mode: 'MEGA',
          speed: room.config.speed,
          walls: room.config.walls,
          map: room.config.map,
          fruit: room.config.fruit || prev.fruit || 'APPLE',
          megaSize: room.config.arenaSize,
          megaDuration: room.config.durationSec,
          powerUpsEnabled: room.config.powerUpsEnabled ?? true,
        }));

        if (room.status === 'LOBBY') {
          megaRecordedForMatchRef.current = false;
          setMegaStandings([]);
          setLocalEliminatedInMega(null);
          setGameState('LOBBY');
        } else if (room.status === 'COUNTDOWN') {
          megaRecordedForMatchRef.current = false;
          setMegaStandings([]);
          setLocalEliminatedInMega(null);
          setCountdownValue(room.countdownValue);
          setGameState('COUNTDOWN');
          soundFX.playCountdownTick(room.countdownValue === 0);
        } else if (room.status === 'PLAYING') {
          if (gameStateRef.current !== 'PLAYING') {
            soundFX.playCountdownTick(true);
          }
          setGameState('PLAYING');
        } else if (room.status === 'GAME_OVER') {
          setGameState('GAME_OVER');
          setLocalEliminatedInMega(null);
          if (!megaRecordedForMatchRef.current && room.standings.length > 0) {
            megaRecordedForMatchRef.current = true;
            const myRow = room.standings.find((s) => s.playerId === localPlayerIdRef.current);
            if (myRow) {
              const cur = megaStatsRef.current;
              const nextStats: MegaStats = {
                firstPlace: cur.firstPlace + (myRow.rank === 1 ? 1 : 0),
                secondPlace: cur.secondPlace + (myRow.rank === 2 ? 1 : 0),
                thirdPlace: cur.thirdPlace + (myRow.rank === 3 ? 1 : 0),
                matchesPlayed: cur.matchesPlayed + 1,
              };
              setMegaStats(nextStats);
              saveMegaStats(nextStats);
              if (myRow.rank <= 3) {
                soundFX.playVictory();
              }
            }
          }
        }
      },
      onWorldState: (world, remainingSeconds, tickEvents) => {
        const prevWorld = worldRef.current;

        // Reuse cached static obstacles & portals when server omits them on delta ticks
        if (world.tick > 0) {
          if (world.obstacles.length === 0 && prevWorld.obstacles.length > 0) {
            world.obstacles = prevWorld.obstacles;
          }
          if (world.portals.length === 0 && prevWorld.portals.length > 0) {
            world.portals = prevWorld.portals;
          }
        }

        // Reconstruct prevBody & local visual popups from previous world snapshot
        const prevSnakesById = new Map(prevWorld.snakes.map((s) => [s.id, s]));
        const nextParticles = world.tick === 0 ? [] : [...prevWorld.particles];
        const nextPopups = world.tick === 0 ? [] : [...prevWorld.popups];

        for (const s of world.snakes) {
          const prev = prevSnakesById.get(s.id);
          s.prevBody = prev ? prev.body.map((pt) => ({ x: pt.x, y: pt.y })) : s.body.map((pt) => ({ x: pt.x, y: pt.y }));

          if (prev && world.tick > prevWorld.tick) {
            const scoreDiff = s.score - prev.score;
            if (scoreDiff > 0 && s.body.length > 0) {
              const head = s.body[0];
              nextPopups.push({
                x: head.x + 0.5,
                y: head.y,
                text: `+${scoreDiff}`,
                color: scoreDiff >= 30 ? '#FEF08A' : scoreDiff >= 20 ? '#BAE6FD' : '#FFFFFF',
                life: 0,
                maxLife: 20,
              });
            }
            if (prev.alive && !s.alive && s.body.length > 0) {
              const head = s.body[0];
              for (let k = 0; k < 12; k++) {
                const ang = (Math.PI * 2 * k) / 12;
                const spd = 0.09 + Math.random() * 0.14;
                nextParticles.push({
                  x: head.x + 0.5,
                  y: head.y + 0.5,
                  vx: Math.cos(ang) * spd,
                  vy: Math.sin(ang) * spd,
                  life: 1,
                  maxLife: 20,
                  color: '#FDE68A',
                  size: 3,
                });
              }
            }
          }
        }

        world.particles = nextParticles;
        world.popups = nextPopups;
        world.screenShake = Math.max(prevWorld.screenShake || 0, world.screenShake || 0);
        worldRef.current = world;
        lastServerTickAtRef.current = performance.now();
        tickProgressRef.current = 0;
        setMegaTimeLeft(remainingSeconds);

        if (tickEvents.powerUp) soundFX.playPowerUp();
        if (tickEvents.shieldSaved) soundFX.playShieldBreak();
        if (tickEvents.warped) soundFX.playPortalWarp();
        if (tickEvents.golden) soundFX.playGoldenEat();
        else if (tickEvents.ate) soundFX.playEat(false);
        if (tickEvents.crashed) soundFX.playCrash();

        syncHudFromWorld();
      },
    });

    if (typeof navigator === 'undefined' || navigator.onLine) {
      multiplayerClient.connect().catch(() => {});
      const params = new URLSearchParams(window.location.search);
      const inviteRoom = params.get('room');
      if (inviteRoom && inviteRoom.trim()) {
        const cleanCode = inviteRoom.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
        if (cleanCode) {
          setSettings((prev) => ({ ...prev, mode: 'MEGA' }));
          multiplayerClient
            .joinRoom({
              code: cleanCode,
              name: initialProfile.current.name,
              skin: initialProfile.current.customization.skin,
              customization: initialProfile.current.customization,
            })
            .catch((err) => {
              const msg = err instanceof Error ? err.message : 'Unable to join invited room.';
              setRoomError(msg);
            });
        }
      }
    }

    return () => {
      if (profileSyncTimerRef.current !== null) {
        window.clearTimeout(profileSyncTimerRef.current);
      }
      multiplayerClient.disconnect();
    };
  }, [syncHudFromWorld]);

  const handleContainerResize = useCallback(
    (width: number, height: number) => {
      const nextGrid = computeResponsiveGrid(width, height);
      const changed =
        nextGrid.cols !== gridSizeRef.current.cols ||
        nextGrid.rows !== gridSizeRef.current.rows;
      gridSizeRef.current = nextGrid;

      if (changed && gameStateRef.current === 'TITLE_MENU') {
        worldRef.current = createInitialWorld(
          settingsRef.current,
          nextGrid,
          playerCustomizationRef.current,
          playerNameRef.current
        );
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

      worldRef.current = createInitialWorld(
        activeSettings,
        gridSizeRef.current,
        playerCustomizationRef.current,
        playerNameRef.current
      );
      tickProgressRef.current = 1;
      syncHudFromWorld();
      setCountdownValue(3);
      setGameState('COUNTDOWN');
      soundFX.playCountdownTick(false);
    },
    [syncHudFromWorld]
  );

  // Local countdown for 1P / 2P / Instant Local Mega (Online MEGA countdown is server-driven)
  useEffect(() => {
    if (gameState !== 'COUNTDOWN' || (settings.mode === 'MEGA' && roomState !== null)) return;

    const timer = window.setTimeout(() => {
      if (countdownValue > 1) {
        const next = countdownValue - 1;
        setCountdownValue(next);
        soundFX.playCountdownTick(false);
      } else {
        setCountdownValue(0);
        soundFX.playCountdownTick(true);
        tickProgressRef.current = 0;
        if (settingsRef.current.mode === 'MEGA') {
          localMegaEndAtRef.current =
            Date.now() + settingsRef.current.megaDuration * 1000;
        }
        setGameState('PLAYING');
      }
    }, 500);

    return () => window.clearTimeout(timer);
  }, [gameState, countdownValue, settings.mode, roomState]);

  const handlePlayerTurn = useCallback((playerId: 1 | 2, dir: Direction): boolean => {
    if (gameStateRef.current !== 'PLAYING') return false;

    if (settingsRef.current.mode === 'MEGA') {
      const pid = roomStateRef.current
        ? localPlayerIdRef.current || 'local-player'
        : 'local-player';
      const localSnake = worldRef.current.snakes.find((s) => s.playerId === pid);
      const queued = Boolean(localSnake && queueSnakeTurn(localSnake, dir));
      if (queued) {
        soundFX.playTurn();
      }
      if (roomStateRef.current) {
        multiplayerClient.sendTurn(dir);
        return true;
      }
      return queued;
    }

    const snake = worldRef.current.snakes.find((s) => s.id === playerId);
    if (!snake) return false;
    if (queueSnakeTurn(snake, dir)) {
      soundFX.playTurn();
      return true;
    }
    return false;
  }, []);

  // Main RAF loop: local 1P/2P/Instant-Mega simulation + Online MEGA interpolation + Bluetooth gamepad polling
  useEffect(() => {
    let rafId = 0;
    let lastTime = performance.now();
    let accumulator = 0;

    const loop = (now: number) => {
      const dt = Math.min(100, now - lastTime);
      lastTime = now;

      const state = gameStateRef.current;
      const world = worldRef.current;
      const mode = settingsRef.current.mode;
      const isOnlineMega = mode === 'MEGA' && roomStateRef.current !== null;

      // Poll Bluetooth wireless controllers (supports 1P/Mega + dual 2P controllers)
      if (state === 'PLAYING') {
        const { p1: pad1Dir, p2: pad2Dir } = pollGamepadDirections();
        if (pad1Dir && pad1Dir !== lastGamepadDirRef.current) {
          lastGamepadDirRef.current = pad1Dir;
          handlePlayerTurn(1, pad1Dir);
        } else if (!pad1Dir) {
          lastGamepadDirRef.current = null;
        }

        if (pad2Dir && pad2Dir !== lastGamepad2DirRef.current) {
          lastGamepad2DirRef.current = pad2Dir;
          handlePlayerTurn(mode === '2P' ? 2 : 1, pad2Dir);
        } else if (!pad2Dir) {
          lastGamepad2DirRef.current = null;
        }
      }

      if (state === 'PLAYING' && isOnlineMega) {
        const totalApples = world.snakes.reduce((acc, s) => acc + s.applesEaten, 0);
        const tickMs = Math.max(82, getTickIntervalMs(settingsRef.current.speed, totalApples));
        const elapsed = now - lastServerTickAtRef.current;
        tickProgressRef.current = Math.max(0, Math.min(1, elapsed / tickMs));
        stepVisualEffects(world);
      } else if (state === 'PLAYING') {
        accumulator += dt;
        const totalApples = world.snakes.reduce((acc, s) => acc + s.applesEaten, 0);
        const tickMs = getTickIntervalMs(settingsRef.current.speed, totalApples);

        let stepped = false;
        while (accumulator >= tickMs && gameStateRef.current === 'PLAYING') {
          accumulator -= tickMs;

          if (mode === 'MEGA') {
            for (const snake of world.snakes) {
              if (snake.isBot && snake.alive) {
                const botDir = pickBotDirection(world, snake, settingsRef.current.walls);
                if (botDir) queueSnakeTurn(snake, botDir);
              }
            }
          }

          const events = stepWorld(world, settingsRef.current);
          stepped = true;

          if (events.ateGoldenBy.length > 0) {
            soundFX.playGoldenEat();
          } else if (events.ateAppleBy.length > 0) {
            soundFX.playEat(events.ateAppleBy.includes(2), events.highestCombo);
          }

          if (events.powerUpPickedBy.length > 0) {
            soundFX.playPowerUp();
          }
          if (events.shieldSaved) {
            soundFX.playShieldBreak();
          }
          if (events.warped) {
            soundFX.playPortalWarp();
          }
          if (events.crashed) {
            soundFX.playCrash();
          }

          let timeExpired = false;
          if (mode === 'MEGA') {
            const rem = Math.max(0, Math.ceil((localMegaEndAtRef.current - Date.now()) / 1000));
            setMegaTimeLeft(rem);
            if (rem <= 0) {
              timeExpired = true;
              world.roundOutcome = {
                winner: world.roundOutcome.winner,
                reason: 'Time Expired · Final Standings Locked',
              };
            }
          }

          if (events.roundEnded || timeExpired) {
            tickProgressRef.current = 1;
            if (settingsRef.current.mode === '1P') {
              gameStateRef.current = 'GAME_OVER';
              setGameState('GAME_OVER');
            } else if (settingsRef.current.mode === 'MEGA') {
              const standings = computeMegaStandings(world);
              setMegaStandings(standings);
              setLocalEliminatedInMega(null);
              const myPid = roomStateRef.current
                ? localPlayerIdRef.current || 'local-player'
                : 'local-player';
              const myRow = standings.find((s) => s.playerId === myPid);
              if (myRow) {
                const cur = megaStatsRef.current;
                const nextStats: MegaStats = {
                  firstPlace: cur.firstPlace + (myRow.rank === 1 ? 1 : 0),
                  secondPlace: cur.secondPlace + (myRow.rank === 2 ? 1 : 0),
                  thirdPlace: cur.thirdPlace + (myRow.rank === 3 ? 1 : 0),
                  matchesPlayed: cur.matchesPlayed + 1,
                };
                setMegaStats(nextStats);
                saveMegaStats(nextStats);
                if (myRow.rank <= 3) soundFX.playVictory();
              }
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
        if (stepped || world.particles.length > 0 || world.popups.length > 0 || world.screenShake > 0.05) {
          syncHudFromWorld();
        }
      } else if (
        (state === 'ROUND_OVER' || state === 'GAME_OVER') &&
        (world.particles.length > 0 || world.popups.length > 0 || world.screenShake > 0.05)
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
  }, [handlePlayerTurn, syncHudFromWorld]);

  const handleChangeSettings = useCallback(
    (patch: Partial<GameSettings>) => {
      soundFX.playMenuClick();
      setRoomError(null);
      setSettings((prev) => {
        const next = { ...prev, ...patch };
        if (gameStateRef.current === 'TITLE_MENU') {
          worldRef.current = createInitialWorld(
            next,
            gridSizeRef.current,
            playerCustomizationRef.current,
            playerNameRef.current
          );
          tickProgressRef.current = 1;
          syncHudFromWorld();
        }
        return next;
      });
      if (patch.mode === 'MEGA' && (typeof navigator === 'undefined' || navigator.onLine)) {
        multiplayerClient.connect().then(() => {
          multiplayerClient.requestNearbyRooms();
        }).catch(() => {});
      }
    },
    [syncHudFromWorld]
  );

  const handleTogglePause = useCallback(() => {
    if (settingsRef.current.mode === 'MEGA') return;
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
    setScoreSaved(false);
    setRoomError(null);
    setRoomBusy(false);
    if (roomState) {
      multiplayerClient.leaveRoom();
      setRoomState(null);
    }
    setMegaStandings([]);
    setLocalEliminatedInMega(null);
    worldRef.current = createInitialWorld(
      settingsRef.current,
      gridSizeRef.current,
      playerCustomizationRef.current,
      playerNameRef.current
    );
    tickProgressRef.current = 1;
    p1WinsRef.current = 0;
    p2WinsRef.current = 0;
    setP1RoundWins(0);
    setP2RoundWins(0);
    setCurrentRound(1);
    syncHudFromWorld();
    setGameState('TITLE_MENU');
    if (settingsRef.current.mode === 'MEGA') {
      multiplayerClient.requestNearbyRooms();
    }
  }, [roomState, syncHudFromWorld]);

  const handlePairBluetooth = useCallback(async () => {
    soundFX.playMenuClick();
    setBluetoothScanning(true);
    setBluetoothStatusMsg(null);
    try {
      const dev = await pairBluetoothDevice(
        () => {
          setBleDevice(null);
          setBluetoothStatusMsg('Bluetooth BLE device disconnected.');
          if (roomStateRef.current) {
            multiplayerClient.updateProfile({
              name: playerNameRef.current,
              skin: playerCustomizationRef.current.skin,
              customization: playerCustomizationRef.current,
              bluetoothLabel: undefined,
            });
          }
        },
        (dir) => handlePlayerTurn(1, dir)
      );
      if (dev.kind === 'BLE') {
        setBleDevice(dev);
      } else {
        setBluetoothGamepads(getConnectedBluetoothGamepads());
      }
      setBluetoothStatusMsg(`Connected to ${dev.name} via Bluetooth.`);
      if (roomStateRef.current) {
        multiplayerClient.updateProfile({
          name: playerNameRef.current,
          skin: playerCustomizationRef.current.skin,
          customization: playerCustomizationRef.current,
          bluetoothLabel: dev.name,
        });
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Bluetooth pairing failed.';
      setBluetoothStatusMsg(message);
    } finally {
      setBluetoothScanning(false);
    }
  }, [handlePlayerTurn]);

  const handleDisconnectBluetooth = useCallback(() => {
    soundFX.playMenuClick();
    disconnectBluetoothDevice();
    setBleDevice(null);
    setBluetoothStatusMsg(
      bluetoothGamepads.length > 0
        ? 'BLE device unpaired (OS Bluetooth gamepad remains active until disconnected in system Settings).'
        : 'Bluetooth device unpaired.'
    );
    if (roomStateRef.current) {
      multiplayerClient.updateProfile({
        name: playerNameRef.current,
        skin: playerCustomizationRef.current.skin,
        customization: playerCustomizationRef.current,
        bluetoothLabel: bluetoothGamepads[0]?.name,
      });
    }
  }, [bluetoothGamepads]);

  const handleStartInstantMega = useCallback(() => {
    soundFX.playMenuClick();
    setRoomError(null);
    setShowLeaderboard(false);
    setLocalEliminatedInMega(null);
    setMegaStandings([]);
    const pid = 'local-player';

    const active = settingsRef.current;
    worldRef.current = createMegaWorld(
      [
        {
          playerId: pid,
          name: playerName.trim() || 'You',
          skin: playerCustomization.skin,
          customization: playerCustomization,
          ready: true,
          isHost: true,
          bluetoothLabel: bluetoothDevice?.name,
        },
      ],
      {
        arenaSize: active.megaSize,
        speed: active.speed,
        walls: active.walls,
        map: active.map,
        durationSec: active.megaDuration,
        botCount: 5,
        powerUpsEnabled: active.powerUpsEnabled,
        fruit: active.fruit,
      }
    );
    tickProgressRef.current = 1;
    setMegaTimeLeft(active.megaDuration);
    syncHudFromWorld();
    setCountdownValue(3);
    setGameState('COUNTDOWN');
    soundFX.playCountdownTick(false);
  }, [playerName, playerCustomization, bluetoothDevice, syncHudFromWorld]);

  const handleCreateMegaRoom = useCallback(async () => {
    if (roomBusy) return;
    soundFX.playMenuClick();
    setRoomError(null);
    setRoomBusy(true);
    try {
      await multiplayerClient.createRoom({
        name: playerName.trim() || 'Host',
        skin: playerCustomization.skin,
        customization: playerCustomization,
        bluetoothLabel: bluetoothDevice?.name,
        config: {
          arenaSize: settings.megaSize,
          speed: settings.speed,
          walls: settings.walls,
          map: settings.map,
          durationSec: settings.megaDuration,
          botCount: 3,
          powerUpsEnabled: settings.powerUpsEnabled,
          fruit: settings.fruit,
        },
      });
    } catch (err) {
      const msg = err instanceof Error && err.message ? err.message : '';
      setRoomError(
        msg && !msg.toLowerCase().includes('fetch')
          ? msg
          : 'Unable to reach multiplayer arena server. Try Quick Mega (Bots) or click Retry!'
      );
    } finally {
      setRoomBusy(false);
    }
  }, [roomBusy, playerName, playerCustomization, bluetoothDevice, settings]);

  const handleJoinMegaRoom = useCallback(
    async (code: string) => {
      if (roomBusy) return;
      soundFX.playMenuClick();
      setRoomError(null);
      setRoomBusy(true);
      try {
        await multiplayerClient.joinRoom({
          code,
          name: playerName.trim() || 'Viper',
          skin: playerCustomization.skin,
          customization: playerCustomization,
          bluetoothLabel: bluetoothDevice?.name,
        });
      } catch (err) {
        const msg = err instanceof Error && err.message ? err.message : '';
        setRoomError(msg || 'Unable to reach multiplayer arena server.');
      } finally {
        setRoomBusy(false);
      }
    },
    [roomBusy, playerName, playerCustomization, bluetoothDevice]
  );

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
      const isInteractiveTarget = Boolean(
        target?.closest('button, a, select, [role="button"], [role="tab"]')
      );

      if (
        key === 'ArrowUp' ||
        key === 'ArrowDown' ||
        key === 'ArrowLeft' ||
        key === 'ArrowRight' ||
        (key === ' ' && state === 'PLAYING')
      ) {
        e.preventDefault();
      }

      if (mode !== 'MEGA' && (key === ' ' || lower === 'p' || key === 'Escape')) {
        if (state === 'PLAYING') {
          if (target instanceof HTMLButtonElement) target.blur();
          setGameState('PAUSED');
          soundFX.playMenuClick();
          return;
        }
        if (state === 'PAUSED') {
          if (target instanceof HTMLButtonElement) target.blur();
          setGameState('PLAYING');
          soundFX.playMenuClick();
          return;
        }
      }

      if ((key === 'Enter' || key === ' ') && !isInteractiveTarget) {
        if (state === 'TITLE_MENU' && !showLeaderboard && mode !== 'MEGA') {
          e.preventDefault();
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
          mode !== 'MEGA' &&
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

      const arrowTarget: 1 | 2 = mode === '2P' ? 2 : 1;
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
  const effectiveLocalPlayerId =
    settings.mode === 'MEGA' && !roomState ? 'local-player' : localPlayerId;

  return (
    <div className="h-dvh w-screen overflow-hidden flex flex-col bg-[#080A0F] text-[#F3F4F6]">
      <TopHudBar
        gameState={gameState}
        settings={settings}
        p1Skin={playerCustomization.skin}
        p1Score={p1Score}
        p1Length={p1Length}
        p1Combo={p1Combo}
        p1PowerUps={p1PowerUps}
        p2Score={p2Score}
        p2Length={p2Length}
        p1RoundWins={p1RoundWins}
        p2RoundWins={p2RoundWins}
        currentRound={currentRound}
        level={level}
        bestScore={bestScore}
        muted={muted}
        isFullscreen={isFullscreen}
        controlScheme={controlScheme}
        bluetoothDevice={bluetoothDevice}
        megaRank={megaRank}
        megaTotal={megaTotal}
        megaAliveCount={megaAliveCount}
        megaTimeLeft={megaTimeLeft}
        megaRoomCode={roomState?.code ?? null}
        onToggleMute={() => setMuted((m) => !m)}
        onToggleFullscreen={handleToggleFullscreen}
        onToggleControlScheme={() => {
          soundFX.playMenuClick();
          setControlScheme((c) =>
            c === 'SWIPE' ? 'JOYSTICK' : c === 'JOYSTICK' ? 'DPAD' : 'SWIPE'
          );
        }}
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
          localPlayerId={effectiveLocalPlayerId}
          onSwipeTurn={handlePlayerTurn}
          onContainerResize={handleContainerResize}
        />

        <Overlays
          gameState={gameState}
          settings={settings}
          controlScheme={controlScheme}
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
          megaStats={megaStats}
          showLeaderboard={showLeaderboard}
          qualifiesHighScore={qualifies}
          scoreSaved={scoreSaved}
          playerName={playerName}
          playerCustomization={playerCustomization}
          localPlayerId={effectiveLocalPlayerId}
          bluetoothDevice={bluetoothDevice}
          bluetoothGamepads={bluetoothGamepads}
          bluetoothStatusMsg={bluetoothStatusMsg}
          bluetoothScanning={bluetoothScanning}
          roomState={roomState}
          nearbyRooms={nearbyRooms}
          roomError={roomError}
          roomBusy={roomBusy}
          wsConnected={wsConnected}
          connectionPhase={connectionPhase}
          isOnline={isOnline}
          localEliminatedInMega={localEliminatedInMega}
          megaStandings={megaStandings}
          onChangePlayerName={(name) => {
            setPlayerName(name);
            if (roomState) {
              if (profileSyncTimerRef.current !== null) {
                window.clearTimeout(profileSyncTimerRef.current);
              }
              profileSyncTimerRef.current = window.setTimeout(() => {
                multiplayerClient.updateProfile({
                  name,
                  skin: playerCustomizationRef.current.skin,
                  customization: playerCustomizationRef.current,
                  bluetoothLabel: bluetoothDevice?.name,
                });
              }, 220);
            }
          }}
          onChangePlayerCustomization={(patch) => {
            soundFX.playMenuClick();
            const next = { ...playerCustomization, ...patch };
            setPlayerCustomization(next);
            if (roomState) {
              multiplayerClient.updateProfile({
                name: playerName,
                skin: next.skin,
                customization: next,
                bluetoothLabel: bluetoothDevice?.name,
              });
            }
          }}
          onChangeControlScheme={(scheme) => {
            soundFX.playMenuClick();
            setControlScheme(scheme);
          }}
          onDpadTurn={handlePlayerTurn}
          onPairBluetooth={handlePairBluetooth}
          onDisconnectBluetooth={handleDisconnectBluetooth}
          onRefreshRooms={() => {
            soundFX.playMenuClick();
            multiplayerClient.requestNearbyRooms();
          }}
          onReconnectMultiplayer={() => {
            soundFX.playMenuClick();
            setRoomError(null);
            multiplayerClient.reconnect().catch(() => {});
          }}
          onCreateMegaRoom={handleCreateMegaRoom}
          onStartInstantMega={handleStartInstantMega}
          onJoinMegaRoom={handleJoinMegaRoom}
          onLeaveMegaRoom={handleOpenMenu}
          onToggleReady={() => {
            soundFX.playMenuClick();
            multiplayerClient.toggleReady();
          }}
          onUpdateRoomConfig={(patch) => {
            soundFX.playMenuClick();
            multiplayerClient.updateConfig(patch);
          }}
          onStartMegaMatch={() => {
            soundFX.playMenuClick();
            setRoomError(null);
            multiplayerClient.startMatch().catch((err) => {
              const msg = err instanceof Error ? err.message : 'Unable to start match.';
              setRoomError(msg);
            });
          }}
          onReturnToLobby={() => {
            soundFX.playMenuClick();
            multiplayerClient.returnToLobby();
          }}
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
