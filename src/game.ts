/** A day behind the counter: customers order, leave, come back, and react. */
import { available, CATEGORY_ORDER, ingredient, type Category } from './catalog';
import { planCast, MAX_REGULARS, type Kind } from './cast';
import { gameTime, sleep, until, type Skip } from './clock';
import { compareOrder, reactionLine, type BuiltSandwich, type Tier, type Verdict } from './compare';
import { faceSvg, randomFace, thumbSvg, type Expression, type FaceSpec, type Role as FaceRole } from './face';
import { icon } from './icons';
import {
  buildSchedule,
  changeLine,
  dailyParams,
  dayParams,
  decoyOrder,
  displaySeconds,
  generateChange,
  generateDistinctOrder,
  isAllToppings,
  isMultiSelect,
  orderTokens,
  orderWords,
  patienceSeconds,
  type Change,
  type DayParams,
  type Order,
  type Token,
} from './orders';
import { checkReply } from './check';
import { checksPerDay, maxLives, noPerks, readingMultiplier, shieldsPerDay, streakCap, type Owned } from './perks';
import { newlyEarned } from './progress';
import { NAMES, starsFor, writeReview, type Review } from './reviews';
import { mulberry32, pick, type Rng } from './rng';
import { sandwichSvg, swatchSvg } from './sandwich';
import { bellSvg, counterKitSvg, skyAt, tipJarSvg, wallHtml, wallKitSvg } from './scene';
import { dayBonus, scoreServe, START_LIVES } from './scoring';
import { bonusFor, type DayProgress } from './career';
import { confetti, el, esc, flyCoins, hint, money, persist, popup, quake, retrigger, saved, sound, toast } from './ui';

// ---------- Types ----------
export interface Regular {
  name: string;
  voice: number;
  face: FaceSpec;
  order: Order;
  /** Times they've been served as a regular-to-be or regular. */
  visits: number;
}

export interface Customer {
  id: number;
  name: string;
  voice: number;
  face: FaceSpec;
  order: Order;
  kind: Kind;
  change?: Change;
  regular?: Regular;
  /** A regular who just says "the usual". */
  usualOnly: boolean;
  reminded: boolean;
  /** Double-checks asked of this customer. */
  checks: number;
  verdict?: Verdict;
  points: number;
  tip: number;
}

export interface Run {
  mode: 'career' | 'daily';
  day: number;
  score: number;
  lives: number;
  streak: number;
  wallet: number;
  owned: Owned;
  regulars: Regular[];
  /** Star rating of every serve this run. */
  stars: number[];
  reviews: Review[];
  rng: Rng;
  /** Daily Shift only: the date key and each serve's tier. */
  dailyKey?: string;
  tiers: Tier[];
  tipsEarned: number;
  /** Yesterday's customers, so today's strangers don't share a name with them. */
  recentNames: string[];
}

export interface DayResult {
  outcome: 'next' | 'over';
  params: DayParams;
  customers: Customer[];
  perfects: number;
  livesLost: number;
  tips: number;
  bonus: number;
  newRegular: Regular | null;
  lostRegulars: string[];
}

export function newRun(mode: 'career' | 'daily', seed: number, startDay = 1, dailyKey?: string): Run {
  const owned = noPerks();
  return {
    mode,
    day: startDay,
    score: 0,
    lives: START_LIVES,
    streak: 0,
    wallet: 0,
    owned,
    regulars: [],
    stars: [],
    reviews: [],
    rng: mulberry32(seed),
    dailyKey,
    tiers: [],
    tipsEarned: 0,
    recentNames: [],
  };
}

// ---------- Session state ----------
const S = {
  run: null as Run | null,
  built: emptySandwich(),
  building: false,
  inPlay: false,
  current: null as Customer | null,
  checksLeft: 0,
  /** Waiting for the player to pick which row of the counter to double-check. */
  choosingCheck: false,
  shieldLeft: 0,
  /** The notepad or a double-check was used today (for the Pure Memory trophy). */
  aided: false,
  serveSkip: null as Skip | null,
  orderSkip: null as Skip | null,
  remindSkip: null as Skip | null,
};

export const session = S;

function emptySandwich(): BuiltSandwich {
  return { bread: null, meats: [], cheeses: [], toppings: [], sauces: [] };
}

export function markAided(): void {
  S.aided = true;
}

// ---------- Scene ----------
export function mountScene(): void {
  el.wall.innerHTML = wallHtml();
  el.tipjar.innerHTML = tipJarSvg();
  el.bell.innerHTML = bellSvg();
  setSky(0.2);
}

export function setSky(t: number): void {
  const sky = skyAt(t);
  const st = el.stage.style;
  st.setProperty('--sky-top', sky.top);
  st.setProperty('--sky-bottom', sky.bottom);
  st.setProperty('--city', sky.city);
  st.setProperty('--lights', String(sky.lights));
  st.setProperty('--sun-x', `${sky.sunX}px`);
  st.setProperty('--sun-y', `${sky.sunY}px`);
  el.stage.classList.toggle('night', sky.moon);
}

function setJar(run: Run): void {
  // The jar looks full at about $40.
  el.tipjar.style.setProperty('--fill', String(Math.min(1, run.wallet / 40)));
}

let kitShown = '';
/** Put what you've bought on show. Anything new since last time pops in. */
export function setKit(run: Run, tea = shieldsPerDay(run.owned)): void {
  const wall = document.getElementById('kit-wall');
  const daily = run.mode === 'daily';
  const state = JSON.stringify([daily, run.owned, tea]);
  if (!wall || state === kitShown) return;
  kitShown = state;
  const o = daily ? noPerks() : run.owned;
  const had = new Set([...el.stage.querySelectorAll('.kit-wall svg, .kit-counter svg')].map((x) => x.getAttribute('class')));
  wall.innerHTML = wallKitSvg(o);
  el.kitCounter.innerHTML = counterKitSvg(o, daily ? 0 : tea);
  for (const x of el.stage.querySelectorAll('.kit-wall svg, .kit-counter svg')) if (!had.has(x.getAttribute('class'))) x.classList.add('fresh');
  el.stage.style.setProperty('--jar', String(1 + 0.13 * o.jar));
  el.stage.style.setProperty('--bell', String(1 + 0.22 * o.bell));
  el.bell.classList.toggle('shiny', o.bell > 0);
}

// ---------- HUD ----------
const HEART = `<svg viewBox="0 0 24 22" aria-hidden="true"><path d="M12 21C5 15 1 11 1 6.5 1 3.4 3.4 1 6.4 1 8.6 1 10.6 2.3 12 4.2 13.4 2.3 15.4 1 17.6 1 20.6 1 23 3.4 23 6.5 23 11 19 15 12 21Z"/></svg>`;

export function renderHud(run: Run): void {
  const daily = run.mode === 'daily';
  el.dayLabel.textContent = daily ? 'Daily' : 'Day';
  el.day.textContent = daily ? '☀' : String(run.day);
  el.score.textContent = run.score.toLocaleString('en-US');
  el.tips.textContent = money(run.wallet);
  el.tipsWrap.hidden = daily;
  el.livesWrap.hidden = daily;
  const max = maxLives(run.owned);
  el.lives.innerHTML = Array.from({ length: max }, (_, i) => `<i class="${i < run.lives ? 'full' : 'empty'}">${HEART}</i>`).join('');
  el.lives.setAttribute('aria-label', `${run.lives} of ${max} lives`);
  const cap = streakCap(run.owned);
  const mult = 1 + 0.25 * Math.min(run.streak, cap);
  el.streak.textContent = `x${mult}`;
  el.streakWrap.classList.toggle('hot', run.streak > 0);
  el.streakWrap.classList.toggle('max', run.streak >= cap);
  setJar(run);
}

function renderPips(total: number, tiers: Tier[]): void {
  el.pips.innerHTML = Array.from({ length: total }, (_, i) => `<i class="${tiers[i] ?? ''}"></i>`).join('');
}

function bump(node: HTMLElement): void {
  retrigger(node, 'bump');
}

// ---------- Ingredient station ----------
const LABELS: Record<Category, string> = { bread: 'Bread', meat: 'Meat', cheese: 'Cheese', topping: 'Toppings', sauce: 'Sauce' };
const LIST_KEY = { meat: 'meats', cheese: 'cheeses', topping: 'toppings', sauce: 'sauces' } as const;
let menuDay = 1;

export function renderBins(day: number): void {
  menuDay = day;
  el.bins.innerHTML = CATEGORY_ORDER.map((cat) => {
    const items = available(cat, day);
    if (!items.length) return '';
    return `<div class="bin-row" data-cat="${cat}"><span class="bin-label">${LABELS[cat]}</span><div class="chips">${items
      .map((i) => `<button type="button" class="chip" data-id="${i.id}" aria-pressed="false">${swatchSvg(i.id)}<span>${i.name}</span></button>`)
      .join('')}</div></div>`;
  }).join('');
  syncChips();
}

function syncChips(added?: string, pickIt = false): void {
  const b = S.built;
  el.bins.querySelectorAll<HTMLButtonElement>('.chip').forEach((chip) => {
    const id = chip.dataset.id!;
    const on = b.bread === id || b.meats.includes(id) || b.cheeses.includes(id) || b.sauces.includes(id) || b.toppings.includes(id);
    chip.setAttribute('aria-pressed', String(on));
  });
  el.plate.innerHTML = sandwichSvg(b, { pick: pickIt });
  if (added) el.plate.querySelectorAll(`.layer[data-id="${added}"]`).forEach((n) => n.classList.add('drop'));
}

function toggleIngredient(id: string): void {
  if (!S.building) return;
  const ing = ingredient(id);
  const b = S.built;
  let added = true;
  if (ing.category === 'bread') {
    added = b.bread !== id;
    b.bread = added ? id : null;
  } else {
    const key = LIST_KEY[ing.category];
    const list = b[key];
    if (list.includes(id)) {
      b[key] = list.filter((x) => x !== id);
      added = false;
    } else {
      // Early days: one pick per section, so tapping another swaps it.
      b[key] = isMultiSelect(ing.category, menuDay) ? [...list, id] : [id];
    }
  }
  sound.pop(added ? 1 : 0.7);
  if (el.hint.textContent === EMPTY_PLATE) hint(null);
  syncChips(added ? id : undefined);
}

function setBuilding(on: boolean): void {
  S.building = on;
  el.station.classList.toggle('locked', !on);
  el.serve.disabled = !on;
  el.clear.disabled = !on;
  el.bins.querySelectorAll<HTMLButtonElement>('.chip').forEach((c) => (c.disabled = !on));
  if (!on) setChoosingCheck(false);
  renderPeek();
}

function renderPeek(): void {
  const run = S.run;
  const owns = Boolean(run && run.mode === 'career');
  el.peek.hidden = !owns;
  if (!owns) return;
  el.peek.innerHTML = S.choosingCheck ? `${icon('check')}<span class="long">Cancel</span><span class="short">Cancel</span>` : `${icon('check')}<span class="long">Double-check</span><span class="short">Check</span><b>${S.checksLeft}</b>`;
  el.peek.disabled = !S.building || (S.checksLeft <= 0 && !S.choosingCheck);
  el.peek.classList.toggle('choosing', S.choosingCheck);
  el.peek.title = 'Ask the customer to confirm one part of the order (no penalty)';
}

function setChoosingCheck(on: boolean): void {
  const next = on && S.building && S.checksLeft > 0;
  if (next === S.choosingCheck) return;
  S.choosingCheck = next;
  el.station.classList.toggle('choosing', next);
  if (next) hint('Which part should they confirm? Tap a row.');
  else if (el.hint.textContent?.startsWith('Which part')) hint(null);
  renderPeek();
}

export function bindStation(): void {
  el.bins.addEventListener('click', (e) => {
    const target = e.target as HTMLElement;
    if (S.choosingCheck) {
      const row = target.closest<HTMLElement>('.bin-row');
      if (row) void doubleCheck(row.dataset.cat as Category).catch(() => undefined);
      return;
    }
    const chip = target.closest<HTMLButtonElement>('.chip');
    if (chip) toggleIngredient(chip.dataset.id!);
  });
  el.clear.addEventListener('click', clearSandwich);
  el.serve.addEventListener('click', pressServe);
  el.gotIt.addEventListener('click', pressGotIt);
  el.remind.addEventListener('click', () => {
    if (S.remindSkip) S.remindSkip.skipped = true;
  });
  el.peek.addEventListener('click', () => setChoosingCheck(!S.choosingCheck));
}

export function clearSandwich(): void {
  if (!S.building) return;
  S.built = emptySandwich();
  sound.whoosh();
  syncChips();
}

const EMPTY_PLATE = 'The plate is empty. Tap what they asked for first.';

export function pressServe(): void {
  if (!S.building || !S.serveSkip) return;
  // A stray second Enter must not hand over an empty plate (and cost a life).
  const { bread, ...fillings } = S.built;
  if (!bread && Object.values(fillings).every((list) => list.length === 0)) {
    sound.nope();
    hint(EMPTY_PLATE);
    return;
  }
  S.serveSkip.skipped = true;
}

export function pressGotIt(): boolean {
  if (!S.orderSkip) return false;
  S.orderSkip.skipped = true;
  return true;
}

/** What the bubble said before a double-check reply took it over, and which reply is showing. */
let checkShowing: { turn: number; before: { tag: string; text: string; sub: string; subHidden: boolean; tone: string } } | null = null;
let checkTurn = 0;

async function doubleCheck(cat: Category): Promise<void> {
  const c = S.current;
  const run = S.run;
  setChoosingCheck(false);
  if (!c || !run || !S.building || S.checksLeft <= 0) return;
  S.checksLeft -= 1;
  c.checks += 1;
  S.aided = true;
  saved.stats.peeks += 1;
  renderPeek();
  const reply = checkReply(c.order, S.built, cat, menuDay, Math.random);
  const row = el.bins.querySelector<HTMLElement>(`.bin-row[data-cat="${cat}"]`);
  if (row) {
    row.dataset.checked = reply.ok ? 'ok' : 'no';
    retrigger(row, 'checked');
  }
  const turn = ++checkTurn;
  // A second check during the first one's reply must still go back to the original line.
  const before = checkShowing?.before ?? { tag: el.bubbleTag.innerHTML, text: el.bubbleText.innerHTML, sub: el.bubbleSub.textContent ?? '', subHidden: Boolean(el.bubbleSub.hidden), tone: el.bubble.dataset.tone ?? '' };
  checkShowing = { turn, before };
  if (reply.ok) sound.blip(c.voice);
  else sound.paper();
  showFace(c, reply.ok ? 'perfect' : 'meh');
  el.bubbleTag.innerHTML = `<b>${esc(c.name)}</b><span class="role check">${icon('check')} Double-check</span>`;
  el.bubbleTag.hidden = false;
  el.bubbleText.textContent = reply.text;
  el.bubbleSub.hidden = true;
  el.bubble.dataset.tone = reply.ok ? 'check' : 'checkfix';
  spoken.textContent = reply.text;
  retrigger(el.bubble, 'pop');
  try {
    await sleep(reply.ok ? 1800 : 2600);
  } finally {
    const latest = checkShowing?.turn === turn;
    if (latest) checkShowing = null;
    // Only restore if the customer is still waiting on this sandwich.
    if (latest && S.current === c && S.building) {
      showFace(c, 'neutral');
      el.bubbleTag.innerHTML = before.tag;
      el.bubbleText.innerHTML = before.text;
      el.bubbleSub.textContent = before.sub;
      el.bubbleSub.hidden = before.subHidden;
      el.bubble.dataset.tone = before.tone;
    }
    if (row) delete row.dataset.checked;
  }
}

// ---------- Stage ----------
const spoken = document.getElementById('spoken')!;
const faceRole = (c: Customer): FaceRole => (c.kind === 'critic' ? 'critic' : c.kind === 'regular' ? 'regular' : null);

function showFace(c: Customer, expr: Expression): void {
  el.customer.innerHTML = faceSvg(c.face, expr, { role: faceRole(c) });
}

function setPos(pos: 'offright' | 'center' | 'offleft'): void {
  el.customer.dataset.pos = pos;
}

const REACTIONS = ['react-perfect', 'react-meh', 'react-upset', 'react-outraged', 'react-meltdown'];

async function walkIn(c: Customer): Promise<void> {
  el.customer.classList.remove(...REACTIONS, 'talking');
  el.customer.style.transition = 'none';
  setPos('offright');
  showFace(c, 'neutral');
  void el.customer.offsetWidth;
  el.customer.style.transition = '';
  el.customer.classList.add('walking');
  setPos('center');
  await sleep(620);
  el.customer.classList.remove('walking');
  retrigger(el.bell, 'ring');
  sound.bell();
}

async function walkOut(fast = false): Promise<void> {
  el.customer.classList.remove('talking');
  el.customer.classList.add('walking');
  if (fast) el.customer.classList.add('storming');
  setPos('offleft');
  sound.whoosh();
  await sleep(fast ? 420 : 600);
  el.customer.classList.remove('walking', 'storming');
}

export function clearStage(): void {
  el.bubble.hidden = true;
  // A run can be abandoned mid-animation, so drop anything a finished step would have removed.
  el.bubble.classList.remove('urgent');
  el.customer.classList.remove(...REACTIONS, 'talking', 'walking', 'storming');
  el.customer.style.transition = 'none';
  setPos('offright');
  el.customer.innerHTML = '';
  void el.customer.offsetWidth;
  el.customer.style.transition = '';
  el.tickets.innerHTML = '';
  el.plate.classList.remove('taken');
  S.built = emptySandwich();
  S.current = null;
  setBuilding(false);
  syncChips();
  hint(null);
}

function tagHtml(c: Customer): string {
  const role =
    c.kind === 'critic'
      ? `<span class="role critic">${icon('quill')} Food critic</span>`
      : c.kind === 'regular'
        ? `<span class="role regular">${icon('heart')} Regular</span>`
        : c.kind === 'rusher'
          ? `<span class="role rusher">${icon('stopwatch')} In a hurry</span>`
          : '';
  return `<b>${esc(c.name)}</b>${role}`;
}

function tokensHtml(tokens: Token[], visible = Infinity): string {
  let left = visible;
  const parts: string[] = [];
  tokens.forEach((t, i) => {
    const text = (i === 0 ? t.text.charAt(0).toUpperCase() + t.text.slice(1) : t.text) + (i < tokens.length - 1 ? ',' : '.');
    const shown = text.slice(0, Math.max(0, left));
    const hidden = text.slice(shown.length);
    left -= text.length + 1;
    parts.push(`<span class="tok ${t.category}">${esc(shown)}${hidden ? `<span class="unsaid">${esc(hidden)}</span>` : ''}</span>`);
  });
  return parts.join(' ');
}

const tokensLength = (tokens: Token[]) => tokens.reduce((n, t) => n + t.text.length + 2, 0);

interface SayOptions {
  tag?: string;
  sub?: string;
  tone?: string;
  timer?: boolean;
  gotIt?: boolean;
  remind?: boolean;
  /** Customer's voice pitch: types the line out with mumble blips. */
  voice?: number;
  shout?: boolean;
  tokens?: Token[];
}

/** Put words in the speech bubble. With a voice, the line types out while the customer's mouth moves. */
async function say(text: string, o: SayOptions = {}): Promise<void> {
  el.bubble.hidden = false;
  el.bubbleTag.innerHTML = o.tag ?? '';
  el.bubbleTag.hidden = !o.tag;
  el.bubbleSub.textContent = o.sub ?? '';
  el.bubbleSub.hidden = !o.sub;
  el.timer.hidden = !o.timer;
  el.gotIt.hidden = !o.gotIt;
  el.remind.hidden = !o.remind;
  el.bubble.dataset.tone = o.tone ?? '';
  el.timerFill.style.transform = 'scaleX(1)';
  retrigger(el.bubble, 'pop');
  // Screen readers get the whole line at once instead of the letter-by-letter typing.
  spoken.textContent = `${el.bubbleTag.textContent ?? ''}: ${o.tokens ? o.tokens.map((t) => t.text).join(', ') : text}${o.sub ? `. ${o.sub}` : ''}`;
  const length = o.tokens ? tokensLength(o.tokens) : text.length;
  const render = (n: number) => {
    if (o.tokens) el.bubbleText.innerHTML = tokensHtml(o.tokens, n);
    else el.bubbleText.innerHTML = `${esc(text.slice(0, n))}<span class="unsaid">${esc(text.slice(n))}</span>`;
  };
  if (o.voice === undefined) {
    render(length);
    return;
  }
  el.customer.classList.add('talking');
  let lastBlip = -3;
  const perChar = o.shout ? 16 : 24;
  render(0);
  try {
    await sleep(Math.min(length * perChar, 1500), (f) => {
      const n = Math.floor(f * length);
      render(n);
      if (n - lastBlip >= 3) {
        lastBlip = n;
        sound.blip(o.voice!, o.shout);
      }
    });
  } finally {
    render(length);
    el.customer.classList.remove('talking');
  }
}

function hush(): void {
  el.bubble.hidden = true;
}

function renderTickets(waiting: Customer[], calling?: number): void {
  el.tickets.innerHTML = waiting
    .map(
      (c) =>
        `<div class="ticket${c.id === calling ? ' calling' : ''}${c.kind === 'critic' ? ' critic' : ''}" title="${esc(c.name)} is waiting">${thumbSvg(c.face, 'away', { role: faceRole(c) })}<b>${esc(c.name)}</b></div>`,
    )
    .join('');
}

// ---------- Stats and trophies ----------
export function checkTrophies(): void {
  const have = new Set(Object.keys(saved.trophies));
  for (const t of newlyEarned(saved.stats, have)) {
    saved.trophies[t.id] = Date.now();
    toast(`Trophy: ${t.name}`, t.desc, t.icon);
    sound.trophy();
  }
  persist();
}

// ---------- Ordering ----------
const firstTime = (run: Run) => !saved.tutorialDone && run.mode === 'career' && run.day === 1;

async function showOrder(c: Customer, order: Order, params: DayParams, seconds: number): Promise<void> {
  const tokens = orderTokens(order, params.day);
  const skip: Skip = { skipped: false };
  S.orderSkip = skip;
  await say('', { tag: tagHtml(c), tokens, timer: true, gotIt: true, voice: c.voice });
  await sleep(seconds * 1000, (f) => (el.timerFill.style.transform = `scaleX(${1 - f})`), skip);
  S.orderSkip = null;
}

async function takeOrder(run: Run, c: Customer, params: DayParams, waiting: Customer[]): Promise<void> {
  await walkIn(c);
  S.current = c;
  const seconds = displaySeconds(c.order, params) * readingMultiplier(run.owned);
  if (firstTime(run) && c.id === 0) hint('Memorise the order. It disappears when the bar runs out.');

  if (c.usualOnly) {
    // They trust you. Ask for a reminder and you lose the memory bonus.
    const got: Skip = { skipped: false };
    const remind: Skip = { skipped: false };
    S.orderSkip = got;
    S.remindSkip = remind;
    await say('The usual, please!', { tag: tagHtml(c), gotIt: true, remind: true, voice: c.voice });
    await Promise.race([until(got), until(remind)]);
    S.orderSkip = null;
    S.remindSkip = null;
    const wantsReminder = remind.skipped;
    // Whichever button wasn't pressed is still waiting; release it.
    got.skipped = true;
    remind.skipped = true;
    if (wantsReminder) {
      c.reminded = true;
      await showOrder(c, c.order, params, seconds);
    }
  } else if (c.kind === 'regular') {
    await say('The usual! That’s…', { tag: tagHtml(c), voice: c.voice });
    await sleep(500);
    await showOrder(c, c.order, params, seconds);
  } else if (c.change) {
    await showOrder(c, decoyOrder(c.order, c.change), params, Math.max(2.4, seconds * 0.6));
    const skip: Skip = { skipped: false };
    // "Got it" stays inert until the correction has been spoken, so a click meant
    // for the first version can't skip the part that matters.
    S.orderSkip = null;
    await say(changeLine(c.change), { tag: tagHtml(c), timer: true, gotIt: true, voice: c.voice, tone: 'change' });
    S.orderSkip = skip;
    await sleep(3200 * readingMultiplier(run.owned), (f) => (el.timerFill.style.transform = `scaleX(${1 - f})`), skip);
    S.orderSkip = null;
  } else {
    await showOrder(c, c.order, params, seconds);
  }

  await say(pick(Math.random, ['Be right back!', 'Back in a sec!', 'I’ll grab a seat.', 'Gonna wash my hands.', 'Brb, parking meter.', 'Don’t forget!', 'I’ll be over there.']), { tag: tagHtml(c), voice: c.voice });
  await sleep(550);
  hush();
  await walkOut();
  S.current = null;
  waiting.push(c);
  renderTickets(waiting);
  if (firstTime(run) && c.id === 0) hint('They’ll be back for it in a moment…');
}

// ---------- Serving ----------
/** `settled` runs the moment the result is known, before the reaction plays, so closing the tab can't undo it. */
async function serveOrder(run: Run, c: Customer, waiting: Customer[], justLeft: boolean, served: Tier[], settled: (v: Verdict) => void): Promise<Verdict> {
  if (justLeft) await sleep(1300); // give them a moment away from the counter
  renderTickets(waiting, c.id);
  await walkIn(c);
  S.current = c;
  checkShowing = null;
  S.built = emptySandwich();
  syncChips();
  const rusher = c.kind === 'rusher';
  const greeting = rusher
    ? pick(Math.random, ['Quick, quick, quick!', 'I’m double-parked!', 'My bus is RIGHT there!'])
    : c.kind === 'regular'
      ? pick(Math.random, ['It’s me again!', 'You know what I like.', 'The usual, remember?'])
      : pick(Math.random, ['I’m back!', 'So… my sandwich?', 'Hi again! Ready?', 'Order up?', 'Remember me?', 'Is it ready?']);
  await say(greeting, { tag: tagHtml(c), voice: c.voice, timer: rusher });
  if (firstTime(run) && c.id === 0) hint('Tap what they asked for, then press Serve.');

  setBuilding(true);
  if (import.meta.env.DEV) (window as unknown as { __orderUp: unknown }).__orderUp = { order: c.order, kind: c.kind };
  const started = gameTime();
  const skip: Skip = { skipped: false };
  S.serveSkip = skip;
  let timedOut = false;
  if (rusher) {
    let lastTick = 0;
    await sleep(patienceSeconds(c.order) * 1000, (f) => {
      el.timerFill.style.transform = `scaleX(${1 - f})`;
      el.bubble.classList.toggle('urgent', f > 0.65);
      const second = Math.floor((gameTime() - started) / 500);
      if (f > 0.65 && second !== lastTick) {
        lastTick = second;
        sound.tick();
      }
    }, skip);
    el.bubble.classList.remove('urgent');
    timedOut = !skip.skipped;
  } else {
    await until(skip);
  }
  S.serveSkip = null;
  const seconds = (gameTime() - started) / 1000;
  setBuilding(false);
  hint(null);

  const verdict = compareOrder(c.order, S.built);
  c.verdict = verdict;
  const tier = verdict.tier;
  const career = run.mode === 'career';
  const usual = c.usualOnly && !c.reminded;
  const result = scoreServe(verdict, seconds, run.streak, {
    critic: c.kind === 'critic',
    regular: c.kind === 'regular',
    usualRemembered: usual,
    forgiving: run.owned.pickles > 0,
    generousSlips: run.owned.pickles > 1,
    streakCap: streakCap(run.owned),
    shield: career && S.shieldLeft > 0,
    tipLevel: run.owned.jar,
  });
  run.streak = result.streak;
  run.score += result.points;
  c.points = result.points;
  c.tip = career ? result.tip : 0;
  if (career) {
    run.wallet += c.tip;
    run.tipsEarned += c.tip;
    if (result.shieldUsed) {
      S.shieldLeft -= 1;
      setKit(run, S.shieldLeft);
    }
    if (result.lifeLost) run.lives -= 1;
  }
  run.stars.push(starsFor(tier));
  run.tiers.push(tier);
  served.push(tier);
  run.reviews.push(writeReview(c.name, verdict, Math.random));

  // Lifetime stats.
  const st = saved.stats;
  st.served += 1;
  if (tier === 'perfect') st.perfects += 1;
  if (tier === 'meh') st.slips += 1;
  if (tier === 'upset') st.upsets += 1;
  if (tier === 'outraged') st.outrages += 1;
  if (tier === 'meltdown') st.meltdowns += 1;
  st.bestStreak = Math.max(st.bestStreak, run.streak);
  st.tipsEarned += c.tip;
  const angry = tier === 'outraged' || tier === 'meltdown';
  if (tier === 'perfect') {
    if (c.order.meats.length > 1 || c.order.cheeses.length > 1 || c.order.sauces.length > 1) st.doublesPerfect += 1;
    if (isAllToppings(c.order, menuDay)) st.worksPerfect += 1;
    if (c.kind === 'critic') st.criticsPerfect += 1;
    if (c.kind === 'changer') st.changersPerfect += 1;
    if (c.kind === 'rusher') st.rushersPerfect += 1;
    if (usual) st.usualsRemembered += 1;
  }
  if (c.kind === 'regular') st.regularsServed += 1;
  if (c.kind === 'critic' && angry) st.criticsFailed += 1;
  settled(verdict);

  await react(c, verdict, timedOut);
  if (result.points) popup(`+${result.points}`, tier === 'perfect' ? 'good' : 'ok');
  if (usual && tier === 'perfect') popup('Remembered the usual!', 'note');
  if (c.tip > 0) {
    flyCoins(c.tip);
    sound.coin(c.tip);
  }
  if (result.shieldUsed) {
    popup('Calming tea!', 'note');
  } else if (career && result.lifeLost) {
    popup('−♥', 'bad');
    sound.thud();
    bump(el.livesWrap);
  }
  if (tier === 'perfect') {
    confetti();
    bump(el.streakWrap);
    const callout: Record<number, string> = { 3: 'On a roll!', 5: 'Unstoppable!', 8: 'Total recall!', 12: 'Is this even hard for you?' };
    if (callout[run.streak] && !usual) popup(callout[run.streak], 'note');
  }
  bump(el.score.parentElement!);
  renderHud(run);
  const index = waiting.indexOf(c);
  if (index >= 0) waiting.splice(index, 1);
  renderTickets(waiting);
  checkTrophies();

  const hold: Record<Tier, number> = { perfect: 1500, meh: 1900, upset: 2300, outraged: 2900, meltdown: 3400 };
  await sleep(hold[tier]);
  hush();
  el.plate.classList.add('taken');
  await walkOut(angry);
  el.plate.classList.remove('taken');
  S.built = emptySandwich();
  S.current = null;
  syncChips();
  if (firstTime(run) && c.id === 0) {
    saved.tutorialDone = true;
    persist();
  }
  return verdict;
}

async function react(c: Customer, verdict: Verdict, timedOut = false): Promise<void> {
  const tier = verdict.tier;
  // A beat of silence while they look at it.
  hush();
  syncChips(undefined, true);
  showFace(c, 'away');
  await sleep(380);
  showFace(c, tier);
  el.customer.classList.add(`react-${tier}`);
  if (tier === 'meltdown' || tier === 'outraged') quake();
  if (tier === 'perfect') sound.success();
  else if (tier === 'meh') sound.meh();
  else sound.fail(tier === 'upset' ? 1 : tier === 'outraged' ? 2 : 3);
  const wanted = tier === 'perfect' ? '' : `Wanted: ${orderWords(c.order).join(', ')}`;
  await say(reactionLine(verdict, Math.random), { tag: tagHtml(c), sub: timedOut ? `Out of time! ${wanted}`.trim() : wanted, tone: tier, voice: c.voice, shout: tier === 'outraged' || tier === 'meltdown' });
}

// ---------- A whole day ----------
function freshName(rng: Rng, taken: Set<string>): string {
  for (let i = 0; i < 60; i++) {
    const n = pick(rng, NAMES);
    if (!taken.has(n)) {
      taken.add(n);
      return n;
    }
  }
  return pick(rng, NAMES);
}

/** `from` carries on a day that was cut short; `note` is told how the day stands after every order and every serve. */
export async function playDay(run: Run, from: DayProgress | null = null, note?: (p: DayProgress) => void): Promise<DayResult> {
  S.run = run;
  const daily = run.mode === 'daily';
  const params = daily ? dailyParams() : dayParams(run.day);
  const rng = run.rng;
  // Carrying on: only the customers still to come are planned, numbered after the ones already seen.
  const seen = from ? from.served.length + from.missed : 0;
  const rest = { ...params, customers: Math.max(0, params.customers - seen) };
  const schedule = buildSchedule(rng, rest);
  const roles = daily ? null : planCast(rng, rest, run.regulars.length);
  // One critic a day, even if the day is played in two halves.
  if (roles && from?.served.some((c) => c.kind === 'critic')) for (const r of roles) if (r.kind === 'critic') r.kind = 'normal';
  const customers: Customer[] = from ? [...from.served] : [];
  const waiting: Customer[] = [];
  const served: Tier[] = customers.map((c) => c.verdict!.tier);
  const names = new Set([...run.regulars.map((r) => r.name), ...run.recentNames, ...customers.map((c) => c.name)]);
  // Today's cast points into this snapshot, so losing one regular mid-day can't shift another's slot.
  const regularsToday = [...run.regulars];
  const lostRegulars: string[] = from ? [...from.lostRegulars] : [];
  const livesAtStart = from?.livesAtStart ?? run.lives;
  const walletAtStart = from?.walletAtStart ?? run.wallet;
  let shieldsUsed = from?.shieldsUsed ?? 0;
  let perfects = from?.perfects ?? 0;

  S.checksLeft = daily ? 0 : (from?.checksLeft ?? checksPerDay(run.owned));
  S.shieldLeft = daily ? 0 : (from?.shieldLeft ?? shieldsPerDay(run.owned));
  S.aided = from?.aided ?? false;
  setKit(run, S.shieldLeft);
  const report = () =>
    note?.({
      served: customers.filter((c) => c?.verdict), missed: from?.missed ?? 0, held: waiting.filter((c) => !c.verdict).length, perfects,
      livesAtStart, walletAtStart, checksLeft: S.checksLeft, shieldLeft: S.shieldLeft, shieldsUsed, aided: S.aided, lostRegulars,
    });
  S.inPlay = true;
  clearStage();
  renderBins(params.day);
  setBuilding(false);
  renderHud(run);
  renderPips(params.customers, served);
  setSky(0.04 + 0.96 * (seen / params.customers));
  report();
  sound.startMusic('shift', 98 + Math.min(run.day, 8) * 2);

  try {
    let previous: { kind: string; customer: number } | null = null;
    for (const planned of schedule) {
      const event = { ...planned, customer: planned.customer + seen };
      if (event.kind === 'order') {
        const role = roles?.[planned.customer] ?? { kind: 'normal' as Kind };
        let c: Customer;
        if (role.kind === 'regular' && regularsToday[role.regular!]) {
          const r = regularsToday[role.regular!];
          c = { id: event.customer, name: r.name, voice: r.voice, face: r.face, order: r.order, kind: 'regular', regular: r, usualOnly: r.visits >= 2, reminded: false, checks: 0, points: 0, tip: 0 };
        } else {
          const kind: Kind = role.kind === 'regular' ? 'normal' : role.kind;
          const order = generateDistinctOrder(rng, params, waiting.map((w) => w.order));
          const change = kind === 'changer' ? (generateChange(rng, order, params.day) ?? undefined) : undefined;
          c = {
            id: event.customer,
            name: freshName(rng, names),
            voice: 0.7 + rng() * 0.8,
            face: randomFace(rng),
            order,
            kind: kind === 'changer' && !change ? 'normal' : kind,
            change,
            usualOnly: false,
            reminded: false,
            checks: 0,
            points: 0,
            tip: 0,
          };
        }
        customers[event.customer] = c;
        await takeOrder(run, c, params, waiting);
        report();
      } else {
        const c = customers[event.customer];
        const justLeft = previous?.kind === 'order' && previous.customer === event.customer;
        const shieldBefore = S.shieldLeft;
        await serveOrder(run, c, waiting, justLeft, served, (verdict) => {
          shieldsUsed += shieldBefore - S.shieldLeft;
          if (verdict.tier === 'perfect') perfects++;
          if (c.regular) {
            c.regular.visits += 1;
            if (verdict.tier === 'outraged' || verdict.tier === 'meltdown') {
              const at = run.regulars.indexOf(c.regular);
              if (at >= 0) run.regulars.splice(at, 1);
              lostRegulars.push(c.name);
            }
          }
          report();
        });
        renderPips(params.customers, served);
        setSky(0.04 + 0.96 * (served.length / params.customers));
        if (!daily && run.lives <= 0) {
          return { outcome: 'over', params, customers: customers.filter(Boolean), perfects, livesLost: livesAtStart - run.lives, tips: run.wallet - walletAtStart, bonus: 0, newRegular: null, lostRegulars };
        }
      }
      previous = event;
      await sleep(320);
    }

    const livesLost = livesAtStart - run.lives;
    const missed = from?.missed ?? 0;
    // Customers who left while the game was closed don't count as served, and the day isn't spotless.
    const bonus = daily ? 0 : bonusFor(run.day, livesLost, missed, params.customers);
    run.score += bonus;

    // Someone who loved their sandwich becomes a regular.
    let newRegular: Regular | null = null;
    if (!daily && run.regulars.length < MAX_REGULARS) {
      const fans = customers.filter((c) => c.kind !== 'regular' && c.kind !== 'critic' && c.verdict?.tier === 'perfect');
      if (fans.length) {
        const fan = pick(rng, fans);
        newRegular = { name: fan.name, voice: fan.voice, face: fan.face, order: fan.order, visits: 1 };
        run.regulars.push(newRegular);
      }
    }

    run.recentNames = customers.filter(Boolean).map((c) => c.name);
    const st = saved.stats;
    if (daily) {
      st.dailyShifts += 1;
      if (perfects === params.customers) st.dailyFlawless += 1;
    } else {
      st.daysCompleted += 1;
      if (livesLost === 0 && shieldsUsed === 0 && missed === 0) st.spotlessDays += 1;
      if (perfects === params.customers) st.flawlessDays += 1;
      if (!S.aided && run.day >= 5) st.pureDays += 1;
      st.bestDay = Math.max(st.bestDay, run.day + 1);
    }
    renderHud(run);
    sound.fanfare();
    checkTrophies();
    return { outcome: 'next', params, customers: customers.filter(Boolean), perfects, livesLost, tips: run.wallet - walletAtStart, bonus, newRegular, lostRegulars };
  } finally {
    S.inPlay = false;
    S.serveSkip = null;
    S.orderSkip = null;
    S.remindSkip = null;
    setBuilding(false);
  }
}
