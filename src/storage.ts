const KEY = 'order-up:v1';

export interface Saved {
  highScore: number;
  bestDay: number;
  muted: boolean;
}

const DEFAULTS: Saved = { highScore: 0, bestDay: 0, muted: false };

export function load(): Saved {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULTS };
    const parsed = JSON.parse(raw) as Partial<Saved>;
    return {
      highScore: Number(parsed.highScore) || 0,
      bestDay: Number(parsed.bestDay) || 0,
      muted: Boolean(parsed.muted),
    };
  } catch {
    return { ...DEFAULTS };
  }
}

export function save(data: Saved): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    // Private mode or blocked storage: the game still works, it just won't remember.
  }
}
