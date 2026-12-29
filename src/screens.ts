/** Every full-screen card: title, how to play, trophies, settings, day intro, receipt, shop, results, pause. */
import { loadCareer, type DayProgress } from './career';
import { available } from './catalog';
import { criticDay } from './cast';
import type { Tier } from './compare';
import { dateKey, marks, shareText, shiftNumber } from './daily';
import { faceSvg, randomFace, thumbSvg, type Expression } from './face';
import type { Customer, DayResult, Run } from './game';
import { icon } from './icons';
import { dayParams } from './orders';
import { bankRate, bankValue, buy, canBuy, maxLives, nextBlurb, nextPrice, PERKS, type PerkId } from './perks';
import { keepBest, TROPHIES } from './progress';
import { averageStars } from './reviews';
import { mulberry32 } from './rng';
import { sandwichSvg } from './sandwich';
import { wipe } from './storage';
import { esc, hideCard, money, persist, saved, showCard, sound, stars } from './ui';

const VERSION = '2.1';
const fmt = (n: number) => n.toLocaleString('en-US');
const artRng = mulberry32((Date.now() ^ 0x5eed) >>> 0);

// ---------- Animated faces on cards ----------
let faceTimer: number | null = null;

function stopFaces(): void {
  if (faceTimer !== null) window.clearInterval(faceTimer);
  faceTimer = null;
}

/** Fill every `.lineup-face` in the card with a customer cycling through expressions. */
function animateFaces(root: HTMLElement, cycles: Expression[][]): void {
  stopFaces();
  const holders = [...root.querySelectorAll<HTMLElement>('.lineup-face')];
  if (!holders.length) return;
  const faces = holders.map(() => randomFace(artRng));
  let step = 0;
  const draw = () => {
    holders.forEach((h, i) => {
      const cycle = cycles[i % cycles.length];
      const expr = cycle[step % cycle.length];
      h.innerHTML = faceSvg(faces[i], expr);
      h.className = `lineup-face react-${expr}`;
    });
    step++;
  };
  draw();
  faceTimer = window.setInterval(draw, 1500);
}

function close(layer: 'overlay' | 'modal' = 'overlay'): void {
  hideCard(layer);
  if (layer === 'overlay') stopFaces();
}

// ---------- Title ----------
export type TitleChoice = 'resume' | 'career' | 'daily';

export async function titleScreen(): Promise<TitleChoice> {
  for (;;) {
    const today = dateKey();
    const played = saved.daily?.date === today ? saved.daily : null;
    const have = Object.keys(saved.trophies).length;
    const best = saved.stats.highScore;
    const going = loadCareer();
    sound.startMusic('menu', 84);
    const action = await showCard(
      `
      <div class="title-art" aria-hidden="true">
        <div class="lineup"><div class="lineup-face"></div><div class="lineup-face mid"></div><div class="lineup-face"></div></div>
        <div class="title-counter"><div class="title-sandwich">${sandwichSvg({ bread: 'sourdough', meats: ['turkey', 'ham'], cheeses: ['swiss'], toppings: ['lettuce', 'tomato', 'onion'], sauces: ['mustard'] }, { pick: true })}</div></div>
      </div>
      <h1 class="logo">Order<span>Up!</span></h1>
      <p class="tagline">They tell you once. They walk away. They come back hungry.</p>
      <div class="menu">
        ${going
          ? `<button class="btn primary big carry" data-action="resume" type="button"><span>Carry on · day ${going.run.day}</span><small>${fmt(going.run.score)} points · <i class="hearts">${'♥'.repeat(going.run.lives)}</i>${going.progress?.served.length ? ` · ${going.progress.served.length} of ${dayParams(going.run.day).customers} served` : ''}</small></button>
        <button class="btn ghost small" data-action="career" type="button">Start a new career</button>`
          : '<button class="btn primary big" data-action="career" type="button">Start shift</button>'}
        <button class="btn daily" data-action="daily" type="button">
          <span>${icon('clock')} Daily Shift #${shiftNumber(today)}</span>
          <small>${played ? `Today: ${fmt(played.score)} pts ${marksHtml(played.tiers as Tier[])}` : 'Same 8 customers for everyone. Not played yet.'}</small>
        </button>
        <div class="menu-row">
          <button class="btn ghost small" data-action="how" type="button">${icon('book')} How to play</button>
          <button class="btn ghost small" data-action="trophies" type="button">${icon('trophy')} Trophies <b>${have}/${TROPHIES.length}</b></button>
          <button class="btn ghost small" data-action="settings" type="button">${icon('gear')} Settings</button>
        </div>
      </div>
      ${best ? `<p class="meta">Best shift: <b>${fmt(best)}</b> points · reached day ${saved.stats.bestDay}</p>` : ''}
      <p class="version">v${VERSION}</p>`,
      {
        cls: 'title',
        onRender: (root) => animateFaces(root, [['neutral', 'perfect', 'neutral', 'meh'], ['neutral', 'neutral', 'outraged', 'meltdown'], ['perfect', 'neutral', 'upset', 'neutral']]),
      },
    );
    sound.startMusic('menu', 84);
    if (action === 'career' && going && going.run.day > 1) {
      const sure = await showCard(`<h2>Start a new career?</h2><p class="meta">Your day ${going.run.day} career ends. Its ${fmt(going.run.score)} points stay on your record.</p>
        <div class="row"><button class="btn ghost" data-action="yes" type="button">Start new</button><button class="btn primary big" data-action="no" type="button">Keep it</button></div>`);
      if (sure !== 'yes') continue;
    }
    if (action === 'resume' || action === 'career' || action === 'daily') {
      close();
      return action;
    }
    if (action === 'how') await howToPlay('overlay');
    if (action === 'trophies') await trophyRoom();
    if (action === 'settings') await settings('overlay');
  }
}

// ---------- How to play ----------
export async function howToPlay(layer: 'overlay' | 'modal'): Promise<void> {
  const step = (n: number, title: string, body: string) => `<li><b class="num">${n}</b><div><b>${title}</b><span>${body}</span></div></li>`;
  await showCard(
    `
    <h2>How to play</h2>
    <ol class="steps">
      ${step(1, 'Listen', 'A customer calls out an order: bread, meat, cheese, toppings, maybe a sauce. Each word is colour-coded to its row on your counter.')}
      ${step(2, 'Hold it', 'The order vanishes and they step away. Later, several customers are waiting at once, and you serve whoever comes back.')}
      ${step(3, 'Build it', 'When they return, tap the ingredients from memory and press Serve. Tap again to take something off.')}
      ${step(4, 'Brace', 'Small slips cost points. Get the meat wrong, or several things at once, and they lose it. That costs a life.')}
    </ol>
    <div class="legend">
      <div>${icon('heart')}<span><b>Regulars</b> come back with the same order and tip double. Eventually they just say “the usual”.</span></div>
      <div>${icon('quill')}<span><b>Food critics</b> are worth double points and triple tips. Don\u2019t blow it.</span></div>
      <div>${icon('check')}<span><b>Double-check</b> once a day for free: the customer confirms one row of their order. No penalty.</span></div>
      <div>${icon('coin')}<span><b>Tips</b> buy helpers in the shop after each day, or go in the register as points. The rate rises every day.</span></div>
      <div>${icon('flame')}<span><b>Streaks</b> multiply your points, up to x2 (more with the bell). Serve fast for a speed bonus.</span></div>
    </div>
    <p class="meta">Keys: <kbd>Enter</kbd> serve / got it · <kbd>Backspace</kbd> clear · <kbd>Esc</kbd> pause · <kbd>M</kbd> mute · <kbd>E</kbd> eraser · <kbd>Ctrl</kbd>+<kbd>Z</kbd> undo. The notepad has a section per order; its × wipes just that one.</p>
    <button class="btn primary" data-action="back" type="button">Got it</button>`,
    { layer, cls: 'wide' },
  );
  if (layer === 'modal') close('modal');
}

// ---------- Trophies ----------
async function trophyRoom(): Promise<void> {
  const s = saved.stats;
  const tiles = TROPHIES.map((t) => {
    const got = saved.trophies[t.id] !== undefined;
    const [have, need] = t.progress ? t.progress(s) : [got ? 1 : 0, 1];
    const pct = Math.round((have / need) * 100);
    return `<div class="trophy ${got ? 'got' : 'locked'}">${icon(t.icon)}<div><b>${esc(t.name)}</b><span>${esc(t.desc)}</span>${
      !got && need > 1 ? `<div class="bar"><i style="width:${pct}%"></i></div><small>${have} / ${need}</small>` : ''
    }</div></div>`;
  }).join('');
  const stat = (label: string, value: string | number) => `<div><b>${value}</b><small>${label}</small></div>`;
  await showCard(
    `
    <h2>Trophies <small>${Object.keys(saved.trophies).length} of ${TROPHIES.length}</small></h2>
    <div class="trophies">${tiles}</div>
    <h3>Your counter so far</h3>
    <div class="summary stats-grid">
      ${stat('sandwiches served', fmt(s.served))}
      ${stat('perfect', fmt(s.perfects))}
      ${stat('best streak', s.bestStreak)}
      ${stat('days worked', s.daysCompleted)}
      ${stat('tips earned', money(s.tipsEarned))}
      ${stat('meltdowns caused', s.meltdowns)}
    </div>
    <button class="btn primary" data-action="back" type="button">Back</button>`,
    { cls: 'wide' },
  );
}

// ---------- Settings ----------
export async function settings(layer: 'overlay' | 'modal'): Promise<void> {
  let armed = false;
  for (;;) {
    const st = saved.settings;
    const action = await showCard(
      `
      <h2>Settings</h2>
      <div class="settings">
        <label><span>Music</span><input id="set-music" type="range" min="0" max="100" value="${Math.round(st.music * 100)}" /></label>
        <label><span>Sound effects</span><input id="set-sfx" type="range" min="0" max="100" value="${Math.round(st.sfx * 100)}" /></label>
        <label class="check"><input id="set-calm" type="checkbox" ${st.calm ? 'checked' : ''} /><span>Calmer reactions <small>no screen shake, confetti or flashing</small></span></label>
      </div>
      <div class="row">
        <button class="btn ghost small danger" data-action="reset" type="button">${armed ? 'Really erase everything?' : 'Erase saved progress'}</button>
        <button class="btn primary" data-action="back" type="button">Done</button>
      </div>`,
      {
        layer,
        onRender: (root) => {
          const music = root.querySelector<HTMLInputElement>('#set-music')!;
          const sfx = root.querySelector<HTMLInputElement>('#set-sfx')!;
          const calm = root.querySelector<HTMLInputElement>('#set-calm')!;
          const apply = () => {
            st.music = Number(music.value) / 100;
            st.sfx = Number(sfx.value) / 100;
            st.calm = calm.checked;
            document.documentElement.classList.toggle('calm', st.calm);
            sound.setLevels(st.music, st.sfx);
            persist();
          };
          music.addEventListener('input', apply);
          sfx.addEventListener('input', apply);
          sfx.addEventListener('change', () => sound.pop());
          calm.addEventListener('change', apply);
        },
      },
    );
    if (action === 'reset') {
      if (!armed) {
        armed = true;
        continue;
      }
      wipe();
      location.reload();
      return;
    }
    break;
  }
  if (layer === 'modal') close('modal');
}

// ---------- Pause ----------
export type PauseChoice = 'resume' | 'quit';

export async function pauseMenu(career: boolean): Promise<PauseChoice> {
  for (;;) {
    const action = await showCard(
      `
      <p class="eyebrow">Paused</p>
      <h2>Counter’s closed for a sec</h2>
      <div class="menu">
        <button class="btn primary big" data-action="resume" type="button">Back to work</button>
        <div class="menu-row">
          <button class="btn ghost small" data-action="how" type="button">${icon('book')} How to play</button>
          <button class="btn ghost small" data-action="settings" type="button">${icon('gear')} Settings</button>
          <button class="btn ghost small danger" data-action="quit" type="button">${career ? 'Save and quit' : 'Quit shift'}</button>
        </div>
        <p class="meta">${career ? 'Your career is saved as you go. Anyone still waiting for a sandwich will have left when you come back.' : 'A Daily Shift starts again from the first customer.'}</p>
      </div>`,
      { layer: 'modal' },
    );
    if (action === 'how') await howToPlay('modal');
    else if (action === 'settings') await settings('modal');
    else {
      close('modal');
      return action === 'quit' ? 'quit' : 'resume';
    }
  }
}

// ---------- Day intro ----------
export function whatsNew(day: number): string[] {
  const p = dayParams(day);
  const prev = day > 1 ? dayParams(day - 1) : null;
  const lines: string[] = [];
  if (day === 1) lines.push('One customer at a time. Read the order, then build it when they come back.');
  const fresh = (['bread', 'meat', 'cheese', 'topping', 'sauce'] as const).flatMap((c) => available(c, 99)).filter((i) => i.day === day);
  if (fresh.length && day > 1) lines.push(`New on the counter: <b>${fresh.map((i) => i.name).join(', ')}</b>.`);
  if (prev && p.maxHeld > prev.maxHeld) lines.push(`Up to <b>${p.maxHeld} customers</b> waiting at once.`);
  if (prev && p.shuffledReturns && !prev.shuffledReturns) lines.push('Customers now come back <b>in any order</b>.');
  if (prev && p.noCheeseChance > 0 && prev.noCheeseChance === 0) lines.push('Listen for <b>“no cheese”</b>.');
  if (prev && p.doubleChance > 0 && prev.doubleChance === 0) lines.push('Some people order <b>doubles</b> (“turkey and ham”). Meat, cheese and sauce now stack: tap to add, tap again to remove.');
  if (prev && p.maxToppings > prev.maxToppings) lines.push(`Orders can have up to <b>${p.maxToppings} toppings</b>.`);
  if (prev && p.changerChance > 0 && prev.changerChance === 0) lines.push('Some customers <b>change their mind</b> mid-order. Serve what they end up asking for.');
  if (prev && p.rusherChance > 0 && prev.rusherChance === 0) lines.push('Some customers are <b>in a hurry</b>: a bar shows how long they’ll wait while you build.');
  if (day > 1 && lines.length === 0) lines.push('Nothing new today. Orders just flash by a little faster.');
  return lines;
}

/** `from` is set when a day cut short is being carried on. */
export async function dayIntro(run: Run, from: DayProgress | null = null): Promise<void> {
  const p = dayParams(run.day);
  const notes: string[] = [];
  const served = from?.served.length ?? 0, missed = from?.missed ?? 0, left = Math.max(0, p.customers - served - missed);
  const back = served + missed > 0;
  if (missed) notes.push(`${icon('clock')}<span>${missed === 1 ? 'One customer' : `${missed} customers`} left while you were away. No life lost.</span>`);
  if (criticDay(run.day) && !from?.served.some((c) => c.kind === 'critic')) notes.push(`${icon('quill')}<span>A <b>food critic</b> is coming in today. Their sandwich counts double.</span>`);
  if (run.regulars.length) notes.push(`${icon('heart')}<span>Regulars who might drop by: <b>${run.regulars.map((r) => esc(r.name)).join(', ')}</b>.</span>`);
  const owned = PERKS.filter((k) => run.owned[k.id] > 0 && !k.consumable);
  const titles = ['Lunch rush', 'Here they come', 'Busy, busy', 'Full house', 'Doors open', 'Line’s out the door'];
  await showCard(
    `
    <p class="eyebrow">Day ${run.day}</p>
    <h2>${back ? 'Back to it' : run.day === 1 ? 'Opening shift' : titles[run.day % titles.length]}</h2>
    <ul class="news">${(back ? [] : whatsNew(run.day)).map((l) => `<li>${l}</li>`).join('')}</ul>
    ${notes.length ? `<div class="legend">${notes.map((n) => `<div>${n}</div>`).join('')}</div>` : ''}
    ${owned.length ? `<div class="owned">${owned.map((k) => `<span title="${esc(k.name)}">${icon(k.id)}${run.owned[k.id] > 1 ? `<b>${run.owned[k.id]}</b>` : ''}</span>`).join('')}</div>` : ''}
    <p class="meta">${back ? `${served} served · ${left} still to come` : `${p.customers} customers today`}</p>
    <button class="btn primary big" data-action="go" type="button">Open the counter</button>`,
    { cls: 'chalk' },
  );
  close();
}

// ---------- End of day ----------
const TIER_LABEL: Record<Tier, string> = { perfect: 'Perfect', meh: 'One slip', upset: 'Upset', outraged: 'Outraged', meltdown: 'Meltdown' };

function marksHtml(tiers: Tier[]): string {
  return `<span class="marks" aria-label="${esc(marks(tiers))}">${tiers.map((t) => `<i class="${t}"></i>`).join('')}</span>`;
}

function receiptRows(customers: Customer[], money$: boolean): string {
  return customers
    .filter((c) => c.verdict)
    .map((c) => {
      const tier = c.verdict!.tier;
      const role = c.kind === 'critic' ? icon('quill') : c.kind === 'regular' ? icon('heart') : c.kind === 'rusher' ? icon('stopwatch') : '';
      return `<li class="${tier}"><span class="who">${thumbSvg(c.face, tier, { role: c.kind === 'critic' ? 'critic' : c.kind === 'regular' ? 'regular' : null })}</span><span class="name">${esc(c.name)}${role}</span><span class="stamp">${TIER_LABEL[tier]}</span><span class="pts">+${c.points}</span>${
        money$ ? `<span class="tip">${c.tip ? money(c.tip) : '–'}</span>` : ''
      }</li>`;
    })
    .join('');
}

function reviewHtml(run: Run, count: number, from: number): string {
  const today = run.reviews.slice(from);
  if (!today.length) return '';
  // The most extreme opinions make the best reading.
  const sorted = [...today].sort((a, b) => a.stars - b.stars);
  const picks = count === 1 || sorted.length === 1 ? [sorted[0]] : [sorted[0], sorted[sorted.length - 1]];
  return `<div class="reviews">${picks
    .map((r) => `<blockquote>${stars(r.stars)}<p>“${esc(r.text)}”</p><cite>— ${esc(r.who)}</cite></blockquote>`)
    .join('')}</div>`;
}

export async function daySummary(run: Run, r: DayResult): Promise<void> {
  const n = r.params.customers;
  const allServed = r.customers.length === n;
  const headline = r.perfects === n ? 'Flawless shift!' : r.livesLost === 0 && allServed ? 'Nobody stormed out!' : 'Survived it.';
  const notes: string[] = [];
  if (r.newRegular) notes.push(`${icon('heart')}<span><b>${esc(r.newRegular.name)}</b> loved it. They’re a regular now, and they’ll want the same thing.</span>`);
  for (const name of r.lostRegulars) notes.push(`${icon('anger')}<span><b>${esc(name)}</b> is never coming back.</span>`);
  if (run.lives < maxLives(run.owned)) notes.push(`${icon('heart')}<span>A good night’s sleep: +1 life.</span>`);
  await showCard(
    `
    <p class="eyebrow">Day ${r.params.day} done</p>
    <h2>${headline}</h2>
    <ul class="receipt">${receiptRows(r.customers, true)}</ul>
    <div class="summary">
      <div><b>${r.perfects}/${n}</b><small>perfect</small></div>
      <div><b>${money(r.tips)}</b><small>tips today</small></div>
      <div><b>+${fmt(r.bonus)}</b><small>${r.livesLost === 0 && allServed ? 'spotless bonus' : 'day bonus'}</small></div>
      <div><b>${fmt(run.score)}</b><small>score</small></div>
    </div>
    ${reviewHtml(run, 2, Math.max(0, run.reviews.length - r.customers.length))}
    ${notes.length ? `<div class="legend">${notes.map((x) => `<div>${x}</div>`).join('')}</div>` : ''}
    <button class="btn primary big" data-action="go" type="button">${icon('coin')} Spend your tips</button>`,
    {
      cls: 'wide',
      onRender: (root) => {
        // Stamp each line in turn.
        root.querySelectorAll<HTMLElement>('.receipt li').forEach((li, i) => {
          li.style.animationDelay = `${200 + i * 140}ms`;
          window.setTimeout(() => root.classList.contains('show') && sound.stamp(), 320 + i * 140);
        });
      },
    },
  );
  close();
}

// ---------- Shop ----------
export async function shop(run: Run): Promise<void> {
  let justBought: PerkId | null = null;
  let banked = false;
  const rate = bankRate(run.day);
  for (;;) {
    const state = { wallet: run.wallet, lives: run.lives, owned: run.owned };
    const rows = PERKS.map((k) => {
      const check = canBuy(k.id, state);
      const level = run.owned[k.id];
      const price = nextPrice(k.id, run.owned);
      const pips = k.consumable ? '' : `<span class="levels">${k.prices.map((_, i) => `<i class="${i < level ? 'on' : ''}"></i>`).join('')}</span>`;
      const label = check.ok ? money(check.price) : check.reason === 'maxed' ? 'Owned' : check.reason === 'full' ? 'Lives full' : money(price!);
      return `<li class="perk ${check.ok ? '' : check.reason}${justBought === k.id ? ' bought' : ''}">${icon(k.id)}<div><b>${esc(k.name)} ${pips}</b><span>${esc(nextBlurb(k.id, run.owned))}</span></div><button class="btn ${check.ok ? 'primary' : 'ghost'} small" data-action="buy:${k.id}" type="button" ${check.ok ? '' : 'disabled'}>${label}</button></li>`;
    }).join('');
    const action = await showCard(
      `
      <p class="eyebrow">After hours</p>
      <h2>The supply shop</h2>
      <div class="wallet"><span>${icon('coin')} <b>${money(run.wallet)}</b> in tips</span><span>${icon('heart')} <b>${run.lives}/${maxLives(run.owned)}</b> lives</span><span>${icon('star')} <b>${fmt(run.score)}</b> points</span></div>
      <div class="register${banked ? ' bought' : ''}">${icon('register')}<div><b>The register</b><span>Bank tips as points: <b>${rate} points per $1</b> today. The rate goes up every day.</span></div>
        <div class="bank-buttons">
          <button class="btn ghost small" data-action="bank:10" type="button" ${run.wallet >= 10 ? '' : 'disabled'}>Bank $10 <small>+${fmt(bankValue(10, run.day))}</small></button>
          <button class="btn ghost small" data-action="bank:all" type="button" ${run.wallet >= 1 ? '' : 'disabled'}>Bank all <small>+${fmt(bankValue(run.wallet, run.day))}</small></button>
        </div>
      </div>
      <ul class="perks">${rows}</ul>
      <button class="btn primary big" data-action="go" type="button">Open for day ${run.day + 1}</button>`,
      { cls: 'wide shop' },
    );
    if (action.startsWith('bank:')) {
      const dollars = action === 'bank:all' ? Math.floor(run.wallet) : Math.min(10, Math.floor(run.wallet));
      if (dollars > 0) {
        const points = bankValue(dollars, run.day);
        run.wallet -= dollars;
        run.score += points;
        saved.stats.banked += dollars;
        keepBest(saved.stats, run.score);
        persist();
        sound.register();
        banked = true;
        justBought = null;
      }
      continue;
    }
    banked = false;
    if (!action.startsWith('buy:')) break;
    const id = action.slice(4) as PerkId;
    const next = buy(id, state);
    if (next !== state) {
      run.wallet = next.wallet;
      run.lives = next.lives;
      run.owned = next.owned;
      saved.stats.perksBought += 1;
      persist();
      sound.register();
      justBought = id;
    } else {
      sound.nope();
      justBought = null;
    }
  }
  close();
}

// ---------- Results ----------
export type OverChoice = 'again' | 'title';

/** `bestBefore` is the best score when this career began: its own finished days are already saved. */
export async function gameOver(run: Run, r: DayResult, bestBefore: number): Promise<OverChoice> {
  const st = saved.stats;
  const best = run.score > bestBefore;
  keepBest(st, run.score);
  st.bestDay = Math.max(st.bestDay, run.day);
  st.runs += 1;
  persist();
  const rating = averageStars(run.stars);
  const quips = ['You’re fired! (Kidding. Mostly.)', 'The health inspector has questions.', 'The customers have unionised against you.', 'Maybe try soup?'];
  const action = await showCard(
    `
    <div class="title-art small" aria-hidden="true"><div class="lineup"><div class="lineup-face"></div><div class="lineup-face mid"></div><div class="lineup-face"></div></div></div>
    <p class="eyebrow">Shift over · day ${run.day}</p>
    <h2>${quips[run.score % quips.length]}</h2>
    <div class="summary">
      <div class="${best ? 'best' : ''}"><b>${fmt(run.score)}</b><small>${best ? 'new best!' : 'score'}</small></div>
      <div><b>${run.day}</b><small>day reached</small></div>
      <div><b>${rating.toFixed(1)}</b><small>${stars(rating)}</small></div>
      <div><b>${money(run.tipsEarned)}</b><small>tips earned</small></div>
    </div>
    <ul class="receipt compact">${receiptRows(r.customers, false)}</ul>
    ${reviewHtml(run, 1, 0)}
    <p class="meta">Best shift: ${fmt(st.highScore)} points</p>
    <div class="row">
      <button class="btn ghost" data-action="title" type="button">Title</button>
      <button class="btn primary big" data-action="again" type="button">Try again</button>
    </div>`,
    { cls: 'wide', onRender: (root) => animateFaces(root, [['outraged', 'meltdown'], ['meltdown', 'outraged'], ['upset', 'meltdown']]) },
  );
  close();
  return action === 'again' ? 'again' : 'title';
}

export type DailyChoice = 'title' | 'again';

export async function dailyResult(run: Run, r: DayResult): Promise<DailyChoice> {
  const key = run.dailyKey!;
  const st = saved.stats;
  const previous = saved.daily?.date === key ? saved.daily : null;
  const improved = !previous || run.score > previous.score;
  if (improved) saved.daily = { date: key, score: run.score, tiers: run.tiers };
  st.runs += 1;
  persist();
  const text = shareText(key, run.score, run.tiers, `${location.origin}${location.pathname}`);
  for (;;) {
    const action = await showCard(
      `
      <p class="eyebrow">Daily Shift #${shiftNumber(key)}</p>
      <h2>${r.perfects === r.params.customers ? 'A perfect day!' : r.perfects >= 6 ? 'Solid shift.' : 'Clocked out.'}</h2>
      <div class="big-marks">${marksHtml(run.tiers)}</div>
      <div class="summary">
        <div class="${improved && previous ? 'best' : ''}"><b>${fmt(run.score)}</b><small>${previous ? (improved ? 'new best today!' : 'this try') : 'points'}</small></div>
        <div><b>${r.perfects}/${r.params.customers}</b><small>perfect</small></div>
        <div><b>${fmt(Math.max(run.score, previous?.score ?? 0))}</b><small>best today</small></div>
      </div>
      <ul class="receipt compact">${receiptRows(r.customers, false)}</ul>
      <p class="meta">Everyone gets the same customers today. A new shift starts at midnight.</p>
      <div class="row">
        <button class="btn ghost" data-action="title" type="button">Title</button>
        <button class="btn ghost" data-action="again" type="button">Replay</button>
        <button class="btn primary" data-action="share" type="button" id="share-btn">${icon('share')} Copy result</button>
      </div>`,
      { cls: 'wide' },
    );
    if (action !== 'share') {
      close();
      return action === 'again' ? 'again' : 'title';
    }
    let ok = true;
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      ok = false;
    }
    sound.pop();
    await showCard(
      `<h2>${ok ? 'Copied!' : 'Copy this'}</h2><pre class="share-text">${esc(text)}</pre><button class="btn primary" data-action="back" type="button">Back</button>`,
      { layer: 'modal' },
    );
    close('modal');
  }
}
