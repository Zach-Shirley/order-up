/**
 * A scrap of paper for scribbling memory aids: draw with mouse, pen or finger.
 * The page is split into a few sections (one per order you might be holding), each with
 * its own wipe button, plus an eraser and undo, so you can clear one order and keep the rest.
 * Strokes are stored in normalised coordinates so the drawing survives resizes.
 */
type Point = [number, number];
export type Tool = 'pen' | 'eraser';

export interface Layout {
  /** Sections run top to bottom ('rows') or left to right ('cols'). */
  axis: 'rows' | 'cols';
  count: number;
}

/**
 * How to split a pad of this size: rows at least 60 px tall or columns at least 100 px wide,
 * whichever gives more room for separate orders (rows on a tie, since they're nicer to write in).
 */
export function layoutFor(width: number, height: number): Layout {
  const rows = Math.max(2, Math.min(4, Math.floor(height / 60)));
  const cols = Math.max(2, Math.min(4, Math.floor(width / 100)));
  return cols > rows ? { axis: 'cols', count: cols } : { axis: 'rows', count: rows };
}

/** Which section a stroke belongs to: wherever most of it sits (its centre). */
export function sectionOf(stroke: Point[], layout: Layout): number {
  const k = layout.axis === 'rows' ? 1 : 0;
  const mid = stroke.reduce((sum, p) => sum + p[k], 0) / stroke.length;
  return Math.max(0, Math.min(layout.count - 1, Math.floor(mid * layout.count)));
}

/** Distance from point p to segment ab, all in pixels. */
function segDist(p: Point, a: Point, b: Point): number {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = dx * dx + dy * dy;
  const t = len ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / len)) : 0;
  return Math.hypot(p[0] - (a[0] + t * dx), p[1] - (a[1] + t * dy));
}

/**
 * Does a stroke pass within `radius` pixels of the eraser's path from `from` to `to`?
 * Works in pixels (w x h) so the eraser is round whatever shape the pad is.
 */
export function touches(stroke: Point[], from: Point, to: Point, w: number, h: number, radius: number): boolean {
  const px = (p: Point): Point => [p[0] * w, p[1] * h];
  const a = px(from);
  const b = px(to);
  const steps = Math.max(1, Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / (radius / 2)));
  const pts = stroke.map(px);
  for (let i = 0; i <= steps; i++) {
    const e: Point = [a[0] + ((b[0] - a[0]) * i) / steps, a[1] + ((b[1] - a[1]) * i) / steps];
    if (pts.length === 1 ? Math.hypot(e[0] - pts[0][0], e[1] - pts[0][1]) <= radius : pts.some((q, j) => j > 0 && segDist(e, pts[j - 1], q) <= radius)) return true;
  }
  return false;
}

export class Notepad {
  private strokes: Point[][] = [];
  /** Earlier versions of the page, so Undo can take back a stroke, an eraser swipe or a wipe. */
  private history: Point[][][] = [];
  private current: Point[] | null = null;
  private erasing = false;
  private erasedThisSwipe = false;
  private lastErase: Point = [0, 0];
  /** Callbacks wait until the constructor has returned (the owner may not have its reference yet). */
  private ready = false;
  private ctx: CanvasRenderingContext2D;
  tool: Tool = 'pen';
  layout: Layout = { axis: 'rows', count: 4 };

  /**
   * `onDraw` fires each time a stroke starts.
   * `onChange` fires whenever the strokes or the sections change, so buttons can follow.
   */
  constructor(
    private canvas: HTMLCanvasElement,
    private onDraw?: () => void,
    private onChange?: () => void,
  ) {
    this.ctx = canvas.getContext('2d')!;
    canvas.addEventListener('pointerdown', (e) => this.down(e));
    canvas.addEventListener('pointermove', (e) => this.move(e));
    canvas.addEventListener('pointerup', () => this.up());
    canvas.addEventListener('pointercancel', () => this.up());
    new ResizeObserver(() => this.resize()).observe(canvas);
    this.resize();
    this.ready = true;
  }

  get isEmpty(): boolean {
    return this.strokes.length === 0;
  }

  /** Which sections currently hold any ink. */
  usedSections(): boolean[] {
    const used = Array.from({ length: this.layout.count }, () => false);
    for (const s of this.strokes) used[sectionOf(s, this.layout)] = true;
    return used;
  }

  /** Remember the page as it is now, before changing it. */
  private snapshot(): void {
    this.history.push([...this.strokes]);
    if (this.history.length > 40) this.history.shift();
  }

  clear(): void {
    if (this.strokes.length) this.snapshot();
    this.strokes = [];
    this.current = null;
    this.changed();
  }

  clearSection(index: number): boolean {
    const kept = this.strokes.filter((s) => s === this.current || sectionOf(s, this.layout) !== index);
    if (kept.length === this.strokes.length) return false;
    this.snapshot();
    this.strokes = kept;
    this.changed();
    return true;
  }

  undo(): boolean {
    const previous = this.history.pop();
    if (!previous) return false;
    this.strokes = previous;
    this.current = null;
    this.changed();
    return true;
  }

  setTool(tool: Tool): void {
    this.tool = tool;
    this.canvas.classList.toggle('erasing', tool === 'eraser');
  }

  private changed(): void {
    this.redraw();
    if (this.ready) this.onChange?.();
  }

  private point(e: PointerEvent): Point {
    const r = this.canvas.getBoundingClientRect();
    return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
  }

  private down(e: PointerEvent): void {
    e.preventDefault();
    try {
      this.canvas.setPointerCapture(e.pointerId);
    } catch {
      // Some synthetic or already-released pointers can't be captured; drawing still works.
    }
    // The eraser end of a stylus, or the eraser tool, rubs out whole strokes.
    if (this.tool === 'eraser' || e.button === 5 || (e.buttons & 32) !== 0) {
      this.erasing = true;
      this.erasedThisSwipe = false;
      this.lastErase = this.point(e);
      this.erase(this.lastErase);
      return;
    }
    this.onDraw?.();
    this.snapshot();
    this.current = [this.point(e)];
    this.strokes.push(this.current);
    this.redraw();
  }

  private move(e: PointerEvent): void {
    const events = e.getCoalescedEvents?.() ?? [e];
    const list = events.length ? events : [e];
    if (this.erasing) {
      for (const ev of list) this.erase(this.point(ev));
      return;
    }
    if (!this.current) return;
    // Coalesced events keep fast strokes smooth on high-rate pens and touchscreens.
    for (const ev of list) this.current.push(this.point(ev));
    this.redraw();
  }

  private up(): void {
    const finished = this.current;
    this.current = null;
    this.erasing = false;
    if (finished && this.ready) this.onChange?.();
  }

  private erase(p: Point): void {
    const r = this.canvas.getBoundingClientRect();
    const from = this.lastErase;
    this.lastErase = p;
    // About a fingertip: 14 CSS px.
    const kept = this.strokes.filter((s) => !touches(s, from, p, r.width, r.height, 14));
    if (kept.length === this.strokes.length) return;
    // One undo step per eraser swipe, however many strokes it rubs out.
    if (!this.erasedThisSwipe) this.snapshot();
    this.erasedThisSwipe = true;
    this.strokes = kept;
    this.changed();
  }

  private resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const { width, height } = this.canvas.getBoundingClientRect();
    if (!width || !height) return;
    this.canvas.width = Math.round(width * dpr);
    this.canvas.height = Math.round(height * dpr);
    const next = layoutFor(width, height);
    const moved = next.axis !== this.layout.axis || next.count !== this.layout.count;
    this.layout = next;
    this.redraw();
    if (moved && this.ready) this.onChange?.();
  }

  private redraw(): void {
    const { ctx, canvas, layout } = this;
    const w = canvas.width;
    const h = canvas.height;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    ctx.clearRect(0, 0, w, h);
    // Section dividers: a dashed fold line between each order's space.
    ctx.save();
    ctx.strokeStyle = 'rgba(160, 60, 90, 0.45)';
    ctx.lineWidth = 2 * dpr;
    ctx.setLineDash([7 * dpr, 6 * dpr]);
    for (let i = 1; i < layout.count; i++) {
      ctx.beginPath();
      if (layout.axis === 'rows') {
        const y = Math.round((h * i) / layout.count);
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
      } else {
        const x = Math.round((w * i) / layout.count);
        ctx.moveTo(x, 0);
        ctx.lineTo(x, h);
      }
      ctx.stroke();
    }
    ctx.restore();

    ctx.strokeStyle = '#1a1014';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // A chunky marker, the same thickness whatever size the pad is.
    ctx.lineWidth = 5 * dpr;
    for (const stroke of this.strokes) {
      ctx.beginPath();
      const [x0, y0] = stroke[0];
      ctx.moveTo(x0 * w, y0 * h);
      if (stroke.length === 1) ctx.lineTo(x0 * w + 0.1, y0 * h);
      for (let i = 1; i < stroke.length; i++) ctx.lineTo(stroke[i][0] * w, stroke[i][1] * h);
      ctx.stroke();
    }
  }
}
