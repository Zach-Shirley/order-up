/**
 * Procedural customer faces.
 *
 * The look is a two-colour "misregistered print": every big shape has its flat
 * fill knocked a few pixels off its ink outline, like a cheap risograph run.
 * Heads come in angular and soft silhouettes, with mix-and-match hair, noses,
 * eyes and accessories. Expressions swap features and add props (steam,
 * veins, a dropped jaw) for the reactions.
 */
import type { Rng } from './rng';
import { pick } from './rng';
import type { Tier } from './compare';

export type Expression = 'neutral' | 'away' | Tier;

type HeadKind = 'egg' | 'block' | 'pear' | 'pill' | 'gem' | 'heart' | 'bean' | 'wedge';
type HairKind = 'none' | 'bowl' | 'spikes' | 'cloud' | 'bun' | 'part' | 'mohawk' | 'long' | 'flat' | 'afro' | 'pigtails' | 'wave' | 'buzz';
type OutfitKind = 'tee' | 'stripes' | 'hoodie' | 'apron' | 'tie' | 'dots';
/** Special customers wear something that marks them out. */
export type Role = 'critic' | 'regular' | null;
type EyeKind = 'dot' | 'ring' | 'lid';
type NoseKind = 'tri' | 'button' | 'long' | 'hook';
type HatKind = 'none' | 'beanie' | 'cap' | 'band' | 'beret' | 'bucket';

export interface FaceSpec {
  head: HeadKind;
  skin: string;
  hair: HairKind;
  hairColor: string;
  eyes: EyeKind;
  eyeGap: number;
  nose: NoseKind;
  hat: HatKind;
  hatColor: string;
  glasses: 'none' | 'round' | 'square';
  mustache: boolean;
  freckles: boolean;
  earrings: boolean;
  shirt: string;
  outfit: OutfitKind;
  beard: boolean;
  headphones: boolean;
  bow: boolean;
  scarf: boolean;
  /** Seconds of delay before the first blink, so a crowd doesn't blink in unison. */
  blink: number;
  /** Resting mouth: a tiny smile, a flat line or a smirk. */
  rest: 'smile' | 'flat' | 'smirk';
}

const INK = '#2a1a2e';
const SKINS = ['#f6d3b3', '#e9b48e', '#d39a6a', '#b77a4c', '#8f5a36', '#6b4026', '#f2c6a0', '#c98d63', '#fbe0c8', '#a56a43', '#5a3420', '#e3a57c'];
const HAIR = ['#2a1a2e', '#2a1a2e', '#5b3420', '#5b3420', '#a4582b', '#e2b04a', '#d8d1c6', '#7b2d4f', '#3e5c8a', '#c2412f', '#2f8f7f', '#f08fb0'];
const BRIGHT = ['#e8553d', '#2f9e8f', '#f2b134', '#5867c9', '#d65a9a', '#6fae4a', '#ef8a3a', '#8a5cc7'];

const HEADS: Record<HeadKind, { d: string; half: number; eyeY: number }> = {
  egg: { d: 'M100 42C150 42 168 95 166 130C164 172 138 196 100 196C62 196 36 172 34 130C32 95 50 42 100 42Z', half: 66, eyeY: 114 },
  block: { d: 'M62 48H138C158 48 168 60 168 80V160C168 182 156 194 136 194H64C44 194 32 182 32 160V80C32 60 42 48 62 48Z', half: 68, eyeY: 112 },
  pear: { d: 'M100 46C134 46 148 76 152 102C168 126 170 160 158 180C146 194 124 198 100 198C76 198 54 194 42 180C30 160 32 126 48 102C52 76 66 46 100 46Z', half: 62, eyeY: 116 },
  pill: { d: 'M100 36C138 36 156 60 156 96V152C156 182 134 198 100 198C66 198 44 182 44 152V96C44 60 62 36 100 36Z', half: 56, eyeY: 108 },
  gem: { d: 'M100 42L160 90L152 168L100 198L48 168L40 90Z', half: 60, eyeY: 114 },
  heart: { d: 'M100 48C140 38 172 62 168 102C166 142 138 182 100 198C62 182 34 142 32 102C28 62 60 38 100 48Z', half: 66, eyeY: 110 },
  bean: { d: 'M92 42C140 36 166 70 164 112C162 150 150 196 108 198C66 200 38 172 36 130C34 90 50 46 92 42Z', half: 62, eyeY: 114 },
  wedge: { d: 'M70 46H130C146 46 152 56 154 70L168 160C170 184 156 196 136 196H64C44 196 30 184 32 160L46 70C48 56 54 46 70 46Z', half: 62, eyeY: 114 },
};

export function randomFace(rng: Rng): FaceSpec {
  const hat = rng() < 0.38 ? pick(rng, ['beanie', 'cap', 'band', 'beret', 'bucket'] as HatKind[]) : 'none';
  const mustache = rng() < 0.18;
  return {
    head: pick(rng, Object.keys(HEADS) as HeadKind[]),
    skin: pick(rng, SKINS),
    // Tall styles would poke through a hat, so hats only pair with low hair.
    hair: pick(
      rng,
      (hat === 'none'
        ? ['none', 'bowl', 'spikes', 'cloud', 'bun', 'part', 'mohawk', 'long', 'flat', 'afro', 'pigtails', 'wave', 'buzz']
        : ['none', 'bowl', 'part', 'long', 'flat', 'pigtails', 'buzz']) as HairKind[],
    ),
    hairColor: pick(rng, HAIR),
    eyes: pick(rng, ['dot', 'ring', 'lid'] as EyeKind[]),
    eyeGap: 22 + Math.floor(rng() * 10),
    nose: pick(rng, ['tri', 'button', 'long', 'hook'] as NoseKind[]),
    hat,
    hatColor: pick(rng, BRIGHT),
    glasses: rng() < 0.28 ? pick(rng, ['round', 'square'] as const) : 'none',
    mustache,
    freckles: rng() < 0.3,
    earrings: rng() < 0.25,
    shirt: pick(rng, BRIGHT),
    outfit: pick(rng, ['tee', 'tee', 'stripes', 'hoodie', 'apron', 'tie', 'dots'] as OutfitKind[]),
    beard: !mustache && rng() < 0.14,
    headphones: hat === 'none' && rng() < 0.1,
    bow: hat === 'none' && rng() < 0.1,
    scarf: rng() < 0.12,
    blink: Math.round(rng() * 40) / 10,
    rest: pick(rng, ['smile', 'flat', 'smirk'] as const),
  };
}

/** Fill knocked off the outline: the signature print look. */
function riso(d: string, fill: string, dx = 4, dy = 3, width = 3.5): string {
  return `<path d="${d}" fill="${fill}" transform="translate(${dx} ${dy})"/><path d="${d}" fill="none" stroke="${INK}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"/>`;
}

function shade(hex: string, amount: number): string {
  const n = parseInt(hex.slice(1), 16);
  const ch = (shift: number) => Math.max(0, Math.min(255, Math.round(((n >> shift) & 255) * (1 + amount))));
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0')}`;
}

const disc = (x: number, y: number, r: number) => `M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;

function hairBack(f: FaceSpec): string {
  const c = f.hairColor;
  if (f.hair === 'long') return riso('M30 124C24 54 60 30 100 30C140 30 176 54 170 124L178 214H140L136 120H64L60 214H22Z', c, 5, 3);
  if (f.hair === 'afro') return riso(disc(100, 84, 70), c, 5, 3);
  if (f.hair === 'pigtails') {
    return riso(disc(20, 126, 21), c, 3, 2) + riso(disc(180, 126, 21), c, 3, 2) +
      `<circle cx="38" cy="112" r="6" fill="${f.hatColor}" stroke="${INK}" stroke-width="2.5"/><circle cx="162" cy="112" r="6" fill="${f.hatColor}" stroke="${INK}" stroke-width="2.5"/>`;
  }
  return '';
}

function hairFront(f: FaceSpec): string {
  const c = f.hairColor;
  switch (f.hair) {
    case 'none':
      return `<path d="M76 62Q90 54 104 56" fill="none" stroke="#fff" stroke-opacity=".55" stroke-width="5" stroke-linecap="round"/>`;
    case 'bowl':
      return riso('M32 116C28 58 60 32 100 32C140 32 172 58 168 116C154 96 132 86 100 86C68 86 46 96 32 116Z', c);
    case 'spikes':
      return riso('M38 94L44 50L62 72L70 32L88 62L100 22L112 62L130 32L138 72L156 50L162 94C140 76 60 76 38 94Z', c);
    case 'cloud':
      return [
        [52, 72, 22], [74, 50, 24], [102, 42, 26], [130, 50, 24], [150, 72, 22], [40, 100, 15], [160, 100, 15],
      ].map(([x, y, r]) => riso(`M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`, c, 3, 2, 3)).join('');
    case 'bun':
      return riso('M80 26a20 20 0 1 0 40 0a20 20 0 1 0 -40 0Z', c) + riso('M36 98C36 52 66 38 100 38C134 38 164 52 164 98C142 72 58 72 36 98Z', c);
    case 'part':
      return riso('M34 106C30 56 62 36 104 36C146 36 170 62 166 102C150 72 118 62 78 70C60 74 44 86 34 106Z', c);
    case 'mohawk':
      return riso('M88 76L84 40L92 46L94 14L102 34L110 12L112 44L120 38L114 76Z', c);
    case 'long':
      return riso('M34 112C30 56 62 34 100 34C138 34 170 56 166 112C150 80 130 68 112 66C112 76 104 84 92 86C76 88 52 92 34 112Z', c);
    case 'flat':
      return riso('M38 82C42 52 66 40 100 40C134 40 158 52 162 82Z', c);
    case 'afro':
      return riso('M42 100C48 66 74 54 100 54C126 54 152 66 158 100C140 82 60 82 42 100Z', c, 3, 2);
    case 'pigtails':
      return riso('M34 108C30 58 62 36 100 36C138 36 170 58 166 108C152 84 124 70 100 70C76 70 48 84 34 108Z', c);
    case 'wave':
      return riso('M32 110C26 60 60 30 104 34C150 30 176 66 166 108C158 86 150 76 136 72C126 84 104 86 92 76C80 88 56 86 44 96C38 100 34 104 32 110Z', c);
    case 'buzz':
      return `<path d="M40 94C42 56 68 42 100 42C132 42 158 56 160 94C150 72 128 62 100 62C72 62 50 72 40 94Z" fill="${c}" opacity=".85" transform="translate(3 2)"/><path d="M40 94C42 56 68 42 100 42C132 42 158 56 160 94" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`;
  }
}

function hat(f: FaceSpec): string {
  const c = f.hatColor;
  switch (f.hat) {
    case 'none':
      return '';
    case 'beanie':
      return `<g class="hat">${riso('M36 88C36 40 66 24 100 24C134 24 164 40 164 88Z', c)}${riso('M30 80H170V100H30Z', shade(c, -0.18), 3, 2)}${riso('M88 12a12 12 0 1 0 24 0a12 12 0 1 0 -24 0Z', '#fff7e8', 2, 2, 3)}</g>`;
    case 'cap':
      return `<g class="hat">${riso('M38 84C38 42 66 28 100 28C134 28 162 42 162 84Z', c)}${riso('M140 76C160 70 188 74 198 86C180 92 156 90 140 86Z', shade(c, -0.2), 3, 2)}</g>`;
    case 'band':
      return `<g class="hat">${riso('M36 74C60 64 140 64 164 74V90C140 80 60 80 36 90Z', c, 3, 2)}</g>`;
    case 'beret':
      return `<g class="hat">${riso('M34 80C26 42 70 22 108 26C146 28 176 48 164 76C132 62 70 64 34 80Z', c)}<path d="M104 26l6-12" stroke="${INK}" stroke-width="4" stroke-linecap="round"/></g>`;
    case 'bucket':
      return `<g class="hat">${riso('M50 80C50 44 72 30 100 30C128 30 150 44 150 80Z', c)}${riso('M26 86C60 70 140 70 174 86C150 100 50 100 26 86Z', shade(c, -0.18), 3, 2)}</g>`;
  }
}

interface Pt {
  x: number;
  y: number;
}

function eye(f: FaceSpec, p: Pt, expr: Expression, side: -1 | 1): string {
  const { x, y } = p;
  switch (expr) {
    case 'perfect':
      return `<path d="M${x - 10} ${y + 4}Q${x} ${y - 10} ${x + 10} ${y + 4}" fill="none" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`;
    case 'upset':
      return `<circle cx="${x}" cy="${y}" r="13" fill="#fff" stroke="${INK}" stroke-width="3.5"/><circle cx="${x}" cy="${y + 1}" r="4.5" fill="${INK}"/>`;
    case 'outraged':
    case 'meltdown': {
      const r = expr === 'meltdown' ? 25 : 20;
      const veins = [-50, 20, 160, 210]
        .map((deg) => {
          const a = (deg * Math.PI) / 180;
          const x1 = x + Math.cos(a) * r * 0.95;
          const y1 = y + Math.sin(a) * r * 0.95;
          const x2 = x + Math.cos(a) * r * 0.45;
          const y2 = y + Math.sin(a) * r * 0.45;
          return `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${((x1 + x2) / 2 + 3).toFixed(1)} ${((y1 + y2) / 2).toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="#e0323a" stroke-width="1.6" fill="none"/>`;
        })
        .join('');
      return `<g class="bug-eye" style="transform-origin:${x}px ${y}px">${riso(`M${x - r} ${y}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`, '#fff', 2, 2, 4)}${veins}<circle cx="${x}" cy="${y}" r="3" fill="${INK}"/></g>`;
    }
    case 'away':
      return `<ellipse cx="${x + 5}" cy="${y}" rx="5" ry="7" fill="${INK}"/>`;
    default:
      break;
  }
  // neutral / meh: the face's own eye style
  const squint = expr === 'meh' && side === 1;
  if (f.eyes === 'dot') {
    return squint
      ? `<path d="M${x - 7} ${y}H${x + 7}" stroke="${INK}" stroke-width="5" stroke-linecap="round"/>`
      : `<ellipse cx="${x}" cy="${y}" rx="5.5" ry="7.5" fill="${INK}"/><circle cx="${x + 2}" cy="${y - 3}" r="1.8" fill="#fff"/>`;
  }
  const lid = f.eyes === 'lid' || squint;
  return `<circle cx="${x}" cy="${y}" r="10" fill="#fff" stroke="${INK}" stroke-width="3"/><circle cx="${x + 1}" cy="${y + 1}" r="4.5" fill="${INK}"/>${
    lid ? `<path d="M${x - 11} ${y}A11 11 0 0 1 ${x + 11} ${y}Z" fill="${shade(f.skin, -0.12)}" stroke="${INK}" stroke-width="3"/>` : ''
  }`;
}

function brow(p: Pt, expr: Expression, side: -1 | 1): string {
  const { x, y } = p;
  let d: string;
  switch (expr) {
    case 'perfect':
      d = `M${x - 9} ${y - 22}Q${x} ${y - 28} ${x + 9} ${y - 22}`;
      break;
    case 'meh':
      d = side === -1 ? `M${x - 10} ${y - 26}Q${x} ${y - 32} ${x + 10} ${y - 24}` : `M${x - 10} ${y - 18}H${x + 10}`;
      break;
    case 'upset':
      d = `M${x - 10} ${y - 26}Q${x} ${y - 34} ${x + 10} ${y - 26}`;
      break;
    case 'outraged':
    case 'meltdown': {
      const r = expr === 'meltdown' ? 25 : 20;
      // Inner ends dive down: classic furious V.
      d = side === -1 ? `M${x - 14} ${y - r - 14}L${x + 14} ${y - r + 2}` : `M${x - 14} ${y - r + 2}L${x + 14} ${y - r - 14}`;
      break;
    }
    default:
      d = `M${x - 9} ${y - 20}H${x + 9}`;
  }
  return `<path d="${d}" fill="none" stroke="${INK}" stroke-width="5.5" stroke-linecap="round"/>`;
}

function nose(f: FaceSpec, y: number): string {
  const fill = shade(f.skin, -0.14);
  switch (f.nose) {
    case 'tri':
      return riso(`M100 ${y - 14}L110 ${y + 6}H92Z`, fill, 2, 2, 3);
    case 'button':
      return riso(`M92 ${y}a8 7 0 1 0 16 0a8 7 0 1 0 -16 0Z`, fill, 2, 2, 3);
    case 'long':
      return riso(`M98 ${y - 18}C104 ${y - 6} 114 ${y + 2} 110 ${y + 8}C104 ${y + 11} 96 ${y + 8} 96 ${y + 4}Z`, fill, 2, 2, 3);
    case 'hook':
      return `<path d="M104 ${y - 16}C96 ${y - 2} 92 ${y + 6} 102 ${y + 8}" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`;
  }
}

function mouth(f: FaceSpec, expr: Expression, y: number): string {
  switch (expr) {
    case 'perfect':
      return riso(`M78 ${y - 4}H122C122 ${y + 18} 110 ${y + 26} 100 ${y + 26}C90 ${y + 26} 78 ${y + 18} 78 ${y - 4}Z`, INK, 0, 0, 3) +
        `<path d="M90 ${y + 18}Q100 ${y + 12} 110 ${y + 18}Q106 ${y + 24} 100 ${y + 24}Q94 ${y + 24} 90 ${y + 18}Z" fill="#e8607a"/>` +
        `<path d="M81 ${y - 2}H119V${y + 3}H81Z" fill="#fff"/>`;
    case 'meh':
      return `<path d="M86 ${y + 4}Q94 ${y} 100 ${y + 4}T116 ${y}" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`;
    case 'upset':
      return `<ellipse cx="100" cy="${y + 6}" rx="9" ry="12" fill="${INK}"/><ellipse cx="100" cy="${y + 12}" rx="5" ry="4" fill="#e8607a"/>`;
    case 'outraged':
      // The jaw literally drops past the chin.
      return riso(`M76 ${y - 2}C76 ${y + 40} 84 ${y + 70} 100 ${y + 70}C116 ${y + 70} 124 ${y + 40} 124 ${y - 2}Z`, f.skin, 3, 2) +
        `<path d="M84 ${y + 2}C84 ${y + 36} 90 ${y + 60} 100 ${y + 60}C110 ${y + 60} 116 ${y + 36} 116 ${y + 2}Z" fill="${INK}"/>` +
        `<ellipse cx="100" cy="${y + 50}" rx="10" ry="7" fill="#e8607a"/>`;
    case 'meltdown': {
      const teeth = Array.from({ length: 6 }, (_, i) => {
        const x = 74 + i * 9;
        return `<path d="M${x} ${y}L${x + 4.5} ${y + 9}L${x + 9} ${y}Z" fill="#fff"/>`;
      }).join('');
      return riso(`M66 ${y - 4}H134C136 ${y + 44} 122 ${y + 78} 100 ${y + 78}C78 ${y + 78} 64 ${y + 44} 66 ${y - 4}Z`, f.skin, 3, 2) +
        `<path d="M72 ${y}H128C128 ${y + 38} 118 ${y + 66} 100 ${y + 66}C82 ${y + 66} 72 ${y + 38} 72 ${y}Z" fill="${INK}"/>` +
        teeth + `<ellipse cx="100" cy="${y + 54}" rx="14" ry="8" fill="#e8607a"/>`;
    }
    case 'away':
      return `<path d="M92 ${y + 4}H108" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`;
    default:
      if (f.rest === 'smile') return `<path d="M88 ${y}Q100 ${y + 10} 112 ${y}" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`;
      if (f.rest === 'smirk') return `<path d="M88 ${y + 4}Q104 ${y + 6} 114 ${y - 3}" fill="none" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`;
      return `<path d="M89 ${y + 3}H111" stroke="${INK}" stroke-width="4.5" stroke-linecap="round"/>`;
  }
}

function steam(half: number, eyeY: number): string {
  const puff = (x: number, y: number, dir: -1 | 1, i: number) =>
    `<g class="steam steam-${i}" style="--dx:${dir * 26}px"><path d="M${x - 10} ${y}a10 9 0 1 1 8 -9a9 9 0 1 1 14 4a8 8 0 1 1 -4 14a10 10 0 1 1 -18 -9Z" fill="#fff" stroke="${INK}" stroke-width="3"/></g>`;
  const y = eyeY + 6;
  return [
    puff(100 - half - 18, y, -1, 1),
    puff(100 + half + 18, y, 1, 1),
    puff(100 - half - 14, y - 4, -1, 2),
    puff(100 + half + 14, y - 4, 1, 2),
    puff(100 - half - 10, y + 2, -1, 3),
    puff(100 + half + 10, y + 2, 1, 3),
  ].join('');
}

const BODY = 'M14 262C18 226 56 204 100 204C144 204 182 226 186 262Z';

function outfit(f: FaceSpec, role: Role): string {
  const c = f.shirt;
  const dark = shade(c, -0.22);
  const light = shade(c, 0.25);
  const clip = `<defs><clipPath id="ou-body"><path d="${BODY}" transform="translate(5 3)"/></clipPath></defs>`;
  const outline = `<path d="${BODY}" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`;
  const fill = `<path d="${BODY}" fill="${c}" transform="translate(5 3)"/>`;
  const vneck = `<path d="M84 206L100 228L116 206" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/>`;
  let inner = '';
  let over = vneck;
  switch (f.outfit) {
    case 'stripes':
      inner = [220, 234, 248].map((y) => `<path d="M0 ${y}H200" stroke="${light}" stroke-width="7"/>`).join('');
      break;
    case 'dots':
      inner = [[40, 244], [66, 226], [92, 246], [118, 232], [144, 246], [166, 232], [60, 256], [128, 256]]
        .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="5" fill="${light}"/>`)
        .join('');
      break;
    case 'hoodie':
      inner = `<path d="M60 262C62 236 82 222 100 228C118 222 138 236 140 262Z" fill="${dark}" opacity=".5"/>`;
      over = `<path d="M70 210C84 226 116 226 130 210" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/><path d="M88 222V246M112 222V246" stroke="#fff7e8" stroke-width="3.5" stroke-linecap="round"/><circle cx="88" cy="248" r="3" fill="#fff7e8"/><circle cx="112" cy="248" r="3" fill="#fff7e8"/>`;
      break;
    case 'apron':
      over = vneck + `<path d="M74 262V232H126V262" fill="#fff7e8" stroke="${INK}" stroke-width="3.5" stroke-linejoin="round"/><path d="M76 232L88 208M124 232L112 208" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/><path d="M90 244H110" stroke="${dark}" stroke-width="3" stroke-linecap="round"/>`;
      break;
    case 'tie':
      over = `<path d="M80 208L100 222L120 208L112 204H88Z" fill="#fff7e8" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M96 222H104L108 248L100 258L92 248Z" fill="${shade(f.hatColor, -0.1)}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>`;
      break;
    default:
      break;
  }
  if (role === 'critic') {
    // Bow tie and a little press pass.
    over = `<path d="M80 208L100 220L120 208L112 204H88Z" fill="#fff7e8" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M100 222L84 212V234ZM100 222L116 212V234Z" fill="#c2412f" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><circle cx="100" cy="223" r="4" fill="#c2412f" stroke="${INK}" stroke-width="2.5"/><path d="M134 232h22v18h-22z" fill="#fff7e8" stroke="${INK}" stroke-width="2.5"/><path d="M138 238h14M138 244h9" stroke="${INK}" stroke-width="2"/>`;
  }
  if (role === 'regular') {
    over += `<path d="M146 240c-5-7-14-1-8 6l8 8 8-8c6-7-3-13-8-6Z" fill="#ff6b81" stroke="${INK}" stroke-width="2.5" stroke-linejoin="round"/>`;
  }
  return `<g class="body">${clip}${fill}<g clip-path="url(#ou-body)">${inner}</g>${outline}${over}</g>`;
}

export interface FaceOptions {
  role?: Role;
}

/** Full customer: shoulders, head and features, as an SVG string. */
export function faceSvg(f: FaceSpec, expr: Expression = 'neutral', opts: FaceOptions = {}): string {
  const role = opts.role ?? null;
  const head = HEADS[f.head];
  const ey = head.eyeY;
  const left = { x: 100 - f.eyeGap, y: ey };
  const right = { x: 100 + f.eyeGap, y: ey };
  const noseY = ey + 26;
  const mouthY = ey + 48;
  const furious = expr === 'outraged' || expr === 'meltdown';
  const skin = expr === 'meltdown' ? '#e8553d' : f.skin;
  const earL = 100 - head.half;
  const earR = 100 + head.half;
  const wide = head.half / 62;
  const scaleX = (inner: string) => `<g transform="translate(100 0) scale(${wide.toFixed(3)} 1) translate(-100 0)">${inner}</g>`;

  const parts: string[] = [];
  if (f.outfit === 'hoodie') parts.push(riso('M50 222C36 168 164 168 150 222Z', shade(f.shirt, -0.12), 4, 3));
  parts.push(outfit(f, role));
  parts.push(`<path d="M86 186H114V210H86Z" fill="${shade(f.skin, -0.15)}"/>`);
  if (f.scarf && role !== 'critic') {
    parts.push(riso('M66 198C84 210 116 210 134 198L138 216C116 228 84 228 62 216Z', f.hatColor, 3, 2) + riso('M118 220L132 216L138 250L122 252Z', shade(f.hatColor, -0.15), 3, 2));
  }
  parts.push(hairBack(f));
  parts.push(riso(`M${earL - 8} ${ey + 10}a10 13 0 1 0 20 0a10 13 0 1 0 -20 0Z`, skin, 2, 2, 3));
  parts.push(riso(`M${earR - 12} ${ey + 10}a10 13 0 1 0 20 0a10 13 0 1 0 -20 0Z`, skin, 2, 2, 3));
  if (f.earrings) {
    parts.push(`<circle cx="${earL - 2}" cy="${ey + 28}" r="4.5" fill="#f2b134" stroke="${INK}" stroke-width="2.5"/><circle cx="${earR + 2}" cy="${ey + 28}" r="4.5" fill="#f2b134" stroke="${INK}" stroke-width="2.5"/>`);
  }
  parts.push(`<g class="head">`);
  parts.push(riso(head.d, skin, 5, 4));
  if (expr === 'meltdown') {
    // Rising heat: the forehead goes darker than the cheeks.
    parts.push(
      `<defs><linearGradient id="ou-heat" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9e1424" stop-opacity=".75"/><stop offset=".6" stop-color="#9e1424" stop-opacity="0"/></linearGradient></defs><path d="${head.d}" fill="url(#ou-heat)" transform="translate(5 4)"/>`,
    );
  }
  if (f.freckles) {
    for (const [dx, dy] of [[-8, 0], [-2, 5], [-12, 6], [8, 0], [2, 5], [12, 6]]) {
      parts.push(`<circle cx="${100 + (dx < 0 ? -f.eyeGap : f.eyeGap) + dx}" cy="${ey + 22 + dy}" r="2" fill="${shade(f.skin, -0.3)}"/>`);
    }
  }
  if (expr === 'perfect' || expr === 'neutral') {
    const op = expr === 'perfect' ? 0.55 : 0.22;
    parts.push(`<ellipse cx="${left.x - 6}" cy="${ey + 24}" rx="10" ry="6" fill="#ff7a8a" opacity="${op}"/><ellipse cx="${right.x + 6}" cy="${ey + 24}" rx="10" ry="6" fill="#ff7a8a" opacity="${op}"/>`);
  }
  if (f.beard && !furious) {
    parts.push(
      scaleX(
        riso(
          `M40 ${ey + 22}C42 ${ey + 70} 68 ${ey + 96} 100 ${ey + 96}C132 ${ey + 96} 158 ${ey + 70} 160 ${ey + 22}C148 ${ey + 46} 124 ${ey + 36} 100 ${ey + 36}C76 ${ey + 36} 52 ${ey + 46} 40 ${ey + 22}Z`,
          f.hairColor,
          3,
          2,
        ),
      ),
    );
  }
  parts.push(hairFront(f));
  if (expr === 'neutral') {
    // Two mouths: the resting one, and an open one that CSS flips to while they talk.
    parts.push(`<g class="mouth-rest">${mouth(f, expr, mouthY)}</g><g class="mouth-talk"><ellipse cx="100" cy="${mouthY + 5}" rx="9" ry="8" fill="${INK}"/><ellipse cx="100" cy="${mouthY + 9}" rx="5" ry="3" fill="#e8607a"/></g>`);
  } else {
    parts.push(mouth(f, expr, mouthY));
  }
  parts.push(nose(f, noseY));
  if (f.mustache && !furious) {
    parts.push(riso(`M78 ${noseY + 14}C86 ${noseY + 6} 96 ${noseY + 8} 100 ${noseY + 12}C104 ${noseY + 8} 114 ${noseY + 6} 122 ${noseY + 14}C112 ${noseY + 20} 104 ${noseY + 18} 100 ${noseY + 16}C96 ${noseY + 18} 88 ${noseY + 20} 78 ${noseY + 14}Z`, f.hairColor, 2, 2, 3));
  }
  const blinks = expr === 'neutral' || expr === 'meh';
  parts.push(`<g class="eyes${blinks ? ' blink' : ''}" style="animation-delay:${f.blink}s">${eye(f, left, expr, -1)}${eye(f, right, expr, 1)}</g>`);
  parts.push(brow(left, expr, -1), brow(right, expr, 1));
  if (f.glasses !== 'none' && role !== 'critic') {
    const lens = (p: Pt) =>
      f.glasses === 'round'
        ? `<circle cx="${p.x}" cy="${p.y}" r="15" fill="#bfe3ff" fill-opacity=".18" stroke="${INK}" stroke-width="3.5"/>`
        : `<rect x="${p.x - 15}" y="${p.y - 12}" width="30" height="24" rx="4" fill="#bfe3ff" fill-opacity=".18" stroke="${INK}" stroke-width="3.5"/>`;
    parts.push(`<g class="glasses">${lens(left)}${lens(right)}<path d="M${left.x + 15} ${ey}H${right.x - 15}" stroke="${INK}" stroke-width="3.5"/></g>`);
  }
  if (role === 'critic') {
    // A monocle on a chain. It pops off with everything else when they lose it.
    parts.push(`<g class="glasses"><circle cx="${right.x}" cy="${ey}" r="16" fill="#bfe3ff" fill-opacity=".22" stroke="#d9a520" stroke-width="4"/><circle cx="${right.x}" cy="${ey}" r="16" fill="none" stroke="${INK}" stroke-width="1.5"/><path d="M${right.x + 12} ${ey + 11}C${right.x + 30} ${ey + 40} ${right.x + 20} ${ey + 70} ${right.x + 6} ${ey + 92}" fill="none" stroke="#d9a520" stroke-width="2.5" stroke-dasharray="3 3"/></g>`);
  }
  if (expr === 'upset' || expr === 'outraged') {
    parts.push(`<path class="sweat" d="M${right.x + 26} ${ey - 26}C${right.x + 20} ${ey - 14} ${right.x + 22} ${ey - 6} ${right.x + 28} ${ey - 6}C${right.x + 34} ${ey - 6} ${right.x + 36} ${ey - 14} ${right.x + 26} ${ey - 26}Z" fill="#8fd3ff" stroke="${INK}" stroke-width="2.5"/>`);
  }
  parts.push(`</g>`);
  if (f.bow) {
    parts.push(`<g class="hat"><path d="M136 56L116 44V70ZM136 56L156 44V70Z" fill="${f.hatColor}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><circle cx="136" cy="57" r="5" fill="${shade(f.hatColor, -0.2)}" stroke="${INK}" stroke-width="2.5"/></g>`);
  }
  if (f.headphones) {
    parts.push(
      `<g class="hat"><path d="M${earL - 2} ${ey + 4}C${earL - 6} 14 ${earR + 6} 14 ${earR + 2} ${ey + 4}" fill="none" stroke="${INK}" stroke-width="9" stroke-linecap="round"/><path d="M${earL - 2} ${ey + 4}C${earL - 6} 14 ${earR + 6} 14 ${earR + 2} ${ey + 4}" fill="none" stroke="${f.hatColor}" stroke-width="4" stroke-linecap="round"/>` +
        riso(`M${earL - 14} ${ey - 8}h14a4 4 0 0 1 4 4v28a4 4 0 0 1 -4 4h-14a4 4 0 0 1 -4 -4v-28a4 4 0 0 1 4 -4Z`, f.hatColor, 2, 2, 3) +
        riso(`M${earR} ${ey - 8}h14a4 4 0 0 1 4 4v28a4 4 0 0 1 -4 4h-14a4 4 0 0 1 -4 -4v-28a4 4 0 0 1 4 -4Z`, f.hatColor, 2, 2, 3) +
        `</g>`,
    );
  }
  parts.push(hat(f));
  if (furious) {
    parts.push(`<g class="anger"><path d="M150 40l8 12 12-8-6 14 14 4-14 4 6 14-12-8-8 12-2-14-14 2 10-10-10-10 14 2Z" fill="#e0323a" stroke="${INK}" stroke-width="2.5"/></g>`);
  }
  if (expr === 'meltdown') parts.push(steam(head.half, ey));
  if (expr === 'perfect') {
    parts.push(`<g class="sparkle"><path d="M168 60l4 10 10 4-10 4-4 10-4-10-10-4 10-4Z" fill="#ffe27a" stroke="${INK}" stroke-width="2.5"/><path d="M30 76l3 7 7 3-7 3-3 7-3-7-7-3 7-3Z" fill="#ffe27a" stroke="${INK}" stroke-width="2.5"/></g>`);
  }
  return `<svg class="face expr-${expr}" viewBox="-30 -40 260 304" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${parts.join('')}</svg>`;
}

/** Head-only thumbnail for the waiting line. */
export function thumbSvg(f: FaceSpec, expr: Expression = 'away', opts: FaceOptions = {}): string {
  return faceSvg(f, expr, opts).replace('viewBox="-30 -40 260 304"', 'viewBox="6 6 188 206"');
}
