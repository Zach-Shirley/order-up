import { describe, expect, it } from 'vitest';
import { available, ingredient } from '../src/catalog';
import {
  buildSchedule,
  canonical,
  dayParams,
  displaySeconds,
  generateDistinctOrder,
  generateOrder,
  isAllToppings,
  isMultiSelect,
  orderWords,
  phraseOrder,
  sameOrder,
  type Order,
} from '../src/orders';
import { mulberry32 } from '../src/rng';

describe('dayParams', () => {
  it('ramps difficulty but stays bounded', () => {
    const d1 = dayParams(1);
    const d4 = dayParams(4);
    const d20 = dayParams(20);
    expect(d1.maxHeld).toBe(1);
    expect(dayParams(2).maxHeld).toBe(2);
    expect(dayParams(4).maxHeld).toBe(2);
    expect(dayParams(5).maxHeld).toBe(3);
    expect(dayParams(8).maxHeld).toBe(3);
    expect(d20.maxHeld).toBe(4);
    expect(d20.customers).toBe(10);
    expect(d1.secondsPerItem).toBeGreaterThan(d4.secondsPerItem);
    expect(d20.secondsPerItem).toBeGreaterThanOrEqual(0.8);
    expect(dayParams(5).shuffledReturns).toBe(false);
    expect(dayParams(6).shuffledReturns).toBe(true);
  });

  it('day 2 only adds a second order: same menu, same topping count, no sauce yet', () => {
    const cats = ['bread', 'meat', 'cheese', 'topping', 'sauce'] as const;
    for (const c of cats) expect(available(c, 2)).toEqual(available(c, 1));
    expect(dayParams(2).maxToppings).toBe(dayParams(1).maxToppings);
    expect(dayParams(2).sauceChance).toBe(0);
    expect(dayParams(2).shuffledReturns).toBe(false);
  });

  it('introduces at most one kind of new challenge per day', () => {
    const cats = ['bread', 'meat', 'cheese', 'topping', 'sauce'] as const;
    for (let d = 2; d <= 18; d++) {
      const a = dayParams(d - 1);
      const b = dayParams(d);
      const changes = [
        b.maxHeld > a.maxHeld,
        cats.some((c) => available(c, d).length > available(c, d - 1).length) || b.maxToppings > a.maxToppings,
        b.shuffledReturns !== a.shuffledReturns,
        b.noCheeseChance > a.noCheeseChance,
        b.doubleChance > a.doubleChance,
        b.changerChance > a.changerChance,
        b.rusherChance > a.rusherChance,
      ].filter(Boolean).length;
      expect(changes, `day ${d}`).toBeLessThanOrEqual(1);
    }
  });

  it('gives roughly 1.4x the old reading time', () => {
    const order: Order = { bread: 'wheat', meats: ['ham'], cheeses: ['swiss'], toppings: [], sauces: [] };
    expect(displaySeconds(order, dayParams(1))).toBeCloseTo(1.8 + 3 * 1.55, 5);
  });

  it('never gets easier from one day to the next', () => {
    for (let d = 1; d < 30; d++) {
      expect(dayParams(d + 1).maxHeld).toBeGreaterThanOrEqual(dayParams(d).maxHeld);
      expect(dayParams(d + 1).customers).toBeGreaterThanOrEqual(dayParams(d).customers);
    }
  });

  it('doubles and "ALL the toppings" only start on day 3', () => {
    expect(dayParams(2).doubleChance).toBe(0);
    expect(dayParams(2).allToppingsChance).toBe(0);
    expect(dayParams(3).doubleChance).toBeGreaterThan(0);
    expect(dayParams(3).allToppingsChance).toBeGreaterThan(0);
  });

  it('meat/cheese/sauce buttons only stack from day 3; bread never does', () => {
    expect(isMultiSelect('meat', 2)).toBe(false);
    expect(isMultiSelect('meat', 3)).toBe(true);
    expect(isMultiSelect('topping', 1)).toBe(true);
    expect(isMultiSelect('bread', 9)).toBe(false);
  });
});

describe('generateOrder', () => {
  it('only uses ingredients unlocked on that day, in the right slots, in catalog order', () => {
    for (let day = 1; day <= 8; day++) {
      const params = dayParams(day);
      const rng = mulberry32(day * 97);
      for (let i = 0; i < 300; i++) {
        const o = generateOrder(rng, params);
        expect(available('bread', day).map((x) => x.id)).toContain(o.bread);
        expect(o.meats.length).toBeGreaterThanOrEqual(1);
        const slots: [string[], string][] = [
          [o.meats, 'meat'],
          [o.cheeses, 'cheese'],
          [o.toppings, 'topping'],
          [o.sauces, 'sauce'],
        ];
        for (const [ids, cat] of slots) {
          expect(ids).toEqual(canonical(ids));
          for (const id of ids) {
            expect(ingredient(id).category).toBe(cat);
            expect(ingredient(id).day).toBeLessThanOrEqual(day);
          }
        }
        if (!isAllToppings(o, day)) {
          expect(o.toppings.length).toBeGreaterThanOrEqual(params.minToppings);
          expect(o.toppings.length).toBeLessThanOrEqual(params.maxToppings);
        }
        expect(o.meats.length).toBeLessThanOrEqual(day >= 3 ? 2 : 1);
      }
    }
  });

  it('day 1 always has one cheese and no sauce; later days sometimes skip cheese', () => {
    const r1 = mulberry32(1);
    for (let i = 0; i < 200; i++) {
      const o = generateOrder(r1, dayParams(1));
      expect(o.cheeses).toHaveLength(1);
      expect(o.sauces).toHaveLength(0);
    }
    const r5 = mulberry32(5);
    const later = Array.from({ length: 400 }, () => generateOrder(r5, dayParams(9)));
    expect(later.some((o) => o.cheeses.length === 0)).toBe(true);
    expect(later.some((o) => o.sauces.length > 0)).toBe(true);
  });

  it('day 3+: doubles and everything-orders show up, but rarely', () => {
    const rng = mulberry32(11);
    const n = 4000;
    const orders = Array.from({ length: n }, () => generateOrder(rng, dayParams(5)));
    const doubles = orders.filter((o) => o.meats.length === 2).length / n;
    const everything = orders.filter((o) => isAllToppings(o, 5)).length / n;
    expect(doubles).toBeGreaterThan(0.05);
    expect(doubles).toBeLessThan(0.16);
    expect(everything).toBeGreaterThan(0.03);
    expect(everything).toBeLessThan(0.1);
    const early = mulberry32(12);
    for (let i = 0; i < 500; i++) {
      const o = generateOrder(early, dayParams(2));
      expect(o.meats).toHaveLength(1);
      expect(o.cheeses.length).toBeLessThanOrEqual(1);
      expect(isAllToppings(o, 2)).toBe(false);
    }
  });

  it('is deterministic for a seed', () => {
    expect(generateOrder(mulberry32(42), dayParams(5))).toEqual(generateOrder(mulberry32(42), dayParams(5)));
  });

  it('generateDistinctOrder avoids orders already held', () => {
    const rng = mulberry32(3);
    const params = dayParams(1);
    const held: Order[] = [];
    for (let i = 0; i < 6; i++) {
      const o = generateDistinctOrder(rng, params, held);
      expect(held.some((h) => sameOrder(h, o))).toBe(false);
      held.push(o);
    }
  });
});

describe('phrasing', () => {
  const order: Order = { bread: 'rye', meats: ['turkey'], cheeses: ['swiss'], toppings: ['pickle'], sauces: ['mustard'] };

  it('reads like a counter order', () => {
    expect(phraseOrder(order)).toBe('Rye, turkey, swiss, pickle, mustard.');
  });

  it('joins doubles with "and"', () => {
    expect(phraseOrder({ ...order, meats: ['turkey', 'ham'], cheeses: ['swiss', 'cheddar'] })).toBe('Rye, turkey and ham, swiss and cheddar, pickle, mustard.');
  });

  it('says "no cheese" out loud', () => {
    expect(orderWords({ ...order, cheeses: [] })).toContain('no cheese');
  });

  it('a full topping set is called out as ALL the toppings', () => {
    const all = { ...order, toppings: available('topping', 10).map((t) => t.id) };
    expect(phraseOrder(all, 10)).toBe('Rye, turkey, swiss, ALL the toppings, mustard!');
    // Without a day it lists them, which is what the "Wanted:" recap uses.
    expect(orderWords(all)).toContain('avocado');
  });

  it('longer orders stay on screen longer', () => {
    const p = dayParams(9);
    expect(displaySeconds({ ...order, toppings: ['lettuce', 'tomato', 'pickle'] }, p)).toBeGreaterThan(displaySeconds(order, p));
    expect(displaySeconds({ ...order, meats: ['turkey', 'ham'] }, p)).toBeGreaterThan(displaySeconds(order, p));
  });
});

describe('buildSchedule', () => {
  for (const day of [1, 2, 3, 4, 6, 9, 15]) {
    it(`day ${day}: everyone orders once, returns once, after ordering, within the hold cap`, () => {
      const params = dayParams(day);
      for (let seed = 0; seed < 50; seed++) {
        const events = buildSchedule(mulberry32(seed), params);
        const ordered = new Set<number>();
        const returned = new Set<number>();
        let held = 0;
        let peak = 0;
        for (const e of events) {
          if (e.kind === 'order') {
            expect(ordered.has(e.customer)).toBe(false);
            ordered.add(e.customer);
            held++;
          } else {
            expect(ordered.has(e.customer)).toBe(true);
            expect(returned.has(e.customer)).toBe(false);
            returned.add(e.customer);
            held--;
          }
          peak = Math.max(peak, held);
          expect(held).toBeLessThanOrEqual(params.maxHeld);
        }
        expect(ordered.size).toBe(params.customers);
        expect(returned.size).toBe(params.customers);
        expect(held).toBe(0);
        // Two orders are held at once whenever the day allows it.
        expect(peak).toBeGreaterThanOrEqual(Math.min(2, params.maxHeld));
      }
    });
  }

  it('days with a cap of 3+ actually reach it sometimes', () => {
    const params = dayParams(9);
    let reached = false;
    for (let seed = 0; seed < 30 && !reached; seed++) {
      let held = 0;
      for (const e of buildSchedule(mulberry32(seed), params)) {
        held += e.kind === 'order' ? 1 : -1;
        if (held === params.maxHeld) reached = true;
      }
    }
    expect(reached).toBe(true);
  });

  it('returns are first-in-first-out before shuffling starts', () => {
    const events = buildSchedule(mulberry32(9), dayParams(2));
    const orders = events.filter((e) => e.kind === 'order').map((e) => e.customer);
    const returns = events.filter((e) => e.kind === 'return').map((e) => e.customer);
    expect(returns).toEqual(orders);
  });
});
