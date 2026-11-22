import { ingredient } from './catalog';
import type { Order } from './orders';

export type Section = 'bread' | 'meat' | 'cheese' | 'sauce' | 'topping';
export type MistakeKind = `${'wrong' | 'missing' | 'extra'}-${Section}`;

export interface Mistake {
  kind: MistakeKind;
  wanted?: string;
  got?: string;
  weight: number;
}

export type Tier = 'perfect' | 'meh' | 'upset' | 'outraged' | 'meltdown';

export interface Verdict {
  severity: number;
  tier: Tier;
  mistakes: Mistake[];
}

/**
 * How much each kind of mistake hurts. The meat is the soul of the sandwich.
 * "wrong" means you swapped one thing for another in the same section.
 */
export const WEIGHTS: Record<MistakeKind, number> = {
  'wrong-bread': 3,
  'missing-bread': 3,
  'extra-bread': 3,
  'wrong-meat': 4,
  'missing-meat': 3,
  'extra-meat': 2,
  'wrong-cheese': 2,
  'missing-cheese': 2,
  'extra-cheese': 2,
  'wrong-sauce': 1,
  'missing-sauce': 1,
  'extra-sauce': 1,
  'wrong-topping': 1,
  'missing-topping': 1,
  'extra-topping': 1,
};

export interface BuiltSandwich {
  bread: string | null;
  meats: string[];
  cheeses: string[];
  toppings: string[];
  sauces: string[];
}

/**
 * Compare one section as sets. Each wrong pick is paired with something that
 * was missing and counted as a swap ("ham instead of turkey"); leftovers are
 * plain missing or extra items. Toppings are never paired: a forgotten pickle
 * plus a stray onion are two small slips, not one swap.
 */
function section(sec: Section, wanted: string[], got: string[], pair = true): Mistake[] {
  const missing = wanted.filter((id) => !got.includes(id));
  const extra = got.filter((id) => !wanted.includes(id));
  const out: Mistake[] = [];
  const swaps = pair ? Math.min(missing.length, extra.length) : 0;
  for (let i = 0; i < swaps; i++) out.push({ kind: `wrong-${sec}`, wanted: missing[i], got: extra[i], weight: WEIGHTS[`wrong-${sec}`] });
  for (const id of missing.slice(swaps)) out.push({ kind: `missing-${sec}`, wanted: id, weight: WEIGHTS[`missing-${sec}`] });
  for (const id of extra.slice(swaps)) out.push({ kind: `extra-${sec}`, got: id, weight: WEIGHTS[`extra-${sec}`] });
  return out;
}

export function tierFor(severity: number): Tier {
  if (severity <= 0) return 'perfect';
  if (severity === 1) return 'meh';
  if (severity <= 3) return 'upset';
  if (severity <= 6) return 'outraged';
  return 'meltdown';
}

export function compareOrder(wanted: Order, built: BuiltSandwich): Verdict {
  const mistakes = [
    ...section('bread', [wanted.bread], built.bread ? [built.bread] : []),
    ...section('meat', wanted.meats, built.meats),
    ...section('cheese', wanted.cheeses, built.cheeses),
    ...section('sauce', wanted.sauces, built.sauces),
    ...section('topping', wanted.toppings, built.toppings, false),
  ];
  // A sandwich with no meat at all is as bad as the wrong meat.
  for (const m of mistakes) {
    if (m.kind === 'missing-meat' && built.meats.length === 0) {
      m.kind = 'wrong-meat';
      m.weight = WEIGHTS['wrong-meat'];
    }
  }
  mistakes.sort((a, b) => b.weight - a.weight);
  const severity = mistakes.reduce((sum, m) => sum + m.weight, 0);
  return { severity, tier: tierFor(severity), mistakes };
}

const nameOf = (id?: string) => (id ? ingredient(id).name : 'nothing');
const shout = (id?: string) => nameOf(id).toUpperCase();

/** What the customer says, keyed off their worst complaint. */
export function reactionLine(verdict: Verdict, rng: () => number = Math.random): string {
  const choose = (lines: string[]) => lines[Math.floor(rng() * lines.length)];
  if (verdict.tier === 'perfect') {
    return choose(['Perfect. Exactly right.', 'Oh, that is THE one.', 'You remembered! Legend.', 'Chef’s kiss.', 'Mmm. Flawless.']);
  }
  const worst = verdict.mistakes[0];
  let line: string;
  switch (worst.kind) {
    case 'wrong-meat':
      line = worst.got
        ? choose([
            `${shout(worst.got)}?! I SAID ${shout(worst.wanted)}!`,
            `WHO ASKED FOR ${shout(worst.got)}?!`,
            `${shout(worst.wanted)}! IT WAS ${shout(worst.wanted)}!`,
          ])
        : `WHERE IS MY ${shout(worst.wanted)}?!`;
      break;
    case 'missing-meat':
      line = `Where’s the ${shout(worst.wanted)}?! I said BOTH!`;
      break;
    case 'extra-meat':
      line = `Why is there ${shout(worst.got)} on this?!`;
      break;
    case 'wrong-bread':
      line = `${shout(worst.got)} BREAD?! I said ${shout(worst.wanted)}!`;
      break;
    case 'missing-bread':
    case 'extra-bread':
      line = 'THERE’S NO BREAD?!';
      break;
    case 'wrong-cheese':
      line = `${nameOf(worst.got)}? I wanted ${nameOf(worst.wanted)}!`;
      break;
    case 'missing-cheese':
      line = `Where’s my ${nameOf(worst.wanted)}?!`;
      break;
    case 'extra-cheese':
      line = `Who asked for ${nameOf(worst.got)}?!`;
      break;
    case 'wrong-topping':
    case 'missing-topping':
      line = `No ${nameOf(worst.wanted)}?!`;
      break;
    case 'extra-topping':
      line = `Who put ${nameOf(worst.got)} on this?!`;
      break;
    case 'wrong-sauce':
      line = `${nameOf(worst.got)}? It was ${nameOf(worst.wanted)}!`;
      break;
    case 'missing-sauce':
      line = `Dry! You forgot the ${nameOf(worst.wanted)}!`;
      break;
    case 'extra-sauce':
      line = `I didn’t want ${nameOf(worst.got)}!`;
      break;
  }
  line = line.charAt(0).toUpperCase() + line.slice(1);
  if (verdict.tier === 'meh') return line.replace(/[?!]+$/, '…') + ' Close enough.';
  if (verdict.tier === 'meltdown') return line + ' ' + choose(['UNBELIEVABLE!', 'I’M CALLING MY MOTHER!', 'THIS IS A CRIME!', 'MY WHOLE DAY IS RUINED!']);
  return line;
}
