/* Daste Gol — sending a bouquet to someone you love, and receiving one.
   The whole gift travels inside the link (after "#"), so no server stores it. */
(() => {
'use strict';
const P = window.Petal, S = window.Shop;
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isLocal = ['localhost', '127.0.0.1', '', '[::1]'].includes(location.hostname) || /^(10|192\.168)\./.test(location.hostname);

/* ------------------------------------------------------------- the link */
const b64 = bytes => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));

async function pipe(bytes, stream, limit) {
  const reader = new Blob([bytes]).stream().pipeThrough(stream).getReader();
  const parts = [];
  let size = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    size += value.length;
    if (size > limit) { reader.cancel(); throw new Error('too large'); }
    parts.push(value);
  }
  return new Uint8Array(await new Blob(parts).arrayBuffer());
}

/* handwriting: whole numbers 0..1000, tiny jitters dropped */
function packStrokes(strokes) {
  return strokes.slice(0, 120).map(({ c, p }) => {
    const out = [];
    let lx = -99, ly = -99;
    p.forEach(([x, y], i) => {
      const X = Math.round(Math.max(0, Math.min(1, x)) * 1000), Y = Math.round(Math.max(0, Math.min(1, y)) * 1000);
      if (Math.hypot(X - lx, Y - ly) >= 6 || i === p.length - 1) { out.push(X, Y); lx = X; ly = Y; }
    });
    return [c, out];
  });
}

async function encode(st, to, from) {
  const idx = (list, id) => list.findIndex(x => x.id === id);
  const data = [1, idx(P.VESSELS, st.vessel), idx(P.PAPERS, st.paper), st.ribbon ? idx(P.RIBBONS, st.ribbon) : -1,
    idx(P.CARDS, st.card), st.stems.map(s => idx(P.FLOWERS, s.id)), to, from,
    st.tucked ? st.text : '', st.tucked ? packStrokes(st.strokes) : [], st.tucked ? 1 : 0];
  const raw = new TextEncoder().encode(JSON.stringify(data));
  if (window.CompressionStream) return 'z' + b64(await pipe(raw, new CompressionStream('deflate-raw'), 1e6));
  return 'j' + b64(raw);
}

/* a link can be edited by anyone, so every field is checked before use */
async function decode(code) {
  if (code.length > 60000) throw new Error('too large');
  let bytes = unb64(code.slice(1));
  if (code[0] === 'z') bytes = await pipe(bytes, new DecompressionStream('deflate-raw'), 3e5);
  else if (code[0] !== 'j') throw new Error('unknown');
  const d = JSON.parse(new TextDecoder().decode(bytes));
  if (!Array.isArray(d) || d[0] !== 1) throw new Error('unknown');
  const pick = (list, i) => { if (!Number.isInteger(i) || !list[i]) throw new Error('bad'); return list[i].id; };
  const text = (v, n) => (typeof v === 'string' ? v.slice(0, n) : '');
  const [, v, paper, ribbon, card, stems, to, from, message, strokes, tucked] = d;
  if (!Array.isArray(stems) || !stems.length || stems.length > P.MAX_STEMS) throw new Error('bad');
  const unit = n => Math.max(0, Math.min(1000, Number(n) || 0)) / 1000;
  let points = 0;
  const ink = (Array.isArray(strokes) ? strokes.slice(0, 120) : []).map(row => {
    const flat = Array.isArray(row?.[1]) ? row[1] : [];
    const p = [];
    for (let i = 0; i + 1 < flat.length && points < 6000; i += 2, points++) p.push([unit(flat[i]), unit(flat[i + 1])]);
    return { c: [0, 1, 2, 3].includes(row?.[0]) ? row[0] : 0, p };
  }).filter(s => s.p.length);
  return {
    to: text(to, 30), from: text(from, 30),
    state: {
      ...P.emptyState(), vessel: pick(P.VESSELS, v), paper: pick(P.PAPERS, paper),
      ribbon: ribbon === -1 ? null : pick(P.RIBBONS, ribbon), card: pick(P.CARDS, card),
      stems: stems.map((i, n) => ({ id: pick(P.FLOWERS, i), uid: n })),
      text: text(message, 90), strokes: ink, tucked: !!tucked,
    },
  };
}

const linkFor = code => `${location.origin}${location.pathname}#g=${code}`;

/* ------------------------------------------------------------- the picture */
async function picture(st, to, from) {
  const W = 1080, H = 1350;
  const c = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const g = c.getContext('2d');
  await Promise.all([document.fonts?.load('900 70px Fraunces'), document.fonts?.load('500 80px Caveat'), document.fonts?.load('400 44px Lalezar', 'دسته‌گل'), document.fonts?.load('600 30px "DM Sans"')]).catch(() => {});

  const bg = await P.loadImage(await P.art('bg'));
  const k = bg.naturalWidth / 1536;
  g.drawImage(bg, 500 * k, 0, 394 * k, 364 * k, 0, 0, W, 998);
  g.drawImage(bg, 438 * k, 700 * k, 500 * k, 150 * k, 0, 940, W, H - 940);
  g.fillStyle = 'rgba(120,20,60,.28)'; g.fillRect(0, 940, W, 10);

  const serif = size => `900 ${size}px Fraunces, "Cooper Black", Georgia, serif`;
  const plate = (text, y, size, colour) => {
    g.font = serif(size);
    const w = Math.min(W - 80, g.measureText(text).width + 80);
    g.save();
    g.shadowColor = 'rgba(90,10,40,.3)'; g.shadowBlur = 24; g.shadowOffsetY = 10;
    g.fillStyle = '#fbf6ec';
    g.beginPath(); g.roundRect((W - w) / 2, y, w, size + 52, (size + 52) / 2); g.fill();
    g.restore();
    g.fillStyle = colour; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, W / 2, y + (size + 52) / 2 + 3, w - 50);
  };
  plate(to ? `For ${to}` : 'For you', 60, 62, '#8c2a22');

  const s = 2.3, ox = (W - 460 * s) / 2, oy = 260;
  const list = P.layers(st).sort((a, b) => a.z - b.z);
  const images = await Promise.all(list.map(async l => P.loadImage(await P.art(l.art))));
  list.forEach((l, i) => {
    g.save();
    const x = ox + l.x * s, y = oy + l.y * s, w = l.w * s, h = l.h * s;
    if (l.rot) { g.translate(x + w / 2, y + h); g.rotate(l.rot * Math.PI / 180); g.translate(-(x + w / 2), -(y + h)); }
    if (l.clip) { g.beginPath(); l.clip.forEach(([px, py], n) => g[n ? 'lineTo' : 'moveTo'](x + w * px / 100, y + h * py / 100)); g.clip(); }
    if (l.alpha) g.globalAlpha = l.alpha;
    if (!l.clip) { g.shadowColor = 'rgba(80,10,30,.25)'; g.shadowBlur = 18; g.shadowOffsetY = 10; }
    g.drawImage(images[i], x, y, w, h);
    g.restore();
  });

  if (st.tucked) {
    const card = Object.assign(document.createElement('canvas'), { width: 606, height: 386 });
    P.drawCard(card, st.card, st.strokes, st.text);
    g.save();
    g.translate(W - 280, 1130); g.rotate(.05);
    g.shadowColor = 'rgba(80,0,30,.38)'; g.shadowBlur = 30; g.shadowOffsetY = 14;
    g.drawImage(card, -240, -153, 480, 306);
    g.restore();
  }
  g.font = serif(46); g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = '#6b1430';
  if (from) { g.fillText('With love,', 56, 1180, 420); g.fillText(from, 56, 1238, 420); }
  g.font = '400 44px Lalezar, Tahoma, sans-serif'; g.fillText('دسته‌گل', 56, 1308);
  const brandWidth = g.measureText('دسته‌گل').width;
  g.font = '600 26px "DM Sans", sans-serif'; g.fillText('Daste Gol', 70 + brandWidth, 1306);

  return new Promise((ok, no) => c.toBlob(b => (b ? ok(b) : no(new Error('canvas'))), 'image/png'));
}

function download(blob, name) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(blob), download: name });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 4000);
}

/* ------------------------------------------------------------- send dialog */
const dialog = $('#send-dialog');
const status = text => { $('#send-status').textContent = text; };
let current = '', ticket = 0, pictureFile = null;

const names = () => ({ to: $('#to').value.trim(), from: $('#from').value.trim() });
const message = () => { const { to, from } = names(); return `${to ? to + ', ' : ''}${from || 'someone'} sent you flowers`; };

/* keep the link and the picture ready, so a tap can share them right away */
let timer;
function prepare() {
  clearTimeout(timer);
  const mine = ++ticket;
  pictureFile = null;
  timer = setTimeout(async () => {
    const { to, from } = names();
    const code = await encode(S.state, to, from);
    if (mine !== ticket) return;
    current = linkFor(code);
    $('#link-box').value = current;
    const text = encodeURIComponent(message()), url = encodeURIComponent(current);
    $('#via-wa').href = `https://wa.me/?text=${text}%0A${url}`;
    $('#via-tg').href = `https://t.me/share/url?url=${url}&text=${text}`;
    $('#via-mail').href = `mailto:?subject=${encodeURIComponent('Flowers for you')}&body=${text}%0A%0A${url}`;
    try {
      const blob = await picture(S.state, to, from);
      if (mine === ticket) pictureFile = new File([blob], 'daste-gol-bouquet.png', { type: 'image/png' });
    } catch { /* the buttons below still work */ }
  }, 220);
}

function panel(name) {
  $$('#send-dialog [data-panel]').forEach(p => { p.hidden = p.dataset.panel !== name; });
  $$('#send-dialog [data-way]').forEach(b => b.setAttribute('aria-selected', b.dataset.way === name));
  $('#send-dialog .seg').hidden = name === 'done';
}
$$('#send-dialog [data-way]').forEach(b => b.addEventListener('click', () => panel(b.dataset.way)));

function open() {
  const preview = $('#preview-bouquet');
  preview.textContent = '';
  P.renderBouquet(preview, S.state);
  $('#grand').textContent = `$${P.total(S.state) + P.DELIVERY}`;
  $('#local-note').hidden = !isLocal;
  $('#link-box').hidden = true;
  status('');
  panel('link');
  S.openDialog(dialog);
  prepare();
}

const canShareFiles = () => { try { return !!navigator.canShare?.({ files: [new File([''], 'a.png', { type: 'image/png' })] }); } catch { return false; } };
$('#share-picture span').textContent = canShareFiles() ? 'Send the picture' : 'Save the picture';

$('#to').addEventListener('input', prepare);
$('#from').addEventListener('input', prepare);

$('#share-picture').addEventListener('click', async () => {
  const { to, from } = names();
  try {
    if (!pictureFile) { status('Wrapping your picture…'); pictureFile = new File([await picture(S.state, to, from)], 'daste-gol-bouquet.png', { type: 'image/png' }); }
    if (canShareFiles()) {
      await navigator.share({ files: [pictureFile], text: message() });
      status('Sent on its way.');
    } else {
      download(pictureFile, pictureFile.name);
      status('Picture saved. Attach it in any chat.');
    }
  } catch (err) {
    if (err?.name === 'AbortError') return status('');
    if (pictureFile) { download(pictureFile, pictureFile.name); status('Picture saved. Attach it in any chat.'); }
    else status('The picture could not be made. Try the link instead.');
  }
});

$('#copy-link').addEventListener('click', async () => {
  if (!current) return;
  try {
    await navigator.clipboard.writeText(current);
    status('Link copied. Paste it into your chat.');
  } catch {
    const box = $('#link-box');
    box.hidden = false;
    box.focus();
    box.select();
    status('Press copy to take the link.');
  }
});

$('#see-gift').addEventListener('click', async () => {
  const { to, from } = names();
  const code = await encode(S.state, to, from);
  dialog.close();
  location.hash = `g=${code}`;
});

$('#order').addEventListener('submit', e => {
  e.preventDefault();   // demo only: nothing leaves the page
  $('#done-text').textContent = `${S.state.stems.length} stems for ${$('#who').value.trim()}. ${$('#when').value}.`;
  panel('done');
});
$('#again').addEventListener('click', () => { dialog.close(); $('#order').reset(); $('#to').value = $('#from').value = ''; S.reset(); });

/* ------------------------------------------------------------- receiving */
const gift = $('#gift'), envelope = gift.querySelector('.envelope'), reveal = gift.querySelector('.reveal');
let received = null, replay = 0;

function fitGift() {
  const box = gift.querySelector('.gift-stage');
  const s = Math.min(1.35, box.clientWidth / 460, Math.max(200, innerHeight * .39) / 360);
  box.style.height = 360 * s + 'px';
  $('#gift-bouquet').style.transform = `translateX(-50%) scale(${s})`;
}

function openGift() {
  const { state, to, from } = received;
  envelope.hidden = true;
  reveal.hidden = false;
  $('#reveal-title').textContent = to ? `For you, ${to}` : 'For you';
  $('#gift-sign').textContent = from ? `With love, ${from}` : 'Sent with love';
  const root = $('#gift-bouquet');
  root.textContent = '';
  P.renderBouquet(root, { ...state, tucked: false });
  fitGift();
  if (!reduced) [...root.querySelectorAll('.b-stem')].forEach((n, i) => {
    n.animate([{ opacity: 0, translate: '0 -70px', scale: '.6' }, { opacity: 1, translate: '0 0', scale: '1' }],
      { duration: 620, delay: 120 + i * 110, easing: 'cubic-bezier(.2,1.5,.4,1)', fill: 'backwards' });
  });

  const card = $('#gift-card');
  card.hidden = !state.tucked;
  const run = ++replay;
  if (state.tucked) {
    const length = state.strokes.length ? state.strokes.reduce((n, s) => n + s.p.length, 0) : state.text.length;
    const time = reduced ? 0 : Math.min(3200, Math.max(900, length * (state.strokes.length ? 14 : 55)));
    const wait = reduced ? 0 : 400 + state.stems.length * 110;
    P.drawCard(card, state.card, state.strokes, state.text, 0);
    const start = performance.now() + wait;
    const frame = now => {
      if (run !== replay) return;
      const t = time ? Math.max(0, Math.min(1, (now - start) / time)) : 1;
      P.drawCard(card, state.card, state.strokes, state.text, t >= 1 ? Infinity : t * length);
      if (t < 1) requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
    // a hidden tab gets no frames: make sure the whole note is there in the end
    setTimeout(() => { if (run === replay) P.drawCard(card, state.card, state.strokes, state.text); }, wait + time + 100);
  }
  S.sparkle(gift, innerWidth / 2, innerHeight * .4, Math.min(2.2, innerWidth / 400));
}

/* while a gift is on screen the shop behind it is out of reach, also for the keyboard */
function showGift(on) {
  gift.hidden = !on;
  $('#viewport').inert = $('#sheet').inert = on;
}
const openLabel = text => { $('#gift-open').lastChild.textContent = text; };

function closeGift() {
  showGift(false);
  received = null;
  replay++;
  history.replaceState(null, '', location.pathname + location.search);
}

async function route() {
  const code = location.hash.startsWith('#g=') ? location.hash.slice(3) : '';
  if (!code) { showGift(false); return; }
  $$('dialog[open]').forEach(d => d.close());
  showGift(true);
  reveal.hidden = true;
  envelope.hidden = false;
  try {
    received = await decode(code);
    $('#gift-title').textContent = received.to ? `A bouquet for ${received.to}` : 'A bouquet for you';
    $('#gift-from').textContent = received.from ? `from ${received.from}` : 'someone is thinking of you';
    openLabel('Open it');
  } catch {
    received = null;
    $('#gift-title').textContent = 'This gift link is incomplete';
    $('#gift-from').textContent = 'Ask for it again, or make a bouquet of your own.';
    openLabel('Make a bouquet');
  }
}

$('#gift-open').addEventListener('click', () => (received ? openGift() : closeGift()));
$('#send-back').addEventListener('click', () => { closeGift(); S.reset(); });
$('#keep-picture').addEventListener('click', async () => {
  if (received) download(await picture(received.state, received.to, received.from), 'daste-gol-bouquet.png');
});
addEventListener('hashchange', route);
addEventListener('resize', () => { if (!gift.hidden && !reveal.hidden) fitGift(); });

window.Gift = { open, encode, decode, picture };
route();
})();
