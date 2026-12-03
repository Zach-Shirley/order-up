/** The Daily Shift: one seeded shift per calendar day, the same for everyone. */
import type { Tier } from './compare';

/** Local calendar date as YYYY-MM-DD. */
export function dateKey(d: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

/** Days since the first Daily Shift (2026-12-03 is #1). DST-safe: counts calendar days. */
export function shiftNumber(key: string): number {
  const [y, m, d] = key.split('-').map(Number);
  const day = Date.UTC(y, m - 1, d) / 86400000;
  const first = Date.UTC(2026, 11, 3) / 86400000;
  return Math.round(day - first) + 1;
}

/** A stable 32-bit seed from the date string (FNV-1a). */
export function seedFor(key: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < key.length; i++) {
    h ^= key.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

const MARK: Record<Tier, string> = { perfect: '\u{1F7E9}', meh: '\u{1F7E8}', upset: '\u{1F7E7}', outraged: '\u{1F7E5}', meltdown: '\u{1F4A5}' };

/** Results as one emoji per customer, in serving order. */
export function marks(tiers: Tier[]): string {
  return tiers.map((t) => MARK[t]).join('');
}

export function shareText(key: string, score: number, tiers: Tier[], url: string): string {
  const perfect = tiers.filter((t) => t === 'perfect').length;
  return `Order Up · Daily Shift #${shiftNumber(key)}\n${marks(tiers)} ${perfect}/${tiers.length}\n${score.toLocaleString('en-US')} points\n${url}`;
}
