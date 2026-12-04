import type { Tier, Verdict } from './compare';

export const START_LIVES = 3;
export const BASE_MAX_LIVES = 3;

/** Things about this particular serve that bend the numbers. All default to off. */
export interface ServeOptions {
  /** A food critic: points doubled, tips tripled. */
  critic?: boolean;
  /** A regular: tips doubled. */
  regular?: boolean;
  /** A regular said only "the usual" and the player didn't ask for a reminder. */
  usualRemembered?: boolean;
  /** Free Pickle Policy perk: a one-slip sandwich doesn't break the streak. */
  forgiving?: boolean;
  /** Free Pickle Policy level 2: a one-slip sandwich pays a full tip and 70 points. */
  generousSlips?: boolean;
  /** Brass Service Bell: how many sandwiches in a row the multiplier keeps counting (default 4, so x2). */
  streakCap?: number;
  /** Calming Tea perk is available: an outrage costs the tea instead of a life. */
  shield?: boolean;
  /** Bigger Tip Jar perk level (each level +25% tips). */
  tipLevel?: number;
}

export interface ServeResult {
  points: number;
  lifeLost: boolean;
  shieldUsed: boolean;
  /** Streak after this serve (consecutive perfect sandwiches). */
  streak: number;
  speedBonus: number;
  multiplier: number;
  /** Dollars into the tip jar. */
  tip: number;
}

/** 50 points for serving within 3 s, fading to 0 at 15 s. */
export function speedBonus(buildSeconds: number): number {
  if (buildSeconds <= 3) return 50;
  if (buildSeconds >= 15) return 0;
  return Math.round(50 * (1 - (buildSeconds - 3) / 12));
}

/** 1x, then +0.25x for each perfect sandwich in a row before this one, up to 2x (more with the bell). */
export function streakMultiplier(streakBefore: number, cap = 4): number {
  return 1 + 0.25 * Math.min(Math.max(streakBefore, 0), cap);
}

export const USUAL_BONUS = 50;

function tipFor(tier: Tier, speed: number, o: ServeOptions): number {
  let tip = tier === 'perfect' ? 3 + (speed >= 25 ? 1 : 0) + (o.usualRemembered ? 2 : 0) : tier === 'meh' ? (o.generousSlips ? 3 : 1) : 0;
  if (o.regular) tip *= 2;
  if (o.critic) tip *= 3;
  tip *= 1 + 0.25 * (o.tipLevel ?? 0);
  return Math.round(tip);
}

export function scoreServe(verdict: Verdict, buildSeconds: number, streakBefore: number, o: ServeOptions = {}): ServeResult {
  const critic = o.critic ? 2 : 1;
  const base = { lifeLost: false, shieldUsed: false, speedBonus: 0, multiplier: 1 };
  switch (verdict.tier) {
    case 'perfect': {
      const bonus = speedBonus(buildSeconds);
      const multiplier = streakMultiplier(streakBefore, o.streakCap);
      const points = (100 + bonus + (o.usualRemembered ? USUAL_BONUS : 0)) * multiplier * critic;
      return { ...base, points: Math.round(points), streak: streakBefore + 1, speedBonus: bonus, multiplier, tip: tipFor('perfect', bonus, o) };
    }
    case 'meh':
      return { ...base, points: (o.generousSlips ? 70 : 40) * critic, streak: o.forgiving ? streakBefore : 0, tip: tipFor('meh', 0, o) };
    case 'upset':
      return { ...base, points: 10, streak: 0, tip: 0 };
    case 'outraged':
    case 'meltdown':
      return { ...base, points: 0, lifeLost: !o.shield, shieldUsed: Boolean(o.shield), streak: 0, tip: 0 };
  }
}

/** End-of-day bonus; a spotless day (no lives lost) pays double. */
export function dayBonus(day: number, livesLostToday: number): number {
  return 100 * day * (livesLostToday === 0 ? 2 : 1);
}

/** You earn one life back after each day, up to the max. */
export function livesAfterDay(lives: number, maxLives: number = BASE_MAX_LIVES): number {
  return Math.min(maxLives, lives + 1);
}
