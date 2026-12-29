import { describe, expect, it } from 'vitest';
import { bonusFor, carryOn, parseCareer, snapshot, type DayProgress } from '../src/career';
import type { Customer, Run } from '../src/game';
import { noPerks } from '../src/perks';
import { mulberry32 } from '../src/rng';

const order = { bread: 'rye', meats: ['ham'], cheeses: ['swiss'], toppings: [], sauces: [] };
const face = { head: 'round' } as unknown as Customer['face'];
const regular = { name: 'Bea', voice: 1, face, order, visits: 2 };
const customer = (id: number): Customer => ({
  id, name: `C${id}`, voice: 1, face, order, kind: 'regular', regular, usualOnly: false, reminded: false, checks: 0,
  verdict: { severity: 0, tier: 'perfect', mistakes: [] }, points: 140, tip: 4,
});
const run = (): Run => ({
  mode: 'career', day: 6, score: 3120, lives: 2, streak: 4, wallet: 11, owned: { ...noPerks(), jar: 1 }, regulars: [regular],
  stars: [5, 5], reviews: [], rng: mulberry32(1), tiers: ['perfect'], tipsEarned: 40, recentNames: ['Al'],
});
const progress = (held: number): DayProgress => ({
  served: [customer(0), customer(1)], missed: 0, held, perfects: 2, livesAtStart: 3, walletAtStart: 3, checksLeft: 1, shieldLeft: 0, shieldsUsed: 0, aided: false, lostRegulars: [],
});
const roundTrip = (held: number) => parseCareer(JSON.stringify(snapshot(run(), 'day', progress(held), 900)))!;

describe('a saved career', () => {
  it('keeps score, lives, tips, perks, regulars and the served customers through a closed tab', () => {
    const back = carryOn(roundTrip(0), 7);
    expect(back.run).toMatchObject({ day: 6, score: 3120, lives: 2, wallet: 11, streak: 4 });
    expect(back.run.owned.jar).toBe(1);
    expect(back.run.regulars).toHaveLength(1);
    expect(back.progress!.served.map((c) => c.points)).toEqual([140, 140]);
    expect(typeof back.run.rng()).toBe('number');
  });

  it('counts anyone still waiting as missed and ends the streak, but takes no life', () => {
    const back = carryOn(roundTrip(2), 7);
    expect(back.progress).toMatchObject({ missed: 2, held: 0 });
    expect(back.run.streak).toBe(0);
    expect(back.run.lives).toBe(2);
    // Closing again before anything else happens must not count them twice.
    const again = carryOn(parseCareer(JSON.stringify(snapshot(back.run, 'day', back.progress, 900)))!, 8);
    expect(again.progress!.missed).toBe(2);
  });

  it('gives no free bonus for customers who left while the game was closed', () => {
    expect(bonusFor(6, 0, 0, 8)).toBe(1200);
    expect(bonusFor(6, 0, 2, 8)).toBe(450);
    expect(bonusFor(6, 1, 0, 8)).toBe(600);
    expect(bonusFor(6, 0, 8, 8)).toBe(0);
  });

  it('is a copy: playing on does not change what was saved', () => {
    const r = run();
    const s = snapshot(r, 'day', progress(0), 0);
    r.regulars[0].visits = 99;
    r.score = 0;
    expect(s.run.score).toBe(3120);
    expect(s.run.regulars[0].visits).toBe(2);
    regular.visits = 2;
  });

  it('ignores missing, damaged and finished saves', () => {
    const good = JSON.parse(JSON.stringify(snapshot(run(), 'shop', null, 0)));
    expect(parseCareer(JSON.stringify(good))).not.toBeNull();
    for (const bad of [null, '', '{', '[]', '{"v":1}', JSON.stringify({ ...good, v: 2 }), JSON.stringify({ ...good, run: { ...good.run, lives: 0 } }), JSON.stringify({ ...good, run: { ...good.run, score: null } })]) {
      expect(parseCareer(bad)).toBeNull();
    }
  });
});
