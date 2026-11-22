import type { Verdict } from './compare';

export const START_LIVES = 3;
export const MAX_LIVES = 3;

export interface ServeResult {
  points: number;
  lifeLost: boolean;
  /** Streak after this serve (consecutive perfect sandwiches). */
  streak: number;
  speedBonus: number;
  multiplier: number;
}

/** 50 points for serving within 3 s, fading to 0 at 15 s. */
export function speedBonus(buildSeconds: number): number {
  if (buildSeconds <= 3) return 50;
  if (buildSeconds >= 15) return 0;
  return Math.round(50 * (1 - (buildSeconds - 3) / 12));
}

/** 1x, then +0.25x for each perfect sandwich in a row before this one, up to 2x. */
export function streakMultiplier(streakBefore: number): number {
  return 1 + 0.25 * Math.min(Math.max(streakBefore, 0), 4);
}

export function scoreServe(verdict: Verdict, buildSeconds: number, streakBefore: number): ServeResult {
  switch (verdict.tier) {
    case 'perfect': {
      const bonus = speedBonus(buildSeconds);
      const multiplier = streakMultiplier(streakBefore);
      return { points: Math.round((100 + bonus) * multiplier), lifeLost: false, streak: streakBefore + 1, speedBonus: bonus, multiplier };
    }
    case 'meh':
      return { points: 40, lifeLost: false, streak: 0, speedBonus: 0, multiplier: 1 };
    case 'upset':
      return { points: 10, lifeLost: false, streak: 0, speedBonus: 0, multiplier: 1 };
    case 'outraged':
    case 'meltdown':
      return { points: 0, lifeLost: true, streak: 0, speedBonus: 0, multiplier: 1 };
  }
}

/** End-of-day bonus; a spotless day (no lives lost) pays double. */
export function dayBonus(day: number, livesLostToday: number): number {
  return 100 * day * (livesLostToday === 0 ? 2 : 1);
}

/** You earn one life back after each day, up to the max. */
export function livesAfterDay(lives: number): number {
  return Math.min(MAX_LIVES, lives + 1);
}
