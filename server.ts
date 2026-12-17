import express from 'express';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocket, WebSocketServer } from 'ws';
import {
  computeMegaStandings,
  createMegaWorld,
  getTickIntervalMs,
  pickBotDirection,
  queueSnakeTurn,
  stepVisualEffects,
  stepWorld,
} from './src/engine/snakeEngine.ts';
import type {
  Direction,
  EngineWorld,
  GameSettings,
  MegaStanding,
  NearbyRoomSummary,
  RoomConfig,
  RoomLobbyState,
  RoomParticipant,
  SnakeCustomization,
  SnakeSkinId,
} from './src/types/game.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

interface ClientSession {
  playerId: string;
  ws: WebSocket | null;
  sseRes: express.Response | null;
  roomCode: string | null;
  cleanupTimer: ReturnType<typeof setTimeout> | null;
}

interface RoomInstance {
  code: string;
  hostId: string;
  status: 'LOBBY' | 'COUNTDOWN' | 'PLAYING' | 'GAME_OVER';
  countdownValue: number;
  remainingSeconds: number;
  matchEndTimestamp: number;
  config: RoomConfig;
  participants: RoomParticipant[];
  world: EngineWorld | null;
  standings: MegaStanding[];
  countdownTimer: ReturnType<typeof setTimeout> | null;
  tickTimer: ReturnType<typeof setTimeout> | null;
}

const rooms = new Map<string, RoomInstance>();
const sessions = new Map<string, ClientSession>();

function generatePlayerId(): string {
  return `p-${Math.random().toString(36).slice(2, 10)}`;
}

function generateRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  for (let attempt = 0; attempt < 30; attempt++) {
    let code = '';
    for (let i = 0; i < 4; i++) {
      code += chars[Math.floor(Math.random() * chars.length)];
    }
    if (!rooms.has(code)) return code;
  }
  return Math.random().toString(36).slice(2, 6).toUpperCase();
}

function sendToSession(session: ClientSession, payload: object) {
  const serialized = JSON.stringify(payload);
  if (session.ws && session.ws.readyState === WebSocket.OPEN) {
    session.ws.send(serialized);
    return;
  }
  if (session.sseRes && !session.sseRes.writableEnded) {
    session.sseRes.write(`data: ${serialized}\n\n`);
  }
}

function getNearbyRooms(): NearbyRoomSummary[] {
  const list: NearbyRoomSummary[] = [];
  for (const room of rooms.values()) {
    if (room.participants.length === 0) continue;
    const host = room.participants.find((p) => p.playerId === room.hostId) ?? room.participants[0];
    list.push({
      code: room.code,
      hostName: host?.name || 'Host',
      playerCount: room.participants.length,
      maxPlayers: 8,
      arenaSize: room.config.arenaSize,
      status: room.status,
    });
  }
  return list.slice(0, 12);
}

function broadcastNearbyRooms() {
  const summary = getNearbyRooms();
  for (const session of sessions.values()) {
    if (!session.roomCode) {
      sendToSession(session, { type: 'nearby:rooms', rooms: summary });
    }
  }
}

function toLobbyState(room: RoomInstance): RoomLobbyState {
  return {
    code: room.code,
    hostId: room.hostId,
    status: room.status,
    countdownValue: room.countdownValue,
    remainingSeconds: room.remainingSeconds,
    config: room.config,
    participants: room.participants,
    standings: room.standings,
  };
}

function broadcastRoomState(room: RoomInstance) {
  const state = toLobbyState(room);
  for (const session of sessions.values()) {
    if (session.roomCode === room.code) {
      sendToSession(session, { type: 'room:state', room: state });
    }
  }
}

function serializeWorldForClient(
  world: EngineWorld,
  includeStatic: boolean
): EngineWorld {
  return {
    cols: world.cols,
    rows: world.rows,
    tick: world.tick,
    snakes: world.snakes.map((s) => ({
      ...s,
      prevBody: [],
      inputQueue: [],
    })),
    foods: world.foods,
    obstacles: includeStatic ? world.obstacles : [],
    portals: includeStatic ? world.portals : [],
    particles: [],
    popups: [],
    screenShake: 0,
    roundOutcome: world.roundOutcome,
  };
}

function clearRoomTimers(room: RoomInstance) {
  if (room.countdownTimer) {
    clearTimeout(room.countdownTimer);
    room.countdownTimer = null;
  }
  if (room.tickTimer) {
    clearTimeout(room.tickTimer);
    room.tickTimer = null;
  }
}

function finishMatch(room: RoomInstance, reason?: string) {
  clearRoomTimers(room);
  room.status = 'GAME_OVER';
  if (room.world) {
    if (reason) {
      room.world.roundOutcome = {
        winner: room.world.roundOutcome.winner,
        reason,
      };
    }
    room.standings = computeMegaStandings(room.world);
    if (room.standings[0] && !reason) {
      room.world.roundOutcome = {
        winner: room.standings[0].snakeId,
        reason: `${room.standings[0].name} claims 1st Place!`,
      };
    }
    const compactWorld = serializeWorldForClient(room.world, true);
    for (const session of sessions.values()) {
      if (session.roomCode === room.code) {
        sendToSession(session, {
          type: 'world:state',
          world: compactWorld,
          remainingSeconds: room.remainingSeconds,
          tickEvents: { ate: false, golden: false, crashed: false },
        });
      }
    }
  }
  broadcastRoomState(room);
  broadcastNearbyRooms();
}

function scheduleServerTick(room: RoomInstance) {
  if (room.status !== 'PLAYING' || !room.world) return;

  const world = room.world;
  const totalApples = world.snakes.reduce((acc, s) => acc + s.applesEaten, 0);
  const tickMs = Math.max(82, getTickIntervalMs(room.config.speed, totalApples));

  room.tickTimer = setTimeout(() => {
    if (room.status !== 'PLAYING' || !room.world) return;

    for (const snake of world.snakes) {
      if (snake.isBot && snake.alive) {
        const botDir = pickBotDirection(world, snake, room.config.walls);
        if (botDir) {
          queueSnakeTurn(snake, botDir);
        }
      }
    }

    const megaSettings: GameSettings = {
      mode: 'MEGA',
      speed: room.config.speed,
      walls: room.config.walls,
      map: room.config.map,
      matchTarget: 1,
      theme: 'NOKIA_CLASSIC',
      fruit: room.config.fruit || 'APPLE',
      megaSize: room.config.arenaSize,
      megaDuration: room.config.durationSec,
      powerUpsEnabled: room.config.powerUpsEnabled ?? true,
      p2Skin: 'AZURE',
    };

    const events = stepWorld(world, megaSettings);
    stepVisualEffects(world);

    const now = Date.now();
    room.remainingSeconds = Math.max(0, Math.ceil((room.matchEndTimestamp - now) / 1000));

    const ate = events.ateAppleBy.length > 0;
    const golden = events.ateGoldenBy.length > 0;
    const powerUp = events.powerUpPickedBy.length > 0;

    if (events.roundEnded || room.remainingSeconds <= 0) {
      const endReason =
        room.remainingSeconds <= 0
          ? 'Time Expired · Final Standings Locked'
          : world.roundOutcome.reason;
      finishMatch(room, endReason);
      return;
    }

    const compactWorld = serializeWorldForClient(world, false);
    for (const session of sessions.values()) {
      if (session.roomCode === room.code) {
        sendToSession(session, {
          type: 'world:state',
          world: compactWorld,
          remainingSeconds: room.remainingSeconds,
          tickEvents: {
            ate,
            golden,
            crashed: events.crashed,
            powerUp,
            shieldSaved: events.shieldSaved,
            warped: events.warped,
          },
        });
      }
    }

    scheduleServerTick(room);
  }, tickMs);
}

function startCountdown(room: RoomInstance) {
  clearRoomTimers(room);
  room.status = 'COUNTDOWN';
  room.countdownValue = 3;
  room.remainingSeconds = room.config.durationSec;
  room.standings = [];
  room.world = createMegaWorld(room.participants, room.config);

  const initialWorld = serializeWorldForClient(room.world, true);
  for (const session of sessions.values()) {
    if (session.roomCode === room.code) {
      sendToSession(session, {
        type: 'world:state',
        world: initialWorld,
        remainingSeconds: room.remainingSeconds,
        tickEvents: { ate: false, golden: false, crashed: false },
      });
    }
  }
  broadcastRoomState(room);
  broadcastNearbyRooms();

  const advance = () => {
    if (room.status !== 'COUNTDOWN') return;
    if (room.countdownValue > 1) {
      room.countdownValue -= 1;
      broadcastRoomState(room);
      room.countdownTimer = setTimeout(advance, 650);
    } else {
      room.countdownValue = 0;
      room.status = 'PLAYING';
      room.matchEndTimestamp = Date.now() + room.config.durationSec * 1000;
      broadcastRoomState(room);
      scheduleServerTick(room);
    }
  };

  room.countdownTimer = setTimeout(advance, 650);
}

function removePlayerFromRoom(session: ClientSession) {
  if (!session.roomCode) return;
  const room = rooms.get(session.roomCode);
  session.roomCode = null;
  if (!room) return;

  room.participants = room.participants.filter((p) => p.playerId !== session.playerId);
  if (room.participants.length === 0) {
    clearRoomTimers(room);
    rooms.delete(room.code);
    broadcastNearbyRooms();
    return;
  }

  if (room.hostId === session.playerId) {
    room.hostId = room.participants[0].playerId;
    room.participants[0].isHost = true;
  }

  if (room.world && (room.status === 'PLAYING' || room.status === 'COUNTDOWN')) {
    const snake = room.world.snakes.find((s) => s.playerId === session.playerId);
    if (snake && snake.alive) {
      snake.alive = false;
      snake.deathReason = 'Disconnected';
      snake.eliminatedAtTick = room.world.tick;
    }
  }

  broadcastRoomState(room);
  broadcastNearbyRooms();
}

function handleClientMessage(
  session: ClientSession,
  msg: Record<string, unknown>
): { error?: string; room?: RoomLobbyState } {
  const type = String(msg.type || '');
  const playerId = session.playerId;

  if (type === 'list_rooms') {
    sendToSession(session, { type: 'nearby:rooms', rooms: getNearbyRooms() });
    return {};
  }

  if (type === 'create_room') {
    removePlayerFromRoom(session);
    const code = generateRoomCode();
    const name = String(msg.name || 'Host').trim().slice(0, 14) || 'Host';
    const skin = (msg.skin as SnakeSkinId) || 'LIME';
    const customization = msg.customization as SnakeCustomization | undefined;
    const bluetoothLabel = msg.bluetoothLabel
      ? String(msg.bluetoothLabel).slice(0, 28)
      : undefined;
    const incomingCfg = (msg.config || {}) as Partial<RoomConfig>;

    const config: RoomConfig = {
      arenaSize: incomingCfg.arenaSize || 'MASSIVE',
      speed: incomingCfg.speed || 'ARCADE',
      walls: incomingCfg.walls || 'SOLID',
      map: incomingCfg.map || 'PILLARS',
      durationSec: incomingCfg.durationSec || 120,
      botCount:
        typeof incomingCfg.botCount === 'number'
          ? Math.max(0, Math.min(7, incomingCfg.botCount))
          : 3,
      powerUpsEnabled:
        typeof incomingCfg.powerUpsEnabled === 'boolean' ? incomingCfg.powerUpsEnabled : true,
      fruit: incomingCfg.fruit || 'APPLE',
    };

    const room: RoomInstance = {
      code,
      hostId: playerId,
      status: 'LOBBY',
      countdownValue: 3,
      remainingSeconds: config.durationSec,
      matchEndTimestamp: 0,
      config,
      participants: [
        {
          playerId,
          name,
          skin,
          customization,
          ready: true,
          isHost: true,
          bluetoothLabel,
        },
      ],
      world: null,
      standings: [],
      countdownTimer: null,
      tickTimer: null,
    };

    rooms.set(code, room);
    session.roomCode = code;
    broadcastRoomState(room);
    broadcastNearbyRooms();
    return { room: toLobbyState(room) };
  }

  if (type === 'join_room') {
    const code = String(msg.code || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '');
    const room = rooms.get(code);
    if (!room) {
      const error = `Room "${code}" not found.`;
      sendToSession(session, { type: 'error', message: error });
      return { error };
    }

    const existing = room.participants.find((p) => p.playerId === playerId);
    if (existing) {
      session.roomCode = code;
      sendToSession(session, { type: 'room:state', room: toLobbyState(room) });
      if (room.world) {
        sendToSession(session, {
          type: 'world:state',
          world: serializeWorldForClient(room.world, true),
          remainingSeconds: room.remainingSeconds,
          tickEvents: { ate: false, golden: false, crashed: false },
        });
      }
      return { room: toLobbyState(room) };
    }

    if (room.status !== 'LOBBY') {
      const error = `Room ${code} is already in a match.`;
      sendToSession(session, { type: 'error', message: error });
      return { error };
    }
    if (room.participants.length >= 8) {
      const error = `Room ${code} is full (8/8 players).`;
      sendToSession(session, { type: 'error', message: error });
      return { error };
    }

    removePlayerFromRoom(session);
    const name = String(msg.name || `Viper ${room.participants.length + 1}`)
      .trim()
      .slice(0, 14) || `Viper ${room.participants.length + 1}`;
    const skin = (msg.skin as SnakeSkinId) || 'AZURE';
    const customization = msg.customization as SnakeCustomization | undefined;
    const bluetoothLabel = msg.bluetoothLabel
      ? String(msg.bluetoothLabel).slice(0, 28)
      : undefined;

    room.participants.push({
      playerId,
      name,
      skin,
      customization,
      ready: true,
      isHost: false,
      bluetoothLabel,
    });
    session.roomCode = code;
    broadcastRoomState(room);
    broadcastNearbyRooms();
    return { room: toLobbyState(room) };
  }

  if (type === 'leave_room') {
    removePlayerFromRoom(session);
    sendToSession(session, { type: 'nearby:rooms', rooms: getNearbyRooms() });
    return {};
  }

  if (!session.roomCode) return {};
  const room = rooms.get(session.roomCode);
  if (!room) return {};

  if (type === 'update_profile') {
    const participant = room.participants.find((p) => p.playerId === playerId);
    if (!participant) return {};
    if (typeof msg.name === 'string' && msg.name.trim()) {
      participant.name = msg.name.trim().slice(0, 14);
    }
    if (typeof msg.skin === 'string') {
      participant.skin = msg.skin as SnakeSkinId;
    }
    if (msg.customization && typeof msg.customization === 'object') {
      participant.customization = msg.customization as SnakeCustomization;
    }
    participant.bluetoothLabel = msg.bluetoothLabel
      ? String(msg.bluetoothLabel).slice(0, 28)
      : undefined;
    broadcastRoomState(room);
    return { room: toLobbyState(room) };
  }

  if (type === 'toggle_ready') {
    const participant = room.participants.find((p) => p.playerId === playerId);
    if (participant && room.status === 'LOBBY') {
      participant.ready = !participant.ready;
      broadcastRoomState(room);
    }
    return { room: toLobbyState(room) };
  }

  if (type === 'update_config') {
    if (room.hostId !== playerId || room.status !== 'LOBBY') return { room: toLobbyState(room) };
    const patch = (msg.config || {}) as Partial<RoomConfig>;
    room.config = {
      ...room.config,
      ...patch,
      botCount:
        typeof patch.botCount === 'number'
          ? Math.max(0, Math.min(7, patch.botCount))
          : room.config.botCount,
    };
    room.remainingSeconds = room.config.durationSec;
    broadcastRoomState(room);
    broadcastNearbyRooms();
    return { room: toLobbyState(room) };
  }

  if (type === 'start_match') {
    if (room.hostId !== playerId) return {};
    const totalSnakes = room.participants.length + room.config.botCount;
    if (totalSnakes < 2) {
      const error =
        'Add at least 1 rival player or bot so 1st / 2nd / 3rd rankings can compete.';
      sendToSession(session, { type: 'error', message: error });
      return { error };
    }
    startCountdown(room);
    return { room: toLobbyState(room) };
  }

  if (type === 'return_to_lobby') {
    if (room.hostId !== playerId) return {};
    clearRoomTimers(room);
    room.status = 'LOBBY';
    room.world = null;
    room.standings = [];
    room.remainingSeconds = room.config.durationSec;
    broadcastRoomState(room);
    broadcastNearbyRooms();
    return { room: toLobbyState(room) };
  }

  if (type === 'turn') {
    if (room.status !== 'PLAYING' || !room.world) return {};
    const dir = msg.dir as Direction;
    if (dir !== 'UP' && dir !== 'DOWN' && dir !== 'LEFT' && dir !== 'RIGHT') return {};
    const snake = room.world.snakes.find((s) => s.playerId === playerId);
    if (snake) {
      queueSnakeTurn(snake, dir);
    }
    return {};
  }

  return {};
}

function getOrCreateSession(playerId?: string): ClientSession {
  const id = playerId && playerId.startsWith('p-') ? playerId : generatePlayerId();
  let session = sessions.get(id);
  if (!session) {
    session = {
      playerId: id,
      ws: null,
      sseRes: null,
      roomCode: null,
      cleanupTimer: null,
    };
    sessions.set(id, session);
  }
  if (session.cleanupTimer) {
    clearTimeout(session.cleanupTimer);
    session.cleanupTimer = null;
  }
  return session;
}

function scheduleSessionCleanup(session: ClientSession) {
  if (session.cleanupTimer) clearTimeout(session.cleanupTimer);
  const currentRoom = session.roomCode ? rooms.get(session.roomCode) : undefined;
  const graceMs = currentRoom?.status === 'LOBBY' ? 120000 : 25000;
  session.cleanupTimer = setTimeout(() => {
    if (!session.ws && !session.sseRes) {
      removePlayerFromRoom(session);
      sessions.delete(session.playerId);
    }
  }, graceMs);
}

async function bootstrap() {
  const app = express();
  app.use(express.json());

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, activeRooms: rooms.size });
  });

  app.get('/api/mp/rooms', (_req, res) => {
    res.json({ rooms: getNearbyRooms() });
  });

  app.get('/api/mp/room/:code', (req, res) => {
    const code = String(req.params.code || '')
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9]/g, '');
    const room = rooms.get(code);
    if (!room) {
      res.status(404).json({ ok: false, error: `Room "${code}" not found.` });
      return;
    }
    res.json({
      ok: true,
      room: toLobbyState(room),
      world: room.world ? serializeWorldForClient(room.world, true) : null,
      remainingSeconds: room.remainingSeconds,
    });
  });

  app.get('/api/mp/stream', (req, res) => {
    const requestedId =
      typeof req.query.playerId === 'string' ? req.query.playerId : undefined;
    const session = getOrCreateSession(requestedId);

    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache, no-transform');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    session.sseRes = res;

    sendToSession(session, { type: 'welcome', playerId: session.playerId });
    sendToSession(session, { type: 'nearby:rooms', rooms: getNearbyRooms() });

    if (session.roomCode) {
      const room = rooms.get(session.roomCode);
      if (room) {
        sendToSession(session, { type: 'room:state', room: toLobbyState(room) });
        if (room.world) {
          sendToSession(session, {
            type: 'world:state',
            world: serializeWorldForClient(room.world, true),
            remainingSeconds: room.remainingSeconds,
            tickEvents: { ate: false, golden: false, crashed: false },
          });
        }
      }
    }

    const heartbeat = setInterval(() => {
      if (!res.writableEnded) {
        res.write(': ping\n\n');
      }
    }, 15000);

    req.on('close', () => {
      clearInterval(heartbeat);
      if (session.sseRes === res) {
        session.sseRes = null;
        scheduleSessionCleanup(session);
      }
    });
  });

  app.post('/api/mp/action', (req, res) => {
    const body = (req.body || {}) as Record<string, unknown>;
    const requestedId = typeof body.playerId === 'string' ? body.playerId : undefined;
    const session = getOrCreateSession(requestedId);
    const result = handleClientMessage(session, body);
    if (result.error) {
      res.status(400).json({ ok: false, playerId: session.playerId, error: result.error });
      return;
    }
    res.json({ ok: true, playerId: session.playerId, room: result.room });
  });

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });
  const VITE_HMR_PATH = '/__vite_hmr';

  server.on('upgrade', (request, socket, head) => {
    try {
      const url = new URL(request.url || '/', 'http://localhost');
      if (url.pathname === '/ws') {
        wss.handleUpgrade(request, socket, head, (ws) => {
          wss.emit('connection', ws, request);
        });
        return;
      }
      if (!IS_PROD && url.pathname === VITE_HMR_PATH) {
        // Handled by Vite's own WebSocketServer listener attached to `server`
        return;
      }
    } catch {
      // Invalid upgrade URL; close socket below
    }
    socket.destroy();
  });

  wss.on('connection', (ws, request) => {
    let requestedId: string | undefined;
    try {
      const url = new URL(request.url || '/', 'http://localhost');
      const pid = url.searchParams.get('playerId');
      if (pid) requestedId = pid;
    } catch {
      // Ignore malformed query string
    }

    const session = getOrCreateSession(requestedId);
    const previousWs = session.ws;
    session.ws = ws;
    if (previousWs && previousWs !== ws && previousWs.readyState === WebSocket.OPEN) {
      try {
        previousWs.close();
      } catch {
        // Ignore old socket close errors
      }
    }

    sendToSession(session, { type: 'welcome', playerId: session.playerId });
    sendToSession(session, { type: 'nearby:rooms', rooms: getNearbyRooms() });

    if (session.roomCode) {
      const room = rooms.get(session.roomCode);
      if (room) {
        sendToSession(session, { type: 'room:state', room: toLobbyState(room) });
        if (room.world) {
          sendToSession(session, {
            type: 'world:state',
            world: serializeWorldForClient(room.world, true),
            remainingSeconds: room.remainingSeconds,
            tickEvents: { ate: false, golden: false, crashed: false },
          });
        }
      } else {
        session.roomCode = null;
      }
    }

    const heartbeat = setInterval(() => {
      if (ws.readyState === WebSocket.OPEN) {
        try {
          ws.ping();
        } catch {
          // Ignore ping errors
        }
      }
    }, 20000);

    ws.on('message', (raw) => {
      let msg: Record<string, unknown>;
      try {
        msg = JSON.parse(raw.toString()) as Record<string, unknown>;
      } catch {
        return;
      }
      handleClientMessage(session, msg);
    });

    ws.on('close', () => {
      clearInterval(heartbeat);
      if (session.ws === ws) {
        session.ws = null;
        scheduleSessionCleanup(session);
      }
    });
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const disableHmr = process.env.DISABLE_HMR === 'true';
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: disableHmr ? false : { server, path: VITE_HMR_PATH },
        ws: { server, path: VITE_HMR_PATH },
        watch: disableHmr ? null : {},
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Viper Grid server running at http://0.0.0.0:${PORT}`);
  });
}

bootstrap().catch((err) => {
  console.error('Failed to start Viper Grid server:', err);
  process.exit(1);
});
