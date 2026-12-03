/** Online reviews your customers leave. Pure functions. */
import { ingredient } from './catalog';
import type { Tier, Verdict } from './compare';
import type { Rng } from './rng';
import { pick } from './rng';

export function starsFor(tier: Tier): number {
  return { perfect: 5, meh: 4, upset: 2, outraged: 1, meltdown: 1 }[tier];
}

export function averageStars(stars: number[]): number {
  if (!stars.length) return 0;
  return Math.round((stars.reduce((a, b) => a + b, 0) / stars.length) * 10) / 10;
}

const PERFECT = [
  'Exactly what I ordered. Witchcraft?',
  'They remembered EVERYTHING. I felt seen.',
  'Best sandwich of my week. I told my barber.',
  'I blinked and it was perfect.',
  'Flawless. I’d trust this person with my passwords.',
  'I said it once. ONCE. And it was right.',
];
const MEH = [
  'Nearly perfect. {issue} But I’m not mad.',
  'Close enough. {issue} Still ate it.',
  '{issue} Otherwise lovely.',
  'Four stars. {issue} I noticed, though.',
];
const UPSET = [
  '{issue} I ate it in my car, in silence.',
  '{issue} We all have off days. This was theirs.',
  'Hmm. {issue} Disappointed, not surprised.',
];
const OUTRAGED = [
  '{issue} I have never been so insulted by lunch.',
  '{issue} I am telling EVERYONE.',
  '{issue} I stood there. I said the words. And yet.',
  '{issue} My therapist will hear about this.',
];
const MELTDOWN = [
  '{issue} I blacked out. There was steam.',
  '{issue} I have filed a complaint with the mayor.',
  '{issue} ONE STAR BECAUSE ZERO ISN’T ALLOWED.',
  '{issue} I am moving to a different town.',
];

const name = (id?: string) => (id ? ingredient(id).name : 'nothing');

/** One plain sentence about the worst thing that went wrong. */
export function issueLine(verdict: Verdict): string {
  const m = verdict.mistakes[0];
  if (!m) return '';
  switch (m.kind) {
    case 'wrong-meat':
      return m.got ? `I asked for ${name(m.wanted)} and got ${name(m.got)}.` : `There was no ${name(m.wanted)}. No meat at all.`;
    case 'missing-meat':
      return `I ordered two meats and the ${name(m.wanted)} never showed up.`;
    case 'extra-meat':
      return `There was surprise ${name(m.got)} in there.`;
    case 'wrong-bread':
      return `I said ${name(m.wanted)} bread. That was ${name(m.got)}.`;
    case 'missing-bread':
    case 'extra-bread':
      return 'It had no bread. It was a pile.';
    case 'wrong-cheese':
      return `Wanted ${name(m.wanted)}, got ${name(m.got)}.`;
    case 'missing-cheese':
      return `They forgot the ${name(m.wanted)}.`;
    case 'extra-cheese':
      return 'I said NO cheese.';
    case 'wrong-topping':
    case 'missing-topping':
      return `Forgot the ${name(m.wanted)}.`;
    case 'extra-topping':
      return `Uninvited ${name(m.got)}.`;
    case 'wrong-sauce':
      return `${name(m.got)} instead of ${name(m.wanted)}.`;
    case 'missing-sauce':
      return `No ${name(m.wanted)}. Dry.`;
    case 'extra-sauce':
      return `Unrequested ${name(m.got)}.`;
  }
}

export interface Review {
  who: string;
  stars: number;
  text: string;
}

export function writeReview(who: string, verdict: Verdict, rng: Rng): Review {
  const pool = { perfect: PERFECT, meh: MEH, upset: UPSET, outraged: OUTRAGED, meltdown: MELTDOWN }[verdict.tier];
  const issue = issueLine(verdict);
  const text = pick(rng, pool).replace('{issue}', issue).trim();
  return { who, stars: starsFor(verdict.tier), text: text.charAt(0).toUpperCase() + text.slice(1) };
}

/** Customer names. Short, friendly, nobody in particular. */
export const NAMES = [
  'Marlo', 'Dot', 'Big Stu', 'Peg', 'Otis', 'Juno', 'Ravi', 'Mabel', 'Cosmo', 'Bea', 'Hank', 'Lupe', 'Winnie', 'Gus', 'Tamsin', 'Arlo',
  'Nell', 'Ziggy', 'Opal', 'Moss', 'Fern', 'Rex', 'Ines', 'Babs', 'Kofi', 'Luz', 'Thad', 'Pim', 'Edie', 'Sal', 'Yuki', 'Bram',
  'Cleo', 'Ned', 'Tilly', 'Omar', 'Wren', 'Flo', 'Dev', 'Midge',
] as const;
