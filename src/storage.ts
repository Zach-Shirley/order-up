import { emptyStats, type Stats } from './progress';

const KEY = 'order-up:v2';
const OLD_KEY = 'order-up:v1';

export interface Settings {
  muted: boolean;
  /** 0 to 1. */
  music: number;
  /** 0 to 1. */
  sfx: number;
  /** Calmer reactions: no screen shake or flashing. */
  calm: boolean;
}

export interface DailyRecord {
  date: string;
  score: number;
  /** Tier of each serve, in order. */
  tiers: string[];
}

export interface Saved {
  settings: Settings;
  stats: Stats;
  /** Trophy id -> when it was earned (ms since epoch). */
  trophies: Record<string, number>;
  /** Best result for the most recent Daily Shift played. */
  daily: DailyRecord | null;
  tutorialDone: boolean;
}

export function defaults(): Saved {
  return {
    settings: { muted: false, music: 0.7, sfx: 0.8, calm: false },
    stats: emptyStats(),
    trophies: {},
    daily: null,
    tutorialDone: false,
  };
}

const num = (v: unknown, fallback: number, min = 0, max = Number.MAX_SAFE_INTEGER) => {
  const n = Number(v);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
};

/** Rebuild a save from whatever was stored, ignoring anything malformed. */
export function parse(raw: string | null, oldRaw: string | null = null): Saved {
  const out = defaults();
  try {
    if (raw) {
      const p = JSON.parse(raw) as Partial<Saved>;
      const s = (p.settings ?? {}) as Partial<Settings>;
      out.settings = {
        muted: Boolean(s.muted),
        music: num(s.music, out.settings.music, 0, 1),
        sfx: num(s.sfx, out.settings.sfx, 0, 1),
        calm: Boolean(s.calm),
      };
      const stats = (p.stats ?? {}) as Record<string, unknown>;
      for (const key of Object.keys(out.stats) as (keyof Stats)[]) out.stats[key] = Math.floor(num(stats[key], 0));
      if (p.trophies && typeof p.trophies === 'object') {
        for (const [id, when] of Object.entries(p.trophies)) out.trophies[id] = num(when, 0);
      }
      const d = p.daily;
      if (d && typeof d.date === 'string' && Array.isArray(d.tiers)) {
        const known = ['perfect', 'meh', 'upset', 'outraged', 'meltdown'];
        out.daily = { date: d.date, score: Math.floor(num(d.score, 0)), tiers: d.tiers.map(String).filter((t) => known.includes(t)) };
      }
      out.tutorialDone = Boolean(p.tutorialDone);
    } else if (oldRaw) {
      // v1 only knew a high score, best day and mute.
      const p = JSON.parse(oldRaw) as { highScore?: unknown; bestDay?: unknown; muted?: unknown };
      out.stats.highScore = Math.floor(num(p.highScore, 0));
      out.stats.bestDay = Math.floor(num(p.bestDay, 0));
      out.settings.muted = Boolean(p.muted);
      out.tutorialDone = out.stats.bestDay > 0;
    }
  } catch {
    return defaults();
  }
  return out;
}

export function load(): Saved {
  try {
    return parse(localStorage.getItem(KEY), localStorage.getItem(OLD_KEY));
  } catch {
    return defaults();
  }
}

export function save(data: Saved): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Private mode or blocked storage: the game still works, it just won't remember.
  }
}

export function wipe(): void {
  try {
    localStorage.removeItem(KEY);
    localStorage.removeItem(OLD_KEY);
    localStorage.removeItem('order-up:career');
  } catch {
    // nothing to do
  }
}
