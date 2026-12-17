import {
  Direction,
  EngineWorld,
  NearbyRoomSummary,
  RoomConfig,
  RoomLobbyState,
  SnakeCustomization,
  SnakeSkinId,
} from '../types/game';

export interface WorldTickEvents {
  ate: boolean;
  golden: boolean;
  crashed: boolean;
  powerUp?: boolean;
  shieldSaved?: boolean;
  warped?: boolean;
}

export type ServerMessage =
  | { type: 'welcome'; playerId: string }
  | { type: 'nearby:rooms'; rooms: NearbyRoomSummary[] }
  | { type: 'room:state'; room: RoomLobbyState }
  | {
      type: 'world:state';
      world: EngineWorld;
      remainingSeconds: number;
      tickEvents: WorldTickEvents;
    }
  | { type: 'error'; message: string };

export type ConnectionPhase = 'idle' | 'connecting' | 'connected' | 'error';

export interface MultiplayerCallbacks {
  onWelcome?: (playerId: string) => void;
  onNearbyRooms?: (rooms: NearbyRoomSummary[]) => void;
  onRoomState?: (room: RoomLobbyState) => void;
  onWorldState?: (
    world: EngineWorld,
    remainingSeconds: number,
    tickEvents: WorldTickEvents
  ) => void;
  onError?: (message: string) => void;
  onConnectionChange?: (connected: boolean, phase?: ConnectionPhase) => void;
}

const SESSION_PID_KEY = 'viper_mp_player_id';

function loadSessionPlayerId(): string {
  try {
    if (typeof sessionStorage !== 'undefined') {
      const saved = sessionStorage.getItem(SESSION_PID_KEY);
      if (saved && saved.startsWith('p-')) return saved;
    }
  } catch {
    // Ignore storage access errors
  }
  return '';
}

function saveSessionPlayerId(pid: string): void {
  try {
    if (typeof sessionStorage !== 'undefined' && pid.startsWith('p-')) {
      sessionStorage.setItem(SESSION_PID_KEY, pid);
    }
  } catch {
    // Ignore storage access errors
  }
}

class MultiplayerClient {
  private ws: WebSocket | null = null;
  private sse: EventSource | null = null;
  private transport: 'none' | 'ws' | 'sse' = 'none';
  private playerId: string = loadSessionPlayerId();
  private callbacks: MultiplayerCallbacks = {};
  private connectPromise: Promise<void> | null = null;
  private reconnectTimer: number | null = null;
  private reconnectAttempts = 0;
  private shouldStayConnected = false;
  private networkListenersBound = false;

  private ensureNetworkListeners() {
    if (this.networkListenersBound || typeof window === 'undefined') return;
    this.networkListenersBound = true;
    window.addEventListener('offline', () => {
      if (this.reconnectTimer !== null) {
        window.clearTimeout(this.reconnectTimer);
        this.reconnectTimer = null;
      }
      this.callbacks.onConnectionChange?.(false, 'error');
    });
    const resumeConnection = () => {
      if (
        this.shouldStayConnected &&
        !this.isConnected() &&
        (typeof navigator === 'undefined' || navigator.onLine)
      ) {
        this.reconnectAttempts = 0;
        this.connect().catch(() => {});
      }
    };
    window.addEventListener('online', resumeConnection);
    window.addEventListener('focus', resumeConnection);
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        resumeConnection();
      }
    });
  }

  public setCallbacks(cb: MultiplayerCallbacks) {
    this.callbacks = cb;
    if (this.playerId) {
      this.callbacks.onWelcome?.(this.playerId);
    }
  }

  public isConnected(): boolean {
    if (this.transport === 'ws') {
      return this.ws?.readyState === WebSocket.OPEN;
    }
    if (this.transport === 'sse') {
      return this.sse?.readyState === EventSource.OPEN;
    }
    return false;
  }

  private handleServerMessage(data: ServerMessage) {
    if (data.type === 'welcome') {
      this.playerId = data.playerId;
      saveSessionPlayerId(data.playerId);
      this.callbacks.onWelcome?.(data.playerId);
    } else if (data.type === 'nearby:rooms') {
      this.callbacks.onNearbyRooms?.(data.rooms);
    } else if (data.type === 'room:state') {
      this.callbacks.onRoomState?.(data.room);
    } else if (data.type === 'world:state') {
      this.callbacks.onWorldState?.(data.world, data.remainingSeconds, data.tickEvents);
    } else if (data.type === 'error') {
      this.callbacks.onError?.(data.message);
    }
  }

  public connect(): Promise<void> {
    this.shouldStayConnected = true;
    this.ensureNetworkListeners();
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      this.callbacks.onConnectionChange?.(false, 'error');
      return Promise.reject(new Error('Offline'));
    }
    if (this.isConnected()) {
      return Promise.resolve();
    }
    if (this.connectPromise) {
      return this.connectPromise;
    }

    this.callbacks.onConnectionChange?.(false, 'connecting');
    this.connectPromise = this.tryWebSocket()
      .catch(() => this.trySse())
      .then(() => {
        this.reconnectAttempts = 0;
      })
      .catch((err) => {
        this.callbacks.onConnectionChange?.(false, 'error');
        if (this.shouldStayConnected) {
          this.scheduleReconnect();
        }
        throw err;
      })
      .finally(() => {
        this.connectPromise = null;
      });

    return this.connectPromise;
  }

  public reconnect(): Promise<void> {
    this.reconnectAttempts = 0;
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      try {
        this.ws.close();
      } catch {
        // Ignore
      }
      this.ws = null;
    }
    if (this.sse) {
      this.sse.close();
      this.sse = null;
    }
    this.transport = 'none';
    return this.connect();
  }

  private tryWebSocket(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (typeof WebSocket === 'undefined') {
        reject(new Error('WebSocket unavailable'));
        return;
      }

      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const query = this.playerId ? `?playerId=${encodeURIComponent(this.playerId)}` : '';
      const url = `${protocol}//${window.location.host}/ws${query}`;
      let socket: WebSocket;
      try {
        socket = new WebSocket(url);
      } catch (err) {
        reject(err);
        return;
      }

      let settled = false;
      const timeout = window.setTimeout(() => {
        if (!settled) {
          settled = true;
          try {
            socket.close();
          } catch {
            // ignore
          }
          reject(new Error('WebSocket handshake timeout'));
        }
      }, 4000);

      socket.onopen = () => {
        window.clearTimeout(timeout);
        if (settled) {
          socket.close();
          return;
        }
        settled = true;
        if (this.sse) {
          this.sse.close();
          this.sse = null;
        }
        this.ws = socket;
        this.transport = 'ws';
        this.reconnectAttempts = 0;
        this.callbacks.onConnectionChange?.(true, 'connected');
        resolve();
      };

      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data) as ServerMessage;
          this.handleServerMessage(data);
        } catch {
          // Ignore malformed frame
        }
      };

      socket.onclose = () => {
        window.clearTimeout(timeout);
        if (this.ws === socket) {
          this.ws = null;
          if (this.transport === 'ws') {
            this.transport = 'none';
            this.callbacks.onConnectionChange?.(false, 'error');
          }
          if (this.shouldStayConnected) {
            this.scheduleReconnect();
          }
        }
        if (!settled) {
          settled = true;
          reject(new Error('WebSocket closed before open'));
        }
      };

      socket.onerror = () => {
        window.clearTimeout(timeout);
        if (!settled) {
          settled = true;
          try {
            socket.close();
          } catch {
            // ignore
          }
          reject(new Error('WebSocket error'));
        }
      };
    });
  }

  private trySse(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (typeof EventSource === 'undefined') {
        reject(new Error('EventSource unavailable'));
        return;
      }

      if (this.sse) {
        this.sse.close();
        this.sse = null;
      }

      const query = this.playerId ? `?playerId=${encodeURIComponent(this.playerId)}` : '';
      const source = new EventSource(`/api/mp/stream${query}`);
      let settled = false;

      const timeout = window.setTimeout(() => {
        if (!settled) {
          settled = true;
          source.close();
          reject(new Error('SSE stream timeout'));
        }
      }, 4500);

      source.onopen = () => {
        window.clearTimeout(timeout);
        if (!settled) {
          settled = true;
          this.sse = source;
          this.transport = 'sse';
          this.reconnectAttempts = 0;
          this.callbacks.onConnectionChange?.(true, 'connected');
          resolve();
        }
      };

      source.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data) as ServerMessage;
          this.handleServerMessage(data);
        } catch {
          // Ignore malformed SSE event
        }
      };

      source.onerror = () => {
        window.clearTimeout(timeout);
        if (!settled) {
          settled = true;
          source.close();
          reject(new Error('Unable to connect to multiplayer stream'));
          return;
        }
        if (source.readyState === EventSource.CLOSED) {
          if (this.sse === source) {
            this.sse = null;
            this.transport = 'none';
            this.callbacks.onConnectionChange?.(false, 'error');
          }
          if (this.shouldStayConnected) {
            this.scheduleReconnect();
          }
        }
      };
    });
  }

  private scheduleReconnect() {
    if (typeof navigator !== 'undefined' && !navigator.onLine) {
      return;
    }
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
    }
    const delay = Math.min(5000, 1500 + this.reconnectAttempts * 1000);
    this.reconnectAttempts += 1;
    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      if (
        this.shouldStayConnected &&
        !this.isConnected() &&
        (typeof navigator === 'undefined' || navigator.onLine)
      ) {
        this.connect().catch(() => {});
      }
    }, delay);
  }

  public disconnect() {
    this.shouldStayConnected = false;
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
    if (this.sse) {
      this.sse.close();
      this.sse = null;
    }
    this.transport = 'none';
  }

  private async send(payload: Record<string, unknown>) {
    if (this.transport === 'ws' && this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(JSON.stringify(payload));
        return;
      } catch {
        // Fall through to reconnect/HTTP fallback
      }
    }

    if (!this.isConnected()) {
      try {
        await this.connect();
      } catch {
        // Fall through to HTTP action endpoint even if real-time transport failed
      }
    }

    if (this.transport === 'ws' && this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(JSON.stringify(payload));
        return;
      } catch {
        // Fall through to HTTP fallback
      }
    }

    const res = await fetch('/api/mp/action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        playerId: this.playerId || undefined,
        ...payload,
      }),
    });

    const data = (await res.json()) as {
      ok?: boolean;
      playerId?: string;
      room?: RoomLobbyState;
      error?: string;
    };
    if (data.playerId && data.playerId !== this.playerId) {
      this.playerId = data.playerId;
      saveSessionPlayerId(data.playerId);
      this.callbacks.onWelcome?.(data.playerId);
    }
    if (data.room) {
      this.callbacks.onRoomState?.(data.room);
    }
    if (!res.ok || data.ok === false) {
      const msg = data.error || `Server error (${res.status})`;
      this.callbacks.onError?.(msg);
      throw new Error(msg);
    }
  }

  private async sendReliableAction(payload: Record<string, unknown>) {
    if (!this.isConnected()) {
      // Establish real-time stream in background if not yet open, without blocking HTTP action
      this.connect().catch(() => {});
    }

    const res = await fetch('/api/mp/action', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        playerId: this.playerId || undefined,
        ...payload,
      }),
    });

    const data = (await res.json()) as {
      ok?: boolean;
      playerId?: string;
      room?: RoomLobbyState;
      error?: string;
    };
    if (data.playerId && data.playerId !== this.playerId) {
      this.playerId = data.playerId;
      saveSessionPlayerId(data.playerId);
      this.callbacks.onWelcome?.(data.playerId);
    }
    if (data.room) {
      this.callbacks.onRoomState?.(data.room);
    }
    if (!res.ok || data.ok === false) {
      const msg = data.error || `Server error (${res.status})`;
      this.callbacks.onError?.(msg);
      throw new Error(msg);
    }
  }

  public async syncRoomState(code: string): Promise<void> {
    const clean = code.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
    if (!clean) return;
    try {
      const res = await fetch(`/api/mp/room/${encodeURIComponent(clean)}`);
      if (!res.ok) return;
      const data = (await res.json()) as {
        ok?: boolean;
        room?: RoomLobbyState;
        world?: EngineWorld | null;
        remainingSeconds?: number;
      };
      if (data.room) {
        this.callbacks.onRoomState?.(data.room);
      }
      if (data.world) {
        this.callbacks.onWorldState?.(
          data.world,
          typeof data.remainingSeconds === 'number'
            ? data.remainingSeconds
            : data.room?.remainingSeconds ?? 0,
          { ate: false, golden: false, crashed: false }
        );
      }
    } catch {
      // Ignore transient fallback poll error
    }
  }

  public requestNearbyRooms() {
    if (this.transport === 'ws' && this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(JSON.stringify({ type: 'list_rooms' }));
      } catch {
        // Fall through to HTTP fetch
      }
    }
    fetch('/api/mp/rooms')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { rooms?: NearbyRoomSummary[] } | null) => {
        if (data && Array.isArray(data.rooms)) {
          this.callbacks.onNearbyRooms?.(data.rooms);
        }
      })
      .catch(() => {});
  }

  public createRoom(params: {
    name: string;
    skin: SnakeSkinId;
    customization?: SnakeCustomization;
    bluetoothLabel?: string;
    config: RoomConfig;
  }) {
    return this.sendReliableAction({ type: 'create_room', ...params });
  }

  public joinRoom(params: {
    code: string;
    name: string;
    skin: SnakeSkinId;
    customization?: SnakeCustomization;
    bluetoothLabel?: string;
  }) {
    return this.sendReliableAction({ type: 'join_room', ...params });
  }

  public leaveRoom() {
    this.send({ type: 'leave_room' }).catch(() => {});
  }

  public updateProfile(params: {
    name: string;
    skin: SnakeSkinId;
    customization?: SnakeCustomization;
    bluetoothLabel?: string;
  }) {
    this.sendReliableAction({ type: 'update_profile', ...params }).catch(() => {});
  }

  public toggleReady() {
    return this.sendReliableAction({ type: 'toggle_ready' });
  }

  public updateConfig(config: Partial<RoomConfig>) {
    return this.sendReliableAction({ type: 'update_config', config });
  }

  public startMatch() {
    return this.sendReliableAction({ type: 'start_match' });
  }

  public returnToLobby() {
    return this.sendReliableAction({ type: 'return_to_lobby' });
  }

  public sendTurn(dir: Direction) {
    if (this.transport === 'ws' && this.ws && this.ws.readyState === WebSocket.OPEN) {
      try {
        this.ws.send(JSON.stringify({ type: 'turn', dir }));
        return;
      } catch {
        // Fall through to HTTP fallback
      }
    }
    if (this.playerId) {
      fetch('/api/mp/action', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ playerId: this.playerId, type: 'turn', dir }),
      }).catch(() => {});
    }
  }
}

export const multiplayerClient = new MultiplayerClient();
