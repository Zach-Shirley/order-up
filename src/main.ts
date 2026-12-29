import { carryOn, clearCareer, loadCareer, snapshot, storeCareer, type DayProgress } from './career';
import '@fontsource/lilita-one';
import './style.css';
import { abortAll, Aborted, isPaused, setPaused } from './clock';
import { dateKey, seedFor } from './daily';
import { pauseOnBlur } from './refocus';
import { bindStation, clearSandwich, clearStage, markAided, mountScene, newRun, playDay, pressGotIt, pressServe, renderBins, renderHud, session, type Run } from './game';
import { Notepad } from './notepad';
import { keepBest } from './progress';
import { livesAfterDay } from './scoring';
import { maxLives } from './perks';
import { dailyResult, dayIntro, daySummary, gameOver, pauseMenu, shop, titleScreen } from './screens';
import { $, cardOpen, el, persist, saved, sound } from './ui';

// ---------- Sound toggle ----------
function renderMute(): void {
  el.mute.innerHTML = sound.muted
    ? `<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 9l5 6M21 9l-5 6" stroke-width="2.2" stroke-linecap="round" fill="none"/></svg>`
    : `<svg viewBox="0 0 24 24"><path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16 8.5c1.6 1.8 1.6 5.2 0 7M18.6 6c3 3.2 3 8.8 0 12" stroke-width="2" stroke-linecap="round" fill="none"/></svg>`;
  el.mute.setAttribute('aria-pressed', String(sound.muted));
  el.mute.setAttribute('aria-label', sound.muted ? 'Unmute sound' : 'Mute sound');
  el.mute.title = sound.muted ? 'Sound off (M)' : 'Sound on (M)';
  el.stage.classList.toggle('music-on', !sound.muted && saved.settings.music > 0);
}

function toggleMute(): void {
  sound.unlock();
  sound.setMuted(!sound.muted);
  saved.settings.muted = sound.muted;
  persist();
  renderMute();
}

// ---------- Notepad ----------
const padSections = $('pad-sections');
const padTool = $<HTMLButtonElement>('pad-tool');
const pad = new Notepad($<HTMLCanvasElement>('pad'), markAided, renderPadSections);
// One small wipe button per section, shown once that section has ink in it.
function renderPadSections(): void {
  const { axis, count } = pad.layout;
  const used = pad.usedSections();
  if (padSections.childElementCount !== count || padSections.dataset.axis !== axis) {
    padSections.dataset.axis = axis;
    padSections.innerHTML = Array.from(
      { length: count },
      (_, i) => `<button type="button" class="pad-x" data-section="${i}" aria-label="Wipe section ${i + 1}" title="Wipe this section">×</button>`,
    ).join('');
  }
  padSections.querySelectorAll<HTMLButtonElement>('.pad-x').forEach((b, i) => {
    const pos = `${(100 * i) / count}%`;
    b.style.top = axis === 'rows' ? `calc(${pos} + 4px)` : '4px';
    b.style.left = axis === 'cols' ? `calc(${(100 * (i + 1)) / count}% - 36px)` : '';
    b.style.right = axis === 'rows' ? '6px' : '';
    b.classList.toggle('has', used[i]);
    b.tabIndex = used[i] ? 0 : -1;
  });
}
renderPadSections();
padSections.addEventListener('click', (e) => {
  const b = (e.target as HTMLElement).closest<HTMLButtonElement>('.pad-x');
  if (b && pad.clearSection(Number(b.dataset.section))) sound.whoosh();
});
function setPadTool(tool: 'pen' | 'eraser'): void {
  pad.setTool(tool);
  padTool.textContent = tool === 'eraser' ? '🧽 Eraser' : '✏️ Pen';
  padTool.setAttribute('aria-pressed', String(tool === 'eraser'));
  padTool.classList.toggle('on', tool === 'eraser');
}
padTool.addEventListener('click', () => setPadTool(pad.tool === 'pen' ? 'eraser' : 'pen'));
$('pad-undo').addEventListener('click', () => pad.undo());
const notepad = $('notepad');
const notesToggle = $<HTMLButtonElement>('notes-toggle');
// Wide screens: the notepad lives under the ingredients. Phones and tablets: it is a
// sheet over the counter, opened with the Notes button, so nothing needs scrolling.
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

// ---------- Pause ----------
let pausing = false;
async function pause(): Promise<void> {
  if (pausing || !session.inPlay || cardOpen()) return;
  pausing = true;
  setPaused(true);
  // Hide the speech bubble so pausing can't be used to study an order at leisure.
  el.app.classList.add('paused');
  const choice = await pauseMenu(session.run?.mode === 'career');
  el.app.classList.remove('paused');
  setPaused(false);
  pausing = false;
  renderMute();
  if (choice === 'quit') abortAll();
}

el.pause.addEventListener('click', () => {
  el.pause.blur();
  void pause();
});
el.mute.addEventListener('click', () => {
  el.mute.blur();
  toggleMute();
});
// Step away from the tab mid-shift and the counter waits for you.
document.addEventListener('visibilitychange', () => {
  if (document.hidden && session.inPlay && !isPaused()) void pause();
});
// Clicking into another window pauses too, and the click that comes back can't press anything.
pauseOnBlur(
  () => session.inPlay,
  () => {
    if (!isPaused()) void pause();
  },
);

document.addEventListener('keydown', (e) => {
  const target = e.target as HTMLElement;
  // Sliders and checkboxes aren't text entry: keep Esc and Enter working after touching one.
  const typing = target.tagName === 'TEXTAREA' || (target.tagName === 'INPUT' && !['range', 'checkbox'].includes((target as HTMLInputElement).type));
  if (typing) return;
  if ((e.ctrlKey || e.metaKey) && (e.key === 'z' || e.key === 'Z')) {
    e.preventDefault();
    pad.undo();
  } else if ((e.key === 'e' || e.key === 'E') && !e.ctrlKey && !e.metaKey && !cardOpen()) {
    setPadTool(pad.tool === 'pen' ? 'eraser' : 'pen');
  } else if (e.key === 'm' || e.key === 'M') {
    toggleMute();
  } else if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
    if (el.modal.classList.contains('show')) el.modal.querySelector<HTMLButtonElement>('[data-action="resume"], [data-action="back"]')?.click();
    // Settings, trophies and how-to opened from the title screen close with Esc too.
    else if (el.overlay.classList.contains('show')) el.overlay.querySelector<HTMLButtonElement>('[data-action="back"]')?.click();
    else void pause();
  } else if (e.key === 'Enter') {
    const open = el.modal.classList.contains('show') ? el.modal : el.overlay.classList.contains('show') ? el.overlay : null;
    if (open) {
      // A button the player tabbed to gets its own Enter.
      if (target.tagName === 'BUTTON' && open.contains(target)) return;
      e.preventDefault();
      if (e.repeat) return;
      // The card's main action is its last big yellow button ("Open for day 3", not a shop price).
      const primaries = open.querySelectorAll<HTMLButtonElement>('.btn.primary:not(:disabled)');
      primaries[primaries.length - 1]?.click();
    } else if (session.inPlay) {
      // Never let Enter fall through to whichever HUD button or chip has focus.
      e.preventDefault();
      if (e.repeat) return;
      if (!pressGotIt() && session.building) pressServe();
    }
  } else if ((e.key === 'Backspace' || e.key === 'Delete') && session.building && !cardOpen()) {
    e.preventDefault();
    clearSandwich();
  }
});

// ---------- Runs ----------
const randomSeed = () => (Date.now() ^ (Math.random() * 0x7fffffff)) >>> 0;

/** Save the career as it stands: the best score straight away, and the whole run so it can be carried on. */
function noteCareer(run: Run, phase: 'day' | 'shop', progress: DayProgress | null, bestBefore: number): void {
  keepBest(saved.stats, run.score);
  saved.stats.bestDay = Math.max(saved.stats.bestDay, run.day);
  persist();
  if (run.lives > 0) storeCareer(snapshot(run, phase, progress, bestBefore));
  else clearCareer(); // out of lives: over, whether or not the player stays for the result
}

async function career(resume: boolean): Promise<'again' | 'title'> {
  const old = loadCareer();
  if (old && !resume) {
    // Starting over ends the old career. Its score is on record already.
    saved.stats.runs += 1;
    persist();
    clearCareer();
  }
  const back = resume && old ? carryOn(old, randomSeed()) : null;
  // Dev-only shortcut for testing later days: ?day=5
  const startDay = import.meta.env.DEV ? Math.max(1, Number(new URLSearchParams(location.search).get('day')) || 1) : 1;
  const run = back?.run ?? newRun('career', randomSeed(), startDay);
  if (import.meta.env.DEV && !back) {
    run.wallet = Number(new URLSearchParams(location.search).get('cash')) || 0;
    (window as unknown as { __run: unknown }).__run = run;
  }
  const bestBefore = back ? old!.bestBefore : saved.stats.highScore;
  let progress = back?.progress ?? null;
  let toShop = back !== null && old!.phase === 'shop';
  for (;;) {
    renderHud(run);
    if (toShop) {
      toShop = false;
      await shop(run);
      run.day += 1;
      continue;
    }
    if (!progress) noteCareer(run, 'day', null, bestBefore);
    await dayIntro(run, progress);
    const result = await playDay(run, progress, (p) => noteCareer(run, 'day', p, bestBefore));
    progress = null;
    if (result.outcome === 'over') {
      clearCareer();
      clearStage();
      sound.startMusic('menu', 84);
      return gameOver(run, result, bestBefore);
    }
    const rested = livesAfterDay(run.lives, maxLives(run.owned));
    noteCareer({ ...run, lives: rested }, 'shop', null, bestBefore);
    sound.startMusic('menu', 84);
    await daySummary(run, result);
    run.lives = rested;
    await shop(run);
    run.day += 1;
  }
}

async function daily(): Promise<'again' | 'title'> {
  const key = dateKey();
  const run = newRun('daily', seedFor(key), 5, key);
  const result = await playDay(run);
  clearStage();
  sound.startMusic('menu', 84);
  return dailyResult(run, result);
}

async function main(): Promise<void> {
  let mode = await titleScreen();
  for (;;) {
    let next: 'again' | 'title' = 'title';
    try {
      sound.unlock();
      renderMute();
      next = mode === 'daily' ? await daily() : await career(mode === 'resume');
    } catch (e) {
      if (!(e instanceof Aborted)) throw e;
      // Quit from the pause menu: the career is already saved, so just tidy the counter and go back to the title.
      clearStage();
    }
    if (next === 'title') mode = await titleScreen();
    else if (mode === 'resume') mode = 'career';
  }
}

// ---------- Boot ----------
document.documentElement.classList.toggle('calm', saved.settings.calm);
mountScene();
bindStation();
renderBins(1);
renderHud(newRun('career', 1));
renderMute();
if (import.meta.env.DEV) void import('./devtools');
void main();
