/**
 * A scrap of paper for scribbling memory aids: draw with mouse, pen or finger.
 * Strokes are stored in normalised coordinates so the drawing survives resizes.
 */
type Point = [number, number];

export class Notepad {
  private strokes: Point[][] = [];
  private current: Point[] | null = null;
  private ctx: CanvasRenderingContext2D;

  /** `onDraw` fires each time a stroke starts. */
  constructor(private canvas: HTMLCanvasElement, private onDraw?: () => void) {
    this.ctx = canvas.getContext('2d')!;
    canvas.addEventListener('pointerdown', (e) => this.down(e));
    canvas.addEventListener('pointermove', (e) => this.move(e));
    canvas.addEventListener('pointerup', () => this.up());
    canvas.addEventListener('pointercancel', () => this.up());
    new ResizeObserver(() => this.resize()).observe(canvas);
    this.resize();
  }

  get isEmpty(): boolean {
    return this.strokes.length === 0;
  }

  clear(): void {
    this.strokes = [];
    this.current = null;
    this.redraw();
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
    this.onDraw?.();
    this.current = [this.point(e)];
    this.strokes.push(this.current);
    this.redraw();
  }

  private move(e: PointerEvent): void {
    if (!this.current) return;
    // Coalesced events keep fast strokes smooth on high-rate pens and touchscreens.
    const events = e.getCoalescedEvents?.() ?? [e];
    for (const ev of events.length ? events : [e]) this.current.push(this.point(ev));
    this.redraw();
  }

  private up(): void {
    this.current = null;
  }

  private resize(): void {
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    const { width, height } = this.canvas.getBoundingClientRect();
    if (!width || !height) return;
    this.canvas.width = Math.round(width * dpr);
    this.canvas.height = Math.round(height * dpr);
    this.redraw();
  }

  private redraw(): void {
    const { ctx, canvas } = this;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);
    ctx.strokeStyle = '#1a1014';
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    // A chunky marker, the same thickness whatever size the pad is.
    ctx.lineWidth = 5 * Math.min(window.devicePixelRatio || 1, 3);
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
