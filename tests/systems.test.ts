import { describe, expect, it } from 'vitest';
import { criticDay, MAX_REGULARS, planCast } from '../src/cast';
import { available } from '../src/catalog';
import { compareOrder, type BuiltSandwich } from '../src/compare';
import { dateKey, marks, seedFor, shareText, shiftNumber } from '../src/daily';
import { faceSvg, randomFace, thumbSvg } from '../src/face';
import {
  buildSchedule,
  changeLine,
  dailyParams,
  dayParams,
  decoyOrder,
  generateChange,
  generateOrder,
  itemCount,
  orderTokens,
  patienceSeconds,
  phraseOrder,
  type Order,
} from '../src/orders';
import { bankRate, bankValue, buy, canBuy, checksPerDay, maxLives, nextBlurb, nextPrice, noPerks, PERKS, readingMultiplier, shieldsPerDay, streakCap } from '../src/perks';
import { checkReply } from '../src/check';
import { emptyStats, keepBest, newlyEarned, TROPHIES } from '../src/progress';
import { averageStars, issueLine, NAMES, starsFor, writeReview } from '../src/reviews';
import { mulberry32 } from '../src/rng';
import { sandwichSvg } from '../src/sandwich';
import { skyAt } from '../src/scene';
import { scoreServe, USUAL_BONUS } from '../src/scoring';
import { defaults, parse } from '../src/storage';

const wanted: Order = { bread: 'rye', meats: ['turkey'], cheeses: ['swiss'], toppings: ['tomato', 'pickle'], sauces: ['mustard'] };
const exact: BuiltSandwich = { ...wanted };
const perfect = compareOrder(wanted, exact);
const slip = compareOrder(wanted, { ...exact, sauces: [] });
const outrage = compareOrder(wanted, { ...exact, meats: ['ham'] });

describe('scoring options', () => {
  it('a plain fast perfect sandwich earns 150 and a $4 tip', () => {
    expect(scoreServe(perfect, 2, 0)).toMatchObject({ points: 150, tip: 4 });
  });

  it('the brass bell lets the streak multiplier climb past x2', () => {
    expect(scoreServe(perfect, 20, 10).multiplier).toBe(2);
    expect(scoreServe(perfect, 20, 10, { streakCap: 6 }).multiplier).toBe(2.5);
    expect(scoreServe(perfect, 20, 10, { streakCap: 8 }).multiplier).toBe(3);
    expect(scoreServe(perfect, 20, 1, { streakCap: 8 }).multiplier).toBe(1.25);
  });

  it('Free Pickle Policy level 2 makes a slip pay a full tip and 70 points', () => {
    expect(scoreServe(slip, 20, 0)).toMatchObject({ points: 40, tip: 1 });
    expect(scoreServe(slip, 20, 0, { forgiving: true, generousSlips: true })).toMatchObject({ points: 70, tip: 3 });
  });

  it('critics double the points and triple the tip', () => {
    expect(scoreServe(perfect, 2, 0, { critic: true })).toMatchObject({ points: 300, tip: 12 });
    expect(scoreServe(slip, 2, 0, { critic: true })).toMatchObject({ points: 80, tip: 3 });
  });

  it('regulars tip double; remembering the usual adds a bonus', () => {
    expect(scoreServe(perfect, 20, 0, { regular: true }).tip).toBe(6);
    const usual = scoreServe(perfect, 20, 0, { regular: true, usualRemembered: true });
    expect(usual.points).toBe(100 + USUAL_BONUS);
    expect(usual.tip).toBe(10);
  });

  it('the tip jar perk adds 25% per level', () => {
    expect(scoreServe(perfect, 2, 0, { tipLevel: 2 }).tip).toBe(6);
  });

  it('Free Pickle Policy keeps the streak through one slip but does not grow it', () => {
    expect(scoreServe(slip, 2, 3).streak).toBe(0);
    expect(scoreServe(slip, 2, 3, { forgiving: true }).streak).toBe(3);
    expect(scoreServe(outrage, 2, 3, { forgiving: true }).streak).toBe(0);
  });

  it('Calming Tea takes the hit instead of a life', () => {
    expect(scoreServe(outrage, 2, 0)).toMatchObject({ lifeLost: true, shieldUsed: false });
    expect(scoreServe(outrage, 2, 0, { shield: true })).toMatchObject({ lifeLost: false, shieldUsed: true });
    expect(scoreServe(perfect, 2, 0, { shield: true }).shieldUsed).toBe(false);
  });

  it('bad sandwiches never tip', () => {
    expect(scoreServe(outrage, 2, 0, { critic: true, regular: true, tipLevel: 2 }).tip).toBe(0);
  });
});

describe('perks', () => {
  const start = { wallet: 50, lives: 2, owned: noPerks() };

  it('prices climb per level and stop when maxed', () => {
    let s = { ...start, wallet: 999 };
    const paid: number[] = [];
    for (let i = 0; i < 5; i++) {
      const price = nextPrice('check', s.owned);
      if (price === null) break;
      paid.push(price);
      s = buy('check', s);
    }
    expect(paid).toEqual([15, 30, 50, 80]);
    expect(canBuy('check', s)).toMatchObject({ ok: false, reason: 'maxed' });
    expect(checksPerDay(s.owned)).toBe(5);
    expect(checksPerDay(noPerks())).toBe(1);
  });

  it('refuses a purchase you cannot afford and leaves the state alone', () => {
    const broke = { ...start, wallet: 5 };
    expect(canBuy('tea', broke)).toMatchObject({ ok: false, reason: 'broke' });
    expect(buy('tea', broke)).toBe(broke);
  });

  it('the cookie restores a life, gets pricier, and is refused at full lives', () => {
    const one = buy('cookie', start);
    expect(one).toMatchObject({ wallet: 40, lives: 3 });
    expect(canBuy('cookie', one)).toMatchObject({ ok: false, reason: 'full' });
    expect(nextPrice('cookie', one.owned)).toBe(15);
  });

  it('comfy shoes raise the maximum and hand you the new life', () => {
    const s = buy('shoes', { wallet: 40, lives: 3, owned: noPerks() });
    expect(maxLives(s.owned)).toBe(4);
    expect(s.lives).toBe(4);
  });

  it('the sign, tea and tickets feed the game the right numbers', () => {
    const owned = { ...noPerks(), sign: 2, tea: 1 };
    expect(readingMultiplier(owned)).toBeCloseTo(1.4);
    expect(shieldsPerDay(owned)).toBe(1);
    expect(shieldsPerDay(noPerks())).toBe(0);
  });

  it('every perk is affordable from a good early day or two', () => {
    for (const p of PERKS) expect(p.prices[0]).toBeLessThanOrEqual(35);
  });

  it('has enough to buy that the shop lasts well past day 8', () => {
    // v2.0 maxed out at $196; players emptied it by day 7 or 8.
    const total = PERKS.filter((p) => !p.consumable).reduce((sum, p) => sum + p.prices.reduce((a, b) => a + b, 0), 0);
    expect(total).toBeGreaterThanOrEqual(700);
  });

  it('describes each perk by what its next level does', () => {
    for (const p of PERKS) {
      if (!p.consumable) expect(p.blurbs).toHaveLength(p.prices.length);
    }
    expect(nextBlurb('jar', noPerks())).toBe('Tips +25%.');
    expect(nextBlurb('jar', { ...noPerks(), jar: 3 })).toBe('Tips doubled.');
    expect(nextBlurb('jar', { ...noPerks(), jar: 4 })).toBe('Tips doubled.');
  });

  it('tea, shoes and the bell scale per level', () => {
    expect(shieldsPerDay({ ...noPerks(), tea: 2 })).toBe(2);
    expect(maxLives({ ...noPerks(), shoes: 2 })).toBe(5);
    expect(streakCap(noPerks())).toBe(4);
    expect(streakCap({ ...noPerks(), bell: 2 })).toBe(8);
  });

  it('banking tips pays more points per dollar every day', () => {
    expect(bankRate(1)).toBe(25);
    expect(bankRate(10)).toBe(70);
    for (let d = 1; d < 30; d++) expect(bankRate(d + 1)).toBeGreaterThan(bankRate(d));
    expect(bankValue(10, 10)).toBe(700);
    expect(bankValue(9.6, 1)).toBe(225);
    expect(bankValue(-3, 4)).toBe(0);
  });
});

describe('cast', () => {
  it('critics come every third day from day 4', () => {
    expect([1, 2, 3, 4, 5, 6, 7, 10, 13].map(criticDay)).toEqual([false, false, false, true, false, false, true, true, true]);
  });

  it('assigns one role per customer, with at most two regulars and one critic who is never first', () => {
    for (let day = 1; day <= 16; day++) {
      const params = dayParams(day);
      for (let seed = 0; seed < 60; seed++) {
        const roles = planCast(mulberry32(seed * 31 + day), params, MAX_REGULARS);
        expect(roles).toHaveLength(params.customers);
        const regulars = roles.filter((r) => r.kind === 'regular');
        expect(regulars.length).toBeLessThanOrEqual(2);
        expect(new Set(regulars.map((r) => r.regular)).size).toBe(regulars.length);
        for (const r of regulars) expect(r.regular).toBeLessThan(MAX_REGULARS);
        const critics = roles.filter((r) => r.kind === 'critic');
        expect(critics).toHaveLength(criticDay(day) ? 1 : 0);
        expect(roles[0].kind).not.toBe('critic');
        if (day < 11) expect(roles.some((r) => r.kind === 'changer')).toBe(false);
        if (day < 13) expect(roles.some((r) => r.kind === 'rusher')).toBe(false);
      }
    }
  });

  it('the day a new customer type is announced, one always shows up', () => {
    for (let seed = 0; seed < 200; seed++) {
      expect(planCast(mulberry32(seed), dayParams(11), 2).some((r) => r.kind === 'changer')).toBe(true);
      expect(planCast(mulberry32(seed), dayParams(13), 2).some((r) => r.kind === 'rusher')).toBe(true);
    }
  });

  it('no regulars turn up when there are none yet', () => {
    const roles = planCast(mulberry32(5), dayParams(6), 0);
    expect(roles.some((r) => r.kind === 'regular')).toBe(false);
  });

  it('late days really do get mind-changers and rushers', () => {
    const kinds = new Set<string>();
    for (let seed = 0; seed < 40; seed++) for (const r of planCast(mulberry32(seed), dayParams(14), 0)) kinds.add(r.kind);
    expect(kinds.has('changer')).toBe(true);
    expect(kinds.has('rusher')).toBe(true);
  });
});

describe('mind-changers and rushers', () => {
  it('the decoy differs from the real order in exactly one bread, meat or cheese', () => {
    const rng = mulberry32(8);
    for (let i = 0; i < 300; i++) {
      const order = generateOrder(rng, dayParams(12));
      const change = generateChange(rng, order, 12)!;
      expect(change).not.toBeNull();
      const decoy = decoyOrder(order, change);
      expect(decoy).not.toEqual(order);
      expect(decoy.toppings).toEqual(order.toppings);
      expect(decoy.sauces).toEqual(order.sauces);
      // Serving the decoy is always a real mistake.
      expect(compareOrder(order, decoy).severity).toBeGreaterThanOrEqual(2);
      expect(decoy.meats.length).toBe(order.meats.length);
      expect(changeLine(change)).toContain('not ');
    }
  });

  it('patience grows with the size of the order and is never stingy', () => {
    const small: Order = { bread: 'rye', meats: ['ham'], cheeses: [], toppings: [], sauces: [] };
    expect(itemCount(small)).toBe(2);
    expect(patienceSeconds(small)).toBeGreaterThanOrEqual(12);
    expect(patienceSeconds(wanted)).toBeGreaterThan(patienceSeconds(small));
  });
});

describe('order tokens', () => {
  it('tags each spoken word with its menu section, matching the phrase', () => {
    const tokens = orderTokens(wanted);
    expect(tokens.map((t) => t.category)).toEqual(['bread', 'meat', 'cheese', 'topping', 'topping', 'sauce']);
    expect(tokens.map((t) => t.text).join(', ')).toBe(phraseOrder(wanted).slice(0, -1).toLowerCase());
    expect(orderTokens({ ...wanted, cheeses: [] })[2]).toEqual({ text: 'no cheese', category: 'cheese' });
  });
});

describe('daily shift', () => {
  it('uses fixed mid-game settings with eight customers', () => {
    const p = dailyParams();
    expect(p).toMatchObject({ customers: 8, maxHeld: 2, changerChance: 0, rusherChance: 0 });
  });

  it('the same date always deals the same shift', () => {
    const deal = (key: string) => {
      const rng = mulberry32(seedFor(key));
      const p = dailyParams();
      return [buildSchedule(rng, p), Array.from({ length: 8 }, () => generateOrder(rng, p))];
    };
    expect(deal('2026-12-03')).toEqual(deal('2026-12-03'));
    expect(deal('2026-12-03')).not.toEqual(deal('2026-12-04'));
  });

  it('numbers shifts from 2026-12-03, across month ends and clock changes', () => {
    expect(shiftNumber('2026-12-03')).toBe(1);
    expect(shiftNumber('2026-12-31')).toBe(29);
    expect(shiftNumber('2027-01-01')).toBe(30);
    expect(shiftNumber('2027-03-15')).toBe(103);
    expect(dateKey(new Date(2027, 0, 5, 23, 59))).toBe('2027-01-05');
  });

  it('share text shows marks and score but no spoilers', () => {
    const text = shareText('2026-12-04', 1576, ['perfect', 'meltdown', 'meh', 'upset', 'outraged'], 'https://example.test/');
    expect(text).toContain('Daily Shift #2');
    expect(text).toContain('1,576 points');
    expect(text).toContain('1/5');
    expect([...marks(['perfect', 'meltdown'])]).toHaveLength(2);
    expect(text).not.toMatch(/turkey|ham|rye/);
  });
});

describe('reviews', () => {
  it('stars follow the tier and average to one decimal', () => {
    expect(['perfect', 'meh', 'upset', 'outraged', 'meltdown'].map((t) => starsFor(t as never))).toEqual([5, 4, 2, 1, 1]);
    expect(averageStars([5, 4, 1])).toBe(3.3);
    expect(averageStars([])).toBe(0);
  });

  it('a bad review names what went wrong', () => {
    expect(issueLine(outrage)).toBe('I asked for turkey and got ham.');
    const review = writeReview('Marlo', outrage, () => 0);
    expect(review).toMatchObject({ who: 'Marlo', stars: 1 });
    expect(review.text).toContain('I asked for turkey and got ham.');
    expect(writeReview('Dot', perfect, () => 0).stars).toBe(5);
  });

  it('every kind of mistake has a line, and no template is left unfilled', () => {
    const builds: BuiltSandwich[] = [
      { ...exact, bread: 'white' }, { ...exact, bread: null }, { ...exact, meats: [] }, { ...exact, meats: ['turkey', 'ham'] },
      { ...exact, cheeses: [] }, { ...exact, cheeses: ['cheddar'] }, { ...exact, cheeses: ['swiss', 'cheddar'] },
      { ...exact, toppings: ['tomato'] }, { ...exact, toppings: ['tomato', 'pickle', 'onion'] },
      { ...exact, sauces: [] }, { ...exact, sauces: ['mayo'] }, { ...exact, sauces: ['mustard', 'mayo'] },
    ];
    for (const b of builds) {
      const v = compareOrder(wanted, b);
      expect(issueLine(v).length).toBeGreaterThan(5);
      for (let i = 0; i < 6; i++) expect(writeReview('X', v, () => i / 6).text).not.toContain('{');
    }
    expect(issueLine(compareOrder({ ...wanted, meats: ['turkey', 'ham'] }, exact))).toContain('two meats');
  });

  it('has plenty of distinct names', () => {
    expect(new Set(NAMES).size).toBe(NAMES.length);
    expect(NAMES.length).toBeGreaterThanOrEqual(30);
  });
});

describe('trophies', () => {
  it('nothing is earned at the start and ids are unique', () => {
    expect(newlyEarned(emptyStats(), new Set())).toEqual([]);
    expect(new Set(TROPHIES.map((t) => t.id)).size).toBe(TROPHIES.length);
  });

  it('awards each trophy once when its stat crosses the line', () => {
    const s = emptyStats();
    s.served = 1;
    s.meltdowns = 1;
    const first = newlyEarned(s, new Set()).map((t) => t.id);
    expect(first.sort()).toEqual(['first', 'kettle']);
    expect(newlyEarned(s, new Set(first))).toEqual([]);
    s.perfects = 50;
    expect(newlyEarned(s, new Set(first)).map((t) => t.id)).toEqual(['artist']);
  });

  it('reports capped progress', () => {
    const s = emptyStats();
    s.perfects = 999;
    expect(TROPHIES.find((t) => t.id === 'artist')!.progress!(s)).toEqual([50, 50]);
  });
});

describe('saved data', () => {
  it('keeps the best score as a career goes, and never lowers it', () => {
    const s = defaults();
    keepBest(s.stats, 900);
    expect(parse(JSON.stringify(s)).stats.highScore).toBe(900);
    keepBest(s.stats, 400);
    expect(s.stats.highScore).toBe(900);
  });

  it('starts from defaults when nothing is stored', () => {
    expect(parse(null)).toEqual(defaults());
  });

  it('carries a v1 high score, best day and mute setting forward', () => {
    const s = parse(null, JSON.stringify({ highScore: 1926, bestDay: 4, muted: true }));
    expect(s.stats.highScore).toBe(1926);
    expect(s.stats.bestDay).toBe(4);
    expect(s.settings.muted).toBe(true);
    expect(s.tutorialDone).toBe(true);
  });

  it('round-trips a v2 save', () => {
    const s = defaults();
    s.stats.perfects = 12;
    s.settings.music = 0.25;
    s.trophies.first = 123;
    s.daily = { date: '2026-12-03', score: 900, tiers: ['perfect', 'meh'] };
    expect(parse(JSON.stringify(s))).toEqual(s);
  });

  it('survives garbage and clamps silly values', () => {
    expect(parse('not json')).toEqual(defaults());
    const s = parse(JSON.stringify({ settings: { music: 7, sfx: -2 }, stats: { perfects: 'lots', served: 3.9 }, daily: { date: 5 } }));
    expect(s.settings.music).toBe(1);
    expect(s.settings.sfx).toBe(0);
    expect(s.stats.perfects).toBe(0);
    expect(s.stats.served).toBe(3);
    expect(s.daily).toBeNull();
  });
});

describe('art renders for every combination', () => {
  it('faces draw in every expression and role without broken numbers', () => {
    const rng = mulberry32(99);
    for (let i = 0; i < 150; i++) {
      const face = randomFace(rng);
      for (const expr of ['neutral', 'away', 'perfect', 'meh', 'upset', 'outraged', 'meltdown'] as const) {
        const svg = faceSvg(face, expr, { role: i % 3 === 0 ? 'critic' : i % 3 === 1 ? 'regular' : null });
        expect(svg.startsWith('<svg')).toBe(true);
        expect(svg).not.toMatch(/NaN|undefined/);
      }
      expect(thumbSvg(face)).toContain('viewBox="6 6 188 206"');
    }
  });

  it('hats never sit on tall hair', () => {
    const rng = mulberry32(4);
    for (let i = 0; i < 400; i++) {
      const f = randomFace(rng);
      if (f.hat !== 'none') expect(['spikes', 'cloud', 'bun', 'mohawk', 'afro', 'wave']).not.toContain(f.hair);
    }
  });

  it('sandwiches draw one layer per ingredient, plus both slices of bread', () => {
    const all = available('topping', 99).map((t) => t.id);
    const svg = sandwichSvg({ bread: 'sourdough', meats: ['turkey', 'ham'], cheeses: ['swiss'], toppings: all, sauces: ['mayo'] }, { pick: true });
    expect(svg.match(/class="layer/g)).toHaveLength(2 + 2 + 1 + all.length + 1);
    expect(svg).toContain('class="pick"');
    expect(svg).not.toMatch(/NaN|undefined/);
    expect(sandwichSvg({ bread: null, meats: [], cheeses: [], toppings: [], sauces: [] })).not.toContain('class="layer');
  });

  it('the sky runs from morning to night without invalid colours', () => {
    for (let t = 0; t <= 1.0001; t += 0.05) {
      const sky = skyAt(t);
      expect(sky.top).toMatch(/^#[0-9a-f]{6}$/);
      expect(sky.bottom).toMatch(/^#[0-9a-f]{6}$/);
      expect(sky.lights).toBeGreaterThanOrEqual(0);
      expect(sky.lights).toBeLessThanOrEqual(1);
    }
    expect(skyAt(0).lights).toBe(0);
    expect(skyAt(1)).toMatchObject({ lights: 1, moon: true });
    expect(skyAt(1).sunX).toBeGreaterThan(skyAt(0).sunX);
  });
});

describe('saved data hardening', () => {
  it('drops daily tiers that are not real tiers', () => {
    const s = parse(JSON.stringify({ daily: { date: '2026-12-03', score: 10, tiers: ['perfect', '"><img src=x>', 'meh'] } }));
    expect(s.daily?.tiers).toEqual(['perfect', 'meh']);
  });
});

describe('double-check', () => {
  const order: Order = { bread: 'wheat', meats: ['turkey', 'ham'], cheeses: [], toppings: ['pickle'], sauces: [] };
  const built: BuiltSandwich = { bread: 'white', meats: ['ham', 'turkey'], cheeses: [], toppings: [], sauces: ['mayo'] };
  const rng = mulberry32(3);

  it('says yes when that row is already right, in any tap order', () => {
    expect(checkReply(order, built, 'meat', 9, rng)).toMatchObject({ ok: true });
    expect(checkReply(order, built, 'cheese', 9, rng)).toMatchObject({ ok: true });
    expect(checkReply(order, built, 'cheese', 9, rng).text.toLowerCase()).toContain('no cheese');
  });

  it('corrects a wrong row with the right answer', () => {
    const bread = checkReply(order, built, 'bread', 9, rng);
    expect(bread.ok).toBe(false);
    expect(bread.text).toContain('WHEAT bread');
    const top = checkReply(order, built, 'topping', 9, rng);
    expect(top).toMatchObject({ ok: false });
    expect(top.text).toContain('PICKLE');
    expect(checkReply(order, built, 'sauce', 9, rng).text).toContain('NO SAUCE');
  });

  it('calls a full topping set "ALL the toppings"', () => {
    const works: Order = { ...order, toppings: ['lettuce', 'tomato', 'pickle'] };
    expect(checkReply(works, built, 'topping', 3, rng).text).toContain('ALL THE TOPPINGS');
  });
});
