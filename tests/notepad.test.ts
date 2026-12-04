import { describe, expect, it } from 'vitest';
import { layoutFor, sectionOf, touches } from '../src/notepad';

describe('notepad sections', () => {
  it('splits a tall desktop pad into rows, one per held order, at most four', () => {
    expect(layoutFor(480, 300)).toEqual({ axis: 'rows', count: 4 });
    expect(layoutFor(323, 200)).toEqual({ axis: 'rows', count: 3 });
    expect(layoutFor(480, 150)).toEqual({ axis: 'cols', count: 4 });
    expect(layoutFor(575, 370)).toEqual({ axis: 'rows', count: 4 });
    expect(layoutFor(480, 900)).toEqual({ axis: 'rows', count: 4 });
  });

  it('splits a short wide phone sheet into columns instead', () => {
    expect(layoutFor(360, 120)).toEqual({ axis: 'cols', count: 3 });
    expect(layoutFor(355, 178)).toEqual({ axis: 'cols', count: 3 });
    expect(layoutFor(800, 140)).toEqual({ axis: 'cols', count: 4 });
    expect(layoutFor(308, 141)).toEqual({ axis: 'cols', count: 3 });
  });

  it('files each stroke under the section its centre sits in', () => {
    const rows = { axis: 'rows' as const, count: 4 };
    expect(sectionOf([[0.1, 0.05], [0.9, 0.2]], rows)).toBe(0);
    expect(sectionOf([[0.5, 0.6]], rows)).toBe(2);
    expect(sectionOf([[0.5, 1.4]], rows)).toBe(3);
    const cols = { axis: 'cols' as const, count: 3 };
    expect(sectionOf([[0.7, 0.1], [0.75, 0.9]], cols)).toBe(2);
    expect(sectionOf([[-0.2, 0.5]], cols)).toBe(0);
  });
});

describe('notepad eraser', () => {
  it('catches a stroke crossed by a fast swipe, even with few sampled points', () => {
    // A horizontal stroke and a vertical swipe sampled only at its two ends.
    const stroke: [number, number][] = [[0.1, 0.5], [0.9, 0.5]];
    expect(touches(stroke, [0.5, 0.0], [0.5, 1.0], 400, 200, 14)).toBe(true);
    expect(touches(stroke, [0.5, 0.0], [0.5, 0.3], 400, 200, 14)).toBe(false);
    expect(touches([[0.5, 0.5]], [0.52, 0.5], [0.52, 0.5], 400, 200, 14)).toBe(true);
  });
});
