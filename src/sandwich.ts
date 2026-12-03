import { ingredient } from './catalog';
import type { BuiltSandwich } from './compare';
import { canonical } from './orders';

const INK = '#2a1a2e';

/** A layer drawn with its top edge at y, returning its SVG and thickness. */
type Layer = (y: number) => { svg: string; h: number };

function wavy(y: number, h: number, fill: string, amp = 4, x0 = 34, x1 = 206): string {
  const steps = 8;
  const w = (x1 - x0) / steps;
  let top = `M${x0} ${y + amp}`;
  for (let i = 0; i < steps; i++) top += ` q${w / 2} ${i % 2 ? amp * 2 : -amp * 2} ${w} 0`;
  return `<path d="${top} V${y + h} H${x0} Z" fill="${fill}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
}

function layerFor(id: string): Layer {
  const ing = ingredient(id);
  const c = ing.color;
  const a = ing.accent;
  switch (id) {
    case 'swiss':
    case 'provolone':
    case 'cheddar':
    case 'pepperjack':
      return (y) => {
        const drips = `<path d="M40 ${y}H200L196 ${y + 10}L182 ${y + 10}L176 ${y + 22}L168 ${y + 10}H120L112 ${y + 20}L104 ${y + 10}H62L56 ${y + 18}L50 ${y + 10}H44Z" fill="${c}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
        const holes = id === 'swiss' ? `<circle cx="80" cy="${y + 5}" r="3" fill="${a}"/><circle cx="150" cy="${y + 6}" r="3.5" fill="${a}"/>` : '';
        const flecks = id === 'pepperjack' ? `<circle cx="70" cy="${y + 5}" r="2" fill="${a}"/><circle cx="130" cy="${y + 4}" r="2" fill="${a}"/><circle cx="180" cy="${y + 5}" r="2" fill="#3fa34d"/>` : '';
        return { svg: drips + holes + flecks, h: 9 };
      };
    case 'lettuce':
      return (y) => ({ svg: wavy(y, 10, c, 5, 28, 212) + `<path d="M50 ${y + 6}H190" stroke="${a}" stroke-width="2" stroke-dasharray="10 8"/>`, h: 9 });
    case 'tomato':
      return (y) => ({
        svg: [56, 98, 140, 182]
          .map((x) => `<ellipse cx="${x}" cy="${y + 6}" rx="21" ry="7" fill="${c}" stroke="${INK}" stroke-width="3"/><ellipse cx="${x}" cy="${y + 5}" rx="11" ry="3" fill="${a}" opacity=".6"/>`)
          .join(''),
        h: 11,
      });
    case 'pickle':
      return (y) => ({
        svg: [62, 104, 146, 184].map((x) => `<ellipse cx="${x}" cy="${y + 5}" rx="17" ry="6" fill="${c}" stroke="${INK}" stroke-width="3"/><ellipse cx="${x}" cy="${y + 5}" rx="9" ry="2.6" fill="${a}"/>`).join(''),
        h: 10,
      });
    case 'onion':
      return (y) => ({
        svg: [64, 112, 160].map((x) => `<ellipse cx="${x}" cy="${y + 5}" rx="22" ry="6" fill="none" stroke="${INK}" stroke-width="6"/><ellipse cx="${x}" cy="${y + 5}" rx="22" ry="6" fill="none" stroke="${c}" stroke-width="3"/><ellipse cx="${x}" cy="${y + 5}" rx="22" ry="6" fill="none" stroke="${a}" stroke-width="1" stroke-dasharray="4 6"/>`).join(''),
        h: 10,
      });
    case 'peppers':
      return (y) => ({
        svg: [50, 86, 122, 158, 192].map((x, i) => `<rect x="${x - 15}" y="${y}" width="30" height="8" rx="4" fill="${i % 2 ? '#e8553d' : c}" stroke="${INK}" stroke-width="3"/>`).join(''),
        h: 8,
      });
    case 'avocado':
      return (y) => ({
        svg: [66, 112, 158].map((x) => `<path d="M${x - 22} ${y + 8}Q${x} ${y - 6} ${x + 22} ${y + 8}Z" fill="${c}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M${x - 14} ${y + 6}Q${x} ${y - 1} ${x + 14} ${y + 6}" fill="none" stroke="${a}" stroke-width="2"/>`).join(''),
        h: 8,
      });
    case 'mayo':
    case 'mustard':
    case 'chipotle':
      return (y) => ({
        svg: `<path d="M44 ${y + 3}q12 -6 24 0t24 0t24 0t24 0t24 0t24 0t12 0" fill="none" stroke="${INK}" stroke-width="8" stroke-linecap="round"/><path d="M44 ${y + 3}q12 -6 24 0t24 0t24 0t24 0t24 0t24 0t12 0" fill="none" stroke="${c}" stroke-width="4.5" stroke-linecap="round"/>`,
        h: 5,
      });
    case 'salami':
      return (y) => ({
        svg: [52, 92, 132, 172, 196].map((x) => `<ellipse cx="${x}" cy="${y + 6}" rx="22" ry="7" fill="${c}" stroke="${INK}" stroke-width="3"/><circle cx="${x - 6}" cy="${y + 5}" r="2" fill="${a}"/><circle cx="${x + 7}" cy="${y + 7}" r="1.6" fill="${a}"/>`).join(''),
        h: 11,
      });
    default:
      // turkey, ham, roast beef, chicken: folded deli slices
      return (y) => ({ svg: wavy(y, 13, c, 3, 32, 208) + `<path d="M46 ${y + 8}q20 -4 40 0t40 0t40 0" fill="none" stroke="${a}" stroke-width="2.5"/>`, h: 12 });
  }
}

export interface SandwichOptions {
  /** A toothpick with an olive: the sandwich is finished and on its way. */
  pick?: boolean;
}

function breadTop(id: string, y: number, color: string, accent: string): string {
  const dome = (h: number) => `M34 ${y + 30}C34 ${y + 30 - h * 0.8} 60 ${y + 30 - h} 120 ${y + 30 - h}C180 ${y + 30 - h} 206 ${y + 30 - h * 0.8} 206 ${y + 30}Z`;
  const shine = `<path d="M58 ${y + 9}Q120 ${y + 1} 182 ${y + 9}" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="4" stroke-linecap="round"/>`;
  const shape = (d: string) => `<path d="${d}" fill="${color}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
  switch (id) {
    case 'rye':
      return shape(dome(30)) + shine + [70, 104, 140, 170].map((x, i) => `<ellipse cx="${x}" cy="${y + 12 + (i % 2) * 6}" rx="3.2" ry="1.6" fill="${accent}" transform="rotate(${i * 40} ${x} ${y + 12})"/>`).join('');
    case 'wheat':
      return shape(dome(30)) + shine + [64, 92, 120, 148, 176].map((x, i) => `<path d="M${x} ${y + 14 + (i % 2) * 5}l5 -3" stroke="#f3dfb4" stroke-width="2.5" stroke-linecap="round"/>`).join('');
    case 'sourdough':
      // A rounder, taller boule with scoring.
      return shape(dome(40).replace(`M34 ${y + 30}`, `M30 ${y + 30}`).replace(`206 ${y + 30}Z`, `210 ${y + 30}Z`)) +
        [84, 120, 156].map((x) => `<path d="M${x - 10} ${y + 16}Q${x} ${y - 2} ${x + 10} ${y + 16}" fill="none" stroke="${accent}" stroke-width="3" stroke-linecap="round"/>`).join('') +
        `<path d="M56 ${y + 4}Q120 ${y - 8} 184 ${y + 4}" fill="none" stroke="#fff" stroke-opacity=".45" stroke-width="4" stroke-linecap="round"/>`;
    default:
      // Soft white sandwich loaf with a flat-ish top.
      return shape(`M34 ${y + 30}V${y + 14}C34 ${y + 2} 50 ${y} 70 ${y}H170C190 ${y} 206 ${y + 2} 206 ${y + 14}V${y + 30}Z`) + `<path d="M56 ${y + 8}H184" stroke="#fff" stroke-opacity=".6" stroke-width="4" stroke-linecap="round"/><path d="M40 ${y + 22}H200" stroke="${accent}" stroke-opacity=".5" stroke-width="2"/>`;
  }
}

export function sandwichSvg(s: BuiltSandwich, opts: SandwichOptions = {}): string {
  const ids = [...canonical(s.sauces), ...canonical(s.meats), ...canonical(s.cheeses), ...canonical(s.toppings)];
  const out: string[] = [];
  out.push(`<ellipse cx="120" cy="190" rx="100" ry="7" fill="#000" opacity=".18"/><ellipse cx="120" cy="186" rx="104" ry="12" fill="#fff7e8" stroke="${INK}" stroke-width="3"/><ellipse cx="120" cy="184" rx="84" ry="7" fill="#efe2c8"/>`);
  let y = 178;
  const bread = s.bread ? ingredient(s.bread) : null;
  if (bread) {
    y -= 16;
    out.push(`<g class="layer" data-id="${bread.id}"><rect x="34" y="${y}" width="172" height="16" rx="7" fill="${bread.color}" stroke="${INK}" stroke-width="3"/><path d="M42 ${y + 5}H198" stroke="${bread.accent}" stroke-width="2" opacity=".6"/></g>`);
  }
  // Bottom to top, so each layer paints over the one beneath it.
  for (const id of ids) {
    const layer = layerFor(id);
    y -= layer(0).h;
    out.push(`<g class="layer" data-id="${id}">${layer(y).svg}</g>`);
  }
  if (bread) {
    y -= bread.id === 'sourdough' ? 38 : 30;
    const top = bread.id === 'sourdough' ? y + 8 : y;
    out.push(`<g class="layer top" data-id="${bread.id}">${breadTop(bread.id, top, bread.color, bread.accent)}</g>`);
    if (opts.pick) {
      out.push(`<g class="pick"><path d="M120 ${y - 30}V${y + 22}" stroke="#c9a466" stroke-width="3.5" stroke-linecap="round"/><ellipse cx="120" cy="${y - 20}" rx="8" ry="9" fill="#7aa83a" stroke="${INK}" stroke-width="2.5"/><circle cx="120" cy="${y - 22}" r="3" fill="#e8553d"/></g>`);
      y -= 34;
    }
  }
  const topEdge = Math.min(0, y - 6);
  return `<svg class="sandwich" viewBox="0 ${topEdge} 240 ${200 - topEdge}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Your sandwich">${out.join('')}</svg>`;
}

/** Small icon for an ingredient button. */
export function swatchSvg(id: string): string {
  const ing = ingredient(id);
  const c = ing.color;
  const a = ing.accent;
  let inner: string;
  switch (ing.category) {
    case 'bread':
      inner = `<path d="M6 30V16C6 8 12 5 20 5C28 5 34 8 34 16V30Z" fill="${c}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><path d="M11 28V17C11 12 15 10 20 10C25 10 29 12 29 17V28" fill="none" stroke="${a}" stroke-width="2"/>`;
      break;
    case 'meat':
      inner = id === 'salami'
        ? `<circle cx="20" cy="19" r="13" fill="${c}" stroke="${INK}" stroke-width="2.5"/><circle cx="15" cy="16" r="2" fill="${a}"/><circle cx="24" cy="22" r="2" fill="${a}"/><circle cx="22" cy="13" r="1.5" fill="${a}"/>`
        : `<path d="M5 20C5 10 14 6 22 7C31 8 36 15 34 22C32 30 22 33 14 31C8 29 5 25 5 20Z" fill="${c}" stroke="${INK}" stroke-width="2.5"/><path d="M11 20Q20 14 29 20" fill="none" stroke="${a}" stroke-width="2.5"/>`;
      break;
    case 'cheese':
      inner = `<path d="M5 28L33 28L33 13L5 22Z" fill="${c}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>${id === 'swiss' ? `<circle cx="22" cy="22" r="2.5" fill="${a}"/><circle cx="13" cy="25" r="1.6" fill="${a}"/>` : id === 'pepperjack' ? `<circle cx="20" cy="23" r="1.6" fill="${a}"/><circle cx="27" cy="20" r="1.6" fill="#3fa34d"/>` : ''}`;
      break;
    case 'sauce':
      inner = `<path d="M13 32V14L16 7H24L27 14V32Z" fill="${c}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><rect x="17" y="2" width="6" height="6" rx="1" fill="${a}" stroke="${INK}" stroke-width="2"/>`;
      break;
    default:
      inner = {
        lettuce: `<path d="M5 22C5 12 12 6 20 6C28 6 35 12 35 22C30 18 27 26 20 22C14 26 10 18 5 22Z" fill="${c}" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/><path d="M20 8V22" stroke="${a}" stroke-width="2"/>`,
        tomato: `<circle cx="20" cy="19" r="13" fill="${c}" stroke="${INK}" stroke-width="2.5"/><circle cx="20" cy="19" r="7" fill="none" stroke="${a}" stroke-width="2"/><circle cx="16" cy="16" r="1.5" fill="#ffe3a0"/><circle cx="24" cy="21" r="1.5" fill="#ffe3a0"/>`,
        pickle: `<ellipse cx="20" cy="19" rx="15" ry="10" fill="${c}" stroke="${INK}" stroke-width="2.5"/><ellipse cx="20" cy="19" rx="8" ry="4.5" fill="${a}"/>`,
        onion: `<circle cx="20" cy="19" r="13" fill="none" stroke="${INK}" stroke-width="6"/><circle cx="20" cy="19" r="13" fill="none" stroke="${c}" stroke-width="3"/><circle cx="20" cy="19" r="7" fill="none" stroke="${a}" stroke-width="2.5"/>`,
        peppers: `<path d="M8 26C8 14 14 9 20 12C26 9 32 14 32 26C26 30 14 30 8 26Z" fill="${c}" stroke="${INK}" stroke-width="2.5"/><path d="M20 12V5" stroke="${a}" stroke-width="3" stroke-linecap="round"/>`,
        avocado: `<path d="M20 4C27 4 31 14 32 22C33 30 27 34 20 34C13 34 7 30 8 22C9 14 13 4 20 4Z" fill="${c}" stroke="${INK}" stroke-width="2.5"/><circle cx="20" cy="23" r="6" fill="#8a5a3b" stroke="${INK}" stroke-width="2"/>`,
      }[id] ?? '';
  }
  return `<svg viewBox="0 0 40 36" aria-hidden="true">${inner}</svg>`;
}
