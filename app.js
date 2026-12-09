/* Daste Gol — the shop: shelves, bouquet, studio panel, note card, glove. */
(() => {
'use strict';
const P = window.Petal;
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const el = (tag, cls, parent) => { const n = document.createElement(tag); if (cls) n.className = cls; if (parent) parent.appendChild(n); return n; };
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

const stage = $('#stage'), scene = $('#scene'), shop = $('#shop'), bouquet = $('#bouquet'), studio = $('#studio');
const view = { W: 1440, H: 900, s: 1, tall: false };

let state = P.emptyState();
let history = [];
let uid = 0;
let shelf = 0;
let step = 'wrap';

/* ------------------------------------------------------------- history */
const snapshot = () => JSON.stringify(state, (k, v) => (k === 'flying' ? undefined : v));
function change(fn) {
  history.push(snapshot());
  if (history.length > 80) history.shift();
  fn();
  hold = 0;
  update();
}
function undo() {
  const last = history.pop();
  if (!last) return;
  state = JSON.parse(last);
  hold = 0;
  update();
}

/* ------------------------------------------------------------- signs */
function scallop(x, y, w, h, r) {
  const nx = Math.max(2, Math.round(w / (r * 2))), ny = Math.max(2, Math.round(h / (r * 2)));
  const sx = w / nx, sy = h / ny;
  let d = `M${x} ${y}`;
  for (let i = 0; i < nx; i++) d += `a${sx / 2} ${r * .75} 0 0 1 ${sx} 0`;
  for (let i = 0; i < ny; i++) d += `a${r * .75} ${sy / 2} 0 0 1 0 ${sy}`;
  for (let i = 0; i < nx; i++) d += `a${sx / 2} ${r * .75} 0 0 1 ${-sx} 0`;
  for (let i = 0; i < ny; i++) d += `a${r * .75} ${sy / 2} 0 0 1 0 ${-sy}`;
  return d + 'Z';
}
function signSVG(a, b) {
  const boot = (x, f) => `<g transform="translate(${x} 78) scale(${f} 1)"><path d="M-3 0h6v11l8 3q4 4-1 6h-13z" fill="#ee6a1f"/></g>`;
  return `<svg viewBox="0 0 180 100" role="img" aria-label="${a} ${b}">${boot(46, -1)}${boot(134, 1)}
    <path d="${scallop(12, 12, 156, 66, 9)}" fill="#fbf3e6" stroke="#e88fa8" stroke-width="2.5"/>
    <g fill="#8c2a22" text-anchor="middle" class="serif" font-size="23"><text x="90" y="41">${a}</text><text x="90" y="64">${b}</text></g></svg>`;
}
function logoSVG() {
  const word = `<g class="logo-fa" text-anchor="middle" direction="rtl" font-size="82">
    <text x="145" y="90" fill="#b8301f" stroke="#b8301f" stroke-width="8" stroke-linejoin="round" transform="translate(2.5 4)">دسته‌گل</text>
    <text x="145" y="90" fill="#ffd23f" stroke="#d8452a" stroke-width="3" paint-order="stroke">دسته‌گل</text></g>`;
  return `<svg viewBox="0 0 290 152"><rect x="1" y="1" width="288" height="150" rx="3" fill="#a9a49a"/><rect x="5" y="5" width="280" height="142" fill="#e9e6de"/><rect x="9" y="9" width="272" height="134" fill="#f3eee2"/>
    ${word}<text x="145" y="131" text-anchor="middle" class="serif logo-en" font-size="21" fill="#8c2a22">DASTE GOL</text></svg>`;
}
$('#logo').innerHTML = logoSVG();
$('#start-sign').innerHTML = signSVG('Wrap it', 'your way.');
$('#hurry-sign').innerHTML = signSVG('In a', 'hurry?');

/* ------------------------------------------------------------- shelves */
const tabs = P.SHELVES.map((s, i) => {
  const b = el('button', '', $('#shelf-tabs'));
  b.type = 'button';
  b.setAttribute('role', 'tab');
  b.textContent = s.name;
  b.addEventListener('click', () => showShelf(i));
  return b;
});

const buckets = P.FLOWERS.map(f => {
  const b = el('button', 'bucket', shop);
  b.type = 'button';
  b.setAttribute('aria-label', `Add ${f.name}, $${f.price}`);
  const img = el('img', '', b);
  img.alt = '';
  const badge = el('span', 'badge', b);
  const tag = el('div', 'tag', shop);
  el('span', '', tag).textContent = f.name;
  el('b', '', tag).textContent = `$${f.price}`;
  draggable(b, {
    key: `stem-${f.id}`,
    size: () => P.stemSize(f.id, 1),
    drop: from => addStem(f.id, from),
    tap: () => addStem(f.id),
  });
  return { f, b, img, badge, tag };
});
const bucketOf = id => buckets.find(x => x.f.id === id);

function showShelf(i, animate = true) {
  shelf = (i + P.SHELVES.length) % P.SHELVES.length;
  tabs.forEach((t, n) => t.setAttribute('aria-selected', n === shelf));
  const ids = P.SHELVES[shelf].flowers;
  buckets.forEach(x => {
    const on = ids.includes(x.f.id);
    x.b.hidden = x.tag.hidden = !on;
    if (!on) return;
    if (!x.img.dataset.art) P.setArt(x.img, `bucket-${x.f.id}`);
    if (animate && !reduced) {
      const delay = ids.indexOf(x.f.id) * 45;
      for (const n of [x.b, x.tag]) n.animate([{ opacity: 0, translate: '36px 0' }, { opacity: 1, translate: '0 0' }], { duration: 380, delay, easing: 'cubic-bezier(.2,1.3,.4,1)', fill: 'backwards' });
    }
  });
  placeShelf();
}

/* ------------------------------------------------------------- studio panel */
const STEPS = [['wrap', 'Wrap'], ['flowers', 'Flowers'], ['ribbon', 'Ribbon'], ['note', 'Note'], ['send', 'Send']];
const stepTabs = STEPS.map(([id, name], i) => {
  const b = el('button', '', $('.steps'));
  b.type = 'button';
  b.setAttribute('role', 'tab');
  b.dataset.step = id;
  el('i', '', b).textContent = i + 1;
  el('span', '', b).textContent = name;
  b.addEventListener('click', () => go(id));
  return b;
});
function go(id) { step = id; update(); }
const stepIndex = () => STEPS.findIndex(s => s[0] === step);
$('#back').addEventListener('click', () => go(STEPS[Math.max(0, stepIndex() - 1)][0]));
$('#next').addEventListener('click', () => {
  if (step === 'send') return openSend();
  if (step === 'wrap' && !state.paper) return choosePaper('barbie', true);
  if (step === 'flowers' && !state.stems.length) { say('Add at least one flower first.', 2000); wiggle(...onShelf()); return; }
  go(STEPS[stepIndex() + 1][0]);
});
const onShelf = () => buckets.filter(x => !x.b.hidden).map(x => x.b);

const VESSEL_ICON = {
  wrap: '<path d="M5 6c3 1 5 3 7 5 2-2 4-4 7-5l-5.500 13h-3Z"/>',
  vase: '<path d="M8 3h8l-1.500 5c4 3 3 10 0 13h-5c-3-3-4-10 0-13Z"/>',
  hat: '<ellipse cx="12" cy="8" rx="8" ry="3"/><path d="M4 8v10c0 4 16 4 16 0V8"/>',
  basket: '<path d="M3 10h18l-2.500 10h-13ZM3 10c0-2 18-2 18 0M9 11v8M15 11v8M5 15h14"/>',
};
const vesselButtons = P.VESSELS.map(v => {
  const b = el('button', 'choice', $('#vessels'));
  b.type = 'button';
  b.innerHTML = `<svg class="ico" viewBox="0 0 24 24">${VESSEL_ICON[v.id]}</svg><span>${v.name}</span><small>${v.fee ? '+$' + v.fee : 'Free'}</small>`;
  b.addEventListener('click', () => change(() => { state.vessel = v.id; if (!state.paper) state.paper = 'barbie'; }));
  return b;
});

const paperButtons = P.PAPERS.map(p => {
  const b = el('button', 'swatch', $('#papers'));
  b.type = 'button';
  b.title = p.name;
  b.setAttribute('aria-label', `${p.name} paper`);
  b.style.background = p.css;
  b.addEventListener('click', () => choosePaper(p.id));
  return b;
});

const ribbonButtons = [...P.RIBBONS, { id: null, name: 'No ribbon' }].map(r => {
  const b = el('button', 'ribbon', $('#ribbons'));
  b.type = 'button';
  b.setAttribute('aria-label', r.id ? `${r.name} ribbon` : 'No ribbon');
  if (r.id) { const i = el('img', '', b); i.alt = ''; P.setArt(i, `bow-yellow:${r.id}`); }
  else el('span', 'none', b);
  el('small', '', b).textContent = r.name;
  if (r.id) draggable(b, { key: `bow-yellow:${r.id}`, size: () => [120, 132], drop: () => tie(r.id), tap: () => tie(r.id) });
  else b.addEventListener('click', () => { if (state.ribbon) change(() => { state.ribbon = null; }); });
  return b;
});

const cardButtons = P.CARDS.map(c => {
  const b = el('button', 'card-pick', $('#cards'));
  b.type = 'button';
  b.setAttribute('aria-label', `${c.name} card`);
  const cv = el('canvas', '', b);
  cv.width = 303; cv.height = 193;
  P.drawCard(cv, c.id, [], '');
  el('small', '', b).textContent = c.name;
  b.addEventListener('click', () => openNote(c.id));
  return b;
});

let pickedKey = '';
function renderPicked() {
  const counts = new Map();
  state.stems.forEach(s => counts.set(s.id, (counts.get(s.id) || 0) + 1));
  $('.pane[data-step="flowers"] .empty').hidden = counts.size > 0;
  const key = P.skin + JSON.stringify([...counts]);
  if (key === pickedKey) return;
  pickedKey = key;
  const list = $('#picked');
  const had = document.activeElement?.getAttribute('aria-label');
  list.textContent = '';
  for (const [id, n] of counts) {
    const f = P.flower(id);
    const li = el('li', '', list);
    const img = el('img', '', el('span', 'thumb', li));
    img.alt = '';
    P.setArt(img, `stem-${id}`);
    const name = el('span', 'name', li);
    name.textContent = f.name;
    el('small', '', name).textContent = `$${f.price * n}`;
    const button = (label, text, fn) => {
      const b = el('button', 'step-btn', li);
      b.type = 'button'; b.textContent = text; b.setAttribute('aria-label', label);
      b.addEventListener('click', fn);
      if (label === had) b.focus();
    };
    button(`Remove one ${f.name}`, '−', () => removeStem(id));
    el('b', '', li).textContent = n;
    button(`Add one ${f.name}`, '+', () => addStem(id));
  }
}

/* ------------------------------------------------------------- layout */
function place(node, x, y, w, h) {
  const s = node.style;
  s.left = x + 'px'; s.top = y + 'px';
  if (w != null) s.width = w + 'px';
  if (h != null) s.height = h + 'px';
}
/* show a region of the 1536x960 background inside a destination box */
function slice([sx, sy, sw, sh], [x, y, w, h]) {
  const i = el('i', '', scene);
  place(i, x, y, w, h);
  i.style.backgroundSize = `${1536 * w / sw}px ${960 * h / sh}px`;
  i.style.backgroundPosition = `${-sx * w / sw}px ${-sy * h / sh}px`;
}

function placeShelf() {
  const { W, tall } = view, k = W / 1440;
  P.SHELVES[shelf].flowers.forEach((id, i) => {
    const { b, tag } = bucketOf(id);
    const [sw, sh] = window.SIZES[`bucket-${id}`];
    const h = tall ? 156 : 180, w = sw * h / sh;
    const cx = tall ? 128 + (i % 3) * 232 : [300, 475, 650, 825, 1000, 1175][i] * k;
    const base = tall ? (i < 3 ? 372 : 600) : 462;
    place(b, cx - w / 2, base - h, w, h);
    place(tag, cx - (tall ? 108 : 68), tall ? base + 4 : 470, tall ? 216 : 136, tall ? 58 : 42);
  });
}

function layout() {
  const vw = innerWidth, vh = innerHeight;
  const tall = vw / vh < 1.05;
  const sheet = tall ? Math.round(Math.min(340, Math.max(280, vh * .4))) : 0;
  const W = tall ? 720 : Math.min(1760, Math.max(1380, 900 * vw / vh));
  const H = tall ? 1040 : 900;
  const s = Math.min(vw / W, (vh - sheet) / H);
  Object.assign(view, { W, H, s, tall });

  document.body.classList.toggle('tall', tall);
  document.documentElement.style.setProperty('--sheet', sheet + 'px');
  const host = tall ? $('#sheet') : stage;
  if (studio.parentElement !== host) host.appendChild(studio);
  studio.classList.toggle('abs', !tall);

  stage.style.width = W + 'px';
  stage.style.height = H + 'px';
  stage.style.transform = `scale(${s}) translate(-50%, -50%)`;

  scene.textContent = '';
  if (!tall) slice([0, 0, 1536, 960], [0, 0, W, H]);
  else {
    slice([500, 0, 394, 364], [0, 0, W, 668]);          // wall
    slice([438, 500, 500, 190], [0, 660, W, 190]);      // tiles
    slice([438, 700, 500, 160], [0, 850, W, H - 850]);  // counter
    for (const y of [364, 592]) place(el('i', 'ledge', scene), 0, y, W, 24);
  }

  const k = W / 1440;
  if (!tall) {
    place($('#logo'), W / 2 - 135, 22, 270, 141);
    place($('#ready-btn'), 26, 34, 156, 44);
    place($('#help'), W - 176, 34, 150, 44);
    place($('#skin'), W - 176, 88, 150);
    place($('#shelf-tabs'), W / 2, 184);
    place($('#hint'), W / 2, 520);
    place($('#register'), 232 * k - 131, 562, 262, 296);
    place($('#hurry'), 232 * k - 135, 600, 270);
    place($('#start-sign'), W / 2 - 100, 630, 200, 111);
    place(bouquet, W / 2 - 230, 515);
    place($('#undo'), W / 2 - 50, 858, 100, 32);
    place(studio, W - 482, 534, 462, 356);
  } else {
    place($('#logo'), 250, 14, 220, 115);
    place($('#ready-btn'), 14, 20, 214, 56);
    place($('#help'), 492, 20, 214, 56);
    place($('#skin'), 492, 84, 214);
    place($('#shelf-tabs'), W / 2, 142);
    place($('#hint'), W / 2, 670);
    place($('#start-sign'), W / 2 - 140, 760, 280, 156);
    place(bouquet, W / 2 - 230, H - 358);
    studio.removeAttribute('style');
  }
  placeShelf();
  update();
}

/* ------------------------------------------------------------- state -> screen */
function hintText() {
  const n = state.stems.length, short = view.tall;
  if (!state.paper) return short ? 'Choose a wrap or tap a flower.' : 'Choose a wrap, or tap any flower to start.';
  if (state.tucked) return short ? 'Card added.' : 'Card added. Send it to someone you love.';
  if (!n) return 'Now add flowers from the shelf.';
  if (state.ribbon) return short ? 'Tied! Add a card?' : 'Beautifully tied. Now add a card?';
  if (n < 3) return 'Lovely. A few more stems?';
  return 'Happy with it? Tie a ribbon.';
}

let hintTimer, holdTimer, hold = 0;
function say(text, ms) {
  const h = $('#hint');
  if (ms) { hold = 1; clearTimeout(holdTimer); holdTimer = setTimeout(() => { hold = 0; say(hintText()); }, ms); }
  clearTimeout(hintTimer);
  if (h.textContent === text) { h.classList.remove('swap'); return; }
  h.classList.add('swap');
  hintTimer = setTimeout(() => { h.textContent = text; h.classList.remove('swap'); }, h.textContent ? 150 : 0);
}

const redrawBouquet = () => P.renderBouquet(bouquet, state, () => openNote(state.card));

let shownTotal = '';
function update() {
  const { paper, ribbon, stems, tucked, vessel } = state;
  const show = (node, on) => node.classList.toggle('off', !on);

  show($('#start-sign'), !paper);
  show($('#hurry'), !paper && !view.tall);
  show($('#register'), !!paper && !view.tall);
  show($('#undo'), history.length > 0 && !view.tall);

  stepTabs.forEach(b => {
    const id = b.dataset.step;
    b.setAttribute('aria-selected', id === step);
    b.classList.toggle('done', (id === 'wrap' && !!paper) || (id === 'flowers' && stems.length > 0) || (id === 'ribbon' && !!ribbon) || (id === 'note' && tucked));
  });
  $$('.pane').forEach(p => { p.hidden = p.dataset.step !== step; });
  $('#back').disabled = stepIndex() === 0;
  $('#next').textContent = step === 'send' ? 'Send' : 'Next';
  $('#studio-undo').disabled = !history.length;

  vesselButtons.forEach((b, i) => b.setAttribute('aria-pressed', !!paper && P.VESSELS[i].id === vessel));
  const colourless = vessel === 'vase' || vessel === 'basket';
  $('#papers').classList.toggle('muted', colourless);
  $('#paper-label').textContent = colourless ? 'The vase and basket keep their natural colour.' : paper ? `Colour: ${P.PAPERS.find(p => p.id === paper).name}` : 'Choose a colour';
  paperButtons.forEach((b, i) => b.setAttribute('aria-pressed', P.PAPERS[i].id === paper));
  ribbonButtons.forEach((b, i) => b.setAttribute('aria-pressed', (P.RIBBONS[i]?.id ?? null) === ribbon));
  cardButtons.forEach((b, i) => b.setAttribute('aria-pressed', tucked && P.CARDS[i].id === state.card));
  renderPicked();

  buckets.forEach(({ f, badge }) => {
    const n = stems.filter(s => s.id === f.id).length;
    if (n) badge.textContent = n;
    badge.classList.toggle('on', n > 0);
  });
  tabs.forEach((t, i) => t.classList.toggle('has', stems.some(s => P.SHELVES[i].flowers.includes(s.id))));

  const money = `$${P.total(state).toFixed(2)}`;
  $('#total').textContent = money;
  $('#studio-total').textContent = money;
  if (shownTotal && shownTotal !== money) for (const n of [$('#total'), $('#studio-total')]) { n.classList.remove('tick'); void n.offsetWidth; n.classList.add('tick'); }
  shownTotal = money;

  const v = P.VESSELS.find(x => x.id === vessel);
  $('#summary').textContent = stems.length
    ? `${stems.length} stem${stems.length > 1 ? 's' : ''} in a ${v.name.toLowerCase()}${ribbon ? ', tied with a ribbon' : ''}${tucked ? ', with your card' : ''}.`
    : 'Add some flowers and your bouquet is ready to send.';
  $('#send').classList.toggle('ready', stems.length > 0);

  redrawBouquet();
  if (!hold) say(hintText());
}

/* ------------------------------------------------------------- actions */
function wiggle(...nodes) {
  nodes.forEach(n => { n.classList.remove('nudge'); void n.offsetWidth; n.classList.add('nudge'); });
}

function choosePaper(id, advance) {
  change(() => { state.paper = id; if (advance) step = 'flowers'; });
}

function addStem(id, from) {
  if (state.stems.length >= P.MAX_STEMS) { say('Sixteen stems is the most one bouquet holds.', 2200); return; }
  const stem = { id, uid: ++uid, flying: !reduced };
  const first = !state.paper;
  change(() => {
    if (first) state.paper = 'barbie';
    state.stems.push(stem);
    if (step === 'wrap') step = 'flowers';
  });
  if (first) say('We put it in pink paper. Change it any time.', 2600);
  if (stem.flying) fly(stem, from);
}

function removeStem(id) {
  const i = state.stems.map(s => s.id).lastIndexOf(id);
  if (i >= 0) change(() => state.stems.splice(i, 1));
}

/* a gloved hand lifts the stem from the bucket and sets it into the bouquet */
function fly(stem, from) {
  const l = P.layers(state).find(x => x.uid === stem.uid);
  const done = () => {
    stem.flying = false;
    const live = state.stems.find(s => s.uid === stem.uid);
    if (live) live.flying = false;
    redrawBouquet();
  };
  if (!l) return done();
  const x = bucketOf(stem.id);
  const start = from || (x.b.hidden ? { x: view.W / 2, y: 300 } : { x: x.b.offsetLeft + x.b.offsetWidth / 2, y: x.b.offsetTop + x.b.offsetHeight * .3 });
  const rad = l.rot * Math.PI / 180;
  const end = {
    x: parseFloat(bouquet.style.left) + l.x + l.w / 2 + Math.sin(rad) * l.h / 2,
    y: parseFloat(bouquet.style.top) + l.y + l.h / 2 + (1 - Math.cos(rad)) * l.h / 2,
  };
  const f = el('div', 'flyer', stage);
  P.setArt(el('img', '', f), `stem-${stem.id}`);
  P.setArt(el('img', 'grip', f), 'hand-pinch');
  place(f, 0, 0, l.w, l.h);
  const at = (p, a, s) => `translate(${p.x - l.w / 2}px, ${p.y - l.h / 2}px) rotate(${a}deg) scale(${s})`;
  const mid = { x: (start.x + end.x) / 2 + 30, y: Math.min(start.y, end.y) - (from ? 20 : 80) };
  const anim = f.animate(
    [{ transform: at(start, 0, .6) }, { transform: at(mid, l.rot - 14, 1.06), offset: .45 }, { transform: at(end, l.rot, 1) }],
    { duration: from ? 340 : 640, easing: 'cubic-bezier(.45,.05,.3,1)', fill: 'forwards' });
  const land = () => { f.remove(); done(); };
  anim.finished.then(land, land);
  setTimeout(land, 1500);   // background tabs may never finish the animation
}

function tie(id) {
  const first = !state.ribbon;
  if (!state.stems.length) { say('Add your flowers first, then tie them.', 2000); wiggle(...onShelf()); return; }
  change(() => { state.ribbon = id; });
  if (first) sparkle();
}

function sparkle(host = stage, cx = parseFloat(bouquet.style.left) + 230, cy = parseFloat(bouquet.style.top) + 220, spread = 1) {
  if (reduced) return;
  const colors = ['#fff', '#ffd23f', '#ff5c93', '#ee6a1f'];
  for (let i = 0; i < 28; i++) {
    const p = el('div', 'flyer', host);
    const size = 6 + Math.random() * 9;
    place(p, cx, cy, size, size * .65);
    p.style.background = colors[i % 4];
    p.style.borderRadius = '60% 10%';
    const a = Math.PI * 2 * i / 28 + Math.random() * .4, r = (100 + Math.random() * 130) * spread;
    p.animate(
      [{ transform: 'translate(0,0) rotate(0)', opacity: 1 }, { transform: `translate(${Math.cos(a) * r}px, ${Math.sin(a) * r + 50}px) rotate(${Math.random() * 540}deg)`, opacity: 0 }],
      { duration: 700 + Math.random() * 500, easing: 'cubic-bezier(.15,.7,.4,1)', fill: 'forwards' }
    ).finished.then(() => p.remove(), () => p.remove());
    setTimeout(() => p.remove(), 1600);
  }
}

function reset() {
  state = P.emptyState();
  history = [];
  step = 'wrap';
  hold = 0;
  showShelf(0, false);
  update();
}

function usePreset(preset) {
  change(() => {
    state = {
      ...P.emptyState(), vessel: preset.vessel, paper: preset.paper, ribbon: preset.ribbon,
      stems: preset.stems.map(id => ({ id, uid: ++uid })), card: preset.card, text: preset.text, tucked: true,
    };
    step = 'send';
  });
  sparkle();
}

$('#undo').addEventListener('click', undo);
$('#studio-undo').addEventListener('click', undo);
$('#start-over').addEventListener('click', () => change(() => { state = P.emptyState(); step = 'wrap'; }));
$('#send').addEventListener('click', () => openSend());
$('#send-open').addEventListener('click', () => openSend());

/* ------------------------------------------------------------- dialogs */
function openDialog(d) {
  d.showModal();
  d.focus();
  liftGlove();
}
$$('dialog [data-close]').forEach(b => b.addEventListener('click', () => b.closest('dialog').close()));
$('#help').addEventListener('click', () => openDialog($('#help-dialog')));

const readyDialog = $('#ready-dialog');
let presetsBuilt = '';
function openReady() {
  if (presetsBuilt !== P.skin) {
    presetsBuilt = P.skin;
    const grid = $('#presets');
    grid.textContent = '';
    P.PRESETS.forEach(preset => {
      const b = el('button', 'preset', grid);
      b.type = 'button';
      const mini = el('span', 'bouquet', el('span', 'frame', b));
      const demo = { ...P.emptyState(), vessel: preset.vessel, paper: preset.paper, ribbon: preset.ribbon, stems: preset.stems.map((id, i) => ({ id, uid: i })) };
      P.renderBouquet(mini, demo);
      el('b', '', b).textContent = preset.name;
      el('small', '', b).textContent = `$${P.total(demo)}`;
      b.addEventListener('click', () => { readyDialog.close(); usePreset(preset); });
    });
  }
  openDialog(readyDialog);
}
$('#ready-btn').addEventListener('click', openReady);
$$('[data-ready]').forEach(b => b.addEventListener('click', openReady));

function openSend() {
  if (!state.stems.length) {
    go('flowers');
    say('Add some flowers first, then send them.', 2200);
    wiggle(...onShelf());
    return;
  }
  window.Gift.open();
}

/* ------------------------------------------------------------- note card */
const noteDialog = $('#note-dialog'), cardCanvas = $('#card-canvas');
let draft = [], stroke = null, ink = 0, noteStyle = 'scallop';
const redraw = () => P.drawCard(cardCanvas, noteStyle, draft, $('#message').value);

const inkButtons = P.INKS.map((c, i) => {
  const b = el('button', 'ink', $('#inks'));
  b.type = 'button';
  b.style.setProperty('--c', c);
  b.setAttribute('aria-label', ['Black', 'Red', 'Blue', 'Pink'][i] + ' ink');
  b.setAttribute('aria-pressed', i === 0);
  b.addEventListener('click', () => { ink = i; inkButtons.forEach((x, n) => x.setAttribute('aria-pressed', n === i)); });
  return b;
});

function openNote(styleId) {
  if (!state.stems.length) { go('flowers'); say('Add your flowers first, then write the card.', 2200); return; }
  noteStyle = styleId;
  draft = state.strokes.map(s => ({ c: s.c, p: s.p.slice() }));
  $('#message').value = state.text;
  redraw();
  openDialog(noteDialog);
}
const inkPoint = e => {
  const r = cardCanvas.getBoundingClientRect();
  return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height];
};
cardCanvas.addEventListener('pointerdown', e => {
  e.preventDefault();
  cardCanvas.setPointerCapture(e.pointerId);
  stroke = { c: ink, p: [inkPoint(e)] };
  draft.push(stroke);
  redraw();
});
cardCanvas.addEventListener('pointermove', e => {
  if (!stroke) return;
  for (const ev of (e.getCoalescedEvents?.().length ? e.getCoalescedEvents() : [e])) stroke.p.push(inkPoint(ev));
  redraw();
});
['pointerup', 'pointercancel'].forEach(t => cardCanvas.addEventListener(t, () => { stroke = null; }));
$('#message').addEventListener('input', redraw);
$('#clear-ink').addEventListener('click', () => { draft = []; redraw(); });
$('#undo-ink').addEventListener('click', () => { draft.pop(); redraw(); });
$('#tuck').addEventListener('click', () => {
  const text = $('#message').value.trim() || (draft.length ? '' : $('#message').placeholder);
  noteDialog.close();
  change(() => {
    state.card = noteStyle;
    state.strokes = draft;
    state.text = text;
    state.tucked = true;
    step = 'send';
  });
});

/* ------------------------------------------------------------- drag and tap */
function toStage(e) {
  const r = stage.getBoundingClientRect();
  return { x: (e.clientX - r.left) / view.s, y: (e.clientY - r.top) / view.s };
}
function overBouquet(p) {
  const x = parseFloat(bouquet.style.left) + 230, y = parseFloat(bouquet.style.top) + 220;
  return Math.hypot(p.x - x, p.y - y) < 210;
}

function draggable(node, o) {
  let start = null, ghost = null, dragged = false;
  node.addEventListener('pointerdown', e => {
    if (e.button) return;
    start = { x: e.clientX, y: e.clientY, touch: e.pointerType !== 'mouse' };
    dragged = false;
    // a quick mouse flick leaves the picture before the first move: hold on to it
    if (!start.touch) node.setPointerCapture(e.pointerId);
  });
  node.addEventListener('pointermove', e => {
    if (!start) return;
    if (!ghost) {
      const dx = e.clientX - start.x, dy = e.clientY - start.y;
      // a sideways swipe on touch belongs to the shelf, not to a flower
      if (Math.hypot(dx, dy) < 8 || (start.touch && Math.abs(dx) > Math.abs(dy))) return;
      dragged = true;
      node.setPointerCapture(e.pointerId);
      ghost = el('div', 'drag-ghost', document.body);
      P.setArt(el('img', '', ghost), o.key);
      const [w, h] = o.size();
      Object.assign(ghost.style, { width: w * view.s + 'px', height: h * view.s + 'px' });
    }
    ghost.style.transform = `translate(${e.clientX - ghost.offsetWidth / 2}px, ${e.clientY - ghost.offsetHeight / 2}px) rotate(-6deg)`;
    bouquet.classList.toggle('drop-ready', overBouquet(toStage(e)));
  });
  const end = e => {
    if (!start) return;
    start = null;
    bouquet.classList.remove('drop-ready');
    if (!ghost) return;
    const p = toStage(e), g = ghost;
    ghost = null;
    g.remove();
    if (e.type === 'pointerup' && overBouquet(p)) o.drop(p);
  };
  node.addEventListener('pointerup', end);
  node.addEventListener('pointercancel', end);
  // click covers taps and the keyboard; a finished drag must not count twice
  node.addEventListener('click', () => { if (dragged) { dragged = false; return; } o.tap(); });
}

/* swipe across the shelves to change them */
let swipe = null, swiped = 0;
stage.addEventListener('pointerdown', e => {
  const y = toStage(e).y;
  swipe = e.pointerType !== 'mouse' && y > 200 && y < (view.tall ? 650 : 515) ? { x: e.clientX, y: e.clientY } : null;
});
addEventListener('pointerup', e => {
  if (!swipe) return;
  const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
  swipe = null;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) { swiped = performance.now(); showShelf(shelf + (dx < 0 ? 1 : -1)); }
});
// the finger lifted over a bucket: that was a swipe, not a pick
stage.addEventListener('click', e => { if (performance.now() - swiped < 350) { e.stopPropagation(); e.preventDefault(); } }, true);

/* ------------------------------------------------------------- artwork switch */
function applySkin(next) {
  P.setSkin(next);
  P.art('bg').then(url => document.documentElement.style.setProperty('--bg', `url("${new URL(url, location.href).href}")`));
  $$('img[data-art]').forEach(i => P.setArt(i, i.dataset.art));
  $$('img[data-fixed]').forEach(i => P.setArt(i, i.dataset.fixed));
  $$('#skin button').forEach(b => b.setAttribute('aria-pressed', b.dataset.skin === P.skin));
  setGlove(glovePose, true);
}
$$('#skin button').forEach(b => b.addEventListener('click', () => applySkin(b.dataset.skin)));

/* ------------------------------------------------------------- the white glove */
const glove = $('#glove'), gloveImg = glove.firstElementChild;
const POSES = { point: [.03, .03], pinch: [.05, .08], pen: [.012, .745] };   // hotspot inside each picture
let glovePose = 'point';
const pointer = { x: -200, y: -200 }, hand = { x: -200, y: -200 };

function setGlove(pose, force) {
  if (pose === glovePose && !force) return;
  glovePose = pose;
  gloveImg.src = P.plainURL(`hand-${pose}`);
  glove.style.width = pose === 'pen' ? '120px' : '72px';
}
function trackGlove(e) {
  if (e.pointerType !== 'mouse') { document.body.classList.remove('has-glove'); return; }
  document.body.classList.add('has-glove');
  pointer.x = e.clientX; pointer.y = e.clientY;
  const t = e.target instanceof Element ? e.target : null;
  const onCard = t === cardCanvas || !!stroke;
  setGlove(onCard ? 'pen' : e.buttons ? 'pinch' : 'point');
  glove.classList.toggle('hide', !!t?.matches('input,textarea,select'));
}
// re-opening the popover puts the glove back on top of a newly opened dialog
function liftGlove() {
  if (!glove.showPopover) return;
  if (glove.matches(':popover-open')) glove.hidePopover();
  glove.showPopover();
}
['pointermove', 'pointerdown', 'pointerup'].forEach(t => addEventListener(t, trackGlove, true));
document.documentElement.addEventListener('pointerleave', () => glove.classList.add('hide'));
liftGlove();

(function follow() {
  const ease = reduced || stroke ? 1 : .42;
  hand.x += (pointer.x - hand.x) * ease;
  hand.y += (pointer.y - hand.y) * ease;
  const [hx, hy] = POSES[glovePose];
  glove.style.transform = `translate(${hand.x - glove.offsetWidth * hx}px, ${hand.y - glove.offsetHeight * hy}px)`;
  requestAnimationFrame(follow);
})();

/* ------------------------------------------------------------- go */
window.Shop = {
  get state() { return state; },
  reset, openDialog, sparkle, liftGlove,
};

addEventListener('resize', layout);
applySkin(P.skin);
showShelf(0, false);
layout();
requestAnimationFrame(() => requestAnimationFrame(() => stage.classList.remove('booting')));
setTimeout(() => stage.classList.remove('booting'), 300);
document.fonts?.load('500 80px Caveat').then(() => {
  cardButtons.forEach((c, i) => P.drawCard(c.firstElementChild, P.CARDS[i].id, [], ''));
  update();
}).catch(() => {});
})();
