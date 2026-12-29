/** Shared DOM handles and small presentation helpers used by the game and the screens. */
import { Sound } from './audio';
import { icon } from './icons';
import { load, save, type Saved } from './storage';

export const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

export const el = {
  app: $('app'),
  day: $('day'),
  dayLabel: $('day-label'),
  pips: $('pips'),
  score: $('score'),
  tips: $('tips'),
  tipsWrap: $('tips-wrap'),
  lives: $('lives'),
  livesWrap: $('lives-wrap'),
  streak: $('streak'),
  streakWrap: $('streak-wrap'),
  pause: $<HTMLButtonElement>('pause'),
  mute: $<HTMLButtonElement>('mute'),
  stage: $('stage'),
  wall: $('wall'),
  customer: $('customer'),
  bubble: $('bubble'),
  bubbleTag: $('bubble-tag'),
  bubbleText: $('bubble-text'),
  bubbleSub: $('bubble-sub'),
  timer: $('timer'),
  timerFill: $('timer-fill'),
  gotIt: $<HTMLButtonElement>('got-it'),
  remind: $<HTMLButtonElement>('remind'),
  tickets: $('tickets'),
  tipjar: $('tipjar'),
  bell: $('bell'),
  kitCounter: $('kit-counter'),
  plate: $('plate'),
  fx: $('fx'),
  popups: $('popups'),
  hint: $('hint'),
  station: $('station'),
  bins: $('bins'),
  clear: $<HTMLButtonElement>('clear'),
  peek: $<HTMLButtonElement>('peek'),
  serve: $<HTMLButtonElement>('serve'),
  toasts: $('toasts'),
  overlay: $('overlay'),
  modal: $('modal'),
};

export const saved: Saved = load();
export const sound = new Sound(saved.settings);
export const persist = () => save(saved);

export const money = (n: number) => `$${n}`;
export const esc = (text: string) => text.replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]!);
export const stars = (n: number) => `<span class="stars" aria-label="${n} out of 5 stars">${'★'.repeat(Math.round(n))}<i>${'★'.repeat(5 - Math.round(n))}</i></span>`;

/** Restart a CSS animation by toggling its class. */
export function retrigger(node: Element, cls: string): void {
  node.classList.remove(cls);
  void (node as HTMLElement).offsetWidth;
  node.classList.add(cls);
}

/**
 * Show a full-screen card and resolve with the `data-action` of the button pressed.
 * `layer` picks the base overlay or the modal that can sit on top of it (pause, settings).
 */
export function showCard(html: string, opts: { layer?: 'overlay' | 'modal'; cls?: string; onRender?: (root: HTMLElement) => void } = {}): Promise<string> {
  const root = opts.layer === 'modal' ? el.modal : el.overlay;
  root.innerHTML = `<div class="card ${opts.cls ?? ''}">${html}</div>`;
  root.classList.add('show');
  root.querySelector<HTMLElement>('.card')!.scrollTop = 0;
  opts.onRender?.(root);
  return new Promise((resolve) => {
    root.addEventListener(
      'click',
      function handler(e) {
        const button = (e.target as HTMLElement).closest<HTMLElement>('[data-action]');
        if (!button || (button as HTMLButtonElement).disabled) return;
        sound.unlock();
        sound.click();
        root.removeEventListener('click', handler);
        resolve(button.dataset.action!);
      },
    );
  });
}

export function hideCard(layer: 'overlay' | 'modal' = 'overlay'): void {
  (layer === 'modal' ? el.modal : el.overlay).classList.remove('show');
}

export const cardOpen = () => el.overlay.classList.contains('show') || el.modal.classList.contains('show');

export function toast(title: string, body: string, iconName = 'trophy'): void {
  const t = document.createElement('div');
  t.className = 'toast';
  t.innerHTML = `${icon(iconName)}<div><b>${esc(title)}</b><span>${esc(body)}</span></div>`;
  el.toasts.appendChild(t);
  setTimeout(() => t.classList.add('out'), 3600);
  setTimeout(() => t.remove(), 4200);
}

export function popup(text: string, kind: string): void {
  const p = document.createElement('div');
  p.className = `popup ${kind}`;
  p.textContent = text;
  el.popups.appendChild(p);
  setTimeout(() => p.remove(), 1700);
}

const calm = () => saved.settings.calm || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A burst of paper confetti from a point in the stage (percent coordinates). */
export function confetti(xPct = 34, yPct = 45, count = 26): void {
  if (calm()) return;
  const colors = ['#f2b134', '#e8553d', '#2f9e8f', '#fff3dc', '#d65a9a', '#6fae4a'];
  for (let i = 0; i < count; i++) {
    const bit = document.createElement('i');
    bit.className = 'confetto';
    const angle = Math.random() * Math.PI * 2;
    const reach = 60 + Math.random() * 150;
    bit.style.cssText = `left:${xPct}%;top:${yPct}%;background:${colors[i % colors.length]};--dx:${Math.cos(angle) * reach}px;--dy:${Math.sin(angle) * reach - 70}px;--rot:${Math.random() * 720 - 360}deg;animation-delay:${Math.random() * 80}ms`;
    el.fx.appendChild(bit);
    setTimeout(() => bit.remove(), 1500);
  }
}

/** Coins arc from the plate into the tip jar. */
export function flyCoins(count: number): void {
  const stage = el.stage.getBoundingClientRect();
  const from = el.plate.getBoundingClientRect();
  const to = el.tipjar.getBoundingClientRect();
  const n = Math.min(count, 7);
  for (let i = 0; i < n; i++) {
    const coin = document.createElement('i');
    coin.className = 'coin';
    el.fx.appendChild(coin);
    const x0 = from.left + from.width / 2 - stage.left;
    const y0 = from.top + from.height * 0.4 - stage.top;
    const x1 = to.left + to.width / 2 - stage.left;
    const y1 = to.top + to.height * 0.3 - stage.top;
    const lift = 60 + Math.random() * 50;
    const anim = coin.animate(
      [
        { transform: `translate(${x0}px, ${y0}px) scale(0.6)`, opacity: 0 },
        { transform: `translate(${x0}px, ${y0 - 20}px) scale(1)`, opacity: 1, offset: 0.12 },
        { transform: `translate(${(x0 + x1) / 2}px, ${Math.min(y0, y1) - lift}px) scale(1)`, opacity: 1, offset: 0.55 },
        { transform: `translate(${x1}px, ${y1}px) scale(0.7)`, opacity: 1 },
      ],
      { duration: calm() ? 1 : 650, delay: i * 70, easing: 'cubic-bezier(.4,0,.6,1)', fill: 'backwards' },
    );
    anim.onfinish = () => {
      coin.remove();
      retrigger(el.tipjar, 'clink');
    };
  }
}

export function quake(): void {
  if (calm()) return;
  retrigger(el.stage, 'quake');
}

export function hint(text: string | null): void {
  if (!text) {
    el.hint.hidden = true;
    return;
  }
  el.hint.hidden = false;
  el.hint.textContent = text;
  retrigger(el.hint, 'pop');
}
