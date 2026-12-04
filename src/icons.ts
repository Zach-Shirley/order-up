/** Small hand-drawn icons for trophies, perks and buttons. 32x32, ink outline, flat fills. */
const I = '#2a1a2e';
const s = (inner: string) => `<svg class="ico" viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="${I}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${inner}</svg>`;

const ICONS: Record<string, string> = {
  bell: s(`<path d="M5 24C5 15 10 9 16 9C22 9 27 15 27 24Z" fill="#f2b134"/><rect x="3" y="24" width="26" height="4" rx="1.5" fill="#8d5330"/><rect x="14" y="4" width="4" height="5" rx="1" fill="#fff7e8"/>`),
  sandwich: s(`<path d="M5 13C5 8 10 6 16 6C22 6 27 8 27 13Z" fill="#e8c78f"/><path d="M4 16q3-3 6 0t6 0t6 0t6 0v2H4Z" fill="#8fd16a"/><rect x="4" y="18" width="24" height="3" fill="#f29aa6"/><rect x="5" y="21" width="22" height="5" rx="2" fill="#e8c78f"/>`),
  crown: s(`<path d="M5 24L3 10l7 6 6-10 6 10 7-6-2 14Z" fill="#f2b134"/><circle cx="16" cy="19" r="2" fill="#e8553d"/>`),
  flame: s(`<path d="M16 3C18 9 25 12 25 19C25 25 21 29 16 29C11 29 7 25 7 19C7 15 10 13 11 9C13 11 14 12 14 14C15 10 15 6 16 3Z" fill="#ef8a3a"/><path d="M16 17C18 20 20 21 20 24C20 26 18 28 16 28C14 28 12 26 12 24C12 21 15 20 16 17Z" fill="#ffe27a"/>`),
  brain: s(`<path d="M16 6C12 3 6 6 7 11C3 13 4 20 8 21C8 26 14 28 16 24C18 28 24 26 24 21C28 20 29 13 25 11C26 6 20 3 16 6Z" fill="#f29ab8"/><path d="M16 6V24M11 12q2 2 5 0M21 17q-2-2-5 0"/>`),
  star: s(`<path d="M16 3l4 8.5 9 1.2-6.6 6.3 1.7 9L16 23.6 7.9 28l1.7-9L3 12.7l9-1.2Z" fill="#ffe27a"/>`),
  eye: s(`<path d="M2 16C6 9 11 6 16 6C21 6 26 9 30 16C26 23 21 26 16 26C11 26 6 23 2 16Z" fill="#fff7e8"/><circle cx="16" cy="16" r="5.5" fill="#5867c9"/><circle cx="16" cy="16" r="2" fill="${I}"/>`),
  calendar: s(`<rect x="4" y="7" width="24" height="21" rx="3" fill="#fff7e8"/><path d="M4 13H28" /><rect x="4" y="7" width="24" height="6" rx="3" fill="#e8553d"/><path d="M10 4V9M22 4V9"/><path d="M10 19h3M16 19h3M22 19h1M10 24h3M16 24h3"/>`),
  medal: s(`<path d="M10 3L16 14L22 3" fill="#5867c9"/><circle cx="16" cy="20" r="8.5" fill="#f2b134"/><path d="M16 15.5l1.5 3 3.3.4-2.4 2.3.6 3.3-3-1.6-3 1.6.6-3.3-2.4-2.3 3.3-.4Z" fill="#fff7e8"/>`),
  stack: s(`<path d="M5 9C5 5 10 4 16 4C22 4 27 5 27 9Z" fill="#e8c78f"/><rect x="5" y="10" width="22" height="3" fill="#8fd16a"/><rect x="5" y="13" width="22" height="3" fill="#ef5a43"/><rect x="5" y="16" width="22" height="3" fill="#f6a531"/><rect x="5" y="19" width="22" height="3" fill="#f29aa6"/><rect x="5" y="22" width="22" height="3" fill="#e9d3f0"/><rect x="5" y="25" width="22" height="4" rx="2" fill="#e8c78f"/>`),
  double: s(`<circle cx="12" cy="16" r="8" fill="#f29aa6"/><circle cx="20" cy="16" r="8" fill="#e9c2a0"/><path d="M9 16q3-3 6 0M17 16q3-3 6 0"/>`),
  heart: s(`<path d="M16 28C7 20 3 15 3 10C3 6 6 4 9.5 4C12 4 14.5 5.5 16 8C17.5 5.5 20 4 22.5 4C26 4 29 6 29 10C29 15 25 20 16 28Z" fill="#ff6b81"/>`),
  quill: s(`<path d="M27 4C17 5 9 12 7 22L11 24C19 22 26 15 27 4Z" fill="#fff7e8"/><path d="M5 28L11 18M11 24l10-10"/>`),
  coin: s(`<circle cx="16" cy="16" r="12" fill="#f2b134"/><circle cx="16" cy="16" r="8" /><path d="M16 11v10M13.5 13.5c0-2 5-2 5 0s-5 1.500-5 3.500s5 2 5 0"/>`),
  clock: s(`<circle cx="16" cy="16" r="12" fill="#fff7e8"/><path d="M16 9v7l5 3"/><circle cx="16" cy="16" r="1.2" fill="${I}"/>`),
  steam: s(`<path d="M6 20H22V25C22 27 20 29 18 29H10C8 29 6 27 6 25Z" fill="#8fd3ff"/><path d="M22 21h3c3 0 3 5 0 5h-3"/><path d="M10 15c-2-3 2-4 0-7M15 15c-2-3 2-4 0-7M20 15c-2-3 2-4 0-7"/>`),
  anger: s(`<path d="M16 3l3 7 7-3-3 7 7 3-7 3 3 7-7-3-3 7-3-7-7 3 3-7-7-3 7-3-3-7 7 3Z" fill="#e0323a"/>`),
  thumb: s(`<path d="M9 5H5V17H9ZM9 16L14 27C17 27 18 25 17 22L16.500 19H24C27 19 27 16 26 14L24 7C23.500 5 22 5 21 5H9Z" fill="#8fd3ff"/>`),
  // Perks
  check: s(`<rect x="6" y="5" width="20" height="24" rx="3" fill="#fff7e8"/><rect x="11" y="3" width="10" height="5" rx="1.500" fill="#8fd3ff"/><path d="M10 18l4 4 8-9" stroke="#3a9a4f" stroke-width="3"/>`),
  register: s(`<path d="M5 17H27L29 28H3Z" fill="#e8553d"/><rect x="8" y="9" width="16" height="8" rx="1.500" fill="#fff7e8"/><path d="M12 13H20"/><rect x="11" y="4" width="10" height="5" rx="1" fill="#8fd16a"/><path d="M8 22H11M14 22H17M20 22H24"/>`),
  ticket: s(`<path d="M4 9H28V14C26 14 25 15 25 16.500S26 19 28 19V24H4V19C6 19 7 18 7 16.500S6 14 4 14Z" fill="#fff7e8"/><path d="M11 13H21M11 17H18M11 21H20"/>`),
  sign: s(`<rect x="4" y="5" width="24" height="15" rx="3" fill="#fff7e8"/><path d="M9 10H23M9 15H19"/><path d="M16 20V28M11 28H21"/>`),
  jar: s(`<path d="M8 11H24V24C24 27 22 29 19 29H13C10 29 8 27 8 24Z" fill="#dff3f0"/><rect x="6" y="6" width="20" height="5" rx="2" fill="#fff7e8"/><ellipse cx="16" cy="25" rx="5" ry="2" fill="#f2b134"/><ellipse cx="14" cy="21" rx="5" ry="2" fill="#f2b134"/><ellipse cx="17" cy="17" rx="5" ry="2" fill="#f2b134"/>`),
  pickles: s(`<ellipse cx="16" cy="16" rx="12" ry="8" fill="#7aa83a" transform="rotate(-25 16 16)"/><ellipse cx="16" cy="16" rx="7" ry="3.500" fill="#c7e08d" transform="rotate(-25 16 16)"/>`),
  tea: s(`<path d="M5 13H23V20C23 25 19 28 14 28C9 28 5 25 5 20Z" fill="#fff7e8"/><path d="M23 15h2c4 0 4 7 0 7h-2"/><path d="M6 15H22" stroke="#a4582b"/><path d="M11 9c-1.500-2 1.500-3 0-5M17 9c-1.500-2 1.500-3 0-5"/>`),
  shoes: s(`<path d="M3 23V16C7 16 9 14 10 10L15 12C16 16 21 17 26 18C29 18.500 29 23 29 23Z" fill="#5867c9"/><path d="M3 23H29V26H3Z" fill="#fff7e8"/><path d="M12 13.500l3-1.500M13.500 16l3-1.500"/>`),
  cookie: s(`<circle cx="16" cy="16" r="12" fill="#d39a6a"/><circle cx="11" cy="12" r="2" fill="#6b3b22"/><circle cx="19" cy="11" r="1.800" fill="#6b3b22"/><circle cx="21" cy="19" r="2" fill="#6b3b22"/><circle cx="13" cy="20" r="2" fill="#6b3b22"/><circle cx="16" cy="15.500" r="1.300" fill="#6b3b22"/>`),
  // UI
  gear: s(`<path d="M16 3l2.200 3.200 3.800-.700.700 3.800L26 11.500 25 15l2 3-3 2.200.300 3.800-3.800.300L18.500 27 16 29l-2.500-2-3.200 1.300-1.500-3.500-3.800-.800.800-3.800L3 17l2-2-1-3.500 3.300-1.500L8 6l3.800.500Z" fill="#d9b9a6"/><circle cx="16" cy="16" r="4.500" fill="#23101b"/>`),
  trophy: s(`<path d="M9 4H23V12C23 17 20 20 16 20C12 20 9 17 9 12Z" fill="#f2b134"/><path d="M9 6H4C4 12 6 14 10 14M23 6H28C28 12 26 14 22 14"/><path d="M16 20V25M10 28H22V25H10Z" fill="#8d5330"/>`),
  book: s(`<path d="M4 7C8 5 12 5 16 8C20 5 24 5 28 7V25C24 23 20 23 16 26C12 23 8 23 4 25Z" fill="#fff7e8"/><path d="M16 8V26"/>`),
  share: s(`<circle cx="8" cy="16" r="4" fill="#f2b134"/><circle cx="24" cy="7" r="4" fill="#f2b134"/><circle cx="24" cy="25" r="4" fill="#f2b134"/><path d="M11.500 14L20.500 9M11.500 18L20.500 23"/>`),
  stopwatch: s(`<circle cx="16" cy="18" r="10" fill="#fff7e8"/><path d="M13 4H19M16 4V8M16 12v6l4 2M24 9l2-2"/>`),
};

export function icon(name: string): string {
  return ICONS[name] ?? ICONS.star;
}
