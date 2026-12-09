/* The "Drawn" look: every picture in the shop, drawn in code as SVG.
   Each drawing uses the same size as its photo twin, so the layout never moves. */
window.DRAWN = (() => {
'use strict';

const cache = {};
const url = (w, h, body) => 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">${body}</svg>`);

function rng(seed) { return () => (seed = (seed * 16807) % 2147483647) / 2147483647; }
const f = n => Math.round(n * 10) / 10;

const INK = '#4a1f2a';
const LEAF = '#3f8a4a', LEAF2 = '#2f6e3c', STEM = '#3d7c43';

const COLOR = {
  orange: { main: '#ff7a1a', dark: '#d9570a', light: '#ffa04d' },
  yellow: { main: '#ffcf1f', dark: '#e0a500', light: '#ffe36b' },
  pink:   { main: '#ff3d8f', dark: '#d41f6d', light: '#ff7ab2' },
};

/* ---------------- blooms ---------------- */
const leaf = (x, y, len, a, c = LEAF) =>
  `<path transform="translate(${f(x)} ${f(y)}) rotate(${f(a)})" d="M0 0C${len * .3} ${-len * .28} ${len * .75} ${-len * .22} ${len} 0C${len * .75} ${len * .22} ${len * .3} ${len * .28} 0 0Z" fill="${c}"/>`;

const petals = (x, y, r, n, fill, w, rot = 0) => {
  let s = '';
  for (let i = 0; i < n; i++)
    s += `<ellipse cx="${f(x)}" cy="${f(y - r * .55)}" rx="${f(r * w)}" ry="${f(r * .55)}" fill="${fill}" stroke="rgba(90,20,40,.18)" stroke-width="1.5" transform="rotate(${f(rot + i * 360 / n)} ${f(x)} ${f(y)})"/>`;
  return s;
};

const BLOOM = {
  rose: (x, y, r) => petals(x, y, r, 6, '#f47ba4', .62) + petals(x, y, r * .76, 5, '#f994b6', .62, 36) +
    `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * .46)}" fill="#ee6593"/>` +
    `<path d="M${f(x - r * .3)} ${f(y)}a${f(r * .3)} ${f(r * .3)} 0 0 1 ${f(r * .58)} 0a${f(r * .2)} ${f(r * .2)} 0 0 1 ${f(-r * .38)} 0a${f(r * .1)} ${f(r * .1)} 0 0 1 ${f(r * .18)} 0" fill="none" stroke="#b92f62" stroke-width="${f(r * .08)}" stroke-linecap="round"/>`,
  ranunculus: (x, y, r) => [['#f3a900', 1], ['#ffc414', .82], ['#ffd53d', .63], ['#ffbd0a', .45], ['#ffdc52', .28]]
    .map(([c, k], i) => petals(x, y, r * k, 9, c, .46, i * 21)).join('') + `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * .13)}" fill="#9aa83a"/>`,
  tulip: (x, y, r) => `<g transform="translate(${f(x)} ${f(y)}) scale(${f(r / 50)})">
    <path d="M-34-36C-48 20-26 46 0 46S48 20 34-36C22-24 12-22 0-50C-12-22-22-24-34-36Z" fill="#c21f52"/>
    <path d="M0-50C-26-22-26 30 0 46C26 30 26-22 0-50Z" fill="#e03267"/>
    <path d="M-4-34C-14-12-14 16-6 32" stroke="#ff7298" stroke-width="5" fill="none" stroke-linecap="round"/></g>`,
  cosmos: (x, y, r) => petals(x, y, r, 8, '#fffaf0', .42) + `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * .26)}" fill="#ffc01e" stroke="#c98500" stroke-width="${f(r * .05)}"/>`,
  sweetpea: (x, y, r) => `<g transform="translate(${f(x)} ${f(y)}) scale(${f(r / 40)})">
    <path d="M0 4C-30-50-66 4-18 22Z" fill="#b79af0"/><path d="M0 4C30-50 66 4 18 22Z" fill="#a785e8"/>
    <path d="M-20 12C-16 46 16 46 20 12C8 2-8 2-20 12Z" fill="#8b63d6"/><circle cy="12" r="6" fill="#efe6ff"/></g>`,
  delphinium: (x, y, r) => petals(x, y, r, 5, '#4d7ee0', .6) + `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r * .22)}" fill="#dfe9ff"/>`,
};

/* ---------------- more blooms ---------------- */
const dot = (x, y, r, c, extra = '') => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(r)}" fill="${c}" ${extra}/>`;
const roseOf = (outer, inner, heart, curl) => (x, y, r) => BLOOM.rose(x, y, r)
  .replace(/#f47ba4/g, outer).replace(/#f994b6/g, inner).replace(/#ee6593/g, heart).replace(/#b92f62/g, curl);
/* layers of small round frills: peony and carnation */
const frill = (colours, n) => (x, y, r) => colours.map((c, i) => {
  const k = r * (1 - i * .2);
  let s = dot(x, y, k * .72, c);
  for (let j = 0; j < n; j++) { const a = j * Math.PI * 2 / n + i * .4; s += dot(x + Math.cos(a) * k * .7, y + Math.sin(a) * k * .7, k * .3, c, 'stroke="rgba(120,20,50,.2)" stroke-width="1.5"'); }
  return s;
}).join('');
const rays = (layers, eye, eyeR, ring) => (x, y, r) => layers.map(([c, k, n, w], i) => petals(x, y, r * k, n, c, w, i * 11)).join('') +
  dot(x, y, r * eyeR, eye, ring ? `stroke="${ring}" stroke-width="${f(r * .09)}"` : '');

Object.assign(BLOOM, {
  redrose: roseOf('#a5101f', '#c01d2c', '#8c0a18', '#f0646e'),
  whiterose: roseOf('#f4ecd9', '#fffaec', '#efe3c4', '#c9b383'),
  peony: frill(['#f6a9bd', '#fbc0ce', '#f79fb6', '#fdd3dd'], 12),
  carnation: frill(['#ee5f58', '#f77a70', '#ee6a63'], 15),
  lisianthus: (x, y, r) => petals(x, y, r, 5, '#fbdde5', .72) + petals(x, y, r * .6, 5, '#fff0f3', .66, 36) + dot(x, y, r * .2, '#c7b62c'),
  anemone: (x, y, r) => petals(x, y, r, 7, '#fffdf8', .62) + dot(x, y, r * .36, '#1d1a3a', 'stroke="#39366a" stroke-width="4" stroke-dasharray="3 5"') + dot(x, y, r * .2, '#0e0c22'),
  sunflower: rays([['#f5a700', 1, 18, .2], ['#ffc821', .9, 16, .22]], '#4a2508', .42, '#7a4310'),
  gerbera: rays([['#f25a08', 1, 24, .13], ['#ff7a1f', .82, 20, .14], ['#ffa04d', .45, 16, .16]], '#3a1407', .17),
  dahlia: (x, y, r) => [['#dd4a0c', 1, 20], ['#ee5c17', .8, 17], ['#f66d24', .6, 13], ['#fb8436', .4, 9]]
    .map(([c, k, n], i) => petals(x, y, r * k, n, c, .34, i * 13)).join('') + dot(x, y, r * .13, '#c63c05'),
  daisy: rays([['#fffdf6', 1, 15, .19]], '#ffc01e', .3, '#e59a00'),
  mum: rays([['#9cbd22', 1.05, 26, .1], ['#b6d536', .82, 22, .12], ['#d2e754', .55, 16, .15]], '#e9d632', .16),
  lily: (x, y, r) => petals(x, y, r * 1.12, 6, '#ffd3e2', .34) + petals(x, y, r * .92, 6, '#dc2f6e', .2) +
    [0, 1, 2, 3, 4, 5, 6, 7].map(i => dot(x + Math.cos(i * 2.4) * r * .42, y + Math.sin(i * 2.4) * r * .42, r * .035, '#8d0f45')).join('') +
    [-.5, 0, .5].map(a => `<path d="M${f(x)} ${f(y)}q${f(a * r * .5)} ${f(-r * .2)} ${f(a * r * .8)} ${f(-r * .55)}" stroke="#cfd36a" stroke-width="3" fill="none"/>` + dot(x + a * r * .8, y - r * .55, r * .08, '#9a4a12')).join(''),
  orchid: (x, y, r) => `<g transform="translate(${f(x)} ${f(y)}) scale(${f(r / 50)})" stroke="rgba(90,10,90,.25)" stroke-width="1.5">
    <ellipse cy="-30" rx="20" ry="30" fill="#fbf2fb"/><ellipse cx="-34" cy="-4" rx="32" ry="27" fill="#fff6ff"/><ellipse cx="34" cy="-4" rx="32" ry="27" fill="#fff6ff"/>
    <ellipse cx="-20" cy="26" rx="18" ry="24" fill="#f2e2f4" transform="rotate(35 -20 26)"/><ellipse cx="20" cy="26" rx="18" ry="24" fill="#f2e2f4" transform="rotate(-35 20 26)"/>
    <circle r="20" fill="#c336c0" stroke="none"/><path d="M-13 8Q0 44 13 8Z" fill="#8e128e"/><circle cy="2" r="6" fill="#ffd23f"/></g>`,
  calla: (x, y, r) => `<g transform="translate(${f(x)} ${f(y)}) scale(${f(r / 60)})">
    <path d="M-8 62C-50 20-56-28-30-48C-6-34 14-60 54-66C40-44 42 8 8 62Z" fill="#fffaec" stroke="#cdbf93" stroke-width="2.5"/>
    <path d="M-24-40C-4-20 6 10 0 56C-26 26-36-8-24-40Z" fill="#f0e8cc"/><path d="M0 20L8-26" stroke="#f2b90f" stroke-width="9" stroke-linecap="round"/></g>`,
  floret: (x, y, r) => petals(x, y, r, 4, '#6f9fee', .62, (x + y) % 90) + dot(x, y, r * .18, '#e4efff'),
  puff: (x, y, r) => dot(x, y, r, '#fffdf6', 'stroke="#c9cbb0" stroke-width="2"') + dot(x - r * .3, y - r * .2, r * .45, '#fff') + dot(x + r * .2, y + r * .2, r * .22, '#e5e6c8'),
  bud: (x, y, r) => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(r * .55)}" ry="${f(r)}" fill="#6b4fc4"/>` + dot(x - r * .2, y - r * .3, r * .28, '#9a82e6'),
  coin: (x, y, r) => dot(x, y, r, '#8fae9c', 'stroke="#5f8373" stroke-width="3"') + `<path d="M${f(x - r * .6)} ${f(y)}h${f(r * 1.2)}" stroke="#c4d8ca" stroke-width="3"/>`,
});

/* ---------------- buckets in milk crates ---------------- */
const CRATES = ['#ff3d8f', '#ff6b1a', '#f4ead2'];
/* how full each bucket is: [number of heads, head size] */
const FILL = {
  rose: [15, 40], redrose: [15, 40], whiterose: [15, 40], ranunculus: [17, 38], tulip: [18, 32], cosmos: [11, 43],
  sweetpea: [34, 25], peony: [9, 52], carnation: [17, 36], lisianthus: [16, 35], anemone: [11, 42], sunflower: [9, 52],
  gerbera: [12, 44], dahlia: [13, 42], daisy: [26, 27], mum: [11, 46], lily: [10, 46], orchid: [14, 34], calla: [12, 44],
  hydrangea: [6, 56], babysbreath: [90, 10], eucalyptus: [46, 22],
};
const SPIKES = { delphinium: ['delphinium', 12, 9, 1.5], lavender: ['bud', 15, 8, .25] };

function cluster(kind, x, y, size, r) {
  if (kind !== 'hydrangea') return BLOOM[kind === 'babysbreath' ? 'puff' : kind === 'eucalyptus' ? 'coin' : kind](x, y, size);
  let s = dot(x, y, size * .85, '#5686dc');
  for (let i = 0; i < 17; i++) { const d = Math.sqrt(i / 17) * size * .9; s += BLOOM.floret(x + Math.cos(i * 2.4) * d, y + Math.sin(i * 2.4) * d, size * .27 + r() * 2); }
  return s;
}

function bucket(kind) {
  const [w, h] = window.SIZES[`bucket-${kind}`], r = rng(kind.length * 977 + kind.charCodeAt(0)), cx = w / 2;
  const index = window.Petal.FLOWERS.findIndex(x => x.id === kind);
  let s = '';
  // greenery behind
  for (let i = 0; i < 26; i++) {
    const a = -165 + r() * 150;
    s += leaf(cx + (r() - .5) * w * .4, h * .55 - r() * h * .14, 40 + r() * 52, a, r() > .5 ? LEAF : LEAF2);
  }
  if (SPIKES[kind]) {
    const [head, n, base, grow] = SPIKES[kind];
    for (let k = 0; k < 7; k++) {
      const x = w * (.14 + k * .12), top = h * (.05 + Math.abs(k - 3) * .045 + r() * .05);
      s += `<path d="M${f(cx + (x - cx) * .35)} ${f(h * .62)}Q${f(x)} ${f(h * .4)} ${f(x)} ${f(top)}" stroke="${STEM}" stroke-width="6" fill="none"/>`;
      for (let j = 0; j < n; j++) s += BLOOM[head](x + (r() - .5) * (10 + j * 2.4), top + j * h * (.32 / n), base + j * grow);
    }
  } else {
    const [n, size] = FILL[kind], pts = [];
    for (let i = 0; i < n; i++) {
      const d = Math.sqrt((i + .5) / n);
      pts.push([cx + Math.cos(i * 2.4) * d * w * .36, h * .29 + Math.sin(i * 2.4) * d * h * .19 + (r() - .5) * 10]);
    }
    pts.sort((a, b) => a[1] - b[1]);
    for (const [x, y] of pts) {
      s += `<path d="M${f(cx + (x - cx) * .3)} ${f(h * .62)}Q${f(x)} ${f(y + 50)} ${f(x)} ${f(y)}" stroke="${STEM}" stroke-width="${n > 40 ? 1.5 : 5}" fill="none"/>`;
      s += cluster(kind, x, y, size * (.85 + r() * .3), r);
    }
  }
  // zinc bucket
  s += `<defs><linearGradient id="z"><stop offset="0" stop-color="#8d979d"/><stop offset=".35" stop-color="#e4eaed"/><stop offset=".7" stop-color="#aab4b9"/><stop offset="1" stop-color="#7d878d"/></linearGradient></defs>
    <path d="M${w * .26} ${h * .52}h${w * .48}L${w * .68} ${h * .9}h${-w * .36}Z" fill="url(#z)"/>
    <ellipse cx="${cx}" cy="${h * .52}" rx="${w * .25}" ry="${h * .022}" fill="#cfd7db" stroke="#7d878d" stroke-width="4"/>`;
  // milk crate with open lattice
  const c = CRATES[index % 3], x0 = w * .17, x1 = w * .83, y0 = h * .66, y1 = h - 6;
  s += `<g stroke="${c}" fill="none" stroke-linejoin="round">`;
  for (let x = x0; x < x1; x += 32) {
    s += `<path d="M${f(x)} ${f(y0 + 22)}L${f(Math.min(x1, x + 58))} ${f(y0 + 22 + Math.min(58, x1 - x))}M${f(x)} ${f(y1 - 12)}L${f(Math.min(x1, x + 58))} ${f(y1 - 12 - Math.min(58, x1 - x))}" stroke-width="7"/>`;
  }
  s += `<rect x="${f(x0)}" y="${f(y0)}" width="${f(x1 - x0)}" height="${f(y1 - y0)}" rx="10" stroke-width="13"/>
    <path d="M${f(x0)} ${f(y0 + 22)}H${f(x1)}M${f(x0)} ${f((y0 + y1) / 2 + 8)}H${f(x1)}" stroke-width="9"/></g>
    <rect x="${f(x0 - 7)}" y="${f(y0 - 7)}" width="${f(x1 - x0 + 14)}" height="${f(y1 - y0 + 12)}" rx="13" fill="none" stroke="rgba(80,10,30,.35)" stroke-width="3"/>`;
  return url(w, h, s);
}

/* ---------------- single stems ---------------- */
function stem(kind) {
  const [w, h] = window.SIZES[`stem-${kind}`], cx = w / 2, r = rng(kind.length * 71 + 5);
  const line = (x, y, bend = 0, t = 9) => `<path d="M${cx} ${h}Q${f(cx + bend)} ${f((h + y) / 2)} ${f(x)} ${f(y)}" stroke="${STEM}" stroke-width="${t}" fill="none" stroke-linecap="round"/>`;
  const leaves = () => leaf(cx, h * .72, 92, -150) + leaf(cx, h * .62, 88, -32, LEAF2) + leaf(cx, h * .86, 70, -30);
  let s = '';
  const one = (y, size) => { s += line(cx, y + 20) + leaves() + BLOOM[kind](cx, y, size); };
  const several = list => {
    s += list.map(([dx, y]) => line(cx + dx, y, dx * .4, 7)).join('') + leaves();
    s += list.map(([dx, y, size]) => BLOOM[kind](cx + dx, y, size)).join('');
  };

  if (kind === 'rose' || kind === 'redrose' || kind === 'whiterose') one(118, 105);
  else if (kind === 'peony') one(128, 128);
  else if (kind === 'sunflower') one(125, 122);
  else if (kind === 'gerbera') one(108, 100);
  else if (kind === 'dahlia') one(112, 102);
  else if (kind === 'mum') one(122, 108);
  else if (kind === 'carnation') several([[-22, 88, 74], [30, 208, 74]]);
  else if (kind === 'lisianthus') several([[18, 130, 52], [-8, 232, 62], [24, 332, 58], [-34, 96, 26], [4, 52, 24]]);
  else if (kind === 'anemone') several([[-2, 98, 90], [6, 280, 88]]);
  else if (kind === 'daisy') several([[8, 52, 42], [-46, 112, 40], [44, 140, 38], [-50, 222, 42], [48, 258, 40], [10, 182, 36]]);
  else if (kind === 'lily') { s += line(cx - 34, 70, -12, 7) + line(cx + 22, 56, 8, 7) + `<ellipse cx="${cx - 34}" cy="70" rx="18" ry="58" fill="#e98aab"/><ellipse cx="${cx + 22}" cy="56" rx="15" ry="48" fill="#b7bf63"/>`; several([[-6, 180, 104], [8, 320, 104]]); }
  else if (kind === 'calla') s += line(cx, 170, -14, 14) + BLOOM.calla(cx, 112, 108);
  else if (kind === 'orchid') {
    s += `<path d="M${cx} ${h}C${cx + 10} 300 ${cx + 30} 120 ${cx - 40} 24" stroke="#6d8a3c" stroke-width="8" fill="none" stroke-linecap="round"/>`;
    for (const [x, y] of [[-40, 28], [-24, 48], [-6, 70]]) s += dot(cx + x, y, 11, '#c3cc72');
    for (const [x, y, size] of [[18, 112, 56], [-36, 186, 56], [34, 252, 60], [-30, 340, 62]]) s += BLOOM.orchid(cx + x, y, size);
  } else if (kind === 'hydrangea') s += line(cx, 200) + leaf(cx, h * .72, 150, -158) + leaf(cx, h * .68, 150, -24, LEAF2) + cluster(kind, cx, 150, 148, r);
  else if (kind === 'babysbreath') {
    for (let i = 0; i < 52; i++) {
      const y = 26 + r() * h * .62, x = cx + (r() - .5) * w * .86 * Math.min(1, .35 + y / h);
      s += `<path d="M${cx} ${f(Math.min(h, y + 170))}Q${f(cx + (x - cx) * .4)} ${f(y + 60)} ${f(x)} ${f(y)}" stroke="#7f9a5a" stroke-width="2.5" fill="none"/>` + BLOOM.puff(x, y, 11 + r() * 5);
    }
    s += line(cx, h * .6);
  } else if (kind === 'lavender') {
    for (const [dx, top] of [[-62, 96], [-34, 50], [-10, 20], [18, 62], [44, 34], [66, 112], [4, 100]]) {
      s += line(cx + dx, top + 20, dx * .2, 4);
      for (let j = 0; j < 11; j++) s += BLOOM.bud(cx + dx * (1 - j * .025) + (j % 2 ? 6 : -6), top + j * 15, 11);
    }
    for (let i = 0; i < 6; i++) s += leaf(cx, h - 20 - i * 22, 90, i % 2 ? -68 : -112, '#7d9873');
  } else if (kind === 'eucalyptus') {
    s += line(cx, 24, 10, 6);
    for (let i = 0; i < 10; i++) {
      const y = 44 + i * 40, size = 17 + Math.min(i, 6) * 4;
      s += BLOOM.coin(cx + (i % 2 ? 1 : -1) * (size + 4), y, size) + BLOOM.coin(cx + (i % 2 ? -1 : 1) * (size * .7), y + 20, size * .72);
    }
  } else if (kind === 'ranunculus') s += line(cx, 110) + leaves() + line(cx + 66, 215, 20) + `<circle cx="${cx + 66}" cy="208" r="25" fill="#e6b400"/>` + BLOOM.ranunculus(cx - 4, 112, 105);
  else if (kind === 'tulip') s += line(cx, 110) + leaves() + line(cx - 52, 190, -16) + line(cx + 48, 130, 24) + leaf(cx, h - 30, 280, -102) + BLOOM.tulip(cx - 52, 158, 66) + BLOOM.tulip(cx + 46, 94, 78);
  else if (kind === 'cosmos') {
    s += line(cx, 90) + leaves() + line(cx - 70, 215, -30) + line(cx + 66, 190, 34);
    for (let i = 0; i < 14; i++) s += leaf(cx, h * (.45 + r() * .4), 40 + r() * 40, r() > .5 ? -r() * 60 : -120 - r() * 60);
    s += BLOOM.cosmos(cx - 70, 214, 66) + BLOOM.cosmos(cx + 64, 184, 70) + BLOOM.cosmos(cx, 90, 82);
  } else if (kind === 'sweetpea') {
    s += line(cx, 110) + leaves() + line(cx - 48, 210, -20) + line(cx + 44, 150, 30);
    for (const [x, y, k] of [[cx + 6, 70, 34], [cx - 22, 135, 48], [cx + 46, 160, 52], [cx - 50, 215, 54], [cx + 8, 230, 56], [cx + 40, 290, 46]]) s += BLOOM.sweetpea(x, y, k);
  } else if (kind === 'delphinium') {
    s += line(cx, 110) + leaves();
    for (let j = 0; j < 30; j++) s += BLOOM.delphinium(cx + (j % 2 ? 1 : -1) * r() * (12 + j * 3.2), 28 + j * 12.5, 13 + j * .75);
  }
  return url(w, h, s);
}

/* ---------------- glass vase, hat box, basket ---------------- */
function vase() {
  const [w, h] = window.SIZES['box-vase'];
  const body = `M30 14C30 70 98 96 96 168C94 230 22 270 22 400C22 500 56 560 82 596Q162 624 242 596C268 560 302 500 302 400C302 270 230 230 228 168C226 96 294 70 294 14Z`;
  let ribs = '';
  for (let i = 1; i < 9; i++) { const k = i / 9; ribs += `<path d="M${f(30 + 264 * k)} 22C${f(30 + 264 * k)} 80 ${f(96 + 132 * k)} 100 ${f(96 + 132 * k)} 168C${f(96 + 132 * k)} 230 ${f(22 + 280 * k)} 280 ${f(22 + 280 * k)} 400S${f(82 + 160 * k)} 590 ${f(82 + 160 * k)} 598"/>`; }
  return url(w, h, `<path d="${body}" fill="#ffd9e2" fill-opacity=".32" stroke="#c9768c" stroke-width="5"/>
    <path d="M26 356Q162 380 298 356C302 372 302 386 302 400C302 500 268 560 242 596Q162 624 82 596C56 560 22 500 22 400C22 386 23 372 26 356Z" fill="#bfe7f2" fill-opacity=".42"/>
    <g stroke="#fff" stroke-opacity=".55" stroke-width="4" fill="none">${ribs}</g>
    <ellipse cx="162" cy="16" rx="132" ry="12" fill="none" stroke="#c9768c" stroke-width="6"/>
    <path d="M56 340C44 420 58 510 92 566" stroke="#fff" stroke-width="14" stroke-linecap="round" fill="none" opacity=".8"/>`);
}
/* yellow, so that the paper colours can be dyed onto it */
function hatBox() {
  const [w, h] = window.SIZES['box-hat'];
  const rx = w / 2 - 6, ry = h * .17, cy = h * .18, base = h - ry - 6;
  return url(w, h, `<ellipse cx="${w / 2}" cy="${cy}" rx="${rx}" ry="${ry}" fill="#d9a006"/>
    <path d="M6 ${cy}V${f(base)}A${rx} ${f(ry)} 0 0 0 ${w - 6} ${f(base)}V${f(cy)}A${rx} ${f(ry)} 0 0 1 6 ${f(cy)}Z" fill="#ffcf1f"/>
    <path d="M${w * .12} ${f(cy + ry * .85)}V${f(base + ry * .6)}" stroke="#ffe36b" stroke-width="30" stroke-linecap="round"/>
    <path d="M${w * .9} ${f(cy + ry * .75)}V${f(base + ry * .55)}" stroke="#e8b000" stroke-width="26" stroke-linecap="round"/>
    <ellipse cx="${w / 2}" cy="${cy}" rx="${rx}" ry="${ry}" fill="none" stroke="#ffe36b" stroke-width="9"/>`);
}
function basket() {
  const [w, h] = window.SIZES['box-basket'];
  const cy = h * .21, ry = h * .18, rx = w / 2 - 8, lo = h - 62;
  const body = `M8 ${f(cy)}L40 ${f(lo)}Q${w / 2} ${h + 50} ${w - 40} ${f(lo)}L${w - 8} ${f(cy)}A${rx} ${f(ry)} 0 0 1 8 ${f(cy)}Z`;
  let weave = '';
  for (let i = 0; i < 8; i++) {
    const y = cy + ry * .55 + i * 34;
    weave += `<path d="M0 ${f(y)}Q${w / 2} ${f(y + 74)} ${w} ${f(y)}" stroke="#8a5a28" stroke-width="5" fill="none"/>
      <path d="M0 ${f(y + 14)}Q${w / 2} ${f(y + 88)} ${w} ${f(y + 14)}" stroke="#d9a866" stroke-width="15" stroke-dasharray="34 14" stroke-dashoffset="${i % 2 * 24}" fill="none"/>`;
  }
  return url(w, h, `<ellipse cx="${w / 2}" cy="${f(cy)}" rx="${rx}" ry="${f(ry)}" fill="#6d4420"/>
    <clipPath id="b"><path d="${body}"/></clipPath><path d="${body}" fill="#b98448"/><g clip-path="url(#b)">${weave}</g>
    <ellipse cx="${w / 2}" cy="${f(cy)}" rx="${rx}" ry="${f(ry)}" fill="none" stroke="#c99a5b" stroke-width="16"/>
    <ellipse cx="${w / 2}" cy="${f(cy)}" rx="${rx}" ry="${f(ry)}" fill="none" stroke="#8a5a28" stroke-width="16" stroke-dasharray="6 20"/>`);
}

/* ---------------- ribbons and paper ---------------- */
function bow(name) {
  const c = COLOR[name];
  return url(380, 419, `
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c.light}"/><stop offset=".5" stop-color="${c.main}"/><stop offset="1" stop-color="${c.dark}"/></linearGradient></defs>
    <g fill="url(#g)" stroke="${c.dark}" stroke-width="5" stroke-linejoin="round">
      <path d="M172 150C130 220 110 300 62 388L104 372L128 410C150 320 178 240 205 170Z"/>
      <path d="M208 150C250 220 270 300 318 388L276 372L252 410C230 320 202 240 175 170Z"/>
      <path d="M182 128C130 40 40-4 14 44C-4 100 20 190 62 196C112 200 150 170 184 156Z"/>
      <path d="M198 128C250 40 340-4 366 44C384 100 360 190 318 196C268 200 230 170 196 156Z"/>
      <rect x="156" y="108" width="68" height="68" rx="22"/>
    </g>
    <g fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="9" stroke-linecap="round">
      <path d="M44 62C70 50 116 82 146 120"/><path d="M336 62C310 50 264 82 234 120"/><path d="M174 124q16-8 32 0"/>
    </g>`);
}

function paperStack(name) {
  const c = COLOR[name];
  let s = '';
  for (let i = 5; i >= 0; i--)
    s += `<path d="M12 ${170 + i * 11}L250 ${18 + i * 11}L436 ${180 + i * 11}L196 ${340 + i * 11}Z" fill="${i ? (i % 2 ? c.dark : c.main) : c.main}" stroke="${c.dark}" stroke-width="3" stroke-linejoin="round"/>`;
  s += `<path d="M12 170L250 18L436 180Z" fill="${c.light}" opacity=".45"/>
    <path d="M70 168L248 56M130 262L330 128" stroke="${c.light}" stroke-width="6" opacity=".7" fill="none" stroke-linecap="round"/>`;
  return url(449, 407, s);
}

function wrapOpen(name) {
  const c = COLOR[name];
  return url(836, 848, `
    <path d="M418 6L832 424L418 842L4 424Z" fill="${c.main}"/>
    <path d="M418 6L418 424L4 424Z" fill="${c.light}"/>
    <path d="M418 6L832 424L418 424Z" fill="${c.main}"/>
    <path d="M4 424L418 424L418 842Z" fill="${c.main}"/>
    <path d="M418 424L832 424L418 842Z" fill="${c.dark}"/>
    <path d="M418 150L690 424L418 700L146 424Z" fill="${c.dark}" opacity=".3"/>
    <path d="M4 424L418 424L832 424M418 6V842M146 424L418 842M690 424L418 842" stroke="#fff" stroke-opacity=".35" stroke-width="6" fill="none"/>`);
}

function wrapCone(name) {
  const c = COLOR[name];
  return url(1432, 975, `
    <path d="M6 20Q350 110 716 330Q1082 110 1426 20Q1150 560 790 880L760 900L790 972H642L672 900L642 880Q282 560 6 20Z" fill="${c.main}" stroke="${c.dark}" stroke-width="10" stroke-linejoin="round"/>
    <path d="M6 20Q480 200 880 790L790 880L760 900H672L642 880Q282 560 6 20Z" fill="${c.light}"/>
    <path d="M1426 20Q1060 260 600 640L716 900L790 880Q1150 560 1426 20Z" fill="${c.main}"/>
    <path d="M1426 20Q1060 260 600 640" fill="none" stroke="${c.dark}" stroke-width="12"/>
    <path d="M6 20Q480 200 880 790" fill="none" stroke="#fff" stroke-opacity=".5" stroke-width="12"/>
    <path d="M660 890H772" stroke="${c.dark}" stroke-width="22" stroke-linecap="round"/>`);
}

/* ---------------- cash register ---------------- */
function register() {
  let keys = '';
  for (let row = 0; row < 3; row++)
    for (let col = 0; col < 5; col++) {
      const x = 170 + col * 95, y = 372 + row * 75;
      keys += `<rect x="${x}" y="${y + 8}" width="74" height="60" rx="14" fill="#a92f0c"/><rect x="${x}" y="${y}" width="74" height="58" rx="14" fill="#f25318"/><rect x="${x + 11}" y="${y + 8}" width="52" height="14" rx="7" fill="#ff8c5c"/>`;
    }
  return url(768, 967, `
    <rect x="214" y="48" width="362" height="80" rx="22" fill="#b9bcc0" stroke="${INK}" stroke-width="5"/>
    <path d="M255 2H535V176H255Z" fill="#fff" stroke="${INK}" stroke-width="5"/>
    <path d="M290 40h150M290 68h200M290 96h110" stroke="#d9d3c8" stroke-width="9" stroke-linecap="round"/>
    <path d="M62 440H34V296" stroke="#9aa0a6" stroke-width="22" fill="none" stroke-linecap="round"/><circle cx="32" cy="294" r="24" fill="#d5d9dd" stroke="${INK}" stroke-width="5"/>
    <path d="M122 98H668Q704 98 708 134L760 744H20L82 134Q86 98 122 98Z" fill="#f4ead4" stroke="${INK}" stroke-width="7" stroke-linejoin="round"/>
    <rect x="146" y="210" width="498" height="112" rx="16" fill="#151215" stroke="#c9b995" stroke-width="9"/>
    ${keys}
    <rect x="120" y="610" width="548" height="86" rx="14" fill="#c98f0c"/><rect x="120" y="600" width="548" height="84" rx="14" fill="#ffc928" stroke="${INK}" stroke-width="4"/>
    <rect x="18" y="740" width="742" height="190" rx="22" fill="#ece0c4" stroke="${INK}" stroke-width="7"/>
    <rect x="66" y="766" width="646" height="132" rx="8" fill="#f4ead4" stroke="#b9a57d" stroke-width="5"/>
    <circle cx="394" cy="830" r="30" fill="#d5d9dd" stroke="${INK}" stroke-width="5"/><path d="M394 818v26" stroke="${INK}" stroke-width="10" stroke-linecap="round"/>
    <rect x="52" y="926" width="96" height="36" rx="14" fill="${INK}"/><rect x="632" y="926" width="96" height="36" rx="14" fill="${INK}"/>`);
}

/* ---------------- the white glove ----------------
   fingers are thick round strokes: a dark pass underneath makes the outline */
function glove(w, h, parts, extra = '', between = 0) {
  const draw = (list) => list.map(([d, t]) =>
    `<path d="${d}" fill="none" stroke="${INK}" stroke-width="${t + 12}" stroke-linecap="round" stroke-linejoin="round"/>`).join('') +
    list.map(([d, t]) =>
    `<path d="${d}" fill="none" stroke="#fffdf9" stroke-width="${t}" stroke-linecap="round" stroke-linejoin="round"/>`).join('');
  return url(w, h, draw(parts.slice(0, between)) + extra + draw(parts.slice(between)));
}
const wrist = (x1, y1, x2, y2) => `<path d="M${x1} ${y1}L${x2} ${y2}" stroke="#e8ab86" stroke-width="112" fill="none"/>`;

function handPoint() {
  return glove(498, 584, [
    ['M140 330L62 300', 70], ['M160 390L96 376', 68], ['M190 440L140 450', 62],
    ['M42 42L205 255', 72], ['M215 270L330 400', 190], ['M180 250L250 215', 70],
  ], wrist(350, 430, 450, 590));
}
function handPinch() {
  return glove(436, 567, [
    ['M200 190L110 205', 62], ['M215 250L130 285', 58],
    ['M45 55Q150 55 215 190', 66], ['M50 85Q40 200 175 285', 70], ['M215 250L290 380', 175],
  ], wrist(305, 410, 395, 575));
}
function handPen() {
  const pen = `<path d="M62 352L352 22" stroke="${INK}" stroke-width="66" stroke-linecap="round"/>
    <path d="M70 343L350 25" stroke="#e0461d" stroke-width="52" stroke-linecap="round"/>
    <path d="M205 190L232 160" stroke="#d9dde2" stroke-width="56"/>
    <path d="M4 405L40 336L82 372Z" fill="#d9dde2" stroke="${INK}" stroke-width="6" stroke-linejoin="round"/>`;
  return glove(519, 544, [
    ['M260 340L165 395', 66], ['M300 380L225 435', 60],
    ['M100 285Q180 150 290 215', 68], ['M115 320L240 310', 66], ['M285 270L385 400', 190],
  ], wrist(385, 410, 495, 530) + pen, 2);
}

/* ---------------- the shop itself (1536 x 960) ---------------- */
function background() {
  const r = rng(99);
  let s = `<rect width="1536" height="960" fill="#fbead4"/>`;
  // wavy checkerboard wall
  const X = (i, y) => 200 + i * 122 + Math.sin(y / 95 + i * .55) * 16;
  const Y = (j, x) => -62 + j * 108 + Math.sin(x / 128 + j * .35) * 27;
  for (let i = -1; i < 10; i++)
    for (let j = 0; j < 5; j++) {
      if ((i + j + 20) % 2) continue;
      let p = '';
      for (let t = 0; t <= 6; t++) { const x = X(i, Y(j, 0)) + t * 122 / 6; p += `${t ? 'L' : 'M'}${f(x)} ${f(Y(j, x))}`; }
      for (let t = 0; t <= 5; t++) { const y = Y(j, X(i + 1, 0)) + t * 108 / 5; p += `L${f(X(i + 1, y))} ${f(y)}`; }
      for (let t = 6; t >= 0; t--) { const x = X(i, Y(j + 1, 0)) + t * 122 / 6; p += `L${f(x)} ${f(Y(j + 1, x))}`; }
      for (let t = 5; t >= 0; t--) { const y = Y(j, X(i, 0)) + t * 108 / 5; p += `L${f(X(i, y))} ${f(y)}`; }
      s += `<path d="${p}Z" fill="#f4571c"/>`;
    }
  // pink shelf
  s += `<rect x="190" y="364" width="1190" height="136" fill="#ee5f8f"/>
    <rect x="190" y="362" width="1190" height="13" fill="#ff8db1"/>
    <rect x="190" y="486" width="1190" height="9" fill="#ff98b9"/><rect x="190" y="495" width="1190" height="9" fill="#c8436d"/>`;
  // glazed green tiles
  s += `<rect x="200" y="504" width="1170" height="190" fill="#9a9a63"/>`;
  for (let y = 504; y < 690; y += 56)
    for (let x = 206; x < 1366; x += 59) {
      const c = ['#2c3d1c', '#33451f', '#273719', '#3a4c22'][Math.floor(r() * 4)];
      s += `<rect x="${x}" y="${y}" width="55" height="52" rx="3" fill="${c}"/><path d="M${x + 7} ${y + 9}q10-5 22-1" stroke="#fff" stroke-opacity="${f(.12 + r() * .3)}" stroke-width="3" fill="none"/>`;
    }
  // window on the left
  s += `<rect width="140" height="700" fill="#cfe8dd"/><rect width="140" height="700" fill="#fff2b8" opacity=".35"/>
    <g stroke="#22201f" stroke-width="11" fill="none"><path d="M52 0V700M130 0V700M0 92L130 130M0 330L130 340"/></g>
    <rect x="136" width="64" height="694" fill="#fff4e6"/>`;
  // pink shelving on the right
  s += `<rect x="1362" width="174" height="694" fill="#ff5f96"/><rect x="1406" width="130" height="694" fill="#d23d72"/>`;
  for (const y of [80, 262, 514]) s += `<rect x="1400" y="${y}" width="136" height="24" fill="#ff7fab"/>`;
  const plant = (x, y, n, len) => { let p = ''; for (let i = 0; i < n; i++) p += leaf(x, y, len * (.6 + r() * .7), -190 + r() * 200, r() > .5 ? LEAF : LEAF2); return p; };
  const pot = (x, y, w, h, c) => `<path d="M${x - w / 2} ${y}h${w}l${-w * .14} ${h}h${-w * .72}Z" fill="${c}" stroke="${INK}" stroke-width="3"/>`;
  s += plant(1488, 40, 16, 52) + pot(1488, 38, 72, 42, '#f4a261') + plant(1500, 222, 16, 56) + pot(1500, 220, 70, 42, '#fbead4');
  for (let i = 0; i < 22; i++) s += leaf(1392 + Math.sin(i) * 12, 30 + i * 21, 30, i % 2 ? 20 : 160);
  for (let i = 0; i < 9; i++) s += BLOOM.rose(1430 + r() * 100, 330 + r() * 95, 30).replace(/#f47ba4|#f994b6|#ee6593/g, '#ffc3b0');
  s += pot(1480, 434, 84, 80, '#fffaf2') + plant(1478, 640, 22, 62) + pot(1484, 636, 82, 56, '#fbead4');
  // dahlias in a terracotta vase
  for (let i = 0; i < 12; i++) {
    const x = 40 + r() * 270, y = 90 + r() * 320;
    s += `<path d="M70 600Q${f(x * .5)} ${f(y + 80)} ${f(x)} ${f(y)}" stroke="#5c7a3a" stroke-width="3" fill="none"/>`;
    for (let k = 0; k < 7; k++) s += `<circle cx="${f(x + (r() - .5) * 40)}" cy="${f(y + (r() - .5) * 40)}" r="${f(3 + r() * 4)}" fill="#ffe3c2"/>`;
    s += leaf(x * .6 + 30, y + 110, 40, -r() * 180);
  }
  for (const [x, y, k] of [[48, 405, 52], [128, 385, 40], [108, 478, 50], [190, 452, 34], [8, 505, 42]])
    s += petals(x, y, k, 16, '#ff7a3d', .24) + petals(x, y, k * .66, 12, '#ff9455', .26, 12) + `<circle cx="${x}" cy="${y}" r="${f(k * .18)}" fill="#ffb347"/>`;
  s += `<path d="M20 590h46q30 40 18 110t-30 60H-10q-30-10-30-60t24-110Z" fill="#d96c47" stroke="${INK}" stroke-width="3"/>
    <path d="M112 582h22v40q22 24 20 50v62H90v-62q0-26 22-50Z" fill="#e6fbff" fill-opacity=".6" stroke="#8fb4bd" stroke-width="3"/>`;
  // counter
  s += `<defs><linearGradient id="t" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff7fab"/><stop offset=".45" stop-color="#ff94ba"/><stop offset="1" stop-color="#f8719f"/></linearGradient></defs>
    <rect y="690" width="1536" height="270" fill="url(#t)"/><rect y="690" width="1536" height="6" fill="#ffb4cd"/>`;
  return url(1536, 960, s);
}

return function drawn(key) {
  if (cache[key]) return cache[key];
  const [a, b, c] = key.split('-');
  let out;
  if (a === 'bg') out = background();
  else if (a === 'bucket') out = bucket(b);
  else if (a === 'stem') out = stem(b);
  else if (a === 'bow') out = bow(b);
  else if (a === 'paper') out = paperStack(b);
  else if (a === 'wrap') out = b === 'open' ? wrapOpen(c) : wrapCone(c);
  else if (a === 'box') out = { vase, hat: hatBox, basket }[b]();
  else if (a === 'register') out = register();
  else out = { point: handPoint, pinch: handPinch, pen: handPen }[b]();
  return (cache[key] = out);
};
})();
