import {
  Direction,
  EngineWorld,
  NearbyRoomSummary,
  RoomConfig,
  RoomLobbyState,
  SnakeSkinId,
} from '../types/game';

export type ServerMessage =
  | { type: 'welcome'; playerId: string }
  | { type: 'nearby:rooms'; rooms: NearbyRoomSummary[] }
  | { type: 'room:state'; room: RoomLobbyState }
  | { type: 'world:state'; world: EngineWorld; remainingSeconds: number; tickEvents: { ate: boolean; golden: boolean; crashed: boolean } }
  | { type: 'error'; message: string };

export interface MultiplayerCallbacks {
  onWelcome?: (playerId: string) => void;
  onNearbyRooms?: (rooms: NearbyRoomSummary[]) => void;
  onRoomState?: (room: RoomLobbyState) => void;
  onWorldState?: (
    world: EngineWorld,
    remainingSeconds: number,
    tickEvents: { ate: boolean; golden: boolean; crashed: boolean }
  ) => void;
  onError?: (message: string) => void;
  onConnectionChange?: (connected: boolean) => void;
}

class MultiplayerClient {
  private ws: WebSocket | null = null;
  private callbacks: MultiplayerCallbacks = {};
  private reconnectTimer: number | null = null;
  private shouldStayConnected = false;
  private pendingMessages: string[] = [];

  public setCallbacks(cb: MultiplayerCallbacks) {
    this.callbacks = cb;
  }

  public isConnected(): boolean {
    return this.ws?.readyState === WebSocket.OPEN;
  }

  public connect(): Promise<void> {
    this.shouldStayConnected = true;
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      return Promise.resolve();
    }
    if (this.ws && this.ws.readyState === WebSocket.CONNECTING) {
      return new Promise((resolve) => {
        const check = window.setInterval(() => {
          if (this.ws?.readyState === WebSocket.OPEN) {
            window.clearInterval(check);
            resolve();
          }
        }, 50);
        window.setTimeout(() => {
          window.clearInterval(check);
          resolve();
        }, 3000);
      });
    }

    return new Promise((resolve, reject) => {
      const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
      const url = `${protocol}//${window.location.host}/ws`;
      const socket = new WebSocket(url);
      this.ws = socket;

      let settled = false;

      socket.onopen = () => {
        this.callbacks.onConnectionChange?.(true);
        while (this.pendingMessages.length > 0) {
          const msg = this.pendingMessages.shift();
          if (msg) socket.send(msg);
        }
        if (!settled) {
          settled = true;
          resolve();
        }
      };

      socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data) as ServerMessage;
          if (data.type === 'welcome') {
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
        } catch {
          // Ignore malformed frame
        }
      };

      socket.onclose = () => {
        this.callbacks.onConnectionChange?.(false);
        this.ws = null;
        if (!settled) {
          settled = true;
          reject(new Error('Failed to connect to multiplayer server'));
        }
        if (this.shouldStayConnected) {
          if (this.reconnectTimer !== null) window.clearTimeout(this.reconnectTimer);
          this.reconnectTimer = window.setTimeout(() => {
            this.connect().catch(() => {});
          }, 1500);
        }
      };

      socket.onerror = () => {
        if (!settled) {
          settled = true;
          reject(new Error('WebSocket connection error'));
        }
      };
    });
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
    this.pendingMessages = [];
  }

  private send(payload: object) {
    const json = JSON.stringify(payload);
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(json);
    } else {
      this.pendingMessages.push(json);
      this.connect().catch(() => {});
    }
  }

  public requestNearbyRooms() {
    this.send({ type: 'list_rooms' });
  }

  public createRoom(params: {
    name: string;
    skin: SnakeSkinId;
    bluetoothLabel?: string;
    config: RoomConfig;
  }) {
    this.send({ type: 'create_room', ...params });
  }

  public joinRoom(params: {
    code: string;
    name: string;
    skin: SnakeSkinId;
    bluetoothLabel?: string;
  }) {
    this.send({ type: 'join_room', ...params });
  }

  public leaveRoom() {
    this.send({ type: 'leave_room' });
  }

  public updateProfile(params: {
    name: string;
    skin: SnakeSkinId;
    bluetoothLabel?: string;
  }) {
    this.send({ type: 'update_profile', ...params });
  }

  public toggleReady() {
    this.send({ type: 'toggle_ready' });
  }

  public updateConfig(config: Partial<RoomConfig>) {
    this.send({ type: 'update_config', config });
  }

  public startMatch() {
    this.send({ type: 'start_match' });
  }

  public returnToLobby() {
    this.send({ type: 'return_to_lobby' });
  }

  public sendTurn(dir: Direction) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify({ type: 'turn', dir }));
    }
  }
}

export const multiplayerClient = new MultiplayerClient();
