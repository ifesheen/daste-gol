/* Daste Gol — catalogue, artwork, bouquet geometry and the note card.
   Shared by the shop (app.js) and by sending / receiving (gift.js).
   Lists are append-only: a shared gift link stores positions in them. */
window.Petal = (() => {
'use strict';

/* ------------------------------------------------------------- catalogue */
const FLOWERS = [
  ['rose', 'Pink garden rose', 8], ['ranunculus', 'Yellow ranunculus', 6], ['tulip', 'Raspberry tulip', 6],
  ['cosmos', 'Ivory cosmos', 5], ['sweetpea', 'Lilac sweet pea', 5], ['delphinium', 'Blue delphinium', 3],
  ['redrose', 'Red rose', 9], ['whiterose', 'White rose', 8], ['peony', 'Blush peony', 12],
  ['carnation', 'Coral carnation', 4], ['lisianthus', 'Lisianthus', 7], ['anemone', 'Anemone', 7],
  ['sunflower', 'Sunflower', 6], ['gerbera', 'Gerbera daisy', 5], ['dahlia', 'Pompon dahlia', 7],
  ['daisy', 'Meadow daisy', 3], ['mum', 'Chrysanthemum', 4], ['lily', 'Stargazer lily', 10],
  ['orchid', 'Moth orchid', 14], ['calla', 'Calla lily', 9], ['hydrangea', 'Blue hydrangea', 11],
  ['lavender', 'Lavender', 4], ['babysbreath', 'Baby’s breath', 3], ['eucalyptus', 'Eucalyptus', 3],
].map(([id, name, price]) => ({ id, name, price }));
const flower = id => FLOWERS.find(f => f.id === id);

const SHELVES = [
  { id: 'fav', name: 'Favourites', flowers: ['rose', 'ranunculus', 'tulip', 'cosmos', 'sweetpea', 'delphinium'] },
  { id: 'love', name: 'Romance', flowers: ['redrose', 'whiterose', 'peony', 'carnation', 'lisianthus', 'anemone'] },
  { id: 'sun', name: 'Sunny', flowers: ['sunflower', 'gerbera', 'dahlia', 'daisy', 'mum', 'lily'] },
  { id: 'chic', name: 'Elegant & greens', flowers: ['orchid', 'calla', 'hydrangea', 'lavender', 'babysbreath', 'eucalyptus'] },
];

/* hsl = colour the yellow master sheet is re-dyed to; k = how strong the creases stay */
const PAPERS = [
  { id: 'yellow', name: 'Sunshine', hsl: null, css: '#ffcf1f' },
  { id: 'tangerine', name: 'Tangerine', hsl: [24, .98, .54], css: '#fb7114' },
  { id: 'barbie', name: 'Barbie pink', hsl: [331, .96, .55], css: '#fa1f84' },
  { id: 'cherry', name: 'Cherry red', hsl: [352, .82, .42], css: '#c3132f' },
  { id: 'blush', name: 'Blush', hsl: [350, .80, .83], css: '#f6b3bf', k: .6 },
  { id: 'lilac', name: 'Lilac', hsl: [268, .58, .74], css: '#bb96e3', k: .7 },
  { id: 'sky', name: 'Sky blue', hsl: [204, .76, .70], css: '#79c1ed', k: .75 },
  { id: 'mint', name: 'Mint', hsl: [152, .48, .72], css: '#95dabb', k: .7 },
  { id: 'emerald', name: 'Emerald', hsl: [158, .72, .26], css: '#137252' },
  { id: 'ivory', name: 'Ivory', hsl: [40, .55, .91], css: '#f5ebdb', k: .4 },
  { id: 'midnight', name: 'Midnight', hsl: [250, .28, .18], css: '#27213b', k: .55 },
  { id: 'kraft', name: 'Kraft', hsl: [31, .42, .55], css: '#bd8c5c', pattern: 'grain' },
  { id: 'gingham', name: 'Pink gingham', hsl: [337, .85, .68], css: 'repeating-linear-gradient(0deg,#ffffff73 0 6px,#0000 6px 12px),repeating-linear-gradient(90deg,#ffffff73 0 6px,#0000 6px 12px),#f2689a', pattern: 'gingham' },
  { id: 'stripes', name: 'Candy stripes', hsl: [6, .86, .54], css: 'repeating-linear-gradient(45deg,#fff3e2 0 5px,#ee3a26 5px 10px)', pattern: 'stripes' },
  { id: 'dots', name: 'Cobalt dots', hsl: [224, .74, .48], css: 'radial-gradient(circle,#fff 26%,#0000 29%) 0 0/11px 11px,#2050d5', pattern: 'dots' },
];

const RIBBONS = [
  { id: 'orange', name: 'Orange', hsl: [26, .98, .52] },
  { id: 'yellow', name: 'Yellow', hsl: null },
  { id: 'pink', name: 'Barbie pink', hsl: [332, .95, .55] },
  { id: 'red', name: 'Red', hsl: [354, .86, .42] },
  { id: 'ivory', name: 'Ivory', hsl: [40, .5, .88], k: .55 },
  { id: 'lilac', name: 'Lilac', hsl: [270, .55, .66] },
  { id: 'sky', name: 'Sky', hsl: [205, .8, .62] },
  { id: 'emerald', name: 'Emerald', hsl: [158, .75, .28] },
  { id: 'black', name: 'Black', hsl: [260, .1, .14], k: .55 },
  { id: 'gold', name: 'Gold', hsl: [42, .62, .48], k: 1.15 },
];

const VESSELS = [
  { id: 'wrap', name: 'Paper wrap', fee: 0 },
  { id: 'vase', name: 'Glass vase', fee: 12 },
  { id: 'hat', name: 'Hat box', fee: 9 },
  { id: 'basket', name: 'Basket', fee: 8 },
];

const CARDS = [
  { id: 'classic', name: 'Classic' }, { id: 'scallop', name: 'Pink scallop' }, { id: 'flower', name: 'Blue flower' },
  { id: 'checker', name: 'Checkerboard' }, { id: 'hearts', name: 'Little hearts' }, { id: 'midnight', name: 'Midnight' },
];
const INKS = ['#35302e', '#c01f3a', '#2147a8', '#d92e73'];

const many = (...pairs) => pairs.flatMap(([id, n]) => Array(n).fill(id));
const PRESETS = [
  { name: 'I love you', stems: many(['redrose', 5], ['peony', 2], ['babysbreath', 2]), vessel: 'wrap', paper: 'ivory', ribbon: 'red', card: 'hearts', text: 'I love you, today and always.' },
  { name: 'Happy birthday', stems: many(['gerbera', 3], ['ranunculus', 2], ['dahlia', 2], ['daisy', 2]), vessel: 'wrap', paper: 'stripes', ribbon: 'yellow', card: 'checker', text: 'Happy birthday! Make a wish.' },
  { name: 'Thank you', stems: many(['peony', 2], ['lisianthus', 3], ['eucalyptus', 2]), vessel: 'wrap', paper: 'blush', ribbon: 'ivory', card: 'scallop', text: 'Thank you for everything.' },
  { name: 'Get well soon', stems: many(['sunflower', 3], ['daisy', 3], ['mum', 2]), vessel: 'basket', paper: 'yellow', ribbon: 'yellow', card: 'classic', text: 'Sending you a little sunshine.' },
  { name: 'Congratulations', stems: many(['lily', 2], ['orchid', 2], ['delphinium', 2], ['eucalyptus', 2]), vessel: 'vase', paper: 'ivory', ribbon: 'gold', card: 'midnight', text: 'So proud of you!' },
  { name: 'I’m sorry', stems: many(['whiterose', 4], ['hydrangea', 2], ['lavender', 2]), vessel: 'wrap', paper: 'lilac', ribbon: 'ivory', card: 'flower', text: 'I’m sorry. Can we start again?' },
  { name: 'For Mum', stems: many(['carnation', 4], ['rose', 3], ['babysbreath', 2]), vessel: 'hat', paper: 'barbie', ribbon: 'ivory', card: 'scallop', text: 'Love you, Mum.' },
  { name: 'Just because', stems: many(['tulip', 4], ['sweetpea', 2], ['cosmos', 2]), vessel: 'wrap', paper: 'kraft', ribbon: 'pink', card: 'classic', text: 'Just because. x' },
];

const MAX_STEMS = 16, DELIVERY = 6;
const emptyState = () => ({ vessel: 'wrap', paper: null, stems: [], ribbon: null, card: 'scallop', strokes: [], text: '', tucked: false });
const total = st => st.stems.reduce((n, s) => n + flower(s.id).price, 0) + (st.paper ? VESSELS.find(v => v.id === st.vessel).fee : 0);

/* ------------------------------------------------------------- artwork */
const params = new URLSearchParams(location.search);
let skin = params.get('art');
if (!skin) { try { skin = localStorage.getItem('petal-skin'); } catch { skin = null; } }
if (skin !== 'code') skin = 'photo';

const plainURL = key => skin === 'code'
  ? window.DRAWN(key)
  : `assets/photo/${key}.${key === 'bg' ? 'jpg' : 'png'}`;

const loadImage = src => new Promise((ok, no) => {
  const i = new Image();
  i.onload = () => ok(i);
  i.onerror = no;
  i.src = src;
});

function hsl2rgb(h, s, l) {
  const a = s * Math.min(l, 1 - l);
  const f = n => { const k = (n + h / 30) % 12; return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))); };
  return [f(0), f(8), f(4)];
}

/* re-dye a master picture on a canvas; creases and shine survive */
async function dye(base, spec) {
  const img = await loadImage(plainURL(base));
  const scale = Math.min(1, 640 / Math.max(img.naturalWidth, img.naturalHeight));
  const w = Math.round(img.naturalWidth * scale), h = Math.round(img.naturalHeight * scale);
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const g = c.getContext('2d', { willReadFrequently: true });
  g.drawImage(img, 0, 0, w, h);
  const data = g.getImageData(0, 0, w, h), p = data.data, [H, S, L] = spec.hsl, k = spec.k ?? .9;
  const lut = Array.from({ length: 256 }, (_, v) => hsl2rgb(H, S, Math.max(0, Math.min(1, L + (v / 255 - .53) * k))));
  for (let i = 0; i < p.length; i += 4) {
    if (!p[i + 3]) continue;
    const l = (Math.max(p[i], p[i + 1], p[i + 2]) + Math.min(p[i], p[i + 1], p[i + 2])) >> 1;
    [p[i], p[i + 1], p[i + 2]] = lut[l];
  }
  g.putImageData(data, 0, 0);
  if (spec.pattern) {
    g.globalCompositeOperation = 'source-atop';
    const u = w / 14;
    if (spec.pattern === 'gingham') {
      g.fillStyle = 'rgba(255,255,255,.38)';
      for (let x = 0; x < w; x += u * 1.6) g.fillRect(x, 0, u * .8, h);
      for (let y = 0; y < h; y += u * 1.6) g.fillRect(0, y, w, u * .8);
    } else if (spec.pattern === 'stripes') {
      g.strokeStyle = 'rgba(255,244,226,.88)'; g.lineWidth = u * .55;
      for (let x = -h; x < w + h; x += u * 1.35) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x + h, h); g.stroke(); }
    } else if (spec.pattern === 'dots') {
      g.fillStyle = 'rgba(255,255,255,.92)';
      for (let y = 0, row = 0; y < h; y += u * 1.05, row++)
        for (let x = (row % 2) * u * .6; x < w; x += u * 1.2) { g.beginPath(); g.arc(x, y, u * .24, 0, 7); g.fill(); }
    } else {
      let seed = 7;
      const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
      for (let n = 0; n < w * h / 60; n++) {
        g.fillStyle = rnd() > .5 ? 'rgba(80,45,15,.2)' : 'rgba(255,230,190,.2)';
        g.fillRect(rnd() * w, rnd() * h, 2, 2);
      }
    }
    g.globalCompositeOperation = 'source-over';
  }
  return c.toDataURL('image/png');
}

/* keys: "bucket-rose", or a dyed master such as "wrap-open-yellow:cherry" / "bow-yellow:red" */
const cache = new Map();
function art(key) {
  const id = `${skin}|${key}`;
  if (!cache.has(id)) {
    const [base, colour] = key.split(':');
    const list = base.startsWith('bow') ? RIBBONS : PAPERS;
    const spec = colour && list.find(x => x.id === colour);
    cache.set(id, spec && spec.hsl ? dye(base, spec).catch(() => plainURL(base)) : Promise.resolve(plainURL(base)));
  }
  return cache.get(id);
}
function setArt(img, key) {
  img.dataset.art = key;
  art(key).then(url => { if (img.dataset.art === key) img.src = url; });
}

/* ------------------------------------------------------------- bouquet geometry
   Everything is placed inside a 460 x 360 box whose floor is y = 346. */
const SLOTS = [
  [-5, 1], [19, 1.02], [-26, .98], [-36, .8], [34, .84], [5, 1.12], [-15, .76], [13, .74],
  [-45, .9], [45, .9], [-2, .68], [26, .64], [-31, 1.06], [30, 1.08], [-22, .6], [3, .9],
];

function stemSize(id, scale) {
  const [w, h] = window.SIZES[`stem-${id}`];
  const k = .52 * Math.min(scale, 282 / (h * .52));
  return [w * k, h * k];
}

/* front wall of an open container: the lower half of its rim, as % polygon */
function rim(cy, ry) {
  const pts = [[0, cy - 4]];
  for (let i = 0; i <= 12; i++) { const t = Math.PI * i / 12; pts.push([50 - 49 * Math.cos(t), cy + ry * Math.sin(t)]); }
  pts.push([100, cy - 4], [100, 100], [0, 100]);
  return pts;
}

function layers(st) {
  const out = [];
  if (!st.paper) return out;
  const v = st.vessel, wrapped = v === 'wrap' && !!st.ribbon;
  const add = (k, art, x, y, w, h, extra) => out.push({ k, art, x, y, w, h, rot: 0, z: 1, ...extra });

  let pivot = 308, spread = 1, box = null;
  if (v === 'wrap') {
    if (wrapped) spread = .74;
    else add(`open-${st.paper}`, `wrap-open-yellow:${st.paper}`, 50, 82, 360, 258, { cls: 'b-open', z: 0 });
  } else if (v === 'vase') {
    box = { x: 183, y: 168, w: 94, h: 178, art: 'box-vase' }; pivot = 318; spread = .6;
  } else if (v === 'hat') {
    box = { x: 117, y: 156, w: 226, h: 190, art: `box-hat:${st.paper}`, clip: rim(17, 19) }; pivot = 276; spread = .8;
  } else {
    box = { x: 108, y: 160, w: 244, h: 190, art: 'box-basket', clip: rim(20, 19) }; pivot = 278; spread = .82;
  }
  if (box && v !== 'vase') add(`back-${v}-${st.paper}`, box.art, box.x, box.y, box.w, box.h, { cls: 'b-vessel', z: 0 });

  st.stems.forEach((s, i) => {
    const [angle, scale] = SLOTS[i];
    const [w, h] = stemSize(s.id, scale);
    const lift = wrapped ? (1.14 - scale) * 105 : v === 'vase' ? 12 + (1.14 - scale) * 80 : v === 'wrap' ? 0 : (1.14 - scale) * 40;
    const top = pivot - h - lift;
    // in glass only the bare stem may show below the neck, never blooms outside the vase
    let clip;
    if (v === 'vase') {
      const m = Math.max(20, Math.min(90, (196 - top) / h * 100));
      clip = [[0, 0], [100, 0], [100, m - 6], [54, m + 6], [54, 100], [46, 100], [46, m + 6], [0, m - 6]];
    }
    add(`stem-${s.uid}`, `stem-${s.id}`, 230 - w / 2 + angle * .35 * spread, top, w, h,
      { cls: 'b-stem', rot: angle * spread, z: Math.round(220 - scale * 100), uid: s.uid, clip });
  });

  if (v === 'vase') add('front-vase', box.art, box.x, box.y, box.w, box.h, { cls: 'b-vessel glass', z: 300, alpha: .82 });
  else if (box) add(`front-${v}-${st.paper}`, box.art, box.x, box.y, box.w, box.h, { cls: 'b-vessel', z: 300, clip: box.clip });
  if (wrapped) add(`cone-${st.paper}`, `wrap-cone-yellow:${st.paper}`, 62, 134, 336, 204, { cls: 'b-cone', z: 300 });

  if (st.ribbon) {
    const at = { wrap: [168, 236, 124, 112], vase: [196, 196, 68, 63], hat: [182, 232, 96, 88], basket: [184, 236, 92, 84] }[v];
    add(`bow-${v}-${st.ribbon}`, `bow-yellow:${st.ribbon}`, ...at, { cls: 'b-bow', z: 301 });
  }
  return out;
}

/* ------------------------------------------------------------- note card */
function drawCard(canvas, style, strokes, message, upTo = Infinity) {
  const g = canvas.getContext('2d'), W = canvas.width, H = canvas.height, u = W / 1212;
  const dark = style === 'midnight';
  g.clearRect(0, 0, W, H);
  g.fillStyle = dark ? '#251f3a' : '#fffdf8';
  g.fillRect(0, 0, W, H);

  if (style === 'scallop') {
    const m = 44 * u, r = 21 * u;
    g.strokeStyle = '#e8526e'; g.lineWidth = Math.max(2, 9 * u); g.lineCap = 'round';
    const side = (x0, y0, x1, y1, nx, ny) => {
      const n = Math.round(Math.hypot(x1 - x0, y1 - y0) / (r * 2));
      for (let i = 0; i < n; i++) {
        const a = i / n, b = (i + 1) / n, mid = (a + b) / 2;
        g.beginPath();
        g.moveTo(x0 + (x1 - x0) * a, y0 + (y1 - y0) * a);
        g.quadraticCurveTo(x0 + (x1 - x0) * mid + nx * r * 1.5, y0 + (y1 - y0) * mid + ny * r * 1.5, x0 + (x1 - x0) * b, y0 + (y1 - y0) * b);
        g.stroke();
      }
    };
    side(m, m, W - m, m, 0, -1); side(W - m, m, W - m, H - m, 1, 0);
    side(W - m, H - m, m, H - m, 0, 1); side(m, H - m, m, m, -1, 0);
  } else if (style === 'classic' || dark) {
    g.strokeStyle = dark ? '#e9c46a' : '#c9b79a'; g.lineWidth = Math.max(1, 4 * u);
    g.strokeRect(34 * u, 34 * u, W - 68 * u, H - 68 * u);
    g.lineWidth = Math.max(.5, 2 * u);
    g.strokeRect(50 * u, 50 * u, W - 100 * u, H - 100 * u);
  } else if (style === 'checker') {
    const t = W / 24;
    g.fillStyle = '#f4571c';
    for (let i = 0; i < 24; i++) {
      if (i % 2 === 0) { g.fillRect(i * t, 0, t, t); g.fillRect(i * t + t, H - t, t, t); }
    }
    for (let y = t, i = 1; y < H - t; y += t, i++) { if (i % 2 === 0) g.fillRect(0, y, t, t); else g.fillRect(W - t, y, t, t); }
  } else if (style === 'hearts') {
    const heart = (x, y, r, c) => {
      g.fillStyle = c; g.beginPath(); g.moveTo(x, y + r);
      g.bezierCurveTo(x - r * 2, y - r * .4, x - r * .7, y - r * 1.5, x, y - r * .45);
      g.bezierCurveTo(x + r * .7, y - r * 1.5, x + r * 2, y - r * .4, x, y + r); g.fill();
    };
    for (let i = 0; i < 13; i++) {
      heart(58 * u + i * 91.3 * u, 54 * u, 17 * u, i % 2 ? '#ff8fb0' : '#d81f45');
      heart(58 * u + i * 91.3 * u, H - 54 * u, 17 * u, i % 2 ? '#d81f45' : '#ff8fb0');
    }
  } else {
    g.strokeStyle = '#7d9fd6'; g.lineWidth = Math.max(1, 3 * u);
    g.strokeRect(34 * u, 34 * u, W - 68 * u, H - 68 * u);
    const bloom = (x, y, r) => {
      g.fillStyle = '#5b83cf';
      for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5; g.beginPath(); g.ellipse(x + Math.cos(a) * r, y + Math.sin(a) * r, r * .9, r * .65, a, 0, 7); g.fill(); }
      g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(x, y, r * .55, 0, 7); g.fill();
    };
    g.strokeStyle = '#6f9561'; g.lineWidth = 6 * u;
    g.beginPath(); g.moveTo(W - 80 * u, H - 60 * u); g.quadraticCurveTo(W - 130 * u, H - 110 * u, W - 130 * u, H - 180 * u); g.stroke();
    bloom(W - 132 * u, H - 192 * u, 34 * u); bloom(W - 78 * u, H - 112 * u, 24 * u); bloom(W - 196 * u, H - 96 * u, 18 * u);
  }

  const inkOf = i => (dark && !i ? '#fff3dc' : INKS[i] || INKS[0]);

  if (message && !strokes.length) {
    const shown = upTo === Infinity ? message : message.slice(0, Math.floor(upTo));
    g.fillStyle = inkOf(0);
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `500 ${94 * u}px Caveat, "Bradley Hand", cursive`;
    const lines = [''];
    for (const word of message.trim().split(/\s+/)) {
      const t = (lines[lines.length - 1] + ' ' + word).trim();
      if (g.measureText(t).width > W - 220 * u && lines[lines.length - 1]) lines.push(word);
      else lines[lines.length - 1] = t;
    }
    let left = shown.length;
    lines.slice(0, 5).forEach((l, i, all) => {
      g.fillText(l.slice(0, Math.max(0, left)), W / 2, H / 2 + (i - (all.length - 1) / 2) * 104 * u, W - 160 * u);
      left -= l.length + 1;
    });
  }

  g.lineWidth = Math.max(1.6, 5.5 * u);
  g.lineCap = g.lineJoin = 'round';
  let budget = upTo;
  for (const { c, p } of strokes) {
    if (budget <= 0) break;
    const s = budget < p.length ? p.slice(0, Math.max(1, Math.floor(budget))) : p;
    budget -= p.length;
    g.strokeStyle = g.fillStyle = inkOf(c);
    if (s.length === 1) { g.beginPath(); g.arc(s[0][0] * W, s[0][1] * H, g.lineWidth / 2, 0, 7); g.fill(); continue; }
    g.beginPath();
    g.moveTo(s[0][0] * W, s[0][1] * H);
    for (let i = 1; i < s.length - 1; i++) g.quadraticCurveTo(s[i][0] * W, s[i][1] * H, (s[i][0] + s[i + 1][0]) / 2 * W, (s[i][1] + s[i + 1][1]) / 2 * H);
    g.lineTo(s[s.length - 1][0] * W, s[s.length - 1][1] * H);
    g.stroke();
  }
}

/* ------------------------------------------------------------- DOM bouquet */
const clipCSS = pts => pts ? `polygon(${pts.map(([x, y]) => `${x.toFixed(1)}% ${y.toFixed(1)}%`).join(',')})` : '';

function renderBouquet(root, st, onNote) {
  const wanted = new Set();
  const keep = (key, make) => {
    wanted.add(key);
    let n = root.querySelector(`[data-k="${key}"]`);
    if (!n) { n = make(); n.dataset.k = key; root.appendChild(n); }
    return n;
  };
  for (const l of layers(st)) {
    const n = keep(l.k, () => { const i = document.createElement('img'); i.alt = ''; i.className = l.cls; setArt(i, l.art); return i; });
    Object.assign(n.style, {
      left: l.x + 'px', top: l.y + 'px', width: l.w + 'px', height: l.h + 'px', zIndex: l.z,
      clipPath: clipCSS(l.clip), opacity: l.alpha ?? '',
    });
    if (l.cls === 'b-stem') {
      n.style.transform = `rotate(${l.rot}deg)`;
      n.classList.toggle('waiting', !!st.stems.find(s => s.uid === l.uid)?.flying);
    }
  }
  if (st.paper && st.tucked) {
    const n = keep('note', () => {
      const cv = Object.assign(document.createElement('canvas'), { width: 384, height: 246, className: 'b-note' });
      if (onNote) cv.addEventListener('click', onNote);
      return cv;
    });
    drawCard(n, st.card, st.strokes, st.text);
  }
  [...root.children].forEach(n => { if (!wanted.has(n.dataset.k)) n.remove(); });
}

return {
  FLOWERS, flower, SHELVES, PAPERS, RIBBONS, VESSELS, CARDS, INKS, PRESETS, MAX_STEMS, DELIVERY,
  emptyState, total,
  art, setArt, plainURL, loadImage,
  get skin() { return skin; },
  setSkin(next) { skin = next === 'code' ? 'code' : 'photo'; try { localStorage.setItem('petal-skin', skin); } catch { /* private mode */ } },
  stemSize, layers, renderBouquet, drawCard,
};
})();
