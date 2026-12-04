/**
 * The between-shifts shop. Tips buy permanent helpers for the rest of the run,
 * or go straight into the register as points.
 * Everything here is plain data and pure functions so it can be unit-tested.
 */
import { BASE_MAX_LIVES } from './scoring';

export type PerkId = 'check' | 'sign' | 'jar' | 'bell' | 'pickles' | 'tea' | 'shoes' | 'cookie';

export interface Perk {
  id: PerkId;
  name: string;
  /** One line per level: what buying the next level does. The last entry repeats for consumables. */
  blurbs: string[];
  /** Price of each level in dollars. Consumables have one price that climbs per purchase. */
  prices: number[];
  /** Consumables can be bought again and again. */
  consumable?: boolean;
}

export const PERKS: readonly Perk[] = [
  {
    id: 'check',
    name: 'Double-Check',
    blurbs: [
      'Ask a customer to confirm one part of their order. No penalty. 2 a day (you start with 1).',
      '3 double-checks a day.',
      '4 double-checks a day.',
      '5 double-checks a day.',
    ],
    prices: [15, 30, 50, 80],
  },
  {
    id: 'sign',
    name: '“Speak Slowly” Sign',
    blurbs: ['Orders stay on screen 20% longer.', 'Orders stay on screen 40% longer.', 'Orders stay on screen 60% longer.'],
    prices: [15, 35, 60],
  },
  {
    id: 'jar',
    name: 'Bigger Tip Jar',
    blurbs: ['Tips +25%.', 'Tips +50%.', 'Tips +75%.', 'Tips doubled.'],
    prices: [10, 25, 45, 70],
  },
  {
    id: 'bell',
    name: 'Brass Service Bell',
    blurbs: ['Your streak multiplier can climb to x2.5 instead of x2.', 'Your streak multiplier can climb to x3.'],
    prices: [35, 75],
  },
  {
    id: 'pickles',
    name: 'Free Pickle Policy',
    blurbs: ['A one-slip sandwich no longer breaks your streak.', 'One-slip sandwiches also pay a full tip and 70 points.'],
    prices: [20, 40],
  },
  {
    id: 'tea',
    name: 'Calming Tea',
    blurbs: ['Once a day, an outraged customer costs you the tea instead of a life.', 'Twice a day.'],
    prices: [30, 65],
  },
  {
    id: 'shoes',
    name: 'Comfy Shoes',
    blurbs: ['One more life, permanently.', 'Another life, permanently.'],
    prices: [35, 75],
  },
  {
    id: 'cookie',
    name: 'Staff Cookie',
    blurbs: ['Eat it now: get one life back.'],
    prices: [10],
    consumable: true,
  },
];

export type Owned = Record<PerkId, number>;

export function noPerks(): Owned {
  return { check: 0, sign: 0, jar: 0, bell: 0, pickles: 0, tea: 0, shoes: 0, cookie: 0 };
}

export function perk(id: PerkId): Perk {
  return PERKS.find((p) => p.id === id)!;
}

/** What the next purchase of this perk does (or the top level's text once maxed). */
export function nextBlurb(id: PerkId, owned: Owned): string {
  const p = perk(id);
  return p.blurbs[Math.min(owned[id], p.blurbs.length - 1)];
}

/** Price of the next purchase, or null when the perk is maxed out. */
export function nextPrice(id: PerkId, owned: Owned): number | null {
  const p = perk(id);
  const level = owned[id];
  if (p.consumable) return p.prices[0] + 5 * level;
  return level < p.prices.length ? p.prices[level] : null;
}

export interface ShopState {
  wallet: number;
  lives: number;
  owned: Owned;
}

export function maxLives(owned: Owned): number {
  return BASE_MAX_LIVES + owned.shoes;
}

export type BuyCheck = { ok: true; price: number } | { ok: false; reason: 'maxed' | 'broke' | 'full'; price: number | null };

export function canBuy(id: PerkId, s: ShopState): BuyCheck {
  const price = nextPrice(id, s.owned);
  if (price === null) return { ok: false, reason: 'maxed', price };
  if (id === 'cookie' && s.lives >= maxLives(s.owned)) return { ok: false, reason: 'full', price };
  if (s.wallet < price) return { ok: false, reason: 'broke', price };
  return { ok: true, price };
}

/** Returns the new state; unchanged if the purchase isn't allowed. */
export function buy(id: PerkId, s: ShopState): ShopState {
  const check = canBuy(id, s);
  if (!check.ok) return s;
  const owned = { ...s.owned, [id]: s.owned[id] + 1 };
  let lives = s.lives;
  if (id === 'cookie') lives += 1;
  if (id === 'shoes') lives += 1; // the new heart arrives full
  return { wallet: s.wallet - check.price, lives, owned };
}

export const readingMultiplier = (owned: Owned) => 1 + 0.2 * owned.sign;
/** Everyone gets one free double-check a day; each level adds one. */
export const checksPerDay = (owned: Owned) => 1 + owned.check;
export const shieldsPerDay = (owned: Owned) => owned.tea;
/** How many perfect sandwiches in a row the streak multiplier keeps counting (x0.25 each). */
export const streakCap = (owned: Owned) => 4 + 2 * owned.bell;

/**
 * Banking tips: each dollar put in the register is worth points, and the rate rises every day,
 * so saving up is a real choice against buying helpers.
 */
export const bankRate = (day: number) => 20 + 5 * Math.max(1, Math.floor(day));
export const bankValue = (dollars: number, day: number) => Math.max(0, Math.floor(dollars)) * bankRate(day);
