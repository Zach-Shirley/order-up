/** Lifetime stats and the trophies they unlock. Pure data and functions. */

export interface Stats {
  served: number;
  perfects: number;
  slips: number;
  upsets: number;
  outrages: number;
  meltdowns: number;
  bestStreak: number;
  daysCompleted: number;
  spotlessDays: number;
  flawlessDays: number;
  /** Days (5 or later) finished without touching the notepad or an Order Ticket. */
  pureDays: number;
  tipsEarned: number;
  doublesPerfect: number;
  worksPerfect: number;
  regularsServed: number;
  usualsRemembered: number;
  criticsPerfect: number;
  criticsFailed: number;
  changersPerfect: number;
  rushersPerfect: number;
  /** Double-checks asked (stored as `peeks` since v2.0, when they were Order Ticket peeks). */
  peeks: number;
  /** Dollars of tips banked as points. */
  banked: number;
  perksBought: number;
  runs: number;
  dailyShifts: number;
  dailyFlawless: number;
  bestDay: number;
  highScore: number;
}

export function emptyStats(): Stats {
  return {
    served: 0, perfects: 0, slips: 0, upsets: 0, outrages: 0, meltdowns: 0, bestStreak: 0,
    daysCompleted: 0, spotlessDays: 0, flawlessDays: 0, pureDays: 0, tipsEarned: 0,
    doublesPerfect: 0, worksPerfect: 0, regularsServed: 0, usualsRemembered: 0,
    criticsPerfect: 0, criticsFailed: 0, changersPerfect: 0, rushersPerfect: 0,
    peeks: 0, banked: 0, perksBought: 0, runs: 0, dailyShifts: 0, dailyFlawless: 0, bestDay: 0, highScore: 0,
  };
}

/** Raise the saved best score. Called as a career goes, so closing the tab can't lose it. */
export function keepBest(s: Stats, score: number): void {
  s.highScore = Math.max(s.highScore, score);
}

export interface Trophy {
  id: string;
  name: string;
  desc: string;
  /** Which little icon to draw (see icons.ts). */
  icon: string;
  earned: (s: Stats) => boolean;
  /** Progress toward it as [have, need], for trophies that count something. */
  progress?: (s: Stats) => [number, number];
}

const count = (key: keyof Stats, need: number) => ({
  earned: (s: Stats) => s[key] >= need,
  progress: (s: Stats): [number, number] => [Math.min(s[key], need), need],
});

export const TROPHIES: readonly Trophy[] = [
  { id: 'first', name: 'Order Up!', desc: 'Serve your first sandwich.', icon: 'bell', ...count('served', 1) },
  { id: 'artist', name: 'Sandwich Artist', desc: 'Serve 50 perfect sandwiches.', icon: 'sandwich', ...count('perfects', 50) },
  { id: 'legend', name: 'Deli Legend', desc: 'Serve 250 perfect sandwiches.', icon: 'crown', ...count('perfects', 250) },
  { id: 'streak5', name: 'Warmed Up', desc: 'Five perfect sandwiches in a row.', icon: 'flame', ...count('bestStreak', 5) },
  { id: 'streak12', name: 'Total Recall', desc: 'Twelve perfect sandwiches in a row.', icon: 'brain', ...count('bestStreak', 12) },
  { id: 'flawless', name: 'Flawless Shift', desc: 'Finish a day with every sandwich perfect.', icon: 'star', ...count('flawlessDays', 1) },
  { id: 'pure', name: 'Pure Memory', desc: 'Finish day 5 or later without the notepad or a double-check.', icon: 'eye', ...count('pureDays', 1) },
  { id: 'week', name: 'First Week', desc: 'Reach day 8.', icon: 'calendar', ...count('bestDay', 8) },
  { id: 'veteran', name: 'Lunch-Rush Veteran', desc: 'Reach day 13.', icon: 'medal', ...count('bestDay', 13) },
  { id: 'works', name: 'The Works', desc: 'Nail an “ALL the toppings” order.', icon: 'stack', ...count('worksPerfect', 1) },
  { id: 'double', name: 'Double Trouble', desc: 'Nail five double orders.', icon: 'double', ...count('doublesPerfect', 5) },
  { id: 'usual', name: 'The Usual', desc: 'Remember a regular’s usual without asking.', icon: 'heart', ...count('usualsRemembered', 1) },
  { id: 'critic', name: 'Five Stars', desc: 'Serve a food critic a perfect sandwich.', icon: 'quill', ...count('criticsPerfect', 1) },
  { id: 'tips', name: 'Jar Full', desc: 'Earn $150 in tips, all told.', icon: 'coin', ...count('tipsEarned', 150) },
  { id: 'banker', name: 'Cash Register', desc: 'Bank $100 of tips as points, all told.', icon: 'register', ...count('banked', 100) },
  { id: 'daily', name: 'Clocked In', desc: 'Finish a Daily Shift.', icon: 'clock', ...count('dailyShifts', 1) },
  { id: 'kettle', name: 'Kettle’s On', desc: 'Cause your first full meltdown.', icon: 'steam', ...count('meltdowns', 1) },
  { id: 'anger', name: 'Anger Management', desc: 'Cause ten meltdowns. (Why.)', icon: 'anger', ...count('meltdowns', 10) },
  { id: 'onestar', name: 'Scathing Review', desc: 'Enrage a food critic.', icon: 'thumb', ...count('criticsFailed', 1) },
];

/** Trophies whose condition is now met and that aren't in `have` yet. */
export function newlyEarned(stats: Stats, have: ReadonlySet<string>): Trophy[] {
  return TROPHIES.filter((t) => !have.has(t.id) && t.earned(stats));
}
