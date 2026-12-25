// Original drawings: playing pieces, square icons, skyline.
(() => {
const svg = (b, v = '0 0 32 32') => `<svg viewBox="${v}" aria-hidden="true">${b}</svg>`;
const L = 'fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"', F = 'fill="currentColor"';
const token = {
  bike: `<g ${L}><circle cx="8" cy="21" r="5.5"/><circle cx="24" cy="21" r="5.5"/><path d="M8 21l5-9h8l3 9M13 12l4 9 4-9M8 21h9M11 12h4M21 12l-1-4h4"/></g>`,
  scooter: `<g ${L}><circle cx="7" cy="26" r="2.6"/><circle cx="25" cy="26" r="2.6"/><path d="M10 25h9l3-4M24.500 23L20 5h-5"/></g>`,
  rickshaw: `<g ${L}><circle cx="10" cy="24" r="5"/><circle cx="26" cy="25" r="3.600"/><path d="M15 23l11 2-3-12h5"/></g><path ${F} d="M2 13C3 5 12 2 19 8l-3 2v8H4z"/>`,
  moto: `<g ${L}><circle cx="7" cy="23" r="4.800"/><circle cx="25" cy="23" r="4.800"/><path d="M25 23L20 9h-4"/></g><path ${F} d="M3 14h9l3 2 6-4 3 6-5 6h-8l-2-6z"/>`,
  car: `<path ${F} fill-rule="evenodd" d="M2 21v-5l4-2 4-7h11l4 7 5 2v5zM11 9l-2.500 5H15V9zm6 0v5h5.500L20 9z"/><circle ${F} cx="9" cy="23" r="3.500"/><circle ${F} cx="23" cy="23" r="3.500"/>`,
  stroller: `<path ${F} d="M10 14h18a9 9 0 0 1-9 8h-3a7 7 0 0 1-6-8zM18 12V3a10 10 0 0 1 10 9z"/><g ${L}><path d="M4 7h4l3 8M15 22l-2 3M22 22l2 3"/><circle cx="12" cy="27" r="1.800"/><circle cx="25" cy="27" r="1.800"/></g>`,
  dog: `<path ${F} d="M3 8l4 5h12l2-7 3-2 1 3 5 2v4h-5l-1 5v10h-4v-8h-8v8H8V18l-3-2z"/>`,
  surf: `<path ${F} d="M25 2c4 8-2 21-15 28C3 23 11 6 25 2z"/><path d="M22 7L10 26" stroke="#fff" stroke-width="2" opacity=".75"/>`,
};
const icon = {
  start: `<path ${F} d="M12 3h8l7 26H5z"/><path d="M16 6v4M16 14v4M16 22v5" stroke="#fff" stroke-width="2"/>`,
  train: `<path ${F} fill-rule="evenodd" d="M9 3h14a4 4 0 0 1 4 4v13a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zm0 4v7h14V7zm1 10v3h3v-3zm9 0v3h3v-3z"/><path ${L} d="M10 25l-3 4M22 25l3 4"/>`,
  show: `<path ${F} fill-rule="evenodd" d="M4 5c8 3 16 3 24 0v11c0 7-6 12-12 13C10 28 4 23 4 16zm5 7v3h5v-3zm9 0v3h5v-3zm-8 7c3 5 9 5 12 0z"/>`,
  h: `<path ${F} fill-rule="evenodd" d="M6 3h15v26H6zm10 12v3h3v-3z"/><path ${L} d="M23 16h7M27 12l4 4-4 4"/>`,
  k: `<path ${F} fill-rule="evenodd" d="M3 5h26v17H15l-7 7v-7H3zm5 5v2h16v-2zm0 5v2h11v-2z"/>`,
  tax: `<path ${F} fill-rule="evenodd" d="M6 3h20v26l-3-2-4 2-3-2-3 2-4-2-3 2zm4 6v2h12V9zm0 5v2h12v-2zm0 5v2h7v-2z"/>`,
  jail: `<path ${L} d="M16 29V25M16 25a9 9 0 1 1 9-9 6 6 0 1 1-12 0 3 3 0 0 1 6 0"/>`,
  parking: `<path ${F} fill-rule="evenodd" d="M4 3h24v26H4zm7 5v16h4v-5h3a5.500 5.500 0 0 0 0-11zm4 3.500h2.500a2 2 0 0 1 0 4H15z"/>`,
  tojail: `<path ${L} d="M4 26h8v-7h7v-7h9M22 6l6 6-6 6"/>`,
};
const house = (x, y, w, h, c) => `<path fill="${c}" d="M${x} ${y}h${w}v${h}h-${w}z"/><path fill="#14263f" opacity=".12" d="M${x + w * .7} ${y}h${w * .3}v${h}h-${w * .3}z"/>` +
  Array.from({ length: Math.floor(h / 26) }, (_, i) => `<path fill="#0b6f86" d="M${x + 8} ${y + 9 + i * 26}h${w * .5}v8h-${w * .5}z"/><path fill="#fff" d="M${x - 5} ${y + 18 + i * 26}h${w * .62}q6 0 6 7h-${w * .62 + 6}z"/>`).join('');
const palm = (x, y) => `<path d="M${x} ${y}q5-30 0-58" stroke="#7a4d2b" stroke-width="6" fill="none"/><path fill="#1f8a4c" d="M${x} ${y - 58}q-22-14-34 6 18-8 34-6zM${x} ${y - 58}q22-14 34 6-18-8-34-6zM${x} ${y - 58}q-10-24-28-20 16 4 28 20zM${x} ${y - 58}q10-24 28-20-16 4-28 20z"/>`;
// people on the promenade: feet at 0,0, facing right
const ln = (d, c, w) => `<path d="${d}" stroke="${c}" stroke-width="${w}" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const legs = c => `<g class="lg1">${ln('M0-14L0-1', c, 3.5)}</g><g class="lg2">${ln('M0-14L0-1', c, 3.5)}</g>`;
const body = (shirt, skin, hair, pants) => `${legs(pants)}${ln('M0-25V-16', shirt, 8)}<circle cx="0" cy="-34" r="4.6" fill="${skin}"/><path d="M-4.800-34a4.800 4.800 0 0 1 9-2.500z" fill="${hair}"/>`;
const dog = (x, c) => `<g transform="translate(${x} 0)"><path fill="${c}" d="M-9-10h12l2-4 3-1 1 3 3 1v3h-4v3h-17z"/>${ln('M-9-9l-4-4', c, 2)}<g class="lg1">${ln('M-6-6V-1M4-6V-1', c, 2.4)}</g></g>`;
const folk = {
  walk: (a, b, c, d) => body(a, b, c, d) + ln('M0-24l4 7', a, 3),
  dog: (a, b, c, d, e) => body(a, b, c, d) + ln('M0-24l7 6', a, 3) + ln('M7-18L20-11', '#14263f', 1) + dog(27, e),
  run: (a, b, c, d) => `<g transform="rotate(9)">${body(a, b, c, d)}${ln('M0-24l5 5 4-4M0-24l-5 5', a, 3)}</g>`,
  bike: (a, b, c, d) => `<g fill="none" stroke="#14263f" stroke-width="2"><circle cx="-10" cy="-7" r="6.500"/><circle cx="11" cy="-7" r="6.500"/><path d="M-10-7l5-9h12l4 9M-5-16l5 9 7-9M7-16l-1-5h4"/></g>${ln('M-5-19L1-13L0-6', d, 3.500)}${ln('M-4-20L0-30', a, 8)}${ln('M0-29L8-21', a, 3)}<circle cx="3" cy="-39" r="4.600" fill="${b}"/><path d="M-2-39a5 5 0 0 1 10 0z" fill="${c}"/>`,
};
// The shore road: from the far end of the bay, round the beach, and off to the right.
const ROAD = 'M161 408C160 450 205 497 270 525S430 549 660 549', still = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion:reduce)').matches;
// kind, looks, seconds to cross, starting point 0..1, direction (1 = towards the right), distance from the middle of the road
const crowd = [['dog', ['#d6336c', '#f0c3a0', '#3b2416', '#14263f', '#7a4a12'], 66, .5, 1, -4], ['bike', ['#1450a8', '#c98d63', '#e63946', '#38424f'], 27, .25, -1, -1], ['run', ['#ff6b4a', '#8a5a3c', '#1c1410', '#0b6f86'], 36, .7, 1, 4], ['walk', ['#2b8a3e', '#f0c3a0', '#b5651d', '#52627a'], 76, .3, -1, 1], ['walk', ['#6741d9', '#c98d63', '#14263f', '#14263f'], 76, .325, -1, 5],
  ['bike', ['#ffc53d', '#f0c3a0', '#1450a8', '#14263f'], 30, .1, 1, 7], ['dog', ['#0b7285', '#8a5a3c', '#1c1410', '#7a4a12', '#fff8ec'], 62, .12, -1, 8], ['run', ['#e0369a', '#f0c3a0', '#7a4a12', '#14263f'], 38, .55, -1, -3], ['walk', ['#c2410c', '#f0c3a0', '#d9d2c2', '#38424f'], 82, .8, 1, 6]];
const people = crowd.sort((a, b) => a[5] - b[5]).map(([k, c, t, at, dir, y], i) => { const man = `<g class="${k}" transform="translate(0 ${y}) scale(${dir} 1)">${folk[k](...c)}</g>`, far = dir > 0, tm = `dur="${t}s" begin="-${(t * at).toFixed(1)}s" repeatCount="indefinite"`;
  return still ? `<g transform="translate(${300 + i * 34} ${540 + i % 2 * 6})">${man}</g>` : `<g><animateMotion path="${ROAD}" calcMode="linear" keyTimes="0;1" keyPoints="${far ? '0;1' : '1;0'}" ${tm}/><g><animateTransform attributeName="transform" type="scale" values="${far ? '.3;1;1' : '1;1;.3'}" keyTimes="${far ? '0;.34;1' : '0;.66;1'}" ${tm}/>${man}</g></g>`; }).join('');
// detached breakwaters: short piles of boulders in the water, parallel to the beach
const pile = (x, y, w, k0) => { let o = `<path d="M-9 3q${w / 2 + 9}-7 ${w + 18} 0" stroke="#fff" stroke-width="4" fill="none" opacity=".8" stroke-linecap="round"/>`; const n = Math.round(w / 13);
  for (const [r, m, Y] of [[0, n, 0], [1, n - 2, -8]]) for (let i = 0; i < m; i++) { const k = (i * 7 + r * 3) % 5, X = (i + r) * w / n + r * 2, h = 10 + k; o += `<path fill="${['#b9aa92', '#a29480', '#cbbda4', '#94866f', '#b0a088'][k]}" d="M${X} ${Y}l${2 + k * .5}-${h - 3} ${6 + k * .4}-3 5 ${4 + k * .5} 2 ${h - 5}z"/>`; } return `<g transform="translate(${x} ${y}) scale(${k0})">${o}</g>`; };
const shade = (x, y, c) => `<path d="M${x} ${y}v24" stroke="#14263f" stroke-width="2.500"/><path fill="${c}" d="M${x - 19} ${y}a19 17 0 0 1 38 0z"/><path fill="#fff" d="M${x - 7} ${y}a7 17 0 0 1 14 0z"/>`;
const skyline = `<svg class="city" viewBox="0 0 600 600" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><path fill="#bfe8ee" d="M0 0h600v600H0z"/><circle cx="92" cy="330" r="54" fill="#ffc53d"/>
<path fill="#f3d9a4" d="M130 400H600V600H150z"/><path fill="#8cc07a" d="M166 402H600V545Q420 545 285 505 180 462 166 402z"/>
<g transform="translate(0 8)"><path fill="#8db4c4" d="M330 280h44v170h-44zM505 300h40v150h-40zM230 330h36v120h-36zM556 340h44v110h-44zM186 372h28v50h-28z"/>
<path fill="#5f8ea3" d="M395 215q24-10 48 0v240h-48z"/><path fill="#7ba6b8" d="M395 215q14-7 24-7v247h-24z"/><path fill="#6d9cb0" d="M452 240l36-14v230h-36z"/><path fill="#557f94" d="M356 258h34v196h-34z"/><path d="M395 235h48M395 255h48M395 275h48M395 295h48M395 315h48M395 335h48M356 280h34M356 300h34M356 320h34M356 340h34M452 260h36M452 280h36M452 300h36M452 320h36" stroke="#cfe6ec" stroke-width="3" opacity=".7"/>
${house(222, 376, 66, 82, '#fff8ec')}${house(304, 400, 74, 84, '#ffe1bd')}${house(488, 392, 92, 98, '#fff8ec')}${house(390, 398, 84, 90, '#ffffff')}</g>
<path fill="#e9dcc3" d="M157 406C150 452 190 512 258 543S420 568 600 566V530C440 532 330 520 285 505 225 482 172 446 165 406z"/><path d="M157 406C150 452 190 512 258 543S420 568 600 566" fill="none" stroke="#cbb88f" stroke-width="3"/>
${palm(322, 514)}${palm(482, 528)}${palm(585, 530)}
<path fill="#1ba3b8" d="M0 398H146C124 448 150 512 190 548 214 570 226 586 228 600H0z"/><path fill="#5fb6c9" d="M0 398H146Q139 412 137 424H0z"/><path fill="none" stroke="#fff" stroke-width="5" opacity=".85" d="M146 400C124 448 150 512 190 548 214 570 226 586 228 600"/>
<path fill="#fff" d="M56 410V384l15 24z"/><path fill="#c8553d" d="M46 411h30l-5 6H51z"/>
${pile(62, 447, 128, .42)}${pile(16, 505, 128, .72)}${pile(30, 582, 128, 1)}${shade(300, 574, '#ff6b4a')}${shade(420, 580, '#1450a8')}${shade(530, 577, '#ffc53d')}${people}</svg>`;
globalThis.HON_ART = { token: k => svg(token[k]), icon: k => svg(icon[k]), skyline };
})();
