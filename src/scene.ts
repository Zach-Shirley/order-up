/**
 * The deli behind the counter: a street window whose sky runs from morning to
 * dusk over the shift, a shelf of jars with the radio the music comes from,
 * the tip jar and the service bell. All hand-written SVG.
 */
import type { Owned } from './perks';

const INK = '#2a1a2e';

export interface Sky {
  top: string;
  bottom: string;
  city: string;
  /** 0 to 1: how lit the building windows and the lamps are. */
  lights: number;
  sunX: number;
  sunY: number;
  /** The sun turns into a moon at the very end of the day. */
  moon: boolean;
}

type Rgb = [number, number, number];
const hex = (h: string): Rgb => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
const mix = (a: string, b: string, t: number): string => {
  const x = hex(a);
  const y = hex(b);
  return '#' + x.map((v, i) => Math.round(v + (y[i] - v) * t).toString(16).padStart(2, '0')).join('');
};

/** Keyframes of the day: [time, sky top, sky bottom, city silhouette, lights]. */
const KEYS: [number, string, string, string, number][] = [
  [0, '#8fd0f5', '#ffe6c2', '#7a6fa8', 0],
  [0.35, '#58b6f2', '#c8ecff', '#6c7fb0', 0],
  [0.7, '#f39a5e', '#ffd98a', '#7a4a78', 0.25],
  [0.88, '#7c4a8f', '#f08a6a', '#3f2a58', 0.8],
  [1, '#241a4a', '#6a3a7a', '#1d1433', 1],
];

/** The sky at progress `t` through the shift (0 = opening, 1 = closing). */
export function skyAt(t: number): Sky {
  const p = Math.min(1, Math.max(0, t));
  let i = 0;
  while (i < KEYS.length - 2 && p > KEYS[i + 1][0]) i++;
  const [t0, top0, bot0, city0, l0] = KEYS[i];
  const [t1, top1, bot1, city1, l1] = KEYS[i + 1];
  const f = (p - t0) / (t1 - t0);
  return {
    top: mix(top0, top1, f),
    bottom: mix(bot0, bot1, f),
    city: mix(city0, city1, f),
    lights: Math.round((l0 + (l1 - l0) * f) * 100) / 100,
    // Across the window left to right, on an arc that sets at the end.
    sunX: Math.round(24 + 150 * p),
    sunY: Math.round(118 - 86 * Math.sin(Math.PI * Math.min(p, 0.94) * 1.02)),
    moon: p > 0.93,
  };
}

function windowSvg(): string {
  const buildings = [
    [14, 96, 22], [38, 78, 18], [58, 104, 26], [86, 70, 20], [108, 92, 24], [134, 82, 16], [152, 100, 34],
  ]
    .map(([x, y, w]) => {
      const lit = [0, 1, 2]
        .map((r) => [0, 1].map((c) => `<rect x="${x + 4 + c * (w / 2 - 1)}" y="${y + 6 + r * 12}" width="${Math.max(3, w / 2 - 6)}" height="5" class="lit"/>`).join(''))
        .join('');
      return `<rect x="${x}" y="${y}" width="${w}" height="${146 - y}" class="city"/>${lit}`;
    })
    .join('');
  return `<svg class="prop prop-window" viewBox="0 0 200 172" aria-hidden="true">
    <defs>
      <linearGradient id="ou-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" class="sky-top"/><stop offset="1" class="sky-bottom"/></linearGradient>
      <clipPath id="ou-glass"><rect x="14" y="14" width="172" height="132" rx="4"/></clipPath>
    </defs>
    <rect x="4" y="4" width="192" height="152" rx="9" fill="#7a4526" stroke="${INK}" stroke-width="3.5"/>
    <g clip-path="url(#ou-glass)">
      <rect x="14" y="14" width="172" height="132" fill="url(#ou-sky)"/>
      <g class="sun"><circle r="15" class="sun-disc"/><circle r="15" cx="7" cy="-5" class="moon-bite"/></g>
      <g class="clouds"><ellipse cx="52" cy="40" rx="22" ry="8"/><ellipse cx="66" cy="34" rx="14" ry="8"/><ellipse cx="150" cy="58" rx="20" ry="7"/></g>
      ${buildings}
      <path d="M14 14L70 14L30 146H14Z" fill="#fff" opacity=".09"/>
    </g>
    <rect x="14" y="14" width="172" height="132" rx="4" fill="none" stroke="${INK}" stroke-width="3"/>
    <path d="M100 14V146M14 78H186" stroke="#7a4526" stroke-width="7"/><path d="M100 14V146M14 78H186" stroke="${INK}" stroke-width="1.5" opacity=".5"/>
    <rect x="0" y="152" width="200" height="14" rx="5" fill="#8d5330" stroke="${INK}" stroke-width="3.5"/>
    <g class="open-sign"><path d="M150 14V26M170 14V26" stroke="${INK}" stroke-width="1.5"/><rect x="136" y="26" width="48" height="24" rx="6" fill="#1c1016" stroke="${INK}" stroke-width="2.5"/><text x="160" y="43" text-anchor="middle">OPEN</text></g>
  </svg>`;
}

function shelfSvg(): string {
  const jar = (x: number, y: number, fill: string, bits: string) =>
    `<rect x="${x}" y="${y - 40}" width="30" height="40" rx="7" fill="#dff3f0" fill-opacity=".5" stroke="${INK}" stroke-width="3"/><rect x="${x + 3}" y="${y - 26}" width="24" height="23" rx="5" fill="${fill}" opacity=".75"/>${bits}<rect x="${x - 2}" y="${y - 46}" width="34" height="8" rx="3" fill="#c2412f" stroke="${INK}" stroke-width="3"/>`;
  const bottle = (x: number, y: number, fill: string) =>
    `<path d="M${x} ${y}V${y - 30}L${x + 4} ${y - 44}H${x + 12}L${x + 16} ${y - 30}V${y}Z" fill="${fill}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><rect x="${x + 4}" y="${y - 52}" width="8" height="8" rx="2" fill="#fff7e8" stroke="${INK}" stroke-width="2.5"/><rect x="${x + 2}" y="${y - 22}" width="12" height="10" rx="2" fill="#fff7e8" opacity=".85"/>`;
  return `<svg class="prop prop-shelf" viewBox="0 0 230 168" aria-hidden="true">
    ${jar(12, 70, '#8fbf4a', '<ellipse cx="22" cy="54" rx="5" ry="8" fill="#5f8a24"/><ellipse cx="33" cy="60" rx="5" ry="7" fill="#5f8a24"/>')}
    ${bottle(56, 70, '#f2c618')}
    ${bottle(78, 70, '#d9622b')}
    ${jar(106, 70, '#e8553d', '<circle cx="116" cy="56" r="5" fill="#b12f22"/><circle cx="127" cy="60" r="5" fill="#b12f22"/>')}
    <path d="M150 70C150 52 160 46 176 46C192 46 202 52 202 70Z" fill="#e8c78f" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M164 52l4 10M176 50l4 10M188 52l4 10" stroke="#b07b3b" stroke-width="2.5" stroke-linecap="round"/>
    <rect x="2" y="70" width="226" height="10" rx="3" fill="#8d5330" stroke="${INK}" stroke-width="3"/>
    <path d="M22 80L14 98M208 80L216 98" stroke="${INK}" stroke-width="3" stroke-linecap="round"/>
    <g class="radio">
      <path d="M54 110L84 92" stroke="${INK}" stroke-width="2.5" stroke-linecap="round"/><circle cx="84" cy="92" r="2.5" fill="${INK}"/>
      <rect x="26" y="110" width="74" height="44" rx="9" fill="#2f9e8f" stroke="${INK}" stroke-width="3"/>
      <circle cx="48" cy="132" r="13" fill="#1f7a6e" stroke="${INK}" stroke-width="2.5"/><circle cx="48" cy="132" r="5" fill="${INK}"/>
      <rect x="68" y="120" width="24" height="9" rx="2" fill="#fff7e8" stroke="${INK}" stroke-width="2"/><path d="M80 120V129" stroke="#e8553d" stroke-width="2"/>
      <circle cx="73" cy="142" r="3.5" fill="#f2b134" stroke="${INK}" stroke-width="2"/><circle cx="86" cy="142" r="3.5" fill="#f2b134" stroke="${INK}" stroke-width="2"/>
      <g class="notes"><path class="note n1" d="M104 104v-14l10-3v13" fill="none" stroke="#ffd6e6" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"/><path class="note n2" d="M112 118v-11" stroke="#fff4c2" stroke-width="2.5" stroke-linecap="round"/></g>
    </g>
    <path d="M150 154L154 128H184L188 154Z" fill="#c2412f" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M169 128C150 120 146 100 152 92C164 96 170 110 169 128ZM169 128C188 120 194 102 188 90C176 96 168 110 169 128ZM169 128C164 108 168 90 172 82C180 96 176 114 169 128Z" fill="#6fae4a" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <rect x="2" y="154" width="226" height="10" rx="3" fill="#8d5330" stroke="${INK}" stroke-width="3"/>
  </svg>`;
}

export function tipJarSvg(): string {
  return `<svg viewBox="0 0 60 74" aria-hidden="true">
    <defs><clipPath id="ou-jar"><path d="M10 22H50V60C50 66 46 70 40 70H20C14 70 10 66 10 60Z"/></clipPath></defs>
    <path d="M10 22H50V60C50 66 46 70 40 70H20C14 70 10 66 10 60Z" fill="#dff3f0" fill-opacity=".55"/>
    <g clip-path="url(#ou-jar)"><g class="coins">${[0, 1, 2, 3, 4, 5, 6, 7]
      .map((i) => `<ellipse cx="${22 + ((i * 7) % 17)}" cy="${66 - i * 5}" rx="11" ry="4" fill="#f2b134" stroke="#b8860b" stroke-width="1.5"/>`)
      .join('')}</g></g>
    <path d="M10 22H50V60C50 66 46 70 40 70H20C14 70 10 66 10 60Z" fill="none" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <rect x="7" y="14" width="46" height="9" rx="3" fill="#fff7e8" fill-opacity=".8" stroke="${INK}" stroke-width="3"/>
    <rect x="16" y="34" width="28" height="14" rx="3" fill="#fff7e8" stroke="${INK}" stroke-width="2"/><text x="30" y="45" text-anchor="middle" font-size="10" font-weight="800" fill="${INK}" font-family="system-ui,sans-serif">TIPS</text>
    <path d="M16 28V56" stroke="#fff" stroke-opacity=".7" stroke-width="3" stroke-linecap="round"/>
  </svg>`;
}

export function bellSvg(): string {
  return `<svg viewBox="0 0 60 44" aria-hidden="true">
    <rect x="6" y="34" width="48" height="8" rx="3" fill="#6b3b22" stroke="${INK}" stroke-width="3"/>
    <path d="M10 34C10 18 20 10 30 10C40 10 50 18 50 34Z" fill="#f2b134" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/>
    <path d="M18 28C18 20 22 16 27 15" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="3" stroke-linecap="round"/>
    <rect x="27" y="3" width="6" height="8" rx="2" fill="#fff7e8" stroke="${INK}" stroke-width="2.5"/>
  </svg>`;
}

/** Everything that hangs on the back wall. */
export function wallHtml(): string {
  return `${windowSvg()}${shelfSvg()}<div class="neon">ORDER<em>UP</em></div><div class="bunting" aria-hidden="true">${Array.from({ length: 9 }, (_, i) => `<i style="--i:${i}"></i>`).join('')}</div><div class="kit-wall" id="kit-wall" aria-hidden="true"></div><div class="lamp lamp-1"></div><div class="lamp lamp-2"></div>`;
}

/** What you've bought, standing on the counter. The tea goes when it has been drunk for the day. */
export function counterKitSvg(owned: Owned, tea: number): string {
  const spear = (x: number, y: number) => `<ellipse cx="${x}" cy="${y}" rx="5" ry="13" fill="#7aa83a" stroke="${INK}" stroke-width="2"/><path d="M${x - 1} ${y - 6}v3M${x + 1} ${y + 2}v3" stroke="#c7e08d" stroke-width="2" stroke-linecap="round"/>`;
  const pickles = `<svg class="kit-pickles" viewBox="0 0 50 62" aria-hidden="true"><rect x="5" y="14" width="40" height="45" rx="9" fill="#dff3f0" fill-opacity=".55"/>${spear(15, 41)}${spear(25, 38)}${spear(35, 42)}<rect x="5" y="14" width="40" height="45" rx="9" fill="none" stroke="${INK}" stroke-width="3"/><rect x="3" y="6" width="44" height="10" rx="3" fill="${owned.pickles > 1 ? '#f2b134' : '#6fae4a'}" stroke="${INK}" stroke-width="3"/><rect x="9" y="27" width="32" height="14" rx="3" fill="#fff7e8" stroke="${INK}" stroke-width="2"/><text x="25" y="38" text-anchor="middle" font-size="10" font-weight="800" fill="${INK}" font-family="system-ui,sans-serif">FREE</text></svg>`;
  const cup = `<svg class="kit-tea" viewBox="0 0 50 50" aria-hidden="true"><path class="steam" d="M17 14c-4-5 4-7 0-12M28 14c-4-5 4-7 0-12" fill="none" stroke="#fff" stroke-opacity=".7" stroke-width="3" stroke-linecap="round"/><path d="M6 19H38V32C38 41 32 46 22 46C12 46 6 41 6 32Z" fill="#8fd3ff" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M38 24h3c7 0 7 12 0 12h-4" fill="none" stroke="${INK}" stroke-width="3"/><path d="M8 22H36" stroke="#a4582b" stroke-width="4"/></svg>`;
  return `${owned.pickles ? pickles : ''}${cup.repeat(Math.max(0, tea))}`;
}

/** What you've bought, hanging under the window: the sign, the double-check clipboard and the shoes. */
export function wallKitSvg(owned: Owned): string {
  const rows = Array.from({ length: Math.min(4, owned.check) }, (_, i) => `<path d="M10 ${20 + i * 8}l2.5 2.5 4-5M21 ${20 + i * 8}h11" fill="none" stroke="#3a9a4f" stroke-width="2.5" stroke-linecap="round"/>`).join('');
  const board = `<svg class="kit-check" viewBox="0 0 42 56" aria-hidden="true"><rect x="3" y="7" width="36" height="46" rx="4" fill="#fff7e8" stroke="${INK}" stroke-width="3"/><rect x="12" y="2" width="18" height="9" rx="2" fill="#8fd3ff" stroke="${INK}" stroke-width="3"/>${rows}</svg>`;
  const sign = `<svg class="kit-sign" viewBox="0 0 92 56" aria-hidden="true"><path d="M22 14L46 3L70 14" fill="none" stroke="${INK}" stroke-width="2.5"/><rect x="3" y="13" width="86" height="40" rx="7" fill="${['#fff7e8', '#ffe27a', '#ffc2d6'][owned.sign - 1] ?? '#fff7e8'}" stroke="${INK}" stroke-width="3"/><text x="46" y="30" text-anchor="middle" font-size="13" font-weight="800" fill="${INK}" font-family="system-ui,sans-serif">SPEAK</text><text x="46" y="45" text-anchor="middle" font-size="13" font-weight="800" fill="#c2412f" font-family="system-ui,sans-serif">${owned.sign > 1 ? 'S L O W L Y' : 'SLOWLY'}</text></svg>`;
  const shoe = (x: number) => `<path d="M${x} 46V24C${x + 6} 24 ${x + 8} 22 ${x + 9} 18L${x + 17} 20C${x + 18} 30 ${x + 26} 32 ${x + 31} 35C${x + 34} 37 ${x + 34} 46 ${x + 34} 46Z" fill="${owned.shoes > 1 ? '#e8553d' : '#5867c9'}" stroke="${INK}" stroke-width="3" stroke-linejoin="round"/><path d="M${x - 1} 46H${x + 35}V51H${x - 1}Z" fill="#fff7e8" stroke="${INK}" stroke-width="3"/>`;
  const shoes = `<svg class="kit-shoes" viewBox="0 0 56 56" aria-hidden="true"><path d="M22 22L28 3L34 22" fill="none" stroke="#fff7e8" stroke-width="2.5"/><g opacity=".85">${shoe(14)}</g>${shoe(5)}</svg>`;
  return `${owned.sign ? sign : ''}${owned.check ? board : ''}${owned.shoes ? shoes : ''}`;
}
