/**
 * A career in progress, saved as it happens so closing the tab never costs a run.
 * Pure data and functions, apart from the three localStorage calls at the bottom.
 */
import type { Customer, Run } from './game';
import { noPerks, type Owned } from './perks';
import { mulberry32 } from './rng';
import { dayBonus } from './scoring';

const KEY = 'order-up:career';

/** How far into a day the player got. Saved after every order taken and every sandwich served. */
export interface DayProgress {
  served: Customer[];
  /** Customers who left because the player closed the game while holding their order. */
  missed: number;
  /** Orders being held right now. */
  held: number;
  perfects: number;
  livesAtStart: number;
  walletAtStart: number;
  checksLeft: number;
  shieldLeft: number;
  shieldsUsed: number;
  aided: boolean;
  lostRegulars: string[];
}

export interface CareerSave {
  v: 1;
  /** 'day' opens (or carries on) `run.day`; 'shop' goes back to the shop after it. */
  phase: 'day' | 'shop';
  run: Omit<Run, 'rng'>;
  progress: DayProgress | null;
  /** Best score when this career began, so the result can still say "new best". */
  bestBefore: number;
}

/** A plain copy of the run, safe to turn into JSON. */
export function snapshot(run: Run, phase: CareerSave['phase'], progress: DayProgress | null, bestBefore: number): CareerSave {
  const { rng: _rng, ...rest } = run;
  // Each regular is stored once, with the run; a customer's link to theirs isn't needed again.
  const served = progress?.served.map((c) => ({ ...c, regular: undefined }));
  return structuredClone({ v: 1, phase, run: rest, progress: progress && { ...progress, served: served! }, bestBefore });
}

/**
 * Pick a saved day up again. Whoever was waiting has gone: their orders were on screen once and can't be
 * re-read, so they count as missed (no points, no tip, no life lost) and the streak starts over.
 */
export function carryOn(save: CareerSave, seed: number): { run: Run; progress: DayProgress | null } {
  const copy = structuredClone(save);
  const run: Run = { ...copy.run, rng: mulberry32(seed) };
  const p = copy.progress;
  if (p && p.held > 0) {
    p.missed += p.held;
    p.held = 0;
    run.streak = 0;
  }
  return { run, progress: p };
}

/** The day bonus when some customers left because the game was closed: only their share is lost, and it can't be doubled. */
export const bonusFor = (day: number, livesLost: number, missed: number, customers: number): number =>
  missed ? Math.round((dayBonus(day, Math.max(1, livesLost)) * Math.max(0, customers - missed)) / customers) : dayBonus(day, livesLost);

const finite = (...n: unknown[]) => n.every((x) => typeof x === 'number' && Number.isFinite(x) && x >= 0);

/** Read a stored career, or null if there is none or it makes no sense. */
export function parseCareer(raw: string | null): CareerSave | null {
  if (!raw) return null;
  try {
    const s = JSON.parse(raw) as CareerSave;
    const r = s?.run;
    if (s?.v !== 1 || (s.phase !== 'day' && s.phase !== 'shop') || r?.mode !== 'career') return null;
    if (!finite(r.day, r.score, r.lives, r.streak, r.wallet, r.tipsEarned, s.bestBefore) || r.day < 1 || r.lives < 1) return null;
    if (![r.regulars, r.stars, r.reviews, r.tiers, r.recentNames].every(Array.isArray)) return null;
    if (r.regulars.some((g) => !g?.order?.bread || !g.face || !g.name)) return null;
    const owned = noPerks();
    for (const k of Object.keys(owned) as (keyof Owned)[]) if (finite(r.owned?.[k])) owned[k] = r.owned[k];
    r.owned = owned;
    const p = s.progress;
    if (p) {
      if (!finite(p.missed, p.held, p.perfects, p.livesAtStart, p.walletAtStart, p.checksLeft, p.shieldLeft, p.shieldsUsed)) return null;
      if (!Array.isArray(p.lostRegulars) || !Array.isArray(p.served) || p.served.some((c) => !c?.verdict || !c.face)) return null;
    }
    return s;
  } catch {
    return null;
  }
}

export function loadCareer(): CareerSave | null {
  try {
    return parseCareer(localStorage.getItem(KEY));
  } catch {
    return null;
  }
}
export function storeCareer(s: CareerSave): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(s));
  } catch {
    // Private mode or full storage: play on without it.
  }
}
export function clearCareer(): void {
  try {
    localStorage.removeItem(KEY);
  } catch {
    // nothing to do
  }
}
