import { BluetoothDeviceInfo, Direction } from '../types/game';

interface BluetoothCharacteristicLike {
  readValue?: () => Promise<DataView>;
  startNotifications?: () => Promise<BluetoothCharacteristicLike>;
  addEventListener?: (type: string, listener: (ev: Event) => void) => void;
  value?: DataView;
}

interface BluetoothServiceLike {
  getCharacteristic: (char: string) => Promise<BluetoothCharacteristicLike>;
}

interface BluetoothRemoteServer {
  connected: boolean;
  getPrimaryService: (service: string) => Promise<BluetoothServiceLike>;
}

interface BluetoothRemoteDevice {
  id: string;
  name?: string;
  gatt?: {
    connected: boolean;
    connect: () => Promise<BluetoothRemoteServer>;
    disconnect: () => void;
  };
  addEventListener: (type: string, listener: () => void) => void;
}

interface NavigatorWithBluetooth extends Navigator {
  bluetooth?: {
    requestDevice: (options: {
      acceptAllDevices?: boolean;
      optionalServices?: string[];
    }) => Promise<BluetoothRemoteDevice>;
    getAvailability?: () => Promise<boolean>;
  };
}

const NORDIC_UART_SERVICE = '6e400001-b5a3-f393-e0a9-e50e24dcca9e';
const NORDIC_UART_TX_CHAR = '6e400003-b5a3-f393-e0a9-e50e24dcca9e';

let activeBleDevice: BluetoothRemoteDevice | null = null;

export function isEmbeddedIframe(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self !== window.top;
  } catch {
    return true;
  }
}

export function isWebBluetoothSupported(): boolean {
  if (typeof navigator === 'undefined') return false;
  const nav = navigator as NavigatorWithBluetooth;
  return Boolean(nav.bluetooth && typeof nav.bluetooth.requestDevice === 'function');
}

export async function checkBluetoothAvailability(): Promise<boolean> {
  if (!isWebBluetoothSupported()) return false;
  const nav = navigator as NavigatorWithBluetooth;
  if (typeof nav.bluetooth?.getAvailability === 'function') {
    try {
      return await nav.bluetooth.getAvailability();
    } catch {
      return true;
    }
  }
  return true;
}

function parseBleDirectionPacket(view: DataView): Direction | null {
  try {
    const bytes = new Uint8Array(view.buffer, view.byteOffset, view.byteLength);
    if (bytes.length === 0) return null;
    const text = new TextDecoder().decode(bytes).trim().toUpperCase();
    if (text === 'U' || text === 'UP' || bytes[0] === 1) return 'UP';
    if (text === 'D' || text === 'DOWN' || bytes[0] === 2) return 'DOWN';
    if (text === 'L' || text === 'LEFT' || bytes[0] === 3) return 'LEFT';
    if (text === 'R' || text === 'RIGHT' || bytes[0] === 4) return 'RIGHT';
  } catch {
    // Ignore malformed BLE packet
  }
  return null;
}

export async function pairBluetoothDevice(
  onDisconnect?: () => void,
  onBleDirection?: (dir: Direction) => void
): Promise<BluetoothDeviceInfo> {
  const connectedPads = getConnectedBluetoothGamepads();
  const nav = navigator as NavigatorWithBluetooth;

  if (!nav.bluetooth) {
    if (connectedPads.length > 0) {
      return connectedPads[0];
    }
    throw new Error(
      'Web Bluetooth BLE scan requires Chrome/Edge over HTTPS outside embedded frames. For Bluetooth controllers, pair in device Settings & press any button; for phone-to-phone play, use the Nearby Radar, Room Code, or QR Code.'
    );
  }

  let device: BluetoothRemoteDevice;
  try {
    device = await nav.bluetooth.requestDevice({
      acceptAllDevices: true,
      optionalServices: [
        'battery_service',
        'device_information',
        'human_interface_device',
        NORDIC_UART_SERVICE,
      ],
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    const lower = msg.toLowerCase();
    if (lower.includes('cancel')) {
      throw new Error('Bluetooth scan cancelled.');
    }
    if (lower.includes('permissions policy') || lower.includes('disallowed')) {
      if (connectedPads.length > 0) {
        return connectedPads[0];
      }
      throw new Error(
        'Bluetooth scan is blocked inside this embedded preview frame. Open the app URL directly in Chrome for Web Bluetooth, or pair a Bluetooth controller in device Settings / share the QR or Room Code with friends.'
      );
    }
    throw new Error(msg || 'Unable to access Bluetooth adapter.');
  }

  if (activeBleDevice?.gatt?.connected && activeBleDevice.id !== device.id) {
    try {
      activeBleDevice.gatt.disconnect();
    } catch {
      // Ignore cleanup error
    }
  }
  activeBleDevice = device;

  let batteryLevel: number | undefined;
  let connected = false;

  if (device.gatt) {
    try {
      const server = await device.gatt.connect();
      connected = Boolean(server.connected);
      try {
        const batteryService = await server.getPrimaryService('battery_service');
        const levelChar = await batteryService.getCharacteristic('battery_level');
        const value = await levelChar.readValue?.();
        if (value) batteryLevel = value.getUint8(0);
      } catch {
        // Optional battery service not exposed by device
      }

      if (onBleDirection) {
        try {
          const uartService = await server.getPrimaryService(NORDIC_UART_SERVICE);
          const txChar = await uartService.getCharacteristic(NORDIC_UART_TX_CHAR);
          if (txChar.startNotifications && txChar.addEventListener) {
            await txChar.startNotifications();
            txChar.addEventListener('characteristicvaluechanged', (ev: Event) => {
              const target = ev.target as { value?: DataView } | null;
              if (target?.value) {
                const dir = parseBleDirectionPacket(target.value);
                if (dir) onBleDirection(dir);
              }
            });
          }
        } catch {
          // Device does not expose Nordic UART controller service
        }
      }
    } catch {
      // Keep device selected even if GATT refuses direct web read
      connected = true;
    }
  } else {
    connected = true;
  }

  device.addEventListener('gattserverdisconnected', () => {
    if (activeBleDevice?.id === device.id) {
      activeBleDevice = null;
    }
    onDisconnect?.();
  });

  return {
    id: device.id,
    name: device.name?.trim() || 'Bluetooth Device',
    kind: 'BLE',
    connected,
    batteryLevel,
  };
}

export function disconnectBluetoothDevice(): void {
  if (activeBleDevice?.gatt?.connected) {
    try {
      activeBleDevice.gatt.disconnect();
    } catch {
      // Ignore disconnect error
    }
  }
  activeBleDevice = null;
}

export function getConnectedBluetoothGamepads(): BluetoothDeviceInfo[] {
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
    return [];
  }
  const result: BluetoothDeviceInfo[] = [];
  try {
    const pads = navigator.getGamepads();
    for (const pad of pads) {
      if (pad && pad.connected) {
        result.push({
          id: `pad-${pad.index}`,
          name: pad.id.split('(')[0].trim() || `Bluetooth Controller #${pad.index + 1}`,
          kind: 'GAMEPAD',
          connected: true,
        });
      }
    }
  } catch {
    // Ignore Gamepad API restrictions
  }
  return result;
}

export function getConnectedBluetoothGamepad(): BluetoothDeviceInfo | null {
  return getConnectedBluetoothGamepads()[0] ?? null;
}

function readSingleGamepadDirection(pad: Gamepad): Direction | null {
  // Standard D-Pad buttons: 12=Up, 13=Down, 14=Left, 15=Right
  if (pad.buttons[12]?.pressed) return 'UP';
  if (pad.buttons[13]?.pressed) return 'DOWN';
  if (pad.buttons[14]?.pressed) return 'LEFT';
  if (pad.buttons[15]?.pressed) return 'RIGHT';

  // Left stick axes
  const ax = pad.axes[0] ?? 0;
  const ay = pad.axes[1] ?? 0;
  if (Math.abs(ax) > 0.55 || Math.abs(ay) > 0.55) {
    if (Math.abs(ax) >= Math.abs(ay)) {
      return ax > 0 ? 'RIGHT' : 'LEFT';
    }
    return ay > 0 ? 'DOWN' : 'UP';
  }
  return null;
}

export function pollGamepadDirections(): { p1: Direction | null; p2: Direction | null } {
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
    return { p1: null, p2: null };
  }
  let p1: Direction | null = null;
  let p2: Direction | null = null;
  try {
    const activePads = Array.from(navigator.getGamepads()).filter(
      (pad): pad is Gamepad => Boolean(pad && pad.connected)
    );
    if (activePads[0]) {
      p1 = readSingleGamepadDirection(activePads[0]);
    }
    if (activePads[1]) {
      p2 = readSingleGamepadDirection(activePads[1]);
    }
  } catch {
    // Ignore Gamepad polling errors
  }
  return { p1, p2 };
}

export function pollGamepadDirection(): Direction | null {
  const { p1, p2 } = pollGamepadDirections();
  return p1 ?? p2;
}
