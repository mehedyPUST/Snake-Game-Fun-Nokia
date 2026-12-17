import {
  ControlScheme,
  DuelStats,
  GameSettings,
  HighScoreEntry,
  MegaStats,
  SnakeCustomization,
  SnakeSkinId,
} from '../types/game';

const HIGH_SCORES_KEY = 'viper_grid_high_scores_v1';
const PREFS_KEY = 'viper_grid_prefs_v1';
const DUEL_STATS_KEY = 'viper_grid_duel_stats_v1';
const MEGA_STATS_KEY = 'viper_grid_mega_stats_v1';
const PROFILE_KEY = 'viper_grid_profile_v1';

export interface UserPrefs {
  muted: boolean;
  crtEnabled: boolean;
  controlScheme: ControlScheme;
  settings: GameSettings;
}

export interface PlayerProfile {
  name: string;
  skin: SnakeSkinId;
  customization: SnakeCustomization;
}

export const DEFAULT_CUSTOMIZATION: SnakeCustomization = {
  skin: 'AZURE',
  pattern: 'SOLID_GLOSS',
  headStyle: 'CLASSIC',
  eyeStyle: 'CUTE',
  trail: 'NONE',
};

const DEFAULT_HIGH_SCORES: HighScoreEntry[] = [
  { id: 'def-1', initials: 'ACE', score: 240, speed: 'ARCADE', walls: 'SOLID', date: '2026-01-15' },
  { id: 'def-2', initials: 'VIP', score: 180, speed: 'ARCADE', walls: 'SOLID', date: '2026-01-12' },
  { id: 'def-3', initials: 'NEO', score: 140, speed: 'TURBO', walls: 'WRAP', date: '2026-01-10' },
  { id: 'def-4', initials: 'PIX', score: 100, speed: 'CHILL', walls: 'SOLID', date: '2026-01-08' },
  { id: 'def-5', initials: 'ARC', score: 70, speed: 'CHILL', walls: 'WRAP', date: '2026-01-04' },
];

export const DEFAULT_SETTINGS: GameSettings = {
  mode: '1P',
  speed: 'ARCADE',
  walls: 'SOLID',
  map: 'OPEN',
  matchTarget: 3,
  theme: 'NOKIA_CLASSIC',
  fruit: 'APPLE',
  megaSize: 'MASSIVE',
  megaDuration: 120,
  powerUpsEnabled: true,
  p2Skin: 'AZURE',
};

export function loadHighScores(): HighScoreEntry[] {
  try {
    const raw = localStorage.getItem(HIGH_SCORES_KEY);
    if (!raw) return DEFAULT_HIGH_SCORES;
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) return DEFAULT_HIGH_SCORES;
    return parsed.slice(0, 5);
  } catch {
    return DEFAULT_HIGH_SCORES;
  }
}

export function saveHighScore(entry: Omit<HighScoreEntry, 'id' | 'date'>): HighScoreEntry[] {
  const existing = loadHighScores();
  const next: HighScoreEntry = {
    ...entry,
    initials: entry.initials.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3) || 'PLY',
    id: `hs-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    date: new Date().toISOString().slice(0, 10),
  };
  const updated = [...existing, next]
    .sort((a, b) => b.score - a.score)
    .slice(0, 5);
  try {
    localStorage.setItem(HIGH_SCORES_KEY, JSON.stringify(updated));
  } catch {
    // Ignore quota errors
  }
  return updated;
}

export function qualifiesForHighScore(score: number, scores: HighScoreEntry[]): boolean {
  if (score <= 0) return false;
  if (scores.length < 5) return true;
  return score > scores[scores.length - 1].score;
}

export function loadPrefs(): UserPrefs {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) {
      return {
        muted: false,
        crtEnabled: true,
        controlScheme: 'SWIPE',
        settings: DEFAULT_SETTINGS,
      };
    }
    const parsed = JSON.parse(raw);
    const rawFruit = parsed.settings?.fruit;
    const validFruits = ['APPLE', 'CHERRY', 'STRAWBERRY', 'BANANA', 'WATERMELON', 'GRAPES', 'PINEAPPLE', 'MIXED'];
    const sanitizedFruit = validFruits.includes(rawFruit) ? rawFruit : DEFAULT_SETTINGS.fruit;
    const rawScheme = parsed.controlScheme;
    const sanitizedScheme: ControlScheme =
      rawScheme === 'DPAD' || rawScheme === 'JOYSTICK' || rawScheme === 'SWIPE'
        ? rawScheme
        : 'SWIPE';
    return {
      muted: Boolean(parsed.muted),
      crtEnabled: parsed.crtEnabled !== undefined ? Boolean(parsed.crtEnabled) : true,
      controlScheme: sanitizedScheme,
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings || {}),
        fruit: sanitizedFruit,
      },
    };
  } catch {
    return {
      muted: false,
      crtEnabled: true,
      controlScheme: 'SWIPE',
      settings: DEFAULT_SETTINGS,
    };
  }
}

export function savePrefs(prefs: UserPrefs): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore storage errors
  }
}

export function loadDuelStats(): DuelStats {
  try {
    const raw = localStorage.getItem(DUEL_STATS_KEY);
    if (!raw) return { p1MatchWins: 0, p2MatchWins: 0, draws: 0 };
    const parsed = JSON.parse(raw);
    return {
      p1MatchWins: Number(parsed.p1MatchWins) || 0,
      p2MatchWins: Number(parsed.p2MatchWins) || 0,
      draws: Number(parsed.draws) || 0,
    };
  } catch {
    return { p1MatchWins: 0, p2MatchWins: 0, draws: 0 };
  }
}

export function saveDuelStats(stats: DuelStats): void {
  try {
    localStorage.setItem(DUEL_STATS_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage errors
  }
}

export function loadMegaStats(): MegaStats {
  try {
    const raw = localStorage.getItem(MEGA_STATS_KEY);
    if (!raw) return { firstPlace: 0, secondPlace: 0, thirdPlace: 0, matchesPlayed: 0 };
    const parsed = JSON.parse(raw);
    return {
      firstPlace: Number(parsed.firstPlace) || 0,
      secondPlace: Number(parsed.secondPlace) || 0,
      thirdPlace: Number(parsed.thirdPlace) || 0,
      matchesPlayed: Number(parsed.matchesPlayed) || 0,
    };
  } catch {
    return { firstPlace: 0, secondPlace: 0, thirdPlace: 0, matchesPlayed: 0 };
  }
}

export function saveMegaStats(stats: MegaStats): void {
  try {
    localStorage.setItem(MEGA_STATS_KEY, JSON.stringify(stats));
  } catch {
    // Ignore storage errors
  }
}

export function loadPlayerProfile(): PlayerProfile {
  try {
    const raw = localStorage.getItem(PROFILE_KEY);
    if (!raw) {
      return {
        name: `Viper-${Math.floor(10 + Math.random() * 89)}`,
        skin: DEFAULT_CUSTOMIZATION.skin,
        customization: { ...DEFAULT_CUSTOMIZATION },
      };
    }
    const parsed = JSON.parse(raw);
    const skin: SnakeSkinId = parsed.customization?.skin || parsed.skin || 'LIME';
    const customization: SnakeCustomization = {
      ...DEFAULT_CUSTOMIZATION,
      ...(parsed.customization || {}),
      skin,
    };
    return {
      name:
        typeof parsed.name === 'string' && parsed.name.trim()
          ? parsed.name.trim().slice(0, 14)
          : 'Viper',
      skin,
      customization,
    };
  } catch {
    return {
      name: 'Viper',
      skin: 'LIME',
      customization: { ...DEFAULT_CUSTOMIZATION },
    };
  }
}

export function savePlayerProfile(profile: PlayerProfile): void {
  try {
    localStorage.setItem(PROFILE_KEY, JSON.stringify(profile));
  } catch {
    // Ignore storage errors
  }
}
