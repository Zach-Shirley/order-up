/** Who walks in today: which customers are regulars, critics, mind-changers or in a hurry. Pure functions. */
import { dayParams, type DayParams } from './orders';
import type { Rng } from './rng';
import { shuffle } from './rng';

export type Kind = 'normal' | 'regular' | 'critic' | 'changer' | 'rusher';

export interface Role {
  kind: Kind;
  /** For regulars: index into the run's regulars list. */
  regular?: number;
}

/** A food critic visits every third day from day 4 (4, 7, 10...). */
export function criticDay(day: number): boolean {
  return day >= 4 && day % 3 === 1;
}

export const MAX_REGULARS = 4;

/**
 * One role per customer of the day, in arrival order.
 * - Up to two regulars come back (never more than a third of the day).
 * - On critic days exactly one critic turns up, never first in line.
 * - Mind-changers and rushers are rolled per remaining customer, from the day they unlock,
 *   and at least one appears on the day each is introduced.
 */
export function planCast(rng: Rng, params: DayParams, regularCount: number): Role[] {
  const n = params.customers;
  const roles: Role[] = Array.from({ length: n }, () => ({ kind: 'normal' as Kind }));
  const slots = shuffle(rng, Array.from({ length: n }, (_, i) => i));

  const maxRegulars = Math.min(2, regularCount, Math.floor(n / 3));
  const who = shuffle(rng, Array.from({ length: regularCount }, (_, i) => i));
  for (let i = 0; i < maxRegulars; i++) {
    if (rng() < 0.75) roles[slots.pop()!] = { kind: 'regular', regular: who[i] };
  }
  if (criticDay(params.day)) {
    const index = slots.findIndex((s) => s > 0);
    if (index >= 0) roles[slots.splice(index, 1)[0]] = { kind: 'critic' };
  }
  for (const s of slots) {
    const roll = rng();
    if (roll < params.changerChance) roles[s] = { kind: 'changer' };
    else if (roll < params.changerChance + params.rusherChance) roles[s] = { kind: 'rusher' };
  }
  // The day a new kind of customer is announced, make sure one actually shows up.
  const before = params.day > 1 ? dayParams(params.day - 1) : null;
  const debut: Kind | null =
    before && params.rusherChance > 0 && before.rusherChance === 0 ? 'rusher' : before && params.changerChance > 0 && before.changerChance === 0 ? 'changer' : null;
  if (debut && !roles.some((r) => r.kind === debut)) {
    const free = slots.find((s) => roles[s].kind === 'normal');
    if (free !== undefined) roles[free] = { kind: debut };
  }
  return roles;
}
