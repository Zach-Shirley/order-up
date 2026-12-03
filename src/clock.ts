/**
 * Game time. It only advances while the tab is visible and the game isn't
 * paused, so every wait, order timer and build stopwatch pauses together.
 */

/** Thrown into every pending wait when the current run is abandoned (quit to title, new game). */
export class Aborted extends Error {
  constructor() {
    super('run aborted');
    this.name = 'Aborted';
  }
}

interface Waiter {
  until: number;
  from: number;
  onProgress?: (fraction: number) => void;
  skip?: Skip;
  resolve: () => void;
  reject: (e: Error) => void;
}

export interface Skip {
  skipped: boolean;
}

let now = 0;
let paused = false;
let last = typeof performance !== 'undefined' ? performance.now() : 0;
const waiters = new Set<Waiter>();
let started = false;

function frame(t: number): void {
  // Clamp so a backgrounded tab (no frames at all) doesn't leap ahead on return,
  // but loosely enough that a slow device still runs in real time.
  const dt = Math.min(t - last, 1000);
  last = t;
  if (!paused && !document.hidden) {
    now += dt;
    for (const w of [...waiters]) {
      const span = w.until - w.from;
      w.onProgress?.(span <= 0 ? 1 : Math.min((now - w.from) / span, 1));
      if (now >= w.until || w.skip?.skipped) {
        waiters.delete(w);
        w.resolve();
      }
    }
  }
  requestAnimationFrame(frame);
}

function ensureStarted(): void {
  if (started) return;
  started = true;
  last = performance.now();
  requestAnimationFrame(frame);
}

/** Milliseconds of game time since the page loaded. */
export function gameTime(): number {
  return now;
}

export function setPaused(value: boolean): void {
  paused = value;
}

export function isPaused(): boolean {
  return paused;
}

/** Wait `ms` of game time. Resolves early if `skip.skipped` is set. Rejects with Aborted if the run is abandoned. */
export function sleep(ms: number, onProgress?: (fraction: number) => void, skip?: Skip): Promise<void> {
  ensureStarted();
  return new Promise((resolve, reject) => {
    waiters.add({ from: now, until: now + ms, onProgress, skip, resolve, reject });
  });
}

/** Wait until `skip.skipped` is set (a button press), however long that takes. */
export function until(skip: Skip): Promise<void> {
  return sleep(Number.MAX_SAFE_INTEGER / 4, undefined, skip);
}

/** Cancel every pending wait: the run they belonged to is over. */
export function abortAll(): void {
  const pending = [...waiters];
  waiters.clear();
  for (const w of pending) w.reject(new Aborted());
}
