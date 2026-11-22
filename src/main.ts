import './style.css';
import { Sound } from './audio';
import { available, CATEGORY_ORDER, ingredient, type Category } from './catalog';
import { compareOrder, reactionLine, type BuiltSandwich, type Tier, type Verdict } from './compare';
import { faceSvg, randomFace, thumbSvg, type Expression, type FaceSpec } from './face';
import { buildSchedule, dayParams, displaySeconds, generateDistinctOrder, isMultiSelect, orderWords, phraseOrder, type DayParams, type Order } from './orders';
import { Notepad } from './notepad';
import { mulberry32, pick } from './rng';
import { sandwichSvg, swatchSvg } from './sandwich';
import { dayBonus, livesAfterDay, MAX_LIVES, scoreServe, START_LIVES } from './scoring';
import { load, save } from './storage';

// ---------- DOM ----------
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;
const el = {
  day: $('day'),
  score: $('score'),
  lives: $('lives'),
  streak: $('streak'),
  streakWrap: $('streak-wrap'),
  mute: $<HTMLButtonElement>('mute'),
  stage: $('stage'),
  customer: $('customer'),
  bubble: $('bubble'),
  bubbleText: $('bubble-text'),
  bubbleSub: $('bubble-sub'),
  timer: $('timer'),
  timerFill: $('timer-fill'),
  gotIt: $<HTMLButtonElement>('got-it'),
  tickets: $('tickets'),
  plate: $('plate'),
  popups: $('popups'),
  station: $('station'),
  bins: $('bins'),
  clear: $<HTMLButtonElement>('clear'),
  serve: $<HTMLButtonElement>('serve'),
  overlay: $('overlay'),
};

// ---------- State ----------
const saved = load();
const sound = new Sound(saved.muted);
const rng = mulberry32((Date.now() ^ (Math.random() * 1e9)) >>> 0);

interface Customer {
  id: number;
  face: FaceSpec;
  order: Order;
}

const state = {
  day: 1,
  score: 0,
  lives: START_LIVES,
  streak: 0,
  run: 0,
  built: emptySandwich(),
  building: false,
};

function emptySandwich(): BuiltSandwich {
  return { bread: null, meats: [], cheeses: [], toppings: [], sauces: [] };
}

// ---------- Timing that pauses with the tab ----------
interface Skip {
  skipped: boolean;
}

function sleep(ms: number, onProgress?: (fraction: number) => void, skip?: Skip): Promise<void> {
  const run = state.run;
  return new Promise((resolve) => {
    let elapsed = 0;
    let last = performance.now();
    const tick = (now: number) => {
      if (run !== state.run) return; // a new game started; drop this chain
      // Clamp so a backgrounded tab (no frames) doesn't jump ahead on return,
      // but loosely enough that low-frame-rate devices still run in real time.
      const dt = Math.min(now - last, 1000);
      last = now;
      if (!document.hidden) elapsed += dt;
      onProgress?.(Math.min(elapsed / ms, 1));
      if (elapsed >= ms || skip?.skipped) resolve();
      else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  });
}

// ---------- HUD ----------
const HEART = `<svg viewBox="0 0 24 22" aria-hidden="true"><path d="M12 21C5 15 1 11 1 6.5 1 3.4 3.4 1 6.4 1 8.6 1 10.6 2.3 12 4.2 13.4 2.3 15.4 1 17.6 1 20.6 1 23 3.4 23 6.5 23 11 19 15 12 21Z"/></svg>`;

function renderHud(): void {
  el.day.textContent = String(state.day);
  el.score.textContent = state.score.toLocaleString();
  el.lives.innerHTML = Array.from({ length: MAX_LIVES }, (_, i) => `<i class="${i < state.lives ? 'full' : 'empty'}">${HEART}</i>`).join('');
  el.lives.setAttribute('aria-label', `${state.lives} of ${MAX_LIVES} lives`);
  const mult = 1 + 0.25 * Math.min(state.streak, 4);
  el.streak.textContent = `x${mult}`;
  el.streakWrap.classList.toggle('hot', state.streak > 0);
}

function renderMute(): void {
  el.mute.innerHTML = sound.muted
    ? `<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9l5 6M21 9l-5 6" stroke-width="2.2" stroke-linecap="round" fill="none"/></svg>`
    : `<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 8.5c1.6 1.8 1.6 5.2 0 7M18.6 6c3 3.2 3 8.8 0 12" stroke-width="2" stroke-linecap="round" fill="none"/></svg>`;
  el.mute.setAttribute('aria-pressed', String(sound.muted));
  el.mute.setAttribute('aria-label', sound.muted ? 'Unmute sound' : 'Mute sound');
  el.mute.title = sound.muted ? 'Sound off (M)' : 'Sound on (M)';
}

function toggleMute(): void {
  sound.unlock();
  sound.setMuted(!sound.muted);
  saved.muted = sound.muted;
  save(saved);
  renderMute();
}

// ---------- Ingredient station ----------
const LABELS: Record<Category, string> = { bread: 'Bread', meat: 'Meat', cheese: 'Cheese', topping: 'Toppings', sauce: 'Sauce' };

function renderBins(day: number): void {
  el.bins.innerHTML = CATEGORY_ORDER.map((cat) => {
    const items = available(cat, day);
    if (!items.length) return '';
    return `<div class="bin-row" data-cat="${cat}"><span class="bin-label">${LABELS[cat]}</span><div class="chips">${items
      .map((i) => `<button type="button" class="chip" data-id="${i.id}" aria-pressed="false">${swatchSvg(i.id)}<span>${i.name}</span></button>`)
      .join('')}</div></div>`;
  }).join('');
  syncChips();
}

function syncChips(): void {
  const b = state.built;
  el.bins.querySelectorAll<HTMLButtonElement>('.chip').forEach((chip) => {
    const id = chip.dataset.id!;
    const on = b.bread === id || b.meats.includes(id) || b.cheeses.includes(id) || b.sauces.includes(id) || b.toppings.includes(id);
    chip.setAttribute('aria-pressed', String(on));
  });
  el.plate.innerHTML = sandwichSvg(b);
}

const LIST_KEY = { meat: 'meats', cheese: 'cheeses', topping: 'toppings', sauce: 'sauces' } as const;

function toggleIngredient(id: string): void {
  if (!state.building) return;
  const ing = ingredient(id);
  const b = state.built;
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
      b[key] = isMultiSelect(ing.category, state.day) ? [...list, id] : [id];
    }
  }
  sound.pop(added ? 1 : 0.7);
  syncChips();
  el.plate.classList.remove('plop');
  void el.plate.offsetWidth;
  el.plate.classList.add('plop');
}

el.bins.addEventListener('click', (e) => {
  const chip = (e.target as HTMLElement).closest<HTMLButtonElement>('.chip');
  if (chip) toggleIngredient(chip.dataset.id!);
});

el.clear.addEventListener('click', () => {
  if (!state.building) return;
  state.built = emptySandwich();
  sound.whoosh();
  syncChips();
});

let serveResolver: (() => void) | null = null;
el.serve.addEventListener('click', () => serveResolver?.());

let gotIt: Skip | null = null;
el.gotIt.addEventListener('click', () => {
  if (gotIt) gotIt.skipped = true;
});

el.mute.addEventListener('click', toggleMute);

const pad = new Notepad($<HTMLCanvasElement>('pad'));

// Wide screens: the notepad lives under the ingredients. Phones and tablets: it is a
// sheet over the counter, opened with the Notes button, so nothing needs scrolling.
const notepad = $('notepad');
const notesToggle = $<HTMLButtonElement>('notes-toggle');
const wide = window.matchMedia('(min-width: 900px) and (min-height: 560px)');
function placeNotepad(): void {
  if (wide.matches) {
    el.station.appendChild(notepad);
    notepad.classList.remove('sheet');
  } else {
    el.stage.appendChild(notepad);
    notepad.classList.add('sheet');
  }
}
function setNotesOpen(open: boolean): void {
  el.stage.classList.toggle('notes-open', open);
  notesToggle.setAttribute('aria-expanded', String(open));
}
wide.addEventListener('change', placeNotepad);
placeNotepad();
notesToggle.addEventListener('click', () => setNotesOpen(!el.stage.classList.contains('notes-open')));
$('pad-close').addEventListener('click', () => setNotesOpen(false));
$('pad-clear').addEventListener('click', () => {
  if (!pad.isEmpty) sound.whoosh();
  pad.clear();
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'm' || e.key === 'M') {
    toggleMute();
    return;
  }
  if (e.key === 'Enter') {
    const primary = el.overlay.querySelector<HTMLButtonElement>('.btn.primary');
    if (el.overlay.classList.contains('show') && primary) {
      e.preventDefault();
      primary.click();
    } else if (gotIt) {
      e.preventDefault();
      gotIt.skipped = true;
    } else if (state.building) {
      e.preventDefault();
      serveResolver?.();
    }
  } else if ((e.key === 'Backspace' || e.key === 'Delete') && state.building) {
    e.preventDefault();
    el.clear.click();
  }
});

// ---------- Stage ----------
function showFace(face: FaceSpec, expr: Expression): void {
  el.customer.innerHTML = faceSvg(face, expr);
}

function setPos(pos: 'offright' | 'center' | 'offleft'): void {
  el.customer.dataset.pos = pos;
}

async function walkIn(face: FaceSpec): Promise<void> {
  el.customer.classList.remove('react-perfect', 'react-meh', 'react-upset', 'react-outraged', 'react-meltdown');
  el.customer.style.transition = 'none';
  setPos('offright');
  showFace(face, 'neutral');
  void el.customer.offsetWidth;
  el.customer.style.transition = '';
  el.customer.classList.add('walking');
  setPos('center');
  await sleep(650);
  el.customer.classList.remove('walking');
}

async function walkOut(fast = false): Promise<void> {
  el.customer.classList.add('walking');
  if (fast) el.customer.classList.add('storming');
  setPos('offleft');
  sound.whoosh();
  await sleep(fast ? 420 : 600);
  el.customer.classList.remove('walking', 'storming');
}

function say(text: string, sub = '', opts: { timer?: boolean; gotIt?: boolean; tone?: string } = {}): void {
  el.bubble.hidden = false;
  el.bubbleText.textContent = text;
  el.bubbleSub.textContent = sub;
  el.bubbleSub.hidden = !sub;
  el.timer.hidden = !opts.timer;
  el.gotIt.hidden = !opts.gotIt;
  el.bubble.dataset.tone = opts.tone ?? '';
  el.bubble.classList.remove('pop');
  void el.bubble.offsetWidth;
  el.bubble.classList.add('pop');
}

function hush(): void {
  el.bubble.hidden = true;
}

function popup(text: string, kind: string): void {
  const p = document.createElement('div');
  p.className = `popup ${kind}`;
  p.textContent = text;
  el.popups.appendChild(p);
  setTimeout(() => p.remove(), 1600);
}

function renderTickets(waiting: Customer[], calling?: number): void {
  el.tickets.innerHTML = waiting
    .map((c, i) => `<div class="ticket${c.id === calling ? ' calling' : ''}" title="Waiting for a sandwich">${thumbSvg(c.face)}<b>#${i + 1}</b></div>`)
    .join('');
}

// ---------- Game flow ----------
function setBuilding(on: boolean): void {
  state.building = on;
  el.station.classList.toggle('locked', !on);
  el.serve.disabled = !on;
  el.clear.disabled = !on;
  el.bins.querySelectorAll<HTMLButtonElement>('.chip').forEach((c) => (c.disabled = !on));
}

async function takeOrder(c: Customer, params: DayParams, waiting: Customer[]): Promise<void> {
  await walkIn(c.face);
  sound.bell();
  const seconds = displaySeconds(c.order, params);
  gotIt = { skipped: false };
  el.timerFill.style.transform = 'scaleX(1)';
  say(phraseOrder(c.order, params.day), '', { timer: true, gotIt: true });
  await sleep(seconds * 1000, (f) => (el.timerFill.style.transform = `scaleX(${1 - f})`), gotIt);
  gotIt = null;
  say(pick(rng, ['Be right back!', 'Back in a sec!', 'I’ll grab a seat.', 'Gonna wash my hands.', 'Brb, parking meter.']));
  await sleep(700);
  hush();
  await walkOut();
  waiting.push(c);
  renderTickets(waiting);
}

async function serveOrder(c: Customer, waiting: Customer[], justLeft: boolean): Promise<Verdict> {
  if (justLeft) await sleep(1500); // give them a moment away from the counter
  renderTickets(waiting, c.id);
  await walkIn(c.face);
  sound.bell();
  say(pick(rng, ['I’m back! My usual?', 'So… my sandwich?', 'Hi again! Ready?', 'Order up?', 'Remember me?']));
  state.built = emptySandwich();
  syncChips();
  setBuilding(true);
  if (import.meta.env.DEV) (window as unknown as { __orderUp: unknown }).__orderUp = { order: c.order };
  const started = performance.now();
  await new Promise<void>((resolve) => (serveResolver = resolve));
  serveResolver = null;
  const seconds = (performance.now() - started) / 1000;
  setBuilding(false);

  const verdict = compareOrder(c.order, state.built);
  const result = scoreServe(verdict, seconds, state.streak);
  state.streak = result.streak;
  state.score += result.points;
  if (result.lifeLost) state.lives -= 1;

  await react(c, verdict);
  if (result.points) popup(`+${result.points}`, verdict.tier === 'perfect' ? 'good' : 'ok');
  if (result.lifeLost) {
    popup('−♥', 'bad');
    sound.thud();
  }
  renderHud();
  const index = waiting.indexOf(c);
  if (index >= 0) waiting.splice(index, 1);
  renderTickets(waiting);

  const hold: Record<Tier, number> = { perfect: 1500, meh: 1900, upset: 2300, outraged: 2900, meltdown: 3400 };
  await sleep(hold[verdict.tier]);
  hush();
  el.plate.classList.add('taken');
  await walkOut(verdict.tier === 'outraged' || verdict.tier === 'meltdown');
  el.plate.classList.remove('taken');
  state.built = emptySandwich();
  syncChips();
  return verdict;
}

async function react(c: Customer, verdict: Verdict): Promise<void> {
  const tier = verdict.tier;
  // A beat of silence while they look at it.
  hush();
  showFace(c.face, 'away');
  await sleep(350);
  showFace(c.face, tier);
  el.customer.classList.add(`react-${tier}`);
  el.stage.classList.remove('quake');
  if (tier === 'meltdown' || tier === 'outraged') {
    void el.stage.offsetWidth;
    el.stage.classList.add('quake');
  }
  const wanted = tier === 'perfect' ? '' : `Wanted: ${orderWords(c.order).join(', ')}`;
  say(reactionLine(verdict, rng), wanted, { tone: tier });
  if (tier === 'perfect') sound.success();
  else if (tier === 'meh') sound.meh();
  else sound.fail(tier === 'upset' ? 1 : tier === 'outraged' ? 2 : 3);
}

async function playDay(): Promise<'next' | 'over'> {
  const params = dayParams(state.day);
  const schedule = buildSchedule(rng, params);
  const customers: Customer[] = [];
  const waiting: Customer[] = [];
  let livesLostToday = 0;
  let perfects = 0;
  renderBins(state.day);
  setBuilding(false);
  renderTickets(waiting);
  let previous: { kind: string; customer: number } | null = null;
  for (const event of schedule) {
    if (event.kind === 'order') {
      const order = generateDistinctOrder(rng, params, waiting.map((w) => w.order));
      const c: Customer = { id: event.customer, face: randomFace(rng), order };
      customers[event.customer] = c;
      await takeOrder(c, params, waiting);
    } else {
      const c = customers[event.customer];
      const justLeft = previous?.kind === 'order' && previous.customer === event.customer;
      const livesBefore = state.lives;
      const verdict = await serveOrder(c, waiting, justLeft);
      if (verdict.tier === 'perfect') perfects++;
      livesLostToday += livesBefore - state.lives;
      if (state.lives <= 0) return 'over';
    }
    previous = event;
    await sleep(350);
  }
  const bonus = dayBonus(state.day, livesLostToday);
  state.score += bonus;
  renderHud();
  sound.fanfare();
  await showDaySummary(params, perfects, bonus, livesLostToday);
  state.lives = livesAfterDay(state.lives);
  state.day += 1;
  renderHud();
  return 'next';
}

// ---------- Overlays ----------
function overlay(html: string): Promise<string> {
  el.overlay.innerHTML = `<div class="card">${html}</div>`;
  el.overlay.classList.add('show');
  return new Promise((resolve) => {
    el.overlay.querySelectorAll<HTMLButtonElement>('[data-action]').forEach((b) =>
      b.addEventListener('click', () => {
        sound.unlock();
        resolve(b.dataset.action!);
      }),
    );
  });
}

function closeOverlay(): void {
  el.overlay.classList.remove('show');
  stopTitleFace();
}

function whatsNew(day: number): string[] {
  const p = dayParams(day);
  const prev = day > 1 ? dayParams(day - 1) : null;
  const lines: string[] = [];
  if (day === 1) {
    lines.push('One customer at a time. Read the order, then build it when they come back.');
  }
  const fresh = available('bread', 99).concat(available('meat', 99), available('cheese', 99), available('topping', 99), available('sauce', 99)).filter((i) => i.day === day);
  if (fresh.length && day > 1) lines.push(`New on the counter: <b>${fresh.map((i) => i.name).join(', ')}</b>.`);
  if (prev && p.maxHeld > prev.maxHeld) lines.push(`Up to <b>${p.maxHeld} orders</b> waiting at once.`);
  if (p.shuffledReturns && prev && !prev.shuffledReturns) lines.push('Customers now come back <b>in any order</b>.');
  if (prev && p.noCheeseChance > 0 && prev.noCheeseChance === 0) lines.push('Listen for <b>“no cheese”</b>.');
  if (prev && p.doubleChance > 0 && prev.doubleChance === 0) lines.push('Some people order <b>doubles</b> (“turkey and ham”). Meat, cheese and sauce buttons now stack: tap to add, tap again to remove.');
  if (prev && p.maxToppings > prev.maxToppings) lines.push(`Orders can have up to <b>${p.maxToppings} toppings</b>.`);
  if (lines.length === 0 || (day > 1 && lines.length < 2)) lines.push('Orders flash by a little faster.');
  return lines;
}

async function showDayIntro(): Promise<void> {
  const p = dayParams(state.day);
  await overlay(`
    <p class="eyebrow">Day ${state.day}</p>
    <h2>${state.day === 1 ? 'Opening shift' : pick(rng, ['Lunch rush', 'Here they come', 'Busy, busy', 'Full house', 'Another one'])}</h2>
    <ul class="news">${whatsNew(state.day).map((l) => `<li>${l}</li>`).join('')}</ul>
    <p class="meta">${p.customers} customers today</p>
    <button class="btn primary big" data-action="go" type="button">Open the counter</button>`);
  closeOverlay();
}

async function showDaySummary(p: DayParams, perfects: number, bonus: number, livesLost: number): Promise<void> {
  await overlay(`
    <p class="eyebrow">Day ${p.day} done</p>
    <h2>${livesLost === 0 ? (perfects === p.customers ? 'Flawless shift!' : 'Nobody stormed out!') : 'Survived it.'}</h2>
    <div class="summary">
      <div><b>${perfects}/${p.customers}</b><small>perfect</small></div>
      <div><b>+${bonus}</b><small>${livesLost === 0 ? 'spotless bonus' : 'day bonus'}</small></div>
      <div><b>${state.score.toLocaleString()}</b><small>score</small></div>
    </div>
    ${state.lives < MAX_LIVES ? '<p class="meta">A good night’s sleep: +1 life.</p>' : ''}
    <button class="btn primary big" data-action="go" type="button">Next day</button>`);
  closeOverlay();
}

async function showGameOver(): Promise<void> {
  const best = state.score > saved.highScore;
  if (best) saved.highScore = state.score;
  saved.bestDay = Math.max(saved.bestDay, state.day);
  save(saved);
  sound.stopMusic();
  const pending = overlay(`
    <div class="title-face" id="title-face"></div>
    <p class="eyebrow">Shift over</p>
    <h2>You’re fired! (Kidding. Mostly.)</h2>
    <div class="summary">
      <div><b>${state.score.toLocaleString()}</b><small>${best ? 'new high score!' : 'score'}</small></div>
      <div><b>${state.day}</b><small>day reached</small></div>
      <div><b>${saved.highScore.toLocaleString()}</b><small>best</small></div>
    </div>
    <button class="btn primary big" data-action="again" type="button">Play again</button>`);
  startTitleFace(['meltdown', 'outraged']);
  const action = await pending;
  if (action === 'again') void newGame();
}

let titleTimer: number | null = null;
function startTitleFace(cycle: Expression[]): void {
  stopTitleFace();
  const holder = document.getElementById('title-face');
  if (!holder) return;
  let face = randomFace(rng);
  let i = 0;
  const draw = () => {
    if (i % cycle.length === 0) face = randomFace(rng);
    holder.innerHTML = faceSvg(face, cycle[i % cycle.length]);
    holder.className = `title-face react-${cycle[i % cycle.length]}`;
    i++;
  };
  draw();
  titleTimer = window.setInterval(draw, 1100);
}

function stopTitleFace(): void {
  if (titleTimer !== null) window.clearInterval(titleTimer);
  titleTimer = null;
}

async function showTitle(): Promise<void> {
  for (;;) {
    const p = overlay(`
      <div class="title-face" id="title-face"></div>
      <h1 class="logo">Order<span>Up!</span></h1>
      <p class="tagline">They tell you once. They walk away. They come back hungry.</p>
      ${saved.highScore ? `<p class="meta">Best: <b>${saved.highScore.toLocaleString()}</b> · day ${saved.bestDay}</p>` : ''}
      <div class="row">
        <button class="btn ghost" data-action="how" type="button">How to play</button>
        <button class="btn primary big" data-action="play" type="button">Start shift</button>
      </div>`);
    startTitleFace(['neutral', 'perfect', 'neutral', 'meltdown']);
    const action = await p;
    if (action === 'play') break;
    const back = overlay(`
      <h2>How to play</h2>
      <ol class="how">
        <li>A customer walks up and calls out an order: bread, meat, cheese, toppings and maybe a sauce.</li>
        <li>Memorise it. The order disappears and they step away.</li>
        <li>When they come back, tap the ingredients to build it from memory, then <b>Serve</b>.</li>
        <li>Later days stack customers up, so you’re holding several orders and serving whoever returns.</li>
      </ol>
      <p class="meta">Perfect = 100 + speed bonus, multiplied by your streak (up to x2). A small slip costs points. Get the meat or bread wrong and they lose it: that costs a life. Three lives; you earn one back each day.</p>
      <p class="meta">Keys: <kbd>Enter</kbd> serve / got it · <kbd>Backspace</kbd> clear · <kbd>M</kbd> mute</p>
      <button class="btn primary" data-action="back" type="button">Got it</button>`);
    startTitleFace(['upset', 'outraged', 'meltdown', 'perfect']);
    await back;
  }
  closeOverlay();
}

async function newGame(): Promise<void> {
  state.run++;
  // Dev-only shortcut for testing later days: ?day=5
  state.day = import.meta.env.DEV ? Math.max(1, Number(new URLSearchParams(location.search).get('day')) || 1) : 1;
  state.score = 0;
  state.lives = START_LIVES;
  state.streak = 0;
  renderHud();
  closeOverlay();
  sound.unlock();
  sound.startMusic();
  for (;;) {
    await showDayIntro();
    const outcome = await playDay();
    if (outcome === 'over') {
      await sleep(400);
      setPos('offright');
      await showGameOver();
      return;
    }
  }
}

// ---------- Boot ----------
renderHud();
renderMute();
renderBins(1);
setBuilding(false);
void showTitle().then(newGame);
