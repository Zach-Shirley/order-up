import { available, ingredient, INGREDIENTS, type Category } from './catalog';
import { int, pick, shuffle, type Rng } from './rng';

/** Bread is always exactly one; every other section can hold several (all in catalog order). */
export interface Order {
  bread: string;
  meats: string[];
  cheeses: string[];
  toppings: string[];
  sauces: string[];
}

export interface DayParams {
  day: number;
  customers: number;
  /** Most orders the player has to hold in memory at once. */
  maxHeld: number;
  minToppings: number;
  maxToppings: number;
  /** Chance an order skips cheese ("no cheese"). */
  noCheeseChance: number;
  /** Chance an order has a sauce. */
  sauceChance: number;
  /** Chance of a second meat / cheese / sauce ("turkey and ham"). Day 3+. */
  doubleChance: number;
  /** Chance of the ridiculous "ALL the toppings" order. Day 3+. */
  allToppingsChance: number;
  /** Seconds the order stays on screen, per spoken item. */
  secondsPerItem: number;
  /** Customers can come back in a different order from the one they ordered in. */
  shuffledReturns: boolean;
}

/**
 * One new idea per day, so a hard day never stacks two new problems:
 *  1 the basics, one customer at a time
 *  2 two orders held at once (same small menu)
 *  3 rare doubles ("turkey and ham") and the rare "ALL the toppings!"
 *  4 sauces
 *  5 salami, provolone, onion; up to 2 toppings
 *  6 customers come back in any order
 *  7 "no cheese"
 *  8 three orders held at once
 *  9 sourdough, chicken, pepper jack, peppers, chipotle
 * 10 avocado; up to 3 toppings
 * 12 four orders held at once
 * Reading time shrinks a little every day throughout.
 */
export function dayParams(day: number): DayParams {
  const d = Math.max(1, Math.floor(day));
  return {
    day: d,
    customers: Math.min(4 + Math.floor(d / 2), 10),
    maxHeld: d === 1 ? 1 : d < 8 ? 2 : d < 12 ? 3 : 4,
    minToppings: d < 7 ? 0 : d < 11 ? 1 : 2,
    maxToppings: d < 5 ? 1 : d < 10 ? 2 : 3,
    noCheeseChance: d < 7 ? 0 : 0.25,
    sauceChance: d < 4 ? 0 : d < 9 ? 0.5 : 0.7,
    doubleChance: d < 3 ? 0 : 0.1,
    allToppingsChance: d < 3 ? 0 : 1 / 16,
    secondsPerItem: Math.max(0.8, 1.55 - (d - 1) * 0.05),
    shuffledReturns: d >= 6,
  };
}

/** From day 3, meat, cheese and sauce buttons toggle (you can stack several). */
export function isMultiSelect(category: Category, day: number): boolean {
  if (category === 'bread') return false;
  if (category === 'topping') return true;
  return day >= 3;
}

const ORDER_OF = new Map(INGREDIENTS.map((i, index) => [i.id, index]));

/** Sort ids into catalog order and drop duplicates. */
export function canonical(ids: Iterable<string>): string[] {
  return [...new Set(ids)].sort((a, b) => (ORDER_OF.get(a) ?? 0) - (ORDER_OF.get(b) ?? 0));
}

function some(rng: Rng, category: Category, day: number, count: number): string[] {
  return canonical(shuffle(rng, available(category, day)).slice(0, count).map((i) => i.id));
}

export function generateOrder(rng: Rng, params: DayParams): Order {
  const day = params.day;
  const toppingPool = available('topping', day);
  const allToppings = rng() < params.allToppingsChance;
  const toppingCount = allToppings ? toppingPool.length : Math.min(int(rng, params.minToppings, params.maxToppings), toppingPool.length);
  const double = () => (rng() < params.doubleChance ? 2 : 1);
  return {
    bread: pick(rng, available('bread', day)).id,
    meats: some(rng, 'meat', day, double()),
    cheeses: rng() < params.noCheeseChance ? [] : some(rng, 'cheese', day, double()),
    toppings: some(rng, 'topping', day, toppingCount),
    sauces: rng() < params.sauceChance ? some(rng, 'sauce', day, double()) : [],
  };
}

export function isAllToppings(order: Order, day: number): boolean {
  const pool = available('topping', day);
  return pool.length >= 3 && order.toppings.length === pool.length;
}

export function sameOrder(a: Order, b: Order): boolean {
  return (
    a.bread === b.bread &&
    a.meats.join() === b.meats.join() &&
    a.cheeses.join() === b.cheeses.join() &&
    a.sauces.join() === b.sauces.join() &&
    a.toppings.join() === b.toppings.join()
  );
}

/** Generate an order that differs from every order currently held. */
export function generateDistinctOrder(rng: Rng, params: DayParams, held: Order[]): Order {
  for (let tries = 0; tries < 50; tries++) {
    const order = generateOrder(rng, params);
    if (!held.some((h) => sameOrder(h, order))) return order;
  }
  return generateOrder(rng, params);
}

const names = (ids: string[]) => ids.map((id) => ingredient(id).name).join(' and ');

/**
 * The spoken items, e.g. ["rye", "turkey and ham", "swiss", "pickle", "mustard"].
 * Pass `day` so a full topping set is called out as "ALL the toppings".
 */
export function orderWords(order: Order, day = 0): string[] {
  const words = [ingredient(order.bread).name, names(order.meats)];
  words.push(order.cheeses.length ? names(order.cheeses) : 'no cheese');
  if (day && isAllToppings(order, day)) words.push('ALL the toppings');
  else for (const t of order.toppings) words.push(ingredient(t).name);
  if (order.sauces.length) words.push(names(order.sauces));
  return words;
}

export function phraseOrder(order: Order, day = 0): string {
  const text = orderWords(order, day).join(', ');
  return text.charAt(0).toUpperCase() + text.slice(1) + (day && isAllToppings(order, day) ? '!' : '.');
}

/** Reading time: a lead-in plus one beat per ingredient, so doubles and big orders stay up longer. */
export function displaySeconds(order: Order, params: DayParams): number {
  const items = 1 + order.meats.length + Math.max(1, order.cheeses.length) + order.sauces.length;
  const toppings = isAllToppings(order, params.day) ? 1 : order.toppings.length;
  return 1.8 + (items + toppings) * params.secondsPerItem;
}

export type ScheduleEvent = { kind: 'order'; customer: number } | { kind: 'return'; customer: number };

/**
 * The running order of a day: who orders and who comes back to collect.
 * Never holds more than `maxHeld` orders, every customer orders once and returns once,
 * and the day always ends with every order collected.
 */
export function buildSchedule(rng: Rng, params: DayParams): ScheduleEvent[] {
  const events: ScheduleEvent[] = [];
  const held: number[] = [];
  let next = 0;
  while (next < params.customers || held.length > 0) {
    const canOrder = next < params.customers && held.length < params.maxHeld;
    // Hold at least two orders (when allowed) before anyone returns, then mix.
    const fillFirst = canOrder && held.length < Math.min(params.maxHeld, 2);
    const takeOrder = canOrder && (fillFirst || rng() < 0.55);
    if (takeOrder) {
      events.push({ kind: 'order', customer: next });
      held.push(next++);
    } else {
      const index = params.shuffledReturns ? Math.floor(rng() * held.length) : 0;
      const [customer] = held.splice(index, 1);
      events.push({ kind: 'return', customer });
    }
  }
  return events;
}
