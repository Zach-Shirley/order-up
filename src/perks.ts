/**
 * The between-shifts shop. Tips buy small permanent helpers for the rest of the run.
 * Everything here is plain data and pure functions so it can be unit-tested.
 */
import { BASE_MAX_LIVES } from './scoring';

export type PerkId = 'ticket' | 'cookie' | 'shoes' | 'sign' | 'jar' | 'pickles' | 'tea';

export interface Perk {
  id: PerkId;
  name: string;
  blurb: string;
  /** Price of each level in dollars. Consumables have one price that climbs per purchase. */
  prices: number[];
  /** Consumables can be bought again and again. */
  consumable?: boolean;
}

export const PERKS: readonly Perk[] = [
  {
    id: 'ticket',
    name: 'Order Tickets',
    blurb: 'Peek at a returning customer’s order once per day, per level. You start with one. A peeked sandwich earns half.',
    prices: [12, 18, 28],
  },
  {
    id: 'sign',
    name: '“Speak Slowly” Sign',
    blurb: 'Orders stay on screen 20% longer per level.',
    prices: [12, 22],
  },
  {
    id: 'jar',
    name: 'Bigger Tip Jar',
    blurb: 'Tips are 25% bigger per level.',
    prices: [10, 20],
  },
  {
    id: 'pickles',
    name: 'Free Pickle Policy',
    blurb: 'A one-slip sandwich no longer breaks your streak.',
    prices: [18],
  },
  {
    id: 'tea',
    name: 'Calming Tea',
    blurb: 'Once per day, an outraged customer costs you the tea instead of a life.',
    prices: [26],
  },
  {
    id: 'shoes',
    name: 'Comfy Shoes',
    blurb: 'One more life, permanently.',
    prices: [30],
  },
  {
    id: 'cookie',
    name: 'Staff Cookie',
    blurb: 'Eat it now: get one life back.',
    prices: [10],
    consumable: true,
  },
];

export type Owned = Record<PerkId, number>;

export function noPerks(): Owned {
  return { ticket: 0, cookie: 0, shoes: 0, sign: 0, jar: 0, pickles: 0, tea: 0 };
}

export function perk(id: PerkId): Perk {
  return PERKS.find((p) => p.id === id)!;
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
export const peeksPerDay = (owned: Owned) => owned.ticket;
export const shieldsPerDay = (owned: Owned) => (owned.tea > 0 ? 1 : 0);
