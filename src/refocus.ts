/**
 * Clicking into another window stops the clock, not just hiding the tab.
 *
 * While `active()` says time is counting against the player, a window blur calls `pause()`.
 * The click that brings the player back is swallowed: every pointer, mouse and touch event
 * until the window has focus again, plus a short grace period after, never reaches the game.
 * So it can't serve, clear or press a button on the pause card by accident.
 */
const GRACE_MS = 600;
/** After a swallowed pointerup or touchend, how long its trailing click is still swallowed. */
const TRAIL_MS = 80;
const SWALLOWED = ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend', 'click', 'dblclick', 'contextmenu'] as const;

export function pauseOnBlur(active: () => boolean, pause: () => void): void {
  let away = false;
  let clickedWhileAway = false;
  let graceUntil = 0;
  window.addEventListener('blur', () => {
    if (!active()) return;
    away = true;
    clickedWhileAway = false;
    pause();
  });
  window.addEventListener('focus', () => {
    if (!away) return;
    away = false;
    // If the returning tap already landed (and was swallowed), don't eat the next one too;
    // keep a moment for a trailing click event from that same tap.
    graceUntil = performance.now() + (clickedWhileAway ? TRAIL_MS : GRACE_MS);
  });
  const swallow = (e: Event) => {
    if (!away && performance.now() >= graceUntil) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    // The returning tap is over once its click, pointerup or touchend arrives (a swallowed touch
    // never produces a click). Later taps go through, even inside the grace period.
    if (e.type === 'click' || e.type === 'pointerup' || e.type === 'touchend') {
      if (away) clickedWhileAway = true;
      else graceUntil = e.type === 'click' ? 0 : performance.now() + TRAIL_MS;
    }
  };
  for (const type of SWALLOWED) window.addEventListener(type, swallow, { capture: true, passive: false });
}
