import { describe, expect, it } from 'vitest';
import { available } from '../src/catalog';
import { compareOrder, reactionLine, tierFor, type BuiltSandwich } from '../src/compare';
import type { Order } from '../src/orders';
import { dayBonus, livesAfterDay, scoreServe, speedBonus, streakMultiplier } from '../src/scoring';

const wanted: Order = { bread: 'rye', meats: ['turkey'], cheeses: ['swiss'], toppings: ['tomato', 'pickle'], sauces: ['mustard'] };
const exact: BuiltSandwich = { ...wanted, toppings: ['pickle', 'tomato'] };
const kinds = (b: BuiltSandwich, w: Order = wanted) => compareOrder(w, b).mistakes.map((m) => m.kind);

describe('compareOrder', () => {
  it('a matching sandwich is perfect regardless of tap order', () => {
    expect(compareOrder(wanted, exact)).toEqual({ severity: 0, tier: 'perfect', mistakes: [] });
  });

  it('wrong meat alone is an outrage', () => {
    const v = compareOrder(wanted, { ...exact, meats: ['ham'] });
    expect(v.severity).toBe(4);
    expect(v.tier).toBe('outraged');
    expect(v.mistakes[0]).toMatchObject({ kind: 'wrong-meat', wanted: 'turkey', got: 'ham' });
  });

  it('wrong meat plus wrong bread is a meltdown', () => {
    const v = compareOrder(wanted, { ...exact, meats: ['ham'], bread: 'white' });
    expect(v.severity).toBe(7);
    expect(v.tier).toBe('meltdown');
    expect(v.mistakes.map((m) => m.kind)).toEqual(['wrong-meat', 'wrong-bread']);
  });

  it('a missing or extra topping is minor', () => {
    expect(compareOrder(wanted, { ...exact, toppings: ['tomato'] })).toMatchObject({ severity: 1, tier: 'meh' });
    expect(compareOrder(wanted, { ...exact, toppings: ['tomato', 'pickle', 'onion'] })).toMatchObject({ severity: 1, tier: 'meh' });
  });

  it('swapping a topping is two small slips, not one', () => {
    expect(kinds({ ...exact, toppings: ['tomato', 'onion'] })).toEqual(['missing-topping', 'extra-topping']);
  });

  it('cheese and sauce: wrong, missing and extra are all counted', () => {
    expect(kinds({ ...exact, cheeses: ['cheddar'] })).toEqual(['wrong-cheese']);
    expect(kinds({ ...exact, cheeses: [] })).toEqual(['missing-cheese']);
    expect(kinds(exact, { ...wanted, cheeses: [] })).toEqual(['extra-cheese']);
    expect(compareOrder(wanted, { ...exact, sauces: ['mayo'] })).toMatchObject({ severity: 1 });
    expect(kinds({ ...exact, sauces: [] })).toEqual(['missing-sauce']);
    expect(kinds(exact, { ...wanted, sauces: [] })).toEqual(['extra-sauce']);
    expect(compareOrder(wanted, { ...exact, cheeses: ['cheddar'] }).tier).toBe('upset');
  });

  it('leaving off bread and meat counts as getting them wrong', () => {
    const v = compareOrder(wanted, { ...exact, bread: null, meats: [] });
    expect(v.mistakes.map((m) => m.kind).sort()).toEqual(['missing-bread', 'wrong-meat']);
    expect(v.severity).toBe(7);
    expect(v.tier).toBe('meltdown');
  });

  it('an empty plate is the worst possible result', () => {
    const v = compareOrder(wanted, { bread: null, meats: [], cheeses: [], toppings: [], sauces: [] });
    expect(v.severity).toBe(3 + 4 + 2 + 1 + 2);
    expect(v.tier).toBe('meltdown');
  });

  describe('doubles', () => {
    const double: Order = { ...wanted, meats: ['turkey', 'ham'] };
    it('both meats, in any tap order, is perfect', () => {
      expect(compareOrder(double, { ...exact, meats: ['ham', 'turkey'] }).tier).toBe('perfect');
    });
    it('forgetting the second meat is upsetting but not a swap', () => {
      const v = compareOrder(double, { ...exact, meats: ['turkey'] });
      expect(v.mistakes.map((m) => m.kind)).toEqual(['missing-meat']);
      expect(v.tier).toBe('upset');
    });
    it('adding a meat nobody asked for is a smaller slip than a swap', () => {
      expect(kinds({ ...exact, meats: ['turkey', 'salami'] })).toEqual(['extra-meat']);
      expect(compareOrder(wanted, { ...exact, meats: ['turkey', 'salami'] }).severity).toBe(2);
    });
    it('one right and one wrong meat is a swap', () => {
      const v = compareOrder(double, { ...exact, meats: ['turkey', 'salami'] });
      expect(v.mistakes[0]).toMatchObject({ kind: 'wrong-meat', wanted: 'ham', got: 'salami' });
    });
  });

  it('"ALL the toppings" missing one topping is only a shrug', () => {
    const all = available('topping', 8).map((t) => t.id);
    const everything: Order = { ...wanted, toppings: all };
    expect(compareOrder(everything, { ...exact, toppings: all.slice(1) }).tier).toBe('meh');
    expect(compareOrder(everything, { ...exact, toppings: [] }).tier).toBe('outraged');
  });

  it('severity only grows as more goes wrong', () => {
    const steps: BuiltSandwich[] = [
      exact,
      { ...exact, sauces: [] },
      { ...exact, sauces: [], cheeses: ['cheddar'] },
      { ...exact, sauces: [], cheeses: ['cheddar'], meats: ['ham'] },
      { ...exact, sauces: [], cheeses: ['cheddar'], meats: ['ham'], bread: 'wheat' },
    ];
    const severities = steps.map((s) => compareOrder(wanted, s).severity);
    for (let i = 1; i < severities.length; i++) expect(severities[i]).toBeGreaterThan(severities[i - 1]);
  });

  it('tiers have the expected cut points', () => {
    expect([0, 1, 2, 3, 4, 6, 7, 20].map(tierFor)).toEqual(['perfect', 'meh', 'upset', 'upset', 'outraged', 'outraged', 'meltdown', 'meltdown']);
  });
});

describe('reactionLine', () => {
  const first = () => 0;
  it('calls out the worst mistake by name', () => {
    expect(reactionLine(compareOrder(wanted, { ...exact, meats: ['ham'] }), first)).toBe('HAM?! I SAID TURKEY!');
    expect(reactionLine(compareOrder(wanted, { ...exact, toppings: ['tomato'] }), first)).toBe('No pickle… Close enough.');
  });
  it('meltdowns get an extra outburst', () => {
    const line = reactionLine(compareOrder(wanted, { ...exact, meats: ['ham'], bread: 'white' }), first);
    expect(line.startsWith('HAM?! I SAID TURKEY! ')).toBe(true);
  });
  it('perfect orders are praised', () => {
    expect(reactionLine(compareOrder(wanted, exact), first)).toBe('Perfect. Exactly right.');
  });
});

describe('scoring', () => {
  const perfect = compareOrder(wanted, exact);

  it('speed bonus fades from 50 to 0 between 3 s and 15 s', () => {
    expect(speedBonus(1)).toBe(50);
    expect(speedBonus(9)).toBe(25);
    expect(speedBonus(15)).toBe(0);
    expect(speedBonus(60)).toBe(0);
  });

  it('streak multiplier caps at 2x', () => {
    expect(streakMultiplier(0)).toBe(1);
    expect(streakMultiplier(2)).toBe(1.5);
    expect(streakMultiplier(10)).toBe(2);
  });

  it('perfect serves score base + speed, times streak, and extend the streak', () => {
    expect(scoreServe(perfect, 2, 0)).toMatchObject({ points: 150, lifeLost: false, streak: 1 });
    expect(scoreServe(perfect, 15, 4)).toMatchObject({ points: 200, streak: 5 });
  });

  it('small mistakes cost points and the streak, big ones cost a life', () => {
    expect(scoreServe(compareOrder(wanted, { ...exact, sauces: [] }), 2, 3)).toMatchObject({ points: 40, lifeLost: false, streak: 0, speedBonus: 0, multiplier: 1, tip: 1 });
    expect(scoreServe(compareOrder(wanted, { ...exact, cheeses: ['cheddar'] }), 2, 3)).toMatchObject({ points: 10, lifeLost: false });
    expect(scoreServe(compareOrder(wanted, { ...exact, meats: ['ham'] }), 2, 3)).toMatchObject({ points: 0, lifeLost: true, streak: 0 });
  });

  it('day bonus doubles on a spotless day; lives refill by one up to 3', () => {
    expect(dayBonus(3, 0)).toBe(600);
    expect(dayBonus(3, 1)).toBe(300);
    expect(livesAfterDay(1)).toBe(2);
    expect(livesAfterDay(3)).toBe(3);
  });
});
