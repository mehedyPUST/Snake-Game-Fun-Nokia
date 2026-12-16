import { BluetoothDeviceInfo, Direction } from '../types/game';

interface NavigatorWithBluetooth extends Navigator {
  bluetooth?: {
    requestDevice: (options: {
      acceptAllDevices?: boolean;
      optionalServices?: string[];
    }) => Promise<BluetoothRemoteDevice>;
    getAvailability?: () => Promise<boolean>;
  };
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

interface BluetoothRemoteServer {
  connected: boolean;
  getPrimaryService: (service: string) => Promise<{
    getCharacteristic: (char: string) => Promise<{
      readValue: () => Promise<DataView>;
    }>;
  }>;
}

let activeBleDevice: BluetoothRemoteDevice | null = null;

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

export async function pairBluetoothDevice(
  onDisconnect?: () => void
): Promise<BluetoothDeviceInfo> {
  const nav = navigator as NavigatorWithBluetooth;
  if (!nav.bluetooth) {
    throw new Error(
      'Web Bluetooth is unavailable in this browser or embedded preview. Open in Chrome/Edge over HTTPS to pair BLE controllers, or use the Nearby Room Code to sync players.'
    );
  }

  let device: BluetoothRemoteDevice;
  try {
    device = await nav.bluetooth.requestDevice({
      acceptAllDevices: true,
      optionalServices: ['battery_service', 'device_information'],
    });
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    if (msg.toLowerCase().includes('cancel')) {
      throw new Error('Bluetooth scan cancelled.');
    }
    if (msg.toLowerCase().includes('permissions policy') || msg.toLowerCase().includes('disallowed')) {
      throw new Error(
        'Bluetooth permission is restricted inside this embedded frame. Use the Room Code or Nearby Radar to link devices, or open the app URL directly in Chrome.'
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
        const value = await levelChar.readValue();
        batteryLevel = value.getUint8(0);
      } catch {
        // Optional battery service not exposed by device
      }
    } catch {
      // Device selected even if GATT connection stays idle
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

export function getConnectedBluetoothGamepad(): BluetoothDeviceInfo | null {
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
    return null;
  }
  const pads = navigator.getGamepads();
  for (const pad of pads) {
    if (pad && pad.connected) {
      return {
        id: `pad-${pad.index}`,
        name: pad.id.split('(')[0].trim() || `Wireless Controller #${pad.index + 1}`,
        kind: 'GAMEPAD',
        connected: true,
      };
    }
  }
  return null;
}

export function pollGamepadDirection(): Direction | null {
  if (typeof navigator === 'undefined' || typeof navigator.getGamepads !== 'function') {
    return null;
  }
  const pads = navigator.getGamepads();
  for (const pad of pads) {
    if (!pad || !pad.connected) continue;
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
  }
  return null;
}
