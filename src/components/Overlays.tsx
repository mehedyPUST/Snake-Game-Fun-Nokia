import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  Bluetooth,
  Check,
  Copy,
  Crown,
  Gamepad2,
  LogOut,
  Medal,
  Palette,
  Play,
  Plus,
  QrCode,
  Radio,
  RefreshCw,
  RotateCcw,
  Shuffle,
  Sparkles,
  Trophy,
  User,
  Users,
} from 'lucide-react';
import QRCode from 'qrcode';
import { isEmbeddedIframe } from '../utils/bluetooth';
import {
  ArenaMap,
  BluetoothDeviceInfo,
  ControlScheme,
  Direction,
  DisplayTheme,
  DuelStats,
  FruitType,
  GameMode,
  GameSettings,
  GameState,
  HighScoreEntry,
  MatchTarget,
  MegaArenaSize,
  MegaDuration,
  MegaStanding,
  MegaStats,
  NearbyRoomSummary,
  RoomConfig,
  RoomLobbyState,
  RoundOutcome,
  SnakeCustomization,
  SnakeEyeStyle,
  SnakeHeadStyle,
  SnakePatternId,
  SnakeSkinId,
  SnakeTrailId,
  SpeedPreset,
  WallMode,
} from '../types/game';
import { FRUIT_ORDER, SNAKE_SKIN_ORDER } from '../engine/snakeEngine';
import type { ConnectionPhase } from '../utils/multiplayerClient';
import { PWAInstallButton } from './PWAInstallButton';
import { SnakePreviewCanvas } from './SnakePreviewCanvas';
import heroArenaImg from '../assets/images/ultra_viper_arena_1797426749040.jpg';

const HERO_IMAGE_URL = heroArenaImg;

const FOCUS_RING =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-400/80';

const FRUIT_META: Record<FruitType, { label: string }> = {
  APPLE: { label: 'Apple' },
  CHERRY: { label: 'Cherry' },
  STRAWBERRY: { label: 'Berry' },
  BANANA: { label: 'Banana' },
  WATERMELON: { label: 'Melon' },
  GRAPES: { label: 'Grapes' },
  PINEAPPLE: { label: 'Pine' },
  MIXED: { label: 'Mixed' },
};

const FruitBadgeIcon: React.FC<{ fruit: FruitType; className?: string }> = ({
  fruit,
  className = 'w-3.5 h-3.5 shrink-0',
}) => {
  switch (fruit) {
    case 'APPLE':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M12 6c0-2 1.5-3.5 3.5-3.5-.3 2-1.5 3.5-3.5 3.5z" fill="#4ADE80" />
          <path d="M12 6v2" stroke="#92400E" strokeWidth="2" strokeLinecap="round" />
          <path
            d="M12 7.5c-3.8 0-6.5 2.7-6.5 6.3 0 4 2.7 7.2 5.3 7.2.7 0 1-.4 1.2-.4s.5.4 1.2.4c2.6 0 5.3-3.2 5.3-7.2 0-3.6-2.7-6.3-6.5-6.3z"
            fill="#EF4444"
          />
          <circle cx="9.2" cy="11.5" r="1.4" fill="#FCA5A5" opacity="0.7" />
        </svg>
      );
    case 'CHERRY':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            d="M8.5 14c1-4 2.5-7 5.5-9.5M16 14.5c-.2-3.8-.8-7-2-10"
            stroke="#4ADE80"
            strokeWidth="1.8"
            fill="none"
            strokeLinecap="round"
          />
          <circle cx="8" cy="16.5" r="4.2" fill="#E11D48" />
          <circle cx="16.2" cy="17.2" r="4.2" fill="#BE123C" />
          <circle cx="6.8" cy="15" r="1.1" fill="#FDA4AF" />
          <circle cx="15" cy="15.7" r="1.1" fill="#FDA4AF" />
        </svg>
      );
    case 'STRAWBERRY':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M8 6.5l4-2.5 4 2.5-2 1.8h-4z" fill="#4ADE80" />
          <path
            d="M12 20.5c-4 0-6.5-4.8-6.5-9 0-3 2.5-4.8 6.5-4.8s6.5 1.8 6.5 4.8c0 4.2-2.5 9-6.5 9z"
            fill="#FB7185"
          />
          <circle cx="9.5" cy="11" r="0.8" fill="#FEF08A" />
          <circle cx="14.5" cy="11" r="0.8" fill="#FEF08A" />
          <circle cx="12" cy="14" r="0.8" fill="#FEF08A" />
          <circle cx="10" cy="16.5" r="0.8" fill="#FEF08A" />
          <circle cx="14" cy="16.5" r="0.8" fill="#FEF08A" />
        </svg>
      );
    case 'BANANA':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path
            d="M18.5 4.5c1 4.8-1 10.5-6.2 13.5-3.2 1.8-6.5 1.6-8.3.4 2.8-.8 5.8-2.5 8-5.4 2.2-2.9 3.6-6.2 3.8-8.8z"
            fill="#FACC15"
            stroke="#CA8A04"
            strokeWidth="1"
            strokeLinejoin="round"
          />
          <path d="M17.2 4.2l1.6.5" stroke="#78350F" strokeWidth="1.8" strokeLinecap="round" />
        </svg>
      );
    case 'WATERMELON':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M3.5 9.5a8.5 8.5 0 0 0 17 0z" fill="#16A34A" />
          <path d="M5.3 9.5a6.7 6.7 0 0 0 13.4 0z" fill="#F43F5E" />
          <circle cx="9.2" cy="12" r="0.7" fill="#111827" />
          <circle cx="12" cy="13.6" r="0.7" fill="#111827" />
          <circle cx="14.8" cy="12" r="0.7" fill="#111827" />
        </svg>
      );
    case 'GRAPES':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M12 4v3" stroke="#4ADE80" strokeWidth="2" strokeLinecap="round" />
          <circle cx="9" cy="10" r="2.7" fill="#A855F7" />
          <circle cx="15" cy="10" r="2.7" fill="#9333EA" />
          <circle cx="12" cy="12.2" r="2.7" fill="#C084FC" />
          <circle cx="9.5" cy="15" r="2.6" fill="#9333EA" />
          <circle cx="14.5" cy="15" r="2.6" fill="#7E22CE" />
          <circle cx="12" cy="18" r="2.6" fill="#A855F7" />
        </svg>
      );
    case 'PINEAPPLE':
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <path d="M12 3l-2.2 4.5h4.4zM8.5 4.2l1.6 3.8h2zM15.5 4.2L13.9 8h-2z" fill="#22C55E" />
          <rect x="6.5" y="7.5" width="11" height="13" rx="5" fill="#F59E0B" />
          <path
            d="M8 10.5l8 6M16 10.5l-8 6"
            stroke="#B45309"
            strokeWidth="1.2"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'MIXED':
    default:
      return (
        <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
          <circle cx="8" cy="9" r="3.4" fill="#EF4444" />
          <circle cx="16" cy="9.5" r="3.4" fill="#FACC15" />
          <circle cx="12" cy="15.8" r="3.6" fill="#A855F7" />
          <circle cx="16.5" cy="16" r="2.4" fill="#22C55E" />
        </svg>
      );
  }
};

async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below for restricted iframe contexts
  }
  try {
    const area = document.createElement('textarea');
    area.value = text;
    area.setAttribute('readonly', '');
    area.style.position = 'fixed';
    area.style.opacity = '0';
    document.body.appendChild(area);
    area.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(area);
    return ok;
  } catch {
    return false;
  }
}

const RoomQrCode: React.FC<{ url: string; code: string }> = ({ url, code }) => {
  const [dataUrl, setDataUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    QRCode.toDataURL(url, {
      width: 112,
      margin: 1,
      color: { dark: '#0B0E16', light: '#F8FAFC' },
    })
      .then((res) => {
        if (!cancelled) setDataUrl(res);
      })
      .catch(() => {
        if (!cancelled) setDataUrl(null);
      });
    return () => {
      cancelled = true;
    };
  }, [url]);

  if (!dataUrl) {
    return (
      <div className="w-[88px] h-[88px] rounded-lg bg-white/90 flex items-center justify-center shrink-0">
        <QrCode className="w-8 h-8 text-slate-900" />
      </div>
    );
  }

  return (
    <img
      src={dataUrl}
      alt={`QR code to join Mega Royale room ${code}`}
      className="w-[88px] h-[88px] rounded-lg border border-white/20 bg-white shrink-0"
    />
  );
};

const SKIN_SWATCH: Record<SnakeSkinId, { bg: string; label: string }> = {
  LIME: { bg: 'bg-[#7CD113]', label: 'Lime' },
  AZURE: { bg: 'bg-[#3B6EE8]', label: 'Azure' },
  CRIMSON: { bg: 'bg-[#F43F5E]', label: 'Crimson' },
  GOLD: { bg: 'bg-[#EAB308]', label: 'Gold' },
  VIOLET: { bg: 'bg-[#A855F7]', label: 'Violet' },
  CORAL: { bg: 'bg-[#F97316]', label: 'Coral' },
  TEAL: { bg: 'bg-[#14B8A6]', label: 'Teal' },
  BRONZE: { bg: 'bg-[#A8A29E]', label: 'Steel' },
  OBSIDIAN_FLAME: { bg: 'bg-gradient-to-br from-zinc-800 to-orange-500', label: 'Ember' },
  FROST_PEARL: { bg: 'bg-gradient-to-br from-white to-sky-300', label: 'Frost' },
};

const PATTERN_OPTIONS: { id: SnakePatternId; label: string }[] = [
  { id: 'SOLID_GLOSS', label: 'Smooth' },
  { id: 'SPOTTED', label: 'Spotted' },
  { id: 'STRIPED', label: 'Striped' },
  { id: 'DIAMOND', label: 'Diamond' },
  { id: 'NEON_SPINE', label: 'Spine' },
  { id: 'CAMO', label: 'Camo' },
];

const HEAD_OPTIONS: { id: SnakeHeadStyle; label: string }[] = [
  { id: 'CLASSIC', label: 'Classic' },
  { id: 'VIPER_HORNS', label: 'Horns' },
  { id: 'CROWNED', label: 'Crowned' },
  { id: 'MECHA_VISOR', label: 'Visor' },
];

const EYE_OPTIONS: { id: SnakeEyeStyle; label: string }[] = [
  { id: 'FIERCE', label: 'Fierce' },
  { id: 'CUTE', label: 'Bright' },
  { id: 'CYBER', label: 'Cyber' },
  { id: 'SLIT', label: 'Reptile' },
];

const TRAIL_OPTIONS: { id: SnakeTrailId; label: string }[] = [
  { id: 'NONE', label: 'None' },
  { id: 'SPARKLE', label: 'Sparkle' },
  { id: 'EMBER', label: 'Ember' },
  { id: 'FROST', label: 'Frost' },
  { id: 'PLASMA', label: 'Plasma' },
];

type TitleTab = 'PLAY' | 'STUDIO' | 'MULTIPLAYER';

interface OverlaysProps {
  gameState: GameState;
  settings: GameSettings;
  controlScheme: ControlScheme;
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
  megaStats: MegaStats;
  showLeaderboard: boolean;
  qualifiesHighScore: boolean;
  scoreSaved: boolean;
  playerName: string;
  playerCustomization: SnakeCustomization;
  localPlayerId: string;
  bluetoothDevice: BluetoothDeviceInfo | null;
  bluetoothGamepads: BluetoothDeviceInfo[];
  bluetoothStatusMsg: string | null;
  bluetoothScanning: boolean;
  roomState: RoomLobbyState | null;
  nearbyRooms: NearbyRoomSummary[];
  roomError: string | null;
  roomBusy: boolean;
  wsConnected: boolean;
  connectionPhase: ConnectionPhase;
  isOnline: boolean;
  localEliminatedInMega: { rank: number; reason: string } | null;
  megaStandings: MegaStanding[];
  onChangePlayerName: (name: string) => void;
  onChangePlayerCustomization: (patch: Partial<SnakeCustomization>) => void;
  onChangeControlScheme: (scheme: ControlScheme) => void;
  onDpadTurn: (player: 1 | 2, dir: Direction) => boolean | void;
  onPairBluetooth: () => void;
  onDisconnectBluetooth: () => void;
  onRefreshRooms: () => void;
  onReconnectMultiplayer: () => void;
  onCreateMegaRoom: () => void;
  onStartInstantMega: () => void;
  onJoinMegaRoom: (code: string) => void;
  onLeaveMegaRoom: () => void;
  onToggleReady: () => void;
  onUpdateRoomConfig: (patch: Partial<RoomConfig>) => void;
  onStartMegaMatch: () => void;
  onReturnToLobby: () => void;
  onCloseLeaderboard: () => void;
  onChangeSettings: (next: Partial<GameSettings>) => void;
  onStartGame: () => void;
  onNextRound: () => void;
  onResume: () => void;
  onRestart: () => void;
  onMainMenu: () => void;
  onSaveInitials: (initials: string) => void;
}

const ArcadeStickCluster: React.FC<{
  label?: string;
  player?: 1 | 2;
  onDirection: (dir: Direction) => boolean | void;
}> = ({ label, player = 1, onDirection }) => {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const puckRef = useRef<HTMLDivElement | null>(null);
  const activePointerRef = useRef<number | null>(null);
  const lastDirRef = useRef<Direction | null>(null);
  const [activeDir, setActiveDir] = useState<Direction | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const maxRadius = 40;
  const deadzone = 8;

  const isP2 = player === 2;
  const labelColor = isP2 ? 'text-sky-300' : 'text-amber-300';
  const activeSectorColor = isP2
    ? 'text-sky-200 drop-shadow-[0_0_10px_rgba(56,189,248,0.95)] scale-110'
    : 'text-amber-200 drop-shadow-[0_0_10px_rgba(251,191,36,0.95)] scale-110';
  const puckStyle = isP2
    ? 'bg-gradient-to-br from-sky-200 via-sky-400 to-blue-600 border-white/60 shadow-[0_6px_20px_rgba(56,189,248,0.55),inset_0_2px_4px_rgba(255,255,255,0.65)]'
    : 'bg-gradient-to-br from-amber-200 via-amber-400 to-orange-500 border-white/60 shadow-[0_6px_20px_rgba(251,191,36,0.55),inset_0_2px_4px_rgba(255,255,255,0.65)]';
  const ringBorder = activeDir
    ? isP2
      ? 'border-sky-400/75 shadow-[0_18px_48px_rgba(0,0,0,0.65),0_0_28px_rgba(56,189,248,0.28),inset_0_1px_1px_rgba(255,255,255,0.18)]'
      : 'border-amber-400/75 shadow-[0_18px_48px_rgba(0,0,0,0.65),0_0_28px_rgba(251,191,36,0.28),inset_0_1px_1px_rgba(255,255,255,0.18)]'
    : 'border-white/[0.16] shadow-[0_18px_48px_rgba(0,0,0,0.6),inset_0_1px_1px_rgba(255,255,255,0.14)]';

  const sectorGlowGrad = activeDir
    ? `conic-gradient(from -45deg at 50% 50%, ${
        isP2 ? 'rgba(56, 189, 248, 0.28)' : 'rgba(251, 191, 36, 0.28)'
      } 0deg 90deg, transparent 90deg 360deg)`
    : undefined;

  const sectorRotation =
    activeDir === 'RIGHT'
      ? 'rotate(90deg)'
      : activeDir === 'DOWN'
      ? 'rotate(180deg)'
      : activeDir === 'LEFT'
      ? 'rotate(270deg)'
      : 'rotate(0deg)';

  const updatePuckTransform = (x: number, y: number) => {
    if (puckRef.current) {
      puckRef.current.style.transform = `translate3d(calc(-50% + ${x}px), calc(-50% + ${y}px), 0)`;
    }
  };

  const processPoint = (clientX: number, clientY: number) => {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);

    const clamped = Math.min(dist, maxRadius);
    const ratio = dist > 0 ? clamped / dist : 0;
    updatePuckTransform(dx * ratio, dy * ratio);

    if (dist < deadzone) return;
    const dir: Direction =
      Math.abs(dx) >= Math.abs(dy) ? (dx > 0 ? 'RIGHT' : 'LEFT') : dy > 0 ? 'DOWN' : 'UP';
    if (dir !== lastDirRef.current) {
      if (onDirection(dir) !== false) {
        lastDirRef.current = dir;
        setActiveDir(dir);
        try {
          navigator.vibrate?.(7);
        } catch {
          // Ignore on unsupported devices
        }
      }
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointerRef.current = e.pointerId;
    lastDirRef.current = null;
    setIsDragging(true);
    processPoint(e.clientX, e.clientY);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerRef.current !== e.pointerId) return;
    e.stopPropagation();
    const events = e.nativeEvent.getCoalescedEvents?.() ?? [e.nativeEvent];
    for (const ev of events) {
      processPoint(ev.clientX, ev.clientY);
    }
  };

  const handlePointerEnd = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerRef.current !== e.pointerId) return;
    e.stopPropagation();
    activePointerRef.current = null;
    lastDirRef.current = null;
    setIsDragging(false);
    setActiveDir(null);
    updatePuckTransform(0, 0);
  };

  return (
    <div className="flex flex-col items-center gap-1.5 pointer-events-auto touch-none select-none">
      {label && (
        <span
          className={`px-2 py-0.5 rounded-full bg-black/55 border border-white/10 text-[10px] font-mono font-bold tracking-wider backdrop-blur-sm ${labelColor}`}
        >
          {label}
        </span>
      )}
      <div
        ref={baseRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        onContextMenu={(e) => e.preventDefault()}
        className={`relative w-[144px] h-[144px] sm:w-[156px] sm:h-[156px] rounded-full bg-[#070B14]/72 backdrop-blur-xl border-2 transition-colors overflow-hidden touch-none select-none cursor-grab active:cursor-grabbing ${ringBorder}`}
      >
        {/* Active directional quadrant fan glow */}
        {activeDir && sectorGlowGrad && (
          <div
            style={{ background: sectorGlowGrad, transform: sectorRotation }}
            className="absolute inset-0 rounded-full pointer-events-none transition-transform duration-75"
            aria-hidden="true"
          />
        )}

        {/* Inner concentric rings & crisp diagonal sector dividers */}
        <div
          className="absolute inset-3 rounded-full border border-white/[0.08] pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="absolute inset-8 rounded-full border border-white/[0.05] pointer-events-none"
          aria-hidden="true"
        />
        <div
          className="absolute inset-0 flex items-center justify-center pointer-events-none"
          aria-hidden="true"
        >
          <div className="w-[78%] h-px bg-gradient-to-r from-transparent via-white/[0.1] to-transparent rotate-45" />
        </div>
        <div
          className="absolute inset-0 flex items-center justify-center pointer-events-none"
          aria-hidden="true"
        >
          <div className="w-[78%] h-px bg-gradient-to-r from-transparent via-white/[0.1] to-transparent -rotate-45" />
        </div>

        {/* Illuminated Cardinal Indicators */}
        <ArrowUp
          className={`w-4 h-4 absolute top-2.5 left-1/2 -translate-x-1/2 pointer-events-none transition-all duration-75 ${
            activeDir === 'UP' ? activeSectorColor : 'text-white/35'
          }`}
        />
        <ArrowDown
          className={`w-4 h-4 absolute bottom-2.5 left-1/2 -translate-x-1/2 pointer-events-none transition-all duration-75 ${
            activeDir === 'DOWN' ? activeSectorColor : 'text-white/35'
          }`}
        />
        <ArrowLeft
          className={`w-4 h-4 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none transition-all duration-75 ${
            activeDir === 'LEFT' ? activeSectorColor : 'text-white/35'
          }`}
        />
        <ArrowRight
          className={`w-4 h-4 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none transition-all duration-75 ${
            activeDir === 'RIGHT' ? activeSectorColor : 'text-white/35'
          }`}
        />

        {/* Zero-Lag 120Hz Magnetic Thumb Puck */}
        <div
          ref={puckRef}
          style={{ transform: 'translate3d(-50%, -50%, 0)' }}
          className={`absolute top-1/2 left-1/2 w-[52px] h-[52px] rounded-full border flex items-center justify-center pointer-events-none ${
            isDragging ? '' : 'transition-transform duration-150 ease-out'
          } ${puckStyle}`}
        >
          <span className="w-4 h-4 rounded-full bg-white/90 shadow-inner" />
        </div>
      </div>
    </div>
  );
};

const DPadCluster: React.FC<{
  label?: string;
  player?: 1 | 2;
  accentClass?: string;
  onDirection: (dir: Direction) => boolean | void;
}> = ({ label, player = 1, accentClass = 'text-amber-300', onDirection }) => {
  const padRef = useRef<HTMLDivElement | null>(null);
  const activePointerRef = useRef<number | null>(null);
  const lastDirRef = useRef<Direction | null>(null);
  const [activeDir, setActiveDir] = useState<Direction | null>(null);
  const isP2 = player === 2;

  const resolveDirection = (clientX: number, clientY: number): Direction | null => {
    const el = padRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    if (Math.hypot(dx, dy) < 8) return null;
    if (Math.abs(dx) >= Math.abs(dy)) {
      return dx > 0 ? 'RIGHT' : 'LEFT';
    }
    return dy > 0 ? 'DOWN' : 'UP';
  };

  const emitDir = (dir: Direction) => {
    if (dir === lastDirRef.current) return;
    if (onDirection(dir) !== false) {
      lastDirRef.current = dir;
      setActiveDir(dir);
      try {
        navigator.vibrate?.(7);
      } catch {
        // Ignore on unsupported devices
      }
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>, forcedDir?: Direction) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    activePointerRef.current = e.pointerId;
    lastDirRef.current = null;
    const dir = forcedDir ?? resolveDirection(e.clientX, e.clientY);
    if (dir) emitDir(dir);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerRef.current !== e.pointerId) return;
    e.stopPropagation();
    const events = e.nativeEvent.getCoalescedEvents?.() ?? [e.nativeEvent];
    for (const ev of events) {
      const dir = resolveDirection(ev.clientX, ev.clientY);
      if (dir) emitDir(dir);
    }
  };

  const handlePointerUpOrCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointerRef.current !== e.pointerId) return;
    e.stopPropagation();
    activePointerRef.current = null;
    lastDirRef.current = null;
    setActiveDir(null);
  };

  const activeCls = isP2
    ? 'bg-gradient-to-b from-sky-400/45 to-sky-500/25 border-sky-300 text-white scale-90 shadow-[0_0_20px_rgba(56,189,248,0.55)]'
    : 'bg-gradient-to-b from-amber-400/45 to-amber-500/25 border-amber-300 text-white scale-90 shadow-[0_0_20px_rgba(251,191,36,0.55)]';

  const btnCls = (dir: Direction) =>
    `w-[46px] h-[46px] sm:w-[50px] sm:h-[50px] rounded-2xl border flex items-center justify-center backdrop-blur-md touch-none select-none transition-all duration-75 cursor-pointer ${
      activeDir === dir
        ? activeCls
        : 'bg-gradient-to-b from-white/[0.11] to-white/[0.03] hover:from-white/[0.16] border-white/[0.14] border-t-white/25 text-slate-100 shadow-[0_4px_12px_rgba(0,0,0,0.35)]'
    }`;

  return (
    <div className="flex flex-col items-center gap-1.5 pointer-events-auto touch-none select-none">
      {label && (
        <span
          className={`px-2 py-0.5 rounded-full bg-black/55 border border-white/10 text-[10px] font-mono font-bold tracking-wider backdrop-blur-sm ${accentClass}`}
        >
          {label}
        </span>
      )}
      <div
        ref={padRef}
        onPointerDown={(e) => handlePointerDown(e)}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUpOrCancel}
        onPointerCancel={handlePointerUpOrCancel}
        onContextMenu={(e) => e.preventDefault()}
        className={`relative flex flex-col items-center justify-center gap-1.5 touch-none select-none p-2.5 rounded-full bg-[#070B14]/75 backdrop-blur-xl border-2 transition-colors ${
          activeDir
            ? isP2
              ? 'border-sky-400/70 shadow-[0_18px_48px_rgba(0,0,0,0.65),0_0_24px_rgba(56,189,248,0.22)]'
              : 'border-amber-400/70 shadow-[0_18px_48px_rgba(0,0,0,0.65),0_0_24px_rgba(251,191,36,0.22)]'
            : 'border-white/[0.15] shadow-[0_18px_48px_rgba(0,0,0,0.6),inset_0_1px_1px_rgba(255,255,255,0.14)]'
        }`}
      >
        <button
          type="button"
          aria-label="Turn Up"
          onPointerDown={(e) => {
            if (padRef.current) {
              e.stopPropagation();
              padRef.current.setPointerCapture(e.pointerId);
              activePointerRef.current = e.pointerId;
              lastDirRef.current = null;
              emitDir('UP');
            }
          }}
          onClick={(e) => {
            if (e.detail === 0) emitDir('UP');
          }}
          className={btnCls('UP')}
        >
          <ArrowUp className="w-5 h-5" />
        </button>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            aria-label="Turn Left"
            onPointerDown={(e) => {
              if (padRef.current) {
                e.stopPropagation();
                padRef.current.setPointerCapture(e.pointerId);
                activePointerRef.current = e.pointerId;
                lastDirRef.current = null;
                emitDir('LEFT');
              }
            }}
            onClick={(e) => {
              if (e.detail === 0) emitDir('LEFT');
            }}
            className={btnCls('LEFT')}
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="w-[34px] h-[34px] sm:w-[38px] sm:h-[38px] rounded-full bg-black/50 border border-white/[0.1] shadow-inner flex items-center justify-center">
            <span
              className={`w-3 h-3 rounded-full transition-all duration-75 ${
                activeDir
                  ? isP2
                    ? 'bg-sky-300 scale-110 shadow-[0_0_12px_#38BDF8]'
                    : 'bg-amber-300 scale-110 shadow-[0_0_12px_#FBBF24]'
                  : 'bg-white/25'
              }`}
            />
          </div>
          <button
            type="button"
            aria-label="Turn Right"
            onPointerDown={(e) => {
              if (padRef.current) {
                e.stopPropagation();
                padRef.current.setPointerCapture(e.pointerId);
                activePointerRef.current = e.pointerId;
                lastDirRef.current = null;
                emitDir('RIGHT');
              }
            }}
            onClick={(e) => {
              if (e.detail === 0) emitDir('RIGHT');
            }}
            className={btnCls('RIGHT')}
          >
            <ArrowRight className="w-5 h-5" />
          </button>
        </div>
        <button
          type="button"
          aria-label="Turn Down"
          onPointerDown={(e) => {
            if (padRef.current) {
              e.stopPropagation();
              padRef.current.setPointerCapture(e.pointerId);
              activePointerRef.current = e.pointerId;
              lastDirRef.current = null;
              emitDir('DOWN');
            }
          }}
          onClick={(e) => {
            if (e.detail === 0) emitDir('DOWN');
          }}
          className={btnCls('DOWN')}
        >
          <ArrowDown className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};

export const Overlays: React.FC<OverlaysProps> = ({
  gameState,
  settings,
  controlScheme,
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
  megaStats,
  showLeaderboard,
  qualifiesHighScore,
  scoreSaved,
  playerName,
  playerCustomization,
  localPlayerId,
  bluetoothDevice,
  bluetoothGamepads,
  bluetoothStatusMsg,
  bluetoothScanning,
  roomState,
  nearbyRooms,
  roomError,
  roomBusy,
  wsConnected,
  connectionPhase,
  isOnline,
  localEliminatedInMega,
  megaStandings,
  onChangePlayerName,
  onChangePlayerCustomization,
  onChangeControlScheme,
  onDpadTurn,
  onPairBluetooth,
  onDisconnectBluetooth,
  onRefreshRooms,
  onReconnectMultiplayer,
  onCreateMegaRoom,
  onStartInstantMega,
  onJoinMegaRoom,
  onLeaveMegaRoom,
  onToggleReady,
  onUpdateRoomConfig,
  onStartMegaMatch,
  onReturnToLobby,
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
  const [joinCode, setJoinCode] = useState('');
  const [copiedCode, setCopiedCode] = useState(false);
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [refreshingRooms, setRefreshingRooms] = useState(false);
  const [hasScannedRooms, setHasScannedRooms] = useState(false);
  const [activeTab, setActiveTab] = useState<TitleTab>('PLAY');

  useEffect(() => {
    if (settings.mode === 'MEGA' && activeTab === 'PLAY') {
      setActiveTab('MULTIPLAYER');
    } else if (settings.mode !== 'MEGA' && activeTab === 'MULTIPLAYER') {
      setActiveTab('PLAY');
    }
  }, [settings.mode]);

  const handleCopyInvite = (code: string) => {
    const url = `${window.location.origin}/?room=${code}`;
    copyTextToClipboard(url).then((ok) => {
      if (ok) {
        setCopiedCode(true);
        window.setTimeout(() => setCopiedCode(false), 1800);
      }
    });
  };

  const handleRefreshNearby = () => {
    setRefreshingRooms(true);
    setHasScannedRooms(true);
    onRefreshRooms();
    window.setTimeout(() => setRefreshingRooms(false), 500);
  };

  const handleRandomizeSnake = () => {
    const randSkin = SNAKE_SKIN_ORDER[Math.floor(Math.random() * SNAKE_SKIN_ORDER.length)];
    const randPattern = PATTERN_OPTIONS[Math.floor(Math.random() * PATTERN_OPTIONS.length)].id;
    const randHead = HEAD_OPTIONS[Math.floor(Math.random() * HEAD_OPTIONS.length)].id;
    const randEye = EYE_OPTIONS[Math.floor(Math.random() * EYE_OPTIONS.length)].id;
    const randTrail = TRAIL_OPTIONS[Math.floor(Math.random() * TRAIL_OPTIONS.length)].id;
    onChangePlayerCustomization({
      skin: randSkin,
      pattern: randPattern,
      headStyle: randHead,
      eyeStyle: randEye,
      trail: randTrail,
    });
  };

  if (showLeaderboard) {
    return (
      <div className="absolute inset-0 bg-[#07090E]/85 backdrop-blur-md z-20 overflow-y-auto overscroll-contain">
        <div className="min-h-full w-full flex items-center justify-center p-3 sm:p-6">
          <div className="w-full max-w-lg bg-[#0F1420]/96 border border-white/[0.11] rounded-2xl p-5 sm:p-6 shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
            <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/[0.08]">
              <div className="flex items-center gap-2.5">
                <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
                <h2 className="font-display text-lg font-bold text-white">Hall of Records</h2>
              </div>
              <button
                type="button"
                onClick={onCloseLeaderboard}
                className={`min-h-[36px] px-3.5 py-1.5 text-xs font-medium bg-white/[0.06] hover:bg-white/[0.12] text-slate-200 border border-white/[0.09] rounded-lg cursor-pointer transition-colors ${FOCUS_RING}`}
              >
                Close
              </button>
            </div>

            <div className="mt-4">
              <div className="text-xs font-medium text-slate-400 mb-2">Solo Top 5</div>
              <div className="divide-y divide-white/[0.06] border-y border-white/[0.06]">
                {highScores.map((entry, idx) => (
                  <div
                    key={entry.id}
                    className="py-2.5 flex items-center justify-between text-xs font-mono"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="text-slate-500 w-5 tabular-nums">{idx + 1}.</span>
                      <span className="font-display text-sm font-bold text-amber-300 tracking-wider">
                        {entry.initials}
                      </span>
                      <span className="text-slate-400 truncate">
                        {entry.speed === 'CHILL'
                          ? 'Chill'
                          : entry.speed === 'ARCADE'
                          ? 'Standard'
                          : 'Turbo'}{' '}
                        · {entry.walls === 'SOLID' ? 'Solid' : 'Wrap'}
                      </span>
                    </div>
                    <span className="font-display text-sm font-bold text-white tabular-nums shrink-0">
                      {entry.score}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            <div className="mt-5 pt-4 border-t border-white/[0.08]">
              <div className="text-xs font-medium text-slate-400 mb-2.5">
                Mega Royale Podium Career
              </div>
              <div className="grid grid-cols-4 gap-2 text-center bg-black/35 border border-white/[0.07] rounded-xl p-3">
                <div>
                  <div className="text-[11px] text-amber-300 font-semibold">1st Place</div>
                  <div className="font-display text-lg font-bold text-white tabular-nums mt-0.5">
                    {megaStats.firstPlace}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-300 font-semibold">2nd Place</div>
                  <div className="font-display text-lg font-bold text-white tabular-nums mt-0.5">
                    {megaStats.secondPlace}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-orange-300 font-semibold">3rd Place</div>
                  <div className="font-display text-lg font-bold text-white tabular-nums mt-0.5">
                    {megaStats.thirdPlace}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-400">Played</div>
                  <div className="font-display text-lg font-bold text-slate-200 tabular-nums mt-0.5">
                    {megaStats.matchesPlayed}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-4 pt-3 border-t border-white/[0.08] flex items-center justify-between text-xs text-slate-400 font-mono">
              <span>Local 2P Matches</span>
              <span className="tabular-nums text-slate-300">
                P1 {duelStats.p1MatchWins} · P2 {duelStats.p2MatchWins} · Draws {duelStats.draws}
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Active Gameplay Overlays: Arc Stick / Cyber Pad + Mega Spectate Notice
  if (gameState === 'PLAYING') {
    const showSpectate = settings.mode === 'MEGA' && localEliminatedInMega;
    const showStick = controlScheme === 'JOYSTICK';
    const showDpad = controlScheme === 'DPAD';
    if (!showSpectate && !showStick && !showDpad) return null;

    return (
      <>
        {showSpectate && localEliminatedInMega && (
          <div className="absolute top-3 right-3 z-10 pointer-events-none max-w-[230px] sm:max-w-xs">
            <div className="bg-[#0B0E16]/88 backdrop-blur-md border border-white/[0.14] rounded-xl px-3.5 py-2.5 text-right shadow-xl">
              <div className="text-xs font-semibold text-rose-300">
                Eliminated · {localEliminatedInMega.reason}
              </div>
              <div className="text-[11px] text-slate-300 mt-0.5">
                Spectating live contenders for the 1st / 2nd / 3rd Podium
              </div>
            </div>
          </div>
        )}

        {showStick && (
          <div className="absolute inset-x-4 bottom-4 z-10 pointer-events-none flex items-end justify-between">
            {settings.mode === '2P' ? (
              <>
                <ArcadeStickCluster
                  label="P1"
                  player={1}
                  onDirection={(d) => onDpadTurn(1, d)}
                />
                <ArcadeStickCluster
                  label="P2"
                  player={2}
                  onDirection={(d) => onDpadTurn(2, d)}
                />
              </>
            ) : (
              <div className="ml-auto">
                <ArcadeStickCluster player={1} onDirection={(d) => onDpadTurn(1, d)} />
              </div>
            )}
          </div>
        )}

        {showDpad && (
          <div className="absolute inset-x-4 bottom-4 z-10 pointer-events-none flex items-end justify-between">
            {settings.mode === '2P' ? (
              <>
                <DPadCluster
                  label="P1"
                  player={1}
                  accentClass="text-amber-300"
                  onDirection={(d) => onDpadTurn(1, d)}
                />
                <DPadCluster
                  label="P2"
                  player={2}
                  accentClass="text-sky-300"
                  onDirection={(d) => onDpadTurn(2, d)}
                />
              </>
            ) : (
              <div className="ml-auto">
                <DPadCluster player={1} onDirection={(d) => onDpadTurn(1, d)} />
              </div>
            )}
          </div>
        )}
      </>
    );
  }

  if (gameState === 'COUNTDOWN') {
    return (
      <div className="absolute inset-0 bg-black/25 flex flex-col items-center justify-center p-4 z-10 pointer-events-none">
        <div className="font-display text-6xl sm:text-8xl font-extrabold text-white drop-shadow-[0_6px_24px_rgba(0,0,0,0.8)] tabular-nums">
          {countdownValue > 0 ? countdownValue : 'GO'}
        </div>
        <p className="mt-3 text-xs sm:text-sm font-medium text-white bg-[#0B0E16]/85 backdrop-blur-sm px-4 py-2 rounded-lg border border-white/[0.12] text-center max-w-md">
          {settings.mode === '2P'
            ? controlScheme === 'JOYSTICK'
              ? 'Steer Split Arc Sticks or Use W A S D & Arrows'
              : controlScheme === 'DPAD'
              ? 'Slide Cyber Pads or Use W A S D & Arrows'
              : 'Flow Swipe Left / Right Half or Use W A S D & Arrows'
            : settings.mode === 'MEGA'
            ? 'Massive Arena · Survive & Outscore Rivals for 1st, 2nd, 3rd'
            : controlScheme === 'JOYSTICK'
            ? 'Steer Arc Stick or Arrow Keys / W A S D'
            : controlScheme === 'DPAD'
            ? 'Slide Cyber Pad or Arrow Keys / W A S D'
            : 'Flow Swipe Anywhere or Use Arrow Keys / W A S D'}
        </p>
      </div>
    );
  }

  if (gameState === 'LOBBY' && roomState) {
    const isHost = roomState.hostId === localPlayerId;
    const localParticipant = roomState.participants.find((p) => p.playerId === localPlayerId);
    const totalContenders = roomState.participants.length + roomState.config.botCount;
    const canLaunchMatch = totalContenders >= 2;
    const activeFruit: FruitType = roomState.config.fruit || 'APPLE';
    const dimsLabel =
      roomState.config.arenaSize === 'LARGE'
        ? '76 × 52'
        : roomState.config.arenaSize === 'MASSIVE'
        ? '104 × 72'
        : '132 × 90';

    return (
      <div className="absolute inset-0 bg-[#07090E]/82 backdrop-blur-md z-10 overflow-y-auto overscroll-contain">
        <div className="min-h-full w-full flex items-center justify-center p-3 sm:p-6">
          <div className="w-full max-w-4xl bg-[#0F1420]/96 border border-white/[0.11] rounded-2xl p-4 sm:p-6 shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/[0.08]">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2.5">
                  <h2 className="font-display text-xl sm:text-2xl font-bold text-white">
                    Mega Royale Lobby
                  </h2>
                  <button
                    type="button"
                    onClick={() => handleCopyInvite(roomState.code)}
                    title="Click to copy invite link"
                    className={`font-mono text-sm font-bold tracking-widest text-amber-300 bg-amber-400/12 hover:bg-amber-400/20 border border-amber-400/30 px-2.5 py-0.5 rounded-md tabular-nums cursor-pointer transition-colors ${FOCUS_RING}`}
                  >
                    {roomState.code}
                  </button>
                </div>
                <p className="text-xs text-slate-400 mt-1">
                  Arena {dimsLabel} cells · {totalContenders} Contenders · Compete for 1st, 2nd & 3rd Podium
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => handleCopyInvite(roomState.code)}
                  className={`inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-2 text-xs font-medium bg-white/[0.06] hover:bg-white/[0.12] text-slate-200 border border-white/[0.1] rounded-lg cursor-pointer transition-colors whitespace-nowrap ${FOCUS_RING}`}
                >
                  {copiedCode ? (
                    <Check className="w-3.5 h-3.5 text-emerald-400" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  <span>{copiedCode ? 'Link Copied' : 'Copy Invite Link'}</span>
                </button>
                <button
                  type="button"
                  onClick={onLeaveMegaRoom}
                  className={`inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-2 text-xs font-medium bg-white/[0.04] hover:bg-rose-500/15 text-slate-300 hover:text-rose-200 border border-white/[0.08] rounded-lg cursor-pointer transition-colors whitespace-nowrap ${FOCUS_RING}`}
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Leave</span>
                </button>
              </div>
            </div>

            {roomError && (
              <div className="mt-3 px-3.5 py-2.5 rounded-lg bg-rose-500/15 border border-rose-400/30 text-xs text-rose-200">
                {roomError}
              </div>
            )}

            <div className="mt-5 grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6">
              <div className="lg:col-span-7 flex flex-col gap-4">
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-medium text-slate-300">
                      Connected Players ({roomState.participants.length}/8)
                    </span>
                    <span className="text-xs font-mono text-slate-400 tabular-nums">
                      + {roomState.config.botCount} Arena Bots
                    </span>
                  </div>

                  <div className="divide-y divide-white/[0.06] border border-white/[0.08] rounded-xl bg-black/35">
                    {roomState.participants.map((p) => (
                      <div
                        key={p.playerId}
                        className="px-3.5 py-2.5 flex items-center justify-between gap-2"
                      >
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-3 h-3 rounded-xs shrink-0 ${
                              SKIN_SWATCH[p.skin]?.bg || 'bg-lime-400'
                            }`}
                            aria-hidden="true"
                          />
                          <span className="font-medium text-sm text-white truncate">
                            {p.name}
                          </span>
                          {p.playerId === localPlayerId && (
                            <span className="text-[11px] font-mono text-amber-300 shrink-0">
                              You
                            </span>
                          )}
                          {p.isHost && (
                            <span className="text-[11px] text-slate-400 shrink-0">· Host</span>
                          )}
                          {p.bluetoothLabel && (
                            <span className="hidden sm:inline-flex items-center gap-1 text-[11px] text-sky-300 truncate">
                              · <Bluetooth className="w-3 h-3 shrink-0" /> {p.bluetoothLabel}
                            </span>
                          )}
                        </div>
                        <span
                          className={`text-xs font-medium whitespace-nowrap shrink-0 ${
                            p.ready ? 'text-emerald-400' : 'text-slate-400'
                          }`}
                        >
                          {p.ready ? 'Ready' : 'Waiting'}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-3 border-t border-white/[0.08] flex flex-col gap-3">
                  <div className="flex items-center gap-3.5 bg-black/30 border border-white/[0.08] rounded-xl p-3">
                    <RoomQrCode
                      url={`${window.location.origin}/?room=${roomState.code}`}
                      code={roomState.code}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-white">
                        Scan QR or Enter Room Code to Join
                      </div>
                      <p className="text-[11px] text-slate-400 mt-0.5 leading-relaxed">
                        Friends nearby on Wi-Fi, Hotspot, or Bluetooth tethering can scan this code or open Multiplayer and pick{' '}
                        <strong className="text-amber-300 font-mono">{roomState.code}</strong> under Nearby Rooms.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2.5">
                    <div className="flex items-start gap-2.5 min-w-0">
                      <Bluetooth className="w-4 h-4 text-sky-400 shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-white">
                          Bluetooth Controller & BLE Link
                        </div>
                        <div className="text-[11px] text-slate-400">
                          {bluetoothDevice?.connected
                            ? `Active: ${bluetoothDevice.name}${
                                bluetoothDevice.batteryLevel !== undefined
                                  ? ` · ${bluetoothDevice.batteryLevel}%`
                                  : ''
                              }`
                            : 'Pair a Bluetooth controller in device Settings (press any button) or scan a BLE device'}
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {bluetoothDevice?.connected && bluetoothDevice.kind === 'BLE' ? (
                        <button
                          type="button"
                          onClick={onDisconnectBluetooth}
                          className={`min-h-[34px] px-3 py-1.5 text-xs font-medium bg-white/[0.06] hover:bg-white/[0.12] text-slate-200 border border-white/[0.1] rounded-lg cursor-pointer whitespace-nowrap ${FOCUS_RING}`}
                        >
                          Unpair BLE
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={onPairBluetooth}
                          disabled={bluetoothScanning}
                          className={`inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1.5 text-xs font-semibold bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-400/35 rounded-lg cursor-pointer whitespace-nowrap disabled:opacity-50 ${FOCUS_RING}`}
                        >
                          <Bluetooth className="w-3.5 h-3.5" />
                          <span>{bluetoothScanning ? 'Scanning...' : 'Pair Bluetooth'}</span>
                        </button>
                      )}
                    </div>
                  </div>
                  {bluetoothStatusMsg && (
                    <p className="text-[11px] text-slate-300">{bluetoothStatusMsg}</p>
                  )}
                </div>
              </div>

              <div className="lg:col-span-5 flex flex-col gap-3.5 lg:border-l lg:border-white/[0.08] lg:pl-6">
                <div>
                  <div className="text-xs font-medium text-slate-300 mb-1.5">Your Snake Color</div>
                  <div className="flex flex-wrap gap-1.5">
                    {SNAKE_SKIN_ORDER.map((skin) => (
                      <button
                        key={skin}
                        type="button"
                        onClick={() => onChangePlayerCustomization({ skin })}
                        aria-label={`Select ${SKIN_SWATCH[skin].label} snake color`}
                        className={`w-8 h-8 rounded-lg flex items-center justify-center border transition-all duration-150 cursor-pointer ${FOCUS_RING} ${
                          playerCustomization.skin === skin
                            ? 'border-white scale-105 bg-white/[0.14]'
                            : 'border-white/[0.1] bg-black/35 hover:border-white/30'
                        }`}
                        title={SKIN_SWATCH[skin].label}
                      >
                        <span className={`w-4 h-4 rounded-xs ${SKIN_SWATCH[skin].bg}`} />
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <div className="text-xs font-medium text-slate-300 mb-1.5">
                    Arena Size {isHost ? '' : '(Host sets)'}
                  </div>
                  <div className="grid grid-cols-3 gap-1 bg-black/35 p-1 border border-white/[0.07] rounded-lg">
                    {(
                      [
                        { id: 'LARGE', label: '76×52' },
                        { id: 'MASSIVE', label: '104×72' },
                        { id: 'COLOSSAL', label: '132×90' },
                      ] as { id: MegaArenaSize; label: string }[]
                    ).map((item) => (
                      <button
                        key={item.id}
                        type="button"
                        disabled={!isHost}
                        onClick={() => onUpdateRoomConfig({ arenaSize: item.id })}
                        className={`min-h-[36px] py-1.5 text-xs font-mono font-medium rounded-md transition-colors cursor-pointer disabled:cursor-default ${FOCUS_RING} ${
                          roomState.config.arenaSize === item.id
                            ? 'bg-white/[0.14] text-white'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        {item.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <div className="text-xs font-medium text-slate-300 mb-1.5">Match Clock</div>
                    <div className="grid grid-cols-3 gap-1 bg-black/35 p-1 border border-white/[0.07] rounded-lg">
                      {(
                        [
                          { id: 90, label: '1:30' },
                          { id: 120, label: '2:00' },
                          { id: 180, label: '3:00' },
                        ] as { id: MegaDuration; label: string }[]
                      ).map((d) => (
                        <button
                          key={d.id}
                          type="button"
                          disabled={!isHost}
                          onClick={() => onUpdateRoomConfig({ durationSec: d.id })}
                          className={`min-h-[36px] py-1.5 text-xs font-mono rounded-md transition-colors cursor-pointer disabled:cursor-default ${FOCUS_RING} ${
                            roomState.config.durationSec === d.id
                              ? 'bg-white/[0.14] text-white'
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {d.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-medium text-slate-300 mb-1.5">AI Bot Rivals</div>
                    <div className="grid grid-cols-5 gap-1 bg-black/35 p-1 border border-white/[0.07] rounded-lg">
                      {[0, 2, 3, 4, 6].map((cnt) => (
                        <button
                          key={cnt}
                          type="button"
                          disabled={!isHost}
                          onClick={() => onUpdateRoomConfig({ botCount: cnt })}
                          className={`min-h-[36px] py-1.5 text-xs font-mono rounded-md transition-colors cursor-pointer disabled:cursor-default ${FOCUS_RING} ${
                            roomState.config.botCount === cnt
                              ? 'bg-white/[0.14] text-white'
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {cnt}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <div className="text-xs font-medium text-slate-300 mb-1.5">Speed</div>
                    <div className="grid grid-cols-3 gap-1 bg-black/35 p-1 border border-white/[0.07] rounded-lg">
                      {(
                        [
                          { id: 'CHILL', label: 'Chill' },
                          { id: 'ARCADE', label: 'Std' },
                          { id: 'TURBO', label: 'Turbo' },
                        ] as { id: SpeedPreset; label: string }[]
                      ).map((s) => (
                        <button
                          key={s.id}
                          type="button"
                          disabled={!isHost}
                          onClick={() => onUpdateRoomConfig({ speed: s.id })}
                          className={`min-h-[36px] py-1.5 text-xs rounded-md transition-colors cursor-pointer disabled:cursor-default ${FOCUS_RING} ${
                            roomState.config.speed === s.id
                              ? 'bg-white/[0.14] text-white'
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {s.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-medium text-slate-300 mb-1.5">Edges</div>
                    <div className="grid grid-cols-2 gap-1 bg-black/35 p-1 border border-white/[0.07] rounded-lg">
                      {(
                        [
                          { id: 'SOLID', label: 'Solid' },
                          { id: 'WRAP', label: 'Wrap' },
                        ] as { id: WallMode; label: string }[]
                      ).map((w) => (
                        <button
                          key={w.id}
                          type="button"
                          disabled={!isHost}
                          onClick={() => onUpdateRoomConfig({ walls: w.id })}
                          className={`min-h-[36px] py-1.5 text-xs rounded-md transition-colors cursor-pointer disabled:cursor-default ${FOCUS_RING} ${
                            roomState.config.walls === w.id
                              ? 'bg-white/[0.14] text-white'
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {w.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div>
                    <div className="text-xs font-medium text-slate-300 mb-1.5">Arena Layout</div>
                    <div className="grid grid-cols-3 gap-1 bg-black/35 p-1 border border-white/[0.07] rounded-lg">
                      {(
                        [
                          { id: 'OPEN', label: 'Open' },
                          { id: 'PILLARS', label: 'Pillars' },
                          { id: 'PORTALS', label: 'Portals' },
                        ] as { id: ArenaMap; label: string }[]
                      ).map((m) => (
                        <button
                          key={m.id}
                          type="button"
                          disabled={!isHost}
                          onClick={() => onUpdateRoomConfig({ map: m.id })}
                          className={`min-h-[34px] py-1.5 text-xs rounded-md transition-colors cursor-pointer disabled:cursor-default ${FOCUS_RING} ${
                            roomState.config.map === m.id
                              ? 'bg-white/[0.14] text-white'
                              : 'text-slate-400 hover:text-slate-200'
                          }`}
                        >
                          {m.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <div className="text-xs font-medium text-slate-300 mb-1.5">Power-Ups</div>
                    <div className="grid grid-cols-2 gap-1 bg-black/35 p-1 border border-white/[0.07] rounded-lg">
                      <button
                        type="button"
                        disabled={!isHost}
                        onClick={() => onUpdateRoomConfig({ powerUpsEnabled: true })}
                        className={`min-h-[34px] py-1.5 text-xs rounded-md transition-colors cursor-pointer disabled:cursor-default ${FOCUS_RING} ${
                          roomState.config.powerUpsEnabled
                            ? 'bg-amber-400/20 text-amber-200'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        Enabled
                      </button>
                      <button
                        type="button"
                        disabled={!isHost}
                        onClick={() => onUpdateRoomConfig({ powerUpsEnabled: false })}
                        className={`min-h-[34px] py-1.5 text-xs rounded-md transition-colors cursor-pointer disabled:cursor-default ${FOCUS_RING} ${
                          !roomState.config.powerUpsEnabled
                            ? 'bg-white/[0.14] text-white'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        Classic
                      </button>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="text-xs font-medium text-slate-300 mb-1.5">Arena Fruit</div>
                  <div className="grid grid-cols-4 gap-1 bg-black/35 p-1 border border-white/[0.07] rounded-lg">
                    {FRUIT_ORDER.map((fruit) => (
                      <button
                        key={fruit}
                        type="button"
                        disabled={!isHost}
                        onClick={() => onUpdateRoomConfig({ fruit })}
                        className={`flex items-center justify-center gap-1 min-h-[34px] px-1.5 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer disabled:cursor-default whitespace-nowrap ${FOCUS_RING} ${
                          activeFruit === fruit
                            ? 'bg-white/[0.16] text-white'
                            : 'text-slate-400 hover:text-slate-200'
                        }`}
                      >
                        <FruitBadgeIcon fruit={fruit} className="w-3.5 h-3.5 shrink-0" />
                        <span>{FRUIT_META[fruit].label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-auto pt-2 flex flex-col gap-2">
                  {!canLaunchMatch && isHost && (
                    <div className="text-[11px] text-amber-300/90 text-center">
                      Add at least 1 AI Bot Rival or wait for another player to launch.
                    </div>
                  )}
                  <div className="flex items-center gap-2.5">
                    {!isHost ? (
                      <button
                        type="button"
                        onClick={onToggleReady}
                        className={`w-full min-h-[44px] py-2.5 font-display font-bold text-sm rounded-lg transition-colors cursor-pointer whitespace-nowrap ${FOCUS_RING} ${
                          localParticipant?.ready
                            ? 'bg-emerald-500/20 border border-emerald-400/50 text-emerald-300'
                            : 'bg-amber-400 hover:bg-amber-300 text-[#080A0F]'
                        }`}
                      >
                        {localParticipant?.ready ? 'Ready · Waiting for Host' : 'Mark Ready'}
                      </button>
                    ) : (
                      <button
                        type="button"
                        disabled={!canLaunchMatch}
                        onClick={onStartMegaMatch}
                        className={`w-full min-h-[44px] inline-flex items-center justify-center gap-2 py-2.5 bg-amber-400 hover:bg-amber-300 disabled:bg-white/[0.08] disabled:text-slate-500 disabled:cursor-not-allowed text-[#080A0F] font-display font-bold text-sm rounded-lg transition-colors cursor-pointer whitespace-nowrap ${FOCUS_RING}`}
                      >
                        <Play className="w-4 h-4 fill-current" />
                        <span>Launch Mega Match</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (gameState === 'TITLE_MENU') {
    const modes: {
      id: GameMode;
      title: string;
      meta: string;
      icon: React.ComponentType<{ className?: string }>;
    }[] = [
      {
        id: '1P',
        title: 'Solo Classic',
        meta: 'Combo streaks · Power-ups · Top 5 board',
        icon: User,
      },
      {
        id: '2P',
        title: '2P Local Duel',
        meta: 'Same device · Split touch or WASD vs Arrows',
        icon: Users,
      },
      {
        id: 'MEGA',
        title: 'Mega Royale Arena',
        meta: 'Massive map · Online rooms · 1st / 2nd / 3rd podium',
        icon: Crown,
      },
    ];

    const canJoinCode = joinCode.trim().length >= 3;
    const activeSkinInfo = SKIN_SWATCH[playerCustomization.skin] ?? SKIN_SWATCH.LIME;
    const p2ResolvedSkin =
      settings.p2Skin && settings.p2Skin !== playerCustomization.skin
        ? settings.p2Skin
        : playerCustomization.skin === 'AZURE'
        ? 'CRIMSON'
        : 'AZURE';

    return (
      <div className="absolute inset-0 bg-[#06080D]/74 backdrop-blur-md z-10 overflow-y-auto overscroll-contain">
        <div className="min-h-full w-full flex items-center justify-center p-3 sm:p-6">
          <div className="w-full max-w-5xl bg-[#0E131E]/96 border border-white/[0.11] rounded-2xl p-4 sm:p-6 shadow-[0_24px_80px_rgba(0,0,0,0.65)]">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-stretch">
              {/* Left Showcase Column: Hero Key Art + Mode Selector */}
              <div className="lg:col-span-5 flex flex-col justify-between gap-4">
                <div className="relative rounded-xl overflow-hidden border border-white/[0.1] bg-[#090D16] aspect-[16/9]">
                  {!heroImgFailed ? (
                    <img
                      src={HERO_IMAGE_URL}
                      alt="Three serpents racing across the Nokia's Vipper Mega Arena toward a golden orb"
                      referrerPolicy="no-referrer"
                      onError={() => setHeroImgFailed(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-gradient-to-br from-[#172808] via-[#0F172A] to-[#1E1B4B] flex items-center justify-center">
                      <Gamepad2 className="w-12 h-12 text-amber-400/70" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#090D15] via-[#090D15]/55 to-transparent" />
                  <div className="absolute bottom-0 left-0 right-0 p-3.5 sm:p-4 flex items-end gap-3">
                    <div className="w-12 h-12 sm:w-14 sm:h-14 rounded-xl bg-[#172808]/95 border border-emerald-400/35 p-1.5 shrink-0 shadow-lg flex items-center justify-center">
                      <img
                        src="/game-icon.png"
                        alt="Nokia's Vipper mascot icon"
                        className="w-full h-full object-contain"
                      />
                    </div>
                    <div className="min-w-0">
                      <h1 className="font-display text-2xl sm:text-3xl font-extrabold text-white tracking-tight text-balance leading-none">
                        Nokia's Vipper
                      </h1>
                      <p className="text-xs text-slate-200/90 mt-1 truncate">
                        Articulated serpent arcade · Custom skins & Mega Royale
                      </p>
                    </div>
                  </div>
                </div>

                <div>
                  <div className="text-xs font-medium text-slate-400 mb-2">Game Mode</div>
                  <div className="flex flex-col gap-2">
                    {modes.map(({ id, title, meta, icon: Icon }) => {
                      const active = settings.mode === id;
                      return (
                        <button
                          key={id}
                          type="button"
                          onClick={() => onChangeSettings({ mode: id })}
                          className={`w-full text-left px-3.5 py-3 rounded-xl border transition-colors duration-150 cursor-pointer flex items-center gap-3 ${FOCUS_RING} ${
                            active
                              ? 'bg-amber-400/14 border-amber-400/70 text-white'
                              : 'bg-black/30 border-white/[0.08] text-slate-300 hover:bg-white/[0.05] hover:text-white'
                          }`}
                        >
                          <div
                            className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                              active
                                ? 'bg-amber-400 text-[#080A0F]'
                                : 'bg-white/[0.07] text-slate-300'
                            }`}
                          >
                            <Icon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="font-display text-sm font-bold leading-tight truncate">
                              {title}
                            </div>
                            <div className="text-[11px] text-slate-400 mt-0.5 truncate">
                              {meta}
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="pt-2.5 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400 font-mono tabular-nums">
                  <span>
                    Solo Best <strong className="text-amber-300">{highScores[0]?.score ?? 0}</strong>
                  </span>
                  <span>
                    Podiums{' '}
                    <strong className="text-white">
                      {megaStats.firstPlace}G · {megaStats.secondPlace}S · {megaStats.thirdPlace}B
                    </strong>
                  </span>
                </div>
              </div>

              {/* Right Command Column: Clean 3-Tab Studio & Setup */}
              <div className="lg:col-span-7 flex flex-col justify-between gap-4 lg:border-l lg:border-white/[0.08] lg:pl-6">
                <div className="flex flex-col gap-3.5">
                  {/* Tab Switcher */}
                  <div className="grid grid-cols-3 gap-1 bg-black/40 p-1 border border-white/[0.08] rounded-xl">
                    <button
                      type="button"
                      onClick={() => setActiveTab('PLAY')}
                      className={`inline-flex items-center justify-center gap-1.5 min-h-[38px] px-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${FOCUS_RING} ${
                        activeTab === 'PLAY'
                          ? 'bg-white/[0.14] text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Gamepad2 className="w-3.5 h-3.5 shrink-0" />
                      <span>Arena Rules</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setActiveTab('STUDIO')}
                      className={`inline-flex items-center justify-center gap-1.5 min-h-[38px] px-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${FOCUS_RING} ${
                        activeTab === 'STUDIO'
                          ? 'bg-white/[0.14] text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Palette className="w-3.5 h-3.5 shrink-0 text-amber-300" />
                      <span>Snake Studio</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        if (settings.mode !== 'MEGA') {
                          onChangeSettings({ mode: 'MEGA' });
                        }
                        setActiveTab('MULTIPLAYER');
                      }}
                      className={`inline-flex items-center justify-center gap-1.5 min-h-[38px] px-2 text-xs font-semibold rounded-lg transition-colors cursor-pointer whitespace-nowrap ${FOCUS_RING} ${
                        activeTab === 'MULTIPLAYER'
                          ? 'bg-white/[0.14] text-white'
                          : 'text-slate-400 hover:text-slate-200'
                      }`}
                    >
                      <Bluetooth className="w-3.5 h-3.5 shrink-0 text-sky-400" />
                      <span>Multiplayer</span>
                    </button>
                  </div>

                  {/* TAB 1: ARENA RULES */}
                  {activeTab === 'PLAY' && (
                    <div className="flex flex-col gap-3.5">
                      <div>
                        <div className="text-xs font-medium text-slate-300 mb-1.5">
                          Display Screen
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-1 bg-black/35 p-1 border border-white/[0.07] rounded-lg">
                          {(
                            [
                              { id: 'NOKIA_CLASSIC', label: 'Nokia Color', swatch: 'bg-[#9AC03D]' },
                              { id: 'NOKIA_SAPPHIRE', label: 'Nokia TFT', swatch: 'bg-[#173A66]' },
                              { id: 'OBSIDIAN', label: 'Obsidian', swatch: 'bg-[#141A29]' },
                              { id: 'CYBER_GRID', label: 'Cyber Grid', swatch: 'bg-[#0F766E]' },
                            ] as { id: DisplayTheme; label: string; swatch: string }[]
                          ).map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => onChangeSettings({ theme: item.id })}
                              className={`flex items-center justify-center gap-1.5 min-h-[38px] py-2 px-2 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${FOCUS_RING} ${
                                settings.theme === item.id
                                  ? 'bg-white/[0.14] text-white'
                                  : 'text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              <span
                                className={`w-2.5 h-2.5 rounded-xs border border-white/25 shrink-0 ${item.swatch}`}
                                aria-hidden="true"
                              />
                              <span className="truncate">{item.label}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <div className="text-xs font-medium text-slate-300 mb-1.5">Speed</div>
                          <div className="grid grid-cols-3 gap-1 bg-black/35 p-1 border border-white/[0.07] rounded-lg">
                            {(
                              [
                                { id: 'CHILL', label: 'Chill' },
                                { id: 'ARCADE', label: 'Std' },
                                { id: 'TURBO', label: 'Turbo' },
                              ] as { id: SpeedPreset; label: string }[]
                            ).map((item) => (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => onChangeSettings({ speed: item.id })}
                                className={`min-h-[36px] py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${FOCUS_RING} ${
                                  settings.speed === item.id
                                    ? 'bg-white/[0.13] text-white'
                                    : 'text-slate-400 hover:text-slate-200'
                                }`}
                              >
                                {item.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <div className="text-xs font-medium text-slate-300 mb-1.5">
                            Arena Edges
                          </div>
                          <div className="grid grid-cols-2 gap-1 bg-black/35 p-1 border border-white/[0.07] rounded-lg">
                            {(
                              [
                                { id: 'SOLID', label: 'Solid Walls' },
                                { id: 'WRAP', label: 'Wrap Around' },
                              ] as { id: WallMode; label: string }[]
                            ).map((item) => (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => onChangeSettings({ walls: item.id })}
                                className={`min-h-[36px] py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${FOCUS_RING} ${
                                  settings.walls === item.id
                                    ? 'bg-white/[0.13] text-white'
                                    : 'text-slate-400 hover:text-slate-200'
                                }`}
                              >
                                {item.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div>
                        <div className="text-xs font-medium text-slate-300 mb-1.5">
                          Arena Layout
                        </div>
                        <div className="grid grid-cols-3 gap-1 bg-black/35 p-1 border border-white/[0.07] rounded-lg">
                          {(
                            [
                              { id: 'OPEN', label: 'Open Field' },
                              { id: 'PILLARS', label: 'Stone Pillars' },
                              { id: 'PORTALS', label: 'Warp Portals' },
                            ] as { id: ArenaMap; label: string }[]
                          ).map((item) => (
                            <button
                              key={item.id}
                              type="button"
                              onClick={() => onChangeSettings({ map: item.id })}
                              className={`min-h-[36px] py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${FOCUS_RING} ${
                                settings.map === item.id
                                  ? 'bg-white/[0.13] text-white'
                                  : 'text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              {item.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div>
                        <div className="text-xs font-medium text-slate-300 mb-1.5">
                          Arena Fruit
                        </div>
                        <div className="grid grid-cols-4 gap-1 bg-black/35 p-1 border border-white/[0.07] rounded-lg">
                          {FRUIT_ORDER.map((fruit) => (
                            <button
                              key={fruit}
                              type="button"
                              onClick={() => onChangeSettings({ fruit })}
                              className={`flex items-center justify-center gap-1.5 min-h-[36px] px-1.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${FOCUS_RING} ${
                                (settings.fruit || 'APPLE') === fruit
                                  ? 'bg-white/[0.14] text-white'
                                  : 'text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              <FruitBadgeIcon fruit={fruit} className="w-3.5 h-3.5 shrink-0" />
                              <span>{FRUIT_META[fruit].label}</span>
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <div className="text-xs font-medium text-slate-300 mb-1.5">
                            Ultra Power-Ups
                          </div>
                          <div className="grid grid-cols-2 gap-1 bg-black/35 p-1 border border-white/[0.07] rounded-lg">
                            <button
                              type="button"
                              onClick={() => onChangeSettings({ powerUpsEnabled: true })}
                              className={`min-h-[36px] py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${FOCUS_RING} ${
                                settings.powerUpsEnabled
                                  ? 'bg-amber-400/20 text-amber-200'
                                  : 'text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              Enabled
                            </button>
                            <button
                              type="button"
                              onClick={() => onChangeSettings({ powerUpsEnabled: false })}
                              className={`min-h-[36px] py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${FOCUS_RING} ${
                                !settings.powerUpsEnabled
                                  ? 'bg-white/[0.13] text-white'
                                  : 'text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              Classic Pure
                            </button>
                          </div>
                        </div>

                        <div>
                          <div className="text-xs font-medium text-slate-300 mb-1.5">
                            Touch Controls
                          </div>
                          <div className="grid grid-cols-3 gap-1 bg-black/35 p-1 border border-white/[0.07] rounded-lg">
                            {(
                              [
                                { id: 'SWIPE', label: 'Flow Swipe' },
                                { id: 'JOYSTICK', label: 'Arc Stick' },
                                { id: 'DPAD', label: 'Cyber Pad' },
                              ] as { id: ControlScheme; label: string }[]
                            ).map((mode) => (
                              <button
                                key={mode.id}
                                type="button"
                                onClick={() => onChangeControlScheme(mode.id)}
                                className={`min-h-[36px] px-1.5 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${FOCUS_RING} ${
                                  controlScheme === mode.id
                                    ? 'bg-amber-400/20 text-amber-200'
                                    : 'text-slate-400 hover:text-slate-200'
                                }`}
                              >
                                {mode.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      {settings.mode === '2P' && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-2 border-t border-white/[0.08]">
                          <div>
                            <div className="text-xs font-medium text-slate-300 mb-1.5">
                              Match Format
                            </div>
                            <div className="grid grid-cols-3 gap-1 bg-black/35 p-1 border border-white/[0.07] rounded-lg">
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
                                  className={`min-h-[36px] py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer ${FOCUS_RING} ${
                                    settings.matchTarget === item.id
                                      ? 'bg-white/[0.13] text-white'
                                      : 'text-slate-400 hover:text-slate-200'
                                  }`}
                                >
                                  {item.label}
                                </button>
                              ))}
                            </div>
                          </div>

                          <div>
                            <div className="text-xs font-medium text-slate-300 mb-1.5">
                              Player 2 Color
                            </div>
                            <div className="flex flex-wrap items-center gap-1.5">
                              {SNAKE_SKIN_ORDER.map((skin) => (
                                <button
                                  key={skin}
                                  type="button"
                                  onClick={() => onChangeSettings({ p2Skin: skin })}
                                  aria-label={`Select Player 2 ${SKIN_SWATCH[skin].label} color`}
                                  className={`w-7 h-7 rounded-lg flex items-center justify-center border transition-all cursor-pointer ${FOCUS_RING} ${
                                    p2ResolvedSkin === skin
                                      ? 'border-white bg-white/[0.16] scale-105'
                                      : 'border-white/[0.1] bg-black/35 hover:border-white/30'
                                  }`}
                                  title={SKIN_SWATCH[skin].label}
                                >
                                  <span className={`w-3.5 h-3.5 rounded-xs ${SKIN_SWATCH[skin].bg}`} />
                                </button>
                              ))}
                            </div>
                          </div>

                          <div className="sm:col-span-2 flex items-center justify-between gap-2 text-[11px] text-slate-300 bg-black/25 border border-white/[0.06] rounded-lg px-2.5 py-1.5">
                            <span className="inline-flex items-center gap-1.5">
                              <Bluetooth className="w-3.5 h-3.5 text-sky-400 shrink-0" />
                              {bluetoothGamepads.length >= 2
                                ? `Dual Bluetooth Controllers Active: ${bluetoothGamepads[0].name} (P1) & ${bluetoothGamepads[1].name} (P2)`
                                : bluetoothGamepads.length === 1
                                ? `Bluetooth Controller Active (P1): ${bluetoothGamepads[0].name} · Pair a 2nd for P2`
                                : 'Pair 1 or 2 Bluetooth controllers in device Settings (press any button to activate)'}
                            </span>
                          </div>
                        </div>
                      )}

                      {/* Equipped Viper Summary Strip */}
                      <div className="pt-2.5 border-t border-white/[0.08] flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <span
                            className={`w-4 h-4 rounded-xs shrink-0 ${activeSkinInfo.bg}`}
                            aria-hidden="true"
                          />
                          <div className="text-xs text-slate-300 truncate">
                            <strong className="text-white">{playerName.trim() || 'Viper'}</strong> ·{' '}
                            {activeSkinInfo.label} ·{' '}
                            {PATTERN_OPTIONS.find((p) => p.id === playerCustomization.pattern)?.label}{' '}
                            · {HEAD_OPTIONS.find((h) => h.id === playerCustomization.headStyle)?.label}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setActiveTab('STUDIO')}
                          className={`px-3 py-1.5 text-xs font-semibold text-amber-300 hover:text-amber-200 bg-amber-400/10 hover:bg-amber-400/20 border border-amber-400/30 rounded-lg cursor-pointer whitespace-nowrap shrink-0 transition-colors ${FOCUS_RING}`}
                        >
                          Customize Snake
                        </button>
                      </div>
                    </div>
                  )}

                  {/* TAB 2: SNAKE CUSTOMIZATION STUDIO */}
                  {activeTab === 'STUDIO' && (
                    <div className="flex flex-col gap-3">
                      <div className="relative">
                        <SnakePreviewCanvas
                          customization={playerCustomization}
                          theme={settings.theme}
                          playerName={playerName}
                        />
                        <button
                          type="button"
                          onClick={handleRandomizeSnake}
                          className={`absolute top-2.5 right-2.5 inline-flex items-center gap-1.5 px-2.5 py-1.5 text-[11px] font-semibold bg-[#0B0E16]/85 hover:bg-[#131926] text-amber-300 border border-white/[0.14] rounded-lg backdrop-blur-sm cursor-pointer transition-colors ${FOCUS_RING}`}
                        >
                          <Shuffle className="w-3 h-3" />
                          <span>Randomize</span>
                        </button>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                        <div className="sm:col-span-4">
                          <label
                            htmlFor="studio-callsign"
                            className="block text-xs font-medium text-slate-300 mb-1.5"
                          >
                            Viper Name
                          </label>
                          <input
                            id="studio-callsign"
                            type="text"
                            maxLength={14}
                            value={playerName}
                            onChange={(e) => onChangePlayerName(e.target.value)}
                            placeholder="Your Viper Name"
                            className={`w-full min-h-[38px] px-3 py-2 bg-black/35 border border-white/[0.12] rounded-lg text-xs text-white placeholder:text-slate-500 focus:outline-none focus:border-amber-400 ${FOCUS_RING}`}
                          />
                        </div>

                        <div className="sm:col-span-8">
                          <div className="text-xs font-medium text-slate-300 mb-1.5">
                            Skin Color ({activeSkinInfo.label})
                          </div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            {SNAKE_SKIN_ORDER.map((skin) => (
                              <button
                                key={skin}
                                type="button"
                                onClick={() => onChangePlayerCustomization({ skin })}
                                aria-label={`Select ${SKIN_SWATCH[skin].label} snake color`}
                                className={`w-8 h-8 rounded-lg flex items-center justify-center border transition-all duration-150 cursor-pointer ${FOCUS_RING} ${
                                  playerCustomization.skin === skin
                                    ? 'border-white bg-white/[0.18] scale-105'
                                    : 'border-white/[0.1] bg-black/35 hover:border-white/30'
                                }`}
                                title={SKIN_SWATCH[skin].label}
                              >
                                <span className={`w-4 h-4 rounded-xs ${SKIN_SWATCH[skin].bg}`} />
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div>
                        <div className="text-xs font-medium text-slate-300 mb-1.5">
                          Scale Pattern
                        </div>
                        <div className="grid grid-cols-3 sm:grid-cols-6 gap-1 bg-black/35 p-1 border border-white/[0.07] rounded-lg">
                          {PATTERN_OPTIONS.map((pat) => (
                            <button
                              key={pat.id}
                              type="button"
                              onClick={() => onChangePlayerCustomization({ pattern: pat.id })}
                              className={`min-h-[34px] py-1.5 px-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${FOCUS_RING} ${
                                playerCustomization.pattern === pat.id
                                  ? 'bg-white/[0.15] text-white'
                                  : 'text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              {pat.label}
                            </button>
                          ))}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <div className="text-xs font-medium text-slate-300 mb-1.5">
                            Head Crest
                          </div>
                          <div className="grid grid-cols-4 gap-1 bg-black/35 p-1 border border-white/[0.07] rounded-lg">
                            {HEAD_OPTIONS.map((h) => (
                              <button
                                key={h.id}
                                type="button"
                                onClick={() => onChangePlayerCustomization({ headStyle: h.id })}
                                className={`min-h-[34px] py-1.5 px-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${FOCUS_RING} ${
                                  playerCustomization.headStyle === h.id
                                    ? 'bg-white/[0.15] text-white'
                                    : 'text-slate-400 hover:text-slate-200'
                                }`}
                              >
                                {h.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <div className="text-xs font-medium text-slate-300 mb-1.5">
                            Eye Style
                          </div>
                          <div className="grid grid-cols-4 gap-1 bg-black/35 p-1 border border-white/[0.07] rounded-lg">
                            {EYE_OPTIONS.map((e) => (
                              <button
                                key={e.id}
                                type="button"
                                onClick={() => onChangePlayerCustomization({ eyeStyle: e.id })}
                                className={`min-h-[34px] py-1.5 px-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${FOCUS_RING} ${
                                  playerCustomization.eyeStyle === e.id
                                    ? 'bg-white/[0.15] text-white'
                                    : 'text-slate-400 hover:text-slate-200'
                                }`}
                              >
                                {e.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div>
                        <div className="text-xs font-medium text-slate-300 mb-1.5 flex items-center gap-1.5">
                          <Sparkles className="w-3.5 h-3.5 text-amber-300" />
                          <span>Slither Trail FX</span>
                        </div>
                        <div className="grid grid-cols-5 gap-1 bg-black/35 p-1 border border-white/[0.07] rounded-lg">
                          {TRAIL_OPTIONS.map((tr) => (
                            <button
                              key={tr.id}
                              type="button"
                              onClick={() => onChangePlayerCustomization({ trail: tr.id })}
                              className={`min-h-[34px] py-1.5 px-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${FOCUS_RING} ${
                                playerCustomization.trail === tr.id
                                  ? 'bg-amber-400/20 text-amber-200'
                                  : 'text-slate-400 hover:text-slate-200'
                              }`}
                            >
                              {tr.label}
                            </button>
                          ))}
                        </div>
                      </div>
                    </div>
                  )}

                  {/* TAB 3: MULTIPLAYER & BLUETOOTH */}
                  {activeTab === 'MULTIPLAYER' && (
                    <div className="flex flex-col gap-3.5">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <div>
                          <div className="text-xs font-medium text-slate-300 mb-1.5">
                            Mega Arena Dimensions
                          </div>
                          <div className="grid grid-cols-3 gap-1 bg-black/35 p-1 border border-white/[0.07] rounded-lg">
                            {(
                              [
                                { id: 'LARGE', label: '76×52' },
                                { id: 'MASSIVE', label: '104×72' },
                                { id: 'COLOSSAL', label: '132×90' },
                              ] as { id: MegaArenaSize; label: string }[]
                            ).map((sz) => (
                              <button
                                key={sz.id}
                                type="button"
                                onClick={() => onChangeSettings({ megaSize: sz.id })}
                                className={`min-h-[36px] py-1.5 text-xs font-mono font-medium rounded-md transition-colors cursor-pointer ${FOCUS_RING} ${
                                  settings.megaSize === sz.id
                                    ? 'bg-white/[0.14] text-white'
                                    : 'text-slate-400 hover:text-slate-200'
                                }`}
                              >
                                {sz.label}
                              </button>
                            ))}
                          </div>
                        </div>

                        <div>
                          <div className="text-xs font-medium text-slate-300 mb-1.5">
                            Podium Match Timer
                          </div>
                          <div className="grid grid-cols-3 gap-1 bg-black/35 p-1 border border-white/[0.07] rounded-lg">
                            {(
                              [
                                { id: 90, label: '1:30' },
                                { id: 120, label: '2:00' },
                                { id: 180, label: '3:00' },
                              ] as { id: MegaDuration; label: string }[]
                            ).map((dur) => (
                              <button
                                key={dur.id}
                                type="button"
                                onClick={() => onChangeSettings({ megaDuration: dur.id })}
                                className={`min-h-[36px] py-1.5 text-xs font-mono rounded-md transition-colors cursor-pointer ${FOCUS_RING} ${
                                  settings.megaDuration === dur.id
                                    ? 'bg-white/[0.14] text-white'
                                    : 'text-slate-400 hover:text-slate-200'
                                }`}
                              >
                                {dur.label}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>

                      <div className="pt-3 border-t border-white/[0.08] flex flex-col gap-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <Bluetooth className="w-4 h-4 text-sky-400 shrink-0" />
                            <span className="text-xs font-semibold text-white truncate">
                              Bluetooth Controllers & Wireless Link
                            </span>
                            <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-400 whitespace-nowrap">
                              ·{' '}
                              {!isOnline ? (
                                'Offline · Bots Ready'
                              ) : wsConnected || connectionPhase === 'connected' ? (
                                <>
                                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" aria-hidden="true" />
                                  <span className="text-emerald-300">Arena Online</span>
                                </>
                              ) : connectionPhase === 'connecting' || connectionPhase === 'idle' ? (
                                'Connecting...'
                              ) : (
                                <>
                                  <span className="text-rose-300">HTTP Sync</span>
                                  <button
                                    type="button"
                                    onClick={onReconnectMultiplayer}
                                    className={`px-1.5 py-0.5 text-[10px] font-semibold bg-white/[0.08] hover:bg-white/[0.16] text-amber-300 rounded cursor-pointer ${FOCUS_RING}`}
                                  >
                                    Retry WS
                                  </button>
                                </>
                              )}
                            </span>
                          </div>

                          {bluetoothDevice?.connected && bluetoothDevice.kind === 'BLE' ? (
                            <button
                              type="button"
                              onClick={onDisconnectBluetooth}
                              className={`min-h-[34px] px-3 py-1 text-[11px] font-medium bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-400/35 rounded-lg cursor-pointer whitespace-nowrap ${FOCUS_RING}`}
                            >
                              Paired: {bluetoothDevice.name} (Unpair)
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={onPairBluetooth}
                              disabled={bluetoothScanning}
                              className={`inline-flex items-center gap-1.5 min-h-[34px] px-3 py-1 text-[11px] font-semibold bg-sky-500/15 hover:bg-sky-500/25 text-sky-300 border border-sky-400/35 rounded-lg cursor-pointer whitespace-nowrap disabled:opacity-50 ${FOCUS_RING}`}
                            >
                              <Bluetooth className="w-3.5 h-3.5" />
                              <span>{bluetoothScanning ? 'Scanning...' : 'Scan Bluetooth'}</span>
                            </button>
                          )}
                        </div>

                        <div className="text-[11px] text-slate-400 leading-relaxed flex flex-wrap items-center justify-between gap-2">
                          <span>
                            {bluetoothGamepads.length >= 2
                              ? `2 Bluetooth gamepads active for 2P Duel or Mega! `
                              : bluetoothGamepads.length === 1
                              ? `Bluetooth gamepad ready (${bluetoothGamepads[0].name}). `
                              : ''}
                            To play phone-to-phone (including over Bluetooth tethering or Hotspot), host a room below and join via Nearby Radar, Room Code, or Lobby QR Code.
                          </span>
                          {isEmbeddedIframe() && (
                            <button
                              type="button"
                              onClick={() => {
                                copyTextToClipboard(window.location.href).then((ok) => {
                                  if (ok) {
                                    setCopiedCode(true);
                                    window.setTimeout(() => setCopiedCode(false), 1800);
                                  }
                                });
                              }}
                              className={`inline-flex items-center gap-1 px-2 py-1 text-[10px] font-medium bg-white/[0.06] hover:bg-white/[0.12] text-slate-200 border border-white/[0.1] rounded cursor-pointer whitespace-nowrap ${FOCUS_RING}`}
                            >
                              <Copy className="w-3 h-3" />
                              <span>{copiedCode ? 'URL Copied' : 'Copy Direct URL'}</span>
                            </button>
                          )}
                        </div>

                        {bluetoothStatusMsg && (
                          <div className="text-[11px] text-sky-200 bg-sky-500/10 border border-sky-400/25 rounded-lg px-2.5 py-1.5 leading-relaxed">
                            {bluetoothStatusMsg}
                          </div>
                        )}

                        <div className="flex flex-col sm:flex-row sm:items-center gap-2">
                          <form
                            onSubmit={(e) => {
                              e.preventDefault();
                              if (canJoinCode && !roomBusy) {
                                onJoinMegaRoom(joinCode.trim().toUpperCase());
                              }
                            }}
                            className="flex items-center gap-1.5 w-full sm:flex-1 min-w-0"
                          >
                            <input
                              type="text"
                              maxLength={6}
                              value={joinCode}
                              onChange={(e) =>
                                setJoinCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, ''))
                              }
                              placeholder="Room Code (e.g. VIPR)"
                              className={`flex-1 min-w-0 w-full min-h-[38px] px-3 py-2 bg-black/35 border border-white/[0.12] rounded-lg font-mono text-xs text-white uppercase tracking-wider placeholder:normal-case placeholder:tracking-normal placeholder:text-slate-500 focus:outline-none focus:border-amber-400 ${FOCUS_RING}`}
                            />
                            <button
                              type="submit"
                              disabled={!canJoinCode || roomBusy || !isOnline}
                              className={`min-h-[38px] px-3.5 py-2 text-xs font-semibold bg-white/[0.12] hover:bg-white/[0.2] disabled:bg-white/[0.04] disabled:text-slate-500 disabled:cursor-not-allowed text-white rounded-lg cursor-pointer whitespace-nowrap shrink-0 transition-colors ${FOCUS_RING}`}
                            >
                              {roomBusy ? 'Joining...' : 'Join'}
                            </button>
                          </form>

                          <button
                            type="button"
                            onClick={handleRefreshNearby}
                            className={`inline-flex items-center justify-center gap-1.5 min-h-[38px] px-3.5 py-2 text-xs text-slate-300 hover:text-white bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] rounded-lg cursor-pointer whitespace-nowrap shrink-0 transition-colors ${FOCUS_RING}`}
                            title="Scan Nearby Rooms"
                          >
                            <RefreshCw
                              className={`w-3.5 h-3.5 ${refreshingRooms ? 'animate-spin' : ''}`}
                            />
                            <span>Nearby ({nearbyRooms.length})</span>
                          </button>
                        </div>

                        {nearbyRooms.length > 0 ? (
                          <div className="divide-y divide-white/[0.06] border-t border-white/[0.06] pt-1 max-h-28 overflow-y-auto">
                            {nearbyRooms.map((r) => (
                              <div
                                key={r.code}
                                className="py-2 flex items-center justify-between gap-2 text-xs"
                              >
                                <div className="flex items-center gap-2 min-w-0">
                                  <Radio className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                                  <span className="font-mono font-bold text-amber-300 shrink-0">
                                    {r.code}
                                  </span>
                                  <span className="text-slate-300 truncate">
                                    {r.hostName} · {r.playerCount}/{r.maxPlayers} · {r.arenaSize}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  disabled={r.status !== 'LOBBY' || roomBusy || !isOnline}
                                  onClick={() => onJoinMegaRoom(r.code)}
                                  className={`min-h-[30px] px-3 py-1 text-[11px] font-semibold bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-400/30 rounded-md cursor-pointer disabled:opacity-40 whitespace-nowrap shrink-0 ${FOCUS_RING}`}
                                >
                                  {r.status === 'LOBBY' ? 'Join' : 'In Match'}
                                </button>
                              </div>
                            ))}
                          </div>
                        ) : (
                          hasScannedRooms && (
                            <div className="text-[11px] text-slate-400">
                              No open rooms right now — host an online room or start Quick Mega below.
                            </div>
                          )
                        )}

                        {roomError && (
                          <div className="text-[11px] text-rose-300 bg-rose-500/10 border border-rose-400/25 rounded-lg px-2.5 py-1.5">
                            {roomError}
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Controls Hint */}
                  <div className="pt-2.5 border-t border-white/[0.08] flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                    {settings.mode === '2P' ? (
                      <>
                        <span>
                          <strong className="text-lime-400">P1</strong>{' '}
                          {controlScheme === 'JOYSTICK'
                            ? 'Left Arc Stick or W A S D'
                            : controlScheme === 'DPAD'
                            ? 'Left Cyber Pad or W A S D'
                            : 'Flow Swipe Left or W A S D'}
                        </span>
                        <span>
                          <strong className="text-sky-400">P2</strong>{' '}
                          {controlScheme === 'JOYSTICK'
                            ? 'Right Arc Stick or Arrows'
                            : controlScheme === 'DPAD'
                            ? 'Right Cyber Pad or Arrows'
                            : 'Flow Swipe Right or Arrows'}
                        </span>
                      </>
                    ) : settings.mode === 'MEGA' ? (
                      <>
                        <span>Steer: Flow Swipe, Arc Stick, Cyber Pad, Keys, or Bluetooth</span>
                        <span className="font-mono text-amber-300">Crash Drops +20 Loot</span>
                      </>
                    ) : (
                      <>
                        <span>Steer: Flow Swipe, Arc Stick, Cyber Pad, or Arrow / W A S D</span>
                        <span className="font-mono text-amber-300">
                          {settings.powerUpsEnabled
                            ? 'Combo Streaks + Power-Up Orbs'
                            : 'Golden Orb +30'}
                        </span>
                      </>
                    )}
                  </div>
                </div>

                {/* Primary CTA Row */}
                <div className="flex flex-wrap items-center justify-between gap-2.5 pt-3 border-t border-white/[0.08]">
                  <div className="shrink-0">
                    <PWAInstallButton variant="menu" />
                  </div>

                  {settings.mode === 'MEGA' ? (
                    <div className="w-full sm:w-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-2 ml-auto">
                      <button
                        type="button"
                        onClick={onStartInstantMega}
                        className={`min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2.5 bg-white/[0.08] hover:bg-white/[0.14] text-white border border-white/[0.12] font-display font-semibold text-sm rounded-lg transition-colors cursor-pointer whitespace-nowrap ${FOCUS_RING}`}
                      >
                        <Play className="w-4 h-4 fill-current" />
                        <span>Quick Mega (Bots)</span>
                      </button>
                      <button
                        type="button"
                        disabled={!isOnline || roomBusy}
                        onClick={onCreateMegaRoom}
                        className={`min-h-[42px] inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-amber-400 hover:bg-amber-300 disabled:bg-white/[0.06] disabled:text-slate-500 disabled:cursor-not-allowed text-[#080A0F] font-display font-bold text-sm rounded-lg transition-colors cursor-pointer whitespace-nowrap ${FOCUS_RING}`}
                        title={
                          !isOnline
                            ? 'Online rooms require an internet connection'
                            : 'Host an online multiplayer room'
                        }
                      >
                        <Plus className="w-4 h-4" />
                        <span>
                          {!isOnline
                            ? 'Host Online (Offline)'
                            : roomBusy
                            ? 'Creating Room...'
                            : 'Host Online Room'}
                        </span>
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={onStartGame}
                      className={`w-full sm:w-auto min-h-[42px] inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-amber-400 hover:bg-amber-300 text-[#080A0F] font-display font-bold text-sm rounded-lg transition-colors cursor-pointer whitespace-nowrap ml-auto ${FOCUS_RING}`}
                    >
                      <Play className="w-4 h-4 fill-current" />
                      <span>Start Match</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (gameState === 'PAUSED') {
    return (
      <div className="absolute inset-0 bg-black/65 backdrop-blur-sm z-10 overflow-y-auto overscroll-contain">
        <div className="min-h-full w-full flex items-center justify-center p-4">
          <div className="w-full max-w-xs bg-[#0F1420]/96 border border-white/[0.11] rounded-2xl p-5 text-center shadow-2xl">
            <h2 className="font-display text-xl font-bold text-white">Game Paused</h2>
            <p className="text-xs text-slate-400 mt-1">Press Space or P to resume</p>
            <div className="mt-5 flex flex-col gap-2">
              <button
                type="button"
                onClick={onResume}
                className={`w-full min-h-[42px] py-2.5 bg-amber-400 hover:bg-amber-300 text-[#080A0F] font-semibold text-sm rounded-lg transition-colors cursor-pointer ${FOCUS_RING}`}
              >
                Resume
              </button>
              <button
                type="button"
                onClick={onRestart}
                className={`w-full min-h-[40px] py-2 bg-white/[0.06] hover:bg-white/[0.12] text-slate-200 border border-white/[0.08] text-sm rounded-lg transition-colors cursor-pointer ${FOCUS_RING}`}
              >
                Restart
              </button>
              <button
                type="button"
                onClick={onMainMenu}
                className={`w-full min-h-[40px] py-2 bg-transparent hover:bg-white/[0.05] text-slate-400 hover:text-slate-200 text-sm rounded-lg transition-colors cursor-pointer ${FOCUS_RING}`}
              >
                Main Menu
              </button>
            </div>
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
        ? 'text-sky-300'
        : 'text-slate-200';

    return (
      <div className="absolute inset-0 bg-black/68 backdrop-blur-sm z-10 overflow-y-auto overscroll-contain">
        <div className="min-h-full w-full flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#0F1420]/96 border border-white/[0.11] rounded-2xl p-5 text-center shadow-2xl">
            <h2 className={`font-display text-xl font-bold ${accent}`}>{headline}</h2>
            <p className="text-xs text-slate-300 mt-1.5">{roundOutcome.reason}</p>

            <div className="mt-4 py-3 px-4 bg-black/35 border border-white/[0.07] rounded-xl flex items-center justify-center gap-6 font-display text-2xl font-bold tabular-nums">
              <span className="text-amber-400">{p1RoundWins}</span>
              <span className="text-slate-500 text-sm">—</span>
              <span className="text-sky-400">{p2RoundWins}</span>
            </div>

            <button
              type="button"
              onClick={onNextRound}
              className={`mt-5 w-full min-h-[42px] inline-flex items-center justify-center gap-2 py-2.5 bg-amber-400 hover:bg-amber-300 text-[#080A0F] font-semibold text-sm rounded-lg transition-colors cursor-pointer ${FOCUS_RING}`}
            >
              <span>Next Round</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <p className="text-[11px] font-mono text-slate-400 mt-2">Press Space or Enter</p>
          </div>
        </div>
      </div>
    );
  }

  if (gameState === 'GAME_OVER') {
    if (settings.mode === 'MEGA') {
      const standings: MegaStanding[] =
        roomState?.standings && roomState.standings.length > 0
          ? roomState.standings
          : megaStandings;
      const first = standings[0];
      const second = standings[1];
      const third = standings[2];
      const isOnlineRoom = Boolean(roomState);
      const isHost = !isOnlineRoom || roomState?.hostId === localPlayerId;
      const myStanding = standings.find((s) => s.playerId === localPlayerId);

      return (
        <div className="absolute inset-0 bg-black/75 backdrop-blur-md z-10 overflow-y-auto overscroll-contain">
          <div className="min-h-full w-full flex items-center justify-center p-3 sm:p-6">
            <div className="w-full max-w-2xl bg-[#0F1420]/96 border border-white/[0.12] rounded-2xl p-5 sm:p-6 shadow-2xl">
              <div className="text-center">
                <h2 className="font-display text-2xl sm:text-3xl font-extrabold text-white text-balance">
                  Championship Podium
                </h2>
                <p className="text-xs text-slate-300 mt-1">
                  {roundOutcome.reason || 'Mega Royale Standings'}
                  {myStanding ? ` · You finished #${myStanding.rank}` : ''}
                </p>
              </div>

              <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-4 items-end">
                <div className="flex flex-col items-center min-w-0">
                  {second ? (
                    <>
                      <Medal className="w-5 h-5 text-slate-300 mb-1" />
                      <div className="font-display text-xs sm:text-sm font-bold text-white truncate max-w-full">
                        {second.name}
                      </div>
                      <div className="text-[11px] font-mono text-slate-400 tabular-nums mb-2">
                        {second.score} pts
                      </div>
                    </>
                  ) : (
                    <div className="text-xs text-slate-500 mb-2">—</div>
                  )}
                  <div className="w-full h-24 rounded-t-xl bg-slate-400/15 border border-slate-300/30 flex flex-col items-center justify-center">
                    <span className="font-display text-xl font-extrabold text-slate-200">2nd</span>
                    <span className="text-[11px] text-slate-400">Silver</span>
                  </div>
                </div>

                <div className="flex flex-col items-center min-w-0">
                  {first ? (
                    <>
                      <Crown className="w-6 h-6 text-amber-400 mb-1" />
                      <div className="font-display text-sm sm:text-base font-extrabold text-amber-300 truncate max-w-full">
                        {first.name}
                      </div>
                      <div className="text-xs font-mono text-amber-200/80 tabular-nums mb-2">
                        {first.score} pts
                      </div>
                    </>
                  ) : (
                    <div className="text-xs text-slate-500 mb-2">—</div>
                  )}
                  <div className="w-full h-32 rounded-t-xl bg-amber-400/18 border border-amber-400/50 flex flex-col items-center justify-center">
                    <span className="font-display text-2xl font-extrabold text-amber-300">1st</span>
                    <span className="text-[11px] text-amber-200">Champion</span>
                  </div>
                </div>

                <div className="flex flex-col items-center min-w-0">
                  {third ? (
                    <>
                      <Award className="w-5 h-5 text-orange-300 mb-1" />
                      <div className="font-display text-xs sm:text-sm font-bold text-white truncate max-w-full">
                        {third.name}
                      </div>
                      <div className="text-[11px] font-mono text-slate-400 tabular-nums mb-2">
                        {third.score} pts
                      </div>
                    </>
                  ) : (
                    <div className="text-xs text-slate-500 mb-2">—</div>
                  )}
                  <div className="w-full h-20 rounded-t-xl bg-orange-400/12 border border-orange-400/30 flex flex-col items-center justify-center">
                    <span className="font-display text-lg font-extrabold text-orange-300">3rd</span>
                    <span className="text-[11px] text-orange-200/80">Bronze</span>
                  </div>
                </div>
              </div>

              <div className="mt-4 border border-white/[0.08] rounded-xl bg-black/35 divide-y divide-white/[0.06] max-h-44 overflow-y-auto">
                {standings.map((s) => (
                  <div
                    key={s.snakeId}
                    className={`px-3.5 py-2 flex items-center justify-between text-xs ${
                      s.playerId === localPlayerId ? 'bg-amber-400/10' : ''
                    }`}
                  >
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="font-mono font-bold text-slate-400 w-6 tabular-nums shrink-0">
                        #{s.rank}
                      </span>
                      <span
                        className={`w-2.5 h-2.5 rounded-xs shrink-0 ${
                          SKIN_SWATCH[s.skin]?.bg || 'bg-lime-400'
                        }`}
                      />
                      <span className="font-medium text-white truncate">{s.name}</span>
                      {s.isBot && (
                        <span className="text-[10px] font-mono text-slate-500 shrink-0">BOT</span>
                      )}
                    </div>
                    <div className="flex items-center gap-3 font-mono tabular-nums text-slate-300 shrink-0">
                      <span className="hidden sm:inline text-slate-400">Len {s.length}</span>
                      <span className="font-bold text-amber-300">{s.score} pts</span>
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                {!isOnlineRoom ? (
                  <button
                    type="button"
                    onClick={onStartInstantMega}
                    className={`flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 py-2.5 bg-amber-400 hover:bg-amber-300 text-[#080A0F] font-semibold text-sm rounded-lg transition-colors cursor-pointer whitespace-nowrap ${FOCUS_RING}`}
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Play Again</span>
                  </button>
                ) : isHost ? (
                  <button
                    type="button"
                    onClick={onReturnToLobby}
                    className={`flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 py-2.5 bg-amber-400 hover:bg-amber-300 text-[#080A0F] font-semibold text-sm rounded-lg transition-colors cursor-pointer whitespace-nowrap ${FOCUS_RING}`}
                  >
                    <RotateCcw className="w-4 h-4" />
                    <span>Back to Lobby</span>
                  </button>
                ) : (
                  <div className="flex-1 py-2.5 px-4 text-center text-xs text-slate-400 bg-white/[0.04] border border-white/[0.08] rounded-lg">
                    Waiting for Host to start rematch...
                  </div>
                )}
                <button
                  type="button"
                  onClick={onMainMenu}
                  className={`min-h-[42px] px-4 py-2.5 bg-white/[0.06] hover:bg-white/[0.12] text-slate-200 border border-white/[0.08] text-sm rounded-lg transition-colors cursor-pointer whitespace-nowrap ${FOCUS_RING}`}
                >
                  Main Menu
                </button>
              </div>
            </div>
          </div>
        </div>
      );
    }

    if (settings.mode === '1P') {
      return (
        <div className="absolute inset-0 bg-black/68 backdrop-blur-sm z-10 overflow-y-auto overscroll-contain">
          <div className="min-h-full w-full flex items-center justify-center p-4">
            <div className="w-full max-w-sm bg-[#0F1420]/96 border border-white/[0.11] rounded-2xl p-5 text-center shadow-2xl">
              <h2 className="font-display text-2xl font-bold text-rose-400">Run Ended</h2>
              <p className="text-xs text-slate-400 mt-1">{roundOutcome.reason}</p>

              <div className="mt-4 grid grid-cols-3 gap-2 bg-black/35 border border-white/[0.07] rounded-xl p-3">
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
                  className="mt-4 p-3 bg-amber-400/10 border border-amber-400/30 rounded-xl text-left"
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
                      className={`w-24 min-h-[38px] px-3 py-1.5 bg-[#080A0F] border border-white/[0.15] rounded-lg font-display font-bold text-sm text-center text-white tracking-widest uppercase focus:outline-none focus:border-amber-400 ${FOCUS_RING}`}
                      aria-label="3-letter player initials"
                      autoFocus
                    />
                    <button
                      type="submit"
                      className={`flex-1 min-h-[38px] py-1.5 px-3 bg-amber-400 hover:bg-amber-300 text-[#080A0F] text-xs font-semibold rounded-lg cursor-pointer ${FOCUS_RING}`}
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
                  className={`flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 py-2.5 bg-amber-400 hover:bg-amber-300 text-[#080A0F] font-semibold text-sm rounded-lg transition-colors cursor-pointer whitespace-nowrap ${FOCUS_RING}`}
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Play Again</span>
                </button>
                <button
                  type="button"
                  onClick={onMainMenu}
                  className={`min-h-[42px] px-4 py-2.5 bg-white/[0.06] hover:bg-white/[0.12] text-slate-200 border border-white/[0.08] text-sm rounded-lg transition-colors cursor-pointer whitespace-nowrap ${FOCUS_RING}`}
                >
                  Main Menu
                </button>
              </div>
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
        ? 'text-sky-300'
        : 'text-white';

    return (
      <div className="absolute inset-0 bg-black/68 backdrop-blur-sm z-10 overflow-y-auto overscroll-contain">
        <div className="min-h-full w-full flex items-center justify-center p-4">
          <div className="w-full max-w-sm bg-[#0F1420]/96 border border-white/[0.11] rounded-2xl p-5 text-center shadow-2xl">
            <h2 className={`font-display text-xl sm:text-2xl font-bold ${championColor}`}>
              {championText}
            </h2>
            <p className="text-xs text-slate-300 mt-1">{roundOutcome.reason}</p>

            <div className="mt-4 py-3 px-4 bg-black/35 border border-white/[0.07] rounded-xl">
              <div className="flex items-center justify-between text-xs text-slate-400 mb-1.5">
                <span>Player 1</span>
                <span>Rounds</span>
                <span>Player 2</span>
              </div>
              <div className="flex items-center justify-between font-display text-2xl font-bold tabular-nums">
                <span className="text-amber-400">{p1RoundWins}</span>
                <span className="text-slate-600 text-sm">—</span>
                <span className="text-sky-400">{p2RoundWins}</span>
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
                className={`flex-1 min-h-[42px] inline-flex items-center justify-center gap-1.5 py-2.5 bg-amber-400 hover:bg-amber-300 text-[#080A0F] font-semibold text-sm rounded-lg transition-colors cursor-pointer whitespace-nowrap ${FOCUS_RING}`}
              >
                <RotateCcw className="w-4 h-4" />
                <span>Rematch</span>
              </button>
              <button
                type="button"
                onClick={onMainMenu}
                className={`min-h-[42px] px-4 py-2.5 bg-white/[0.06] hover:bg-white/[0.12] text-slate-200 border border-white/[0.08] text-sm rounded-lg transition-colors cursor-pointer whitespace-nowrap ${FOCUS_RING}`}
              >
                Main Menu
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return null;
};
