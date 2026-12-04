/** Double-check: the customer confirms one row of their order, or corrects it. Pure. */
import { ingredient, type Category } from './catalog';
import type { BuiltSandwich } from './compare';
import { isAllToppings, type Order } from './orders';
import { pick, type Rng } from './rng';

const LIST_KEY = { meat: 'meats', cheese: 'cheeses', topping: 'toppings', sauce: 'sauces' } as const;
const SECTION: Record<Category, string> = { bread: 'bread', meat: 'meat', cheese: 'cheese', topping: 'toppings', sauce: 'sauce' };

/** The customer's answer when asked to confirm one row: a yes, or the right answer. */
export function checkReply(order: Order, built: BuiltSandwich, cat: Category, day: number, rng: Rng): { ok: boolean; text: string } {
  const want = cat === 'bread' ? [order.bread] : order[LIST_KEY[cat]];
  const have = cat === 'bread' ? (built.bread ? [built.bread] : []) : built[LIST_KEY[cat]];
  const ok = want.length === have.length && want.every((id) => have.includes(id));
  const say = (ids: string[]) => ids.map((id) => ingredient(id).name).join(' and ');
  const all = cat === 'topping' && isAllToppings(order, day);
  const answer = all ? 'ALL the toppings' : want.length ? say(want) : `no ${SECTION[cat]}`;
  const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
  if (ok) return { ok, text: pick(rng, [`${cap(answer)}? Yep, that’s right.`, `${cap(answer)}. You got it.`, `Yes! ${cap(answer)}.`]) };
  const lead = cat === 'bread' ? `${answer.toUpperCase()} bread` : want.length ? `${cap(SECTION[cat])}: ${answer.toUpperCase()}` : answer.toUpperCase();
  return { ok, text: pick(rng, [`Ooh, no. ${lead}.`, `Not quite. ${lead}.`, `Close! ${lead}.`]) };
}

