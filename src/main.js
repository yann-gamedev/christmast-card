import config from '../kartu.config.js';
import { bandHeight, TREE, TREE_ROWS } from './patterns.js';
import { createScene, giftRows, heroMinRows, GIFT_TICKS, INTRO_SECONDS, LANDING, STAR_AT } from './scene.js';
import { create2d, createKnitter } from './knit.js';
import { createMusic } from './music.js';
import { qrMatrix } from './qr.js';
import { load, save } from './memory.js';

const $ = (id) => document.getElementById(id);
const root = document.documentElement;
const controls = document.querySelector('.controls');
const TICK = 1000 / 12;
const MAX_BALLS = 24;
const MAX_PIXELS = 4.2e6;

/* ---------- Isi kartu ---------- */

const memory = load();
const remember = () => save(memory);

// Aplikasi yang dipasang selalu dibuka dari '/', jadi namanya diambil dari ingatan.
const installed = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
const fromLink = new URLSearchParams(location.search).get('untuk');
if (fromLink) memory.name = fromLink.slice(0, 60);
const invited = fromLink ?? (installed ? memory.name : '') ?? '';
const recipient = (invited || config.penerima || '').replace(/\s+/g, ' ').trim().slice(0, 24);

$('judul').textContent = recipient ? `Selamat Natal, ${recipient}` : 'Selamat Natal';
$('sapaan').textContent = `Untuk ${recipient},`;
$('sapaan').hidden = !recipient;
$('judul-pesan').textContent = config.judul;
$('ayat').textContent = config.ayat;
$('penutup').textContent = config.penutup;
$('pengirim').textContent = config.pengirim;
$('pesan').replaceChildren(
  ...config.pesan.map((text) => Object.assign(document.createElement('p'), { textContent: text })),
);

const giftAddress = `${__SITE_URL__ || location.origin}/hadiah`;
const qr = qrMatrix(giftAddress);
const patch = qr.length + 8;

$('kado').setAttribute('role', 'img');
$('cara').textContent = __GIFT_READY__
  ? `Pindai QR ini dengan kamera HP${config.dompet ? `, lalu lanjutkan di ${config.dompet}` : ''}. Kalau kamu sudah membukanya di HP, langsung tekan tombol di bawah.`
  : 'QR-nya sudah jadi, tapi isinya belum dimasukkan. Simpan dulu, lalu pindai lagi nanti. QR ini tidak akan berubah.';
$('ambil').hidden = !__GIFT_READY__;
if (config.dompet) $('ambil').textContent = `Ambil hadiah di ${config.dompet}`;

/* ---------- Keadaan ---------- */

// Animasi selalu menyala saat kartu dibuka; tombol Salju menghentikannya.
const calm = () => !live.snowing;
const touch = matchMedia('(pointer: coarse)');
const buzz = (pattern) => !calm() && navigator.vibrate?.(pattern);
const music = createMusic();

const live = {
  tick: 0,
  beat: -1,
  look: { lookX: 0, lookY: 0 },
  jumpAt: -100,
  waveAt: 46,
  balls: memory.balls,
  opened: memory.opened,
  giftAt: null,
  confetti: [],
  snowing: true,
  wind: 0,
  intro: root.classList.contains('intro') ? 0 : null, // detik sejak animasi masuk dimulai
};
const pointer = { x: 0, y: 0, lift: 0, target: 0 };
let dirty = true;

/* ---------- Kain ---------- */

const canvas = $('kain');
const knit = createKnitter(canvas);
// Salinan seluruh kain dalam resolusi rendah, terlihat kalau guliran mendahului kanvas utama.
const base = $('dasar');
const knitBase = create2d(base);
const BASE_CELL = 4;
let scene;
let cell = 6;
let cols = 0;
let totalRows = 0;
let windowRows = 0;
let windowTop = -1;
let measured = '';

function cellFor(width) {
  const ideal = width < 600 ? 6 : Math.min(12, 6 + (width - 600) / 140);
  const count = Math.min(150, Math.max(60, Math.round(width / ideal)));
  return [count, width / count];
}

/** Ukuran layar yang tidak berubah saat bilah alamat browser HP muncul atau hilang. */
const probe = document.createElement('div');
probe.style.cssText = 'position:absolute;visibility:hidden;pointer-events:none;width:0';
document.body.append(probe);
function screenHeight(unit) {
  probe.style.height = '100vh';
  probe.style.height = `100${unit}`;
  return probe.offsetHeight;
}

let quality = 1;
let density = 1;
let shift = 0;
function sizeCanvas() {
  const width = root.clientWidth;
  const height = windowRows * cell;
  density = Math.min(devicePixelRatio || 1, Math.sqrt(MAX_PIXELS / (width * height))) * quality;
  canvas.width = Math.round(width * density);
  canvas.height = Math.round(height * density);
  canvas.style.width = `${canvas.width / density}px`;
  canvas.style.height = `${canvas.height / density}px`;
  placeCanvas();
}

/** Kanvas selalu jatuh di piksel utuh; sisanya digeser di dalam gambar, jadi jahitan tidak bergetar saat dipindah. */
function placeCanvas() {
  const top = Math.max(0, windowTop) * cell * density;
  const snapped = Math.ceil(top - 1e-6);
  shift = Math.max(0, snapped - top);
  canvas.style.transform = `translate3d(0, ${snapped / density}px, 0)`;
}

function drawBase() {
  const { frame, flat } = scene.compose(0, totalRows, { ...live, confetti: [] });
  knitBase({ grid: frame, cell: BASE_CELL, flat: flat ?? undefined });
}

function measure() {
  const width = root.clientWidth;
  [cols, cell] = cellFor(width);
  root.style.setProperty('--cell', `${cell}px`);
  root.style.setProperty('--patch', patch);
  // Di layar yang sangat pendek, nama cukup muncul di label supaya tombol hadiah tetap terlihat.
  const clear = Math.ceil((controls.offsetTop + controls.offsetHeight + 10) / cell);
  const heroName = screenHeight('svh') / cell >= heroMinRows(cols, cell, clear, true) ? recipient : '';
  root.style.setProperty('--hero-rows', heroMinRows(cols, cell, clear, Boolean(heroName)));
  document.querySelectorAll('[data-band]').forEach((el) => el.style.setProperty('--rows', bandHeight(el.dataset.band)));

  const main = $('kartu');
  const height = main.offsetHeight;
  const viewRows = Math.ceil(Math.max(screenHeight('lvh'), innerHeight) / cell);
  const signature = [width, height, heroName, clear, viewRows].join();
  if (signature === measured) return;
  measured = signature;

  const origin = main.getBoundingClientRect();
  const at = (el) => {
    const box = el.getBoundingClientRect();
    const y = Math.round((box.top - origin.top) / cell);
    return { x: Math.round(box.left / cell), y, rows: Math.round((box.bottom - origin.top) / cell) - y };
  };
  totalRows = Math.ceil(height / cell);
  const sections = [...document.querySelectorAll('[data-fabric]')].map((el) => ({ ...at(el), fabric: el.dataset.fabric }));
  sections.at(-1).rows = totalRows - sections.at(-1).y;
  scene = createScene(
    {
      cols,
      cell,
      clear,
      rows: totalRows,
      sections,
      bands: [...document.querySelectorAll('[data-band]')].map((el) => ({ ...at(el), name: el.dataset.band })),
      tree: at($('pohon')),
      gift: at($('kado')),
    },
    heroName,
    qr,
  );

  windowRows = Math.min(totalRows, Math.ceil(viewRows * 1.5) + 2);
  windowTop = -1;
  sizeCanvas();
  base.width = cols * BASE_CELL;
  base.height = totalRows * BASE_CELL;
  base.style.width = `${width}px`;
  base.style.height = `${totalRows * cell}px`;

  const { x, y, size, height: tall } = scene.opus;
  Object.assign($('opus').style, {
    left: `${x * cell}px`,
    top: `${y * cell}px`,
    width: `${size * cell}px`,
    height: `${tall * cell}px`,
  });
  Object.assign($('ucapan').style, { left: `${(x + size / 2) * cell}px`, top: `${(y - 1) * cell}px` });
  // Mengubah ukuran kanvas mengosongkannya, jadi gambar ulang sebelum layar sempat berkedip.
  followScroll();
  draw();
  drawBase();
}

/**
 * Kanvas lebih tinggi dari layar dan dipindah sebelum tepinya terlihat. Browser menggulir halaman tanpa menunggu
 * kode ini, jadi sebagian besar cadangannya ditaruh di arah guliran.
 */
let heading = 1;
let seenTop = 0;
function followScroll() {
  const viewTop = Math.floor(scrollY / cell);
  const viewRows = Math.ceil(innerHeight / cell);
  if (viewTop !== seenTop) heading = viewTop > seenTop ? 1 : -1;
  seenTop = viewTop;
  const spare = windowRows - viewRows;
  const above = viewTop - windowTop;
  const ahead = heading > 0 ? spare - above : above;
  if (windowTop >= 0 && above >= 0 && above <= spare && ahead > spare * 0.4) return;
  const behind = Math.floor(spare * (heading > 0 ? 0.15 : 0.85));
  const next = Math.max(0, Math.min(totalRows - windowRows, viewTop - behind));
  if (next === windowTop) return;
  windowTop = next;
  placeCanvas();
  dirty = true;
}

function draw() {
  const { frame, flat } = scene.compose(windowTop, windowRows, live);
  knit({
    grid: frame,
    cell: cell * density,
    shift,
    pointer: [pointer.x / cell, pointer.y / cell - windowTop, pointer.lift],
    flat: flat ?? undefined,
  });
}

/** Turunkan ketajaman kalau GPU tidak sanggup, supaya animasi tetap lancar di HP sederhana. */
let scrolledAt = -1000;
const pace = { idle: 16.7, busy: 16.7, samples: 0, drew: false };
function keepPace(delta) {
  if (delta > 250) return;
  const kind = pace.drew ? 'busy' : 'idle';
  pace[kind] += (delta - pace[kind]) * 0.08;
  if (!pace.drew || ++pace.samples < 30) return;
  // Perubahan ketajaman terlihat seperti kedipan kalau terjadi di tengah guliran.
  if (performance.now() - scrolledAt < 400) return;
  // Layar biasa hampir tidak punya ruang untuk turun; layar HP yang rapat punya banyak.
  const floor = Math.max(0.5, 0.8 / (devicePixelRatio || 1));
  if (quality <= floor) return;
  if (pace.busy > 26 && pace.busy > pace.idle * 1.4) {
    // Langsung ke ketajaman yang sanggup digambar, supaya cukup sekali berubah.
    quality *= Math.max(0.5, Math.min(0.85, Math.sqrt(20 / pace.busy)));
    if (quality < floor * 1.15) quality = floor;
    pace.samples = 0;
    pace.busy = pace.idle;
    sizeCanvas();
    dirty = true;
  }
}

function advance() {
  live.beat = music.beat;
  const giftMoving = live.giftAt !== null && live.tick - live.giftAt <= GIFT_TICKS + 40;
  if (!live.snowing && !giftMoving && !live.confetti.length && live.tick - live.jumpAt > 10) return;
  live.tick++;
  live.wind += tilt * 0.35;
  dirty = true;
  if (live.tick % 130 === 0) live.waveAt = live.tick;
  live.confetti = live.confetti.filter((c) => {
    if (c.wait-- > 0) return true;
    c.x += c.vx;
    c.y += c.vy;
    c.vy += 0.14;
    return c.life-- > 0;
  });
}

let introSpeed = 1;
function playIntro(seconds) {
  const before = live.intro;
  live.intro += seconds * introSpeed;
  if (before < LANDING && live.intro >= LANDING) live.jumpAt = live.tick;
  if (live.intro >= INTRO_SECONDS) {
    live.intro = null;
    root.classList.remove('intro');
  }
  dirty = true;
}

/** Sentuhan atau guliran mempercepat animasi masuk, jadi tidak ada yang dipaksa menunggu. */
function hurry() {
  if (live.intro === null) return;
  introSpeed = 5;
  root.classList.remove('intro');
}
for (const type of ['pointerdown', 'wheel', 'keydown', 'scroll']) addEventListener(type, hurry, { passive: true });

let lastTick = 0;
let lastFrame = 0;
function loop(now) {
  requestAnimationFrame(loop);
  keepPace(now - lastFrame);
  const delta = Math.min(50, now - lastFrame);
  lastFrame = now;
  if (now - lastTick >= TICK) {
    lastTick = now - lastTick > TICK * 4 ? now : lastTick + TICK;
    advance();
  }
  if (live.intro !== null) playIntro(delta / 1000);
  if (Math.abs(pointer.target - pointer.lift) > 0.01) {
    pointer.lift += (pointer.target - pointer.lift) * Math.min(1, delta / 90);
    dirty = true;
  }
  followScroll();
  pace.drew = dirty;
  if (dirty) {
    dirty = false;
    draw();
  }
}

/* ---------- Sentuhan ---------- */

function lookAt(x, y, slack) {
  const eyeX = (scene.opus.x + scene.opus.size / 2) * cell;
  const eyeY = (scene.opus.y + scene.opus.height / 2) * cell;
  live.look = {
    lookX: Math.sign(Math.trunc((x - eyeX) / slack)),
    lookY: Math.sign(Math.trunc((y - eyeY) / slack)),
  };
}

addEventListener(
  'pointermove',
  (event) => {
    const moved = event.movementX || event.movementY;
    if (calm() || event.pointerType !== 'mouse' || !moved) return;
    pointer.x = event.pageX;
    pointer.y = event.pageY;
    pointer.target = 1;
    lookAt(event.pageX, event.pageY, 90);
    dirty = true;
  },
  { passive: true },
);
root.addEventListener('pointerleave', () => (pointer.target = 0));

/* Jari mengangkat kain dan menarik pandangan Opus, juga sambil menggulir. */
const follow = ({ touches: [finger] }) => {
  if (calm() || !finger) return;
  pointer.x = finger.pageX;
  pointer.y = finger.pageY;
  pointer.target = 1;
  lookAt(finger.pageX, finger.pageY, 45);
  dirty = true;
};
const release = ({ touches }) => {
  if (touches.length) return;
  pointer.target = 0;
  live.look = { lookX: 0, lookY: 0 };
};
addEventListener('touchstart', follow, { passive: true });
addEventListener('touchmove', follow, { passive: true });
addEventListener('touchend', release, { passive: true });
addEventListener('touchcancel', release, { passive: true });

/* Miringkan HP: salju tertiup dan Opus ikut melirik. Hanya di perangkat yang tidak meminta izin. */
let tilt = 0;
addEventListener('deviceorientation', ({ beta, gamma }) => {
  if (beta === null || gamma === null || calm()) return;
  const angle = screen.orientation?.angle ?? 0;
  const side = angle === 90 ? beta : angle === 270 ? -beta : gamma;
  tilt = Math.abs(side) < 6 ? 0 : Math.max(-1, Math.min(1, side / 35));
  if (!pointer.target) live.look = { lookX: Math.sign(tilt), lookY: 0 };
});

/* Di HP, tombol menyingkir saat menggulir turun supaya tidak menutupi QR. */
let lastScroll = scrollY;
addEventListener(
  'scroll',
  () => {
    // Awal guliran baru: samakan kain dasar dengan keadaan pohon dan kado terakhir.
    if (performance.now() - scrolledAt > 200) drawBase();
    scrolledAt = performance.now();
    if (Math.abs(scrollY - lastScroll) < 8) return;
    controls.classList.toggle('tucked', scrollY > lastScroll && scrollY > 80);
    lastScroll = scrollY;
  },
  { passive: true },
);

const LINES = [
  'Ho ho ho! Aku Opus.',
  'Topi ini kurajut sendiri.',
  'Sudah minum cokelat hangat hari ini?',
  'Hadiahnya ada di bawah, jangan lupa ya.',
  'Hihi, geli!',
];
let line = 0;
let bubbleTimer;
$('opus').addEventListener('click', () => {
  if (!calm()) live.jumpAt = live.tick;
  buzz(12);
  dirty = true;
  const bubble = $('ucapan');
  bubble.textContent = LINES[line++ % LINES.length];
  bubble.classList.add('show');
  clearTimeout(bubbleTimer);
  bubbleTimer = setTimeout(() => bubble.classList.remove('show'), 3500);
});

/* ---------- Surat ---------- */

const letter = $('surat');
letter.classList.add('folded');
new IntersectionObserver(
  ([entry], observer) => {
    if (!entry.isIntersecting) return;
    observer.disconnect();
    letter.classList.replace('folded', 'unfold');
  },
  { rootMargin: '0px 0px -18% 0px' },
).observe(letter.parentElement);

/* ---------- Pohon ---------- */

const halfAt = (y) => TREE_ROWS[y - TREE.top] ?? 0;
const fits = (x, y) => Math.abs(x - 21) <= halfAt(y) - 2 && y > TREE.top + 3 && y < TREE.top + TREE_ROWS.length - 2;
const distance = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);

function countBalls() {
  const n = live.balls.length;
  $('hitung').textContent =
    n === 0
      ? `Gantung ${STAR_AT} bola untuk menyalakan bintangnya.`
      : n < STAR_AT
        ? `${n} bola tergantung, ${STAR_AT - n} lagi sampai bintangnya menyala.`
        : n < MAX_BALLS
          ? `${n} bola tergantung. Bintangnya menyala!`
          : `${n} bola tergantung. Pohonnya sudah penuh.`;
  $('gantung').disabled = n >= MAX_BALLS;
  $('lepas').disabled = n === 0;
  remember();
  dirty = true;
}

function hang(x, y) {
  if (live.balls.length >= MAX_BALLS) return;
  live.balls.push({ x, y, color: document.querySelector('[name=benang]:checked').value });
  buzz(live.balls.length === STAR_AT ? [20, 40, 20, 40, 60] : 8);
  countBalls();
}

$('pohon').addEventListener('click', (event) => {
  const box = event.currentTarget.getBoundingClientRect();
  const spot = { x: Math.floor((event.clientX - box.left) / cell), y: Math.floor((event.clientY - box.top) / cell) };
  const near = live.balls.findIndex((b) => distance(b, spot) < 3.5);
  if (near >= 0) {
    live.balls.splice(near, 1);
    countBalls();
  } else if (fits(spot.x, spot.y)) hang(spot.x, spot.y);
});

$('gantung').addEventListener('click', () => {
  const spots = [];
  for (let y = TREE.top; y < TREE.top + TREE_ROWS.length; y++) for (let x = 0; x < TREE.width; x++) if (fits(x, y)) spots.push({ x, y });
  // Cari jarak terlonggar yang masih punya tempat, supaya bola tersebar rata.
  for (let gap = 8; gap >= 0; gap--) {
    const free = spots.filter((s) => live.balls.every((b) => distance(b, s) >= gap));
    if (!free.length) continue;
    const { x, y } = free[Math.floor(Math.random() * free.length)];
    hang(x, y);
    return;
  }
});

$('lepas').addEventListener('click', () => {
  live.balls.length = 0;
  countBalls();
  $('gantung').focus();
});

/* ---------- Hadiah ---------- */

function showGift() {
  $('tertutup').hidden = live.opened;
  $('terbuka').hidden = !live.opened;
  $('judul-hadiah').textContent = live.opened ? 'Ini hadiahmu' : 'Ada hadiah untukmu';
  $('kado').classList.toggle('closed', !live.opened);
  $('kado').setAttribute('aria-label', live.opened ? `Kode QR menuju ${giftAddress}` : 'Kado rajut merah dengan pita kuning, Opus berdiri di atasnya');
  dirty = true;
}

function openGift() {
  if (live.opened) return;
  live.opened = memory.opened = true;
  remember();
  if (!calm()) {
    const box = $('kado').getBoundingClientRect();
    const hidden = box.top < 0 || box.bottom > innerHeight;
    if (hidden) $('kado').scrollIntoView({ block: 'center' });
    const pause = hidden ? 7 : 0;
    live.giftAt = live.tick + pause;
    buzz([10, 1150 + pause * TICK, 15, 40, 15]);
    const { x, y, size } = scene.qrBox;
    const colors = ['M', 'W', 'C', 'I', 'R'];
    live.confetti = Array.from({ length: 70 }, (_, i) => {
      const angle = -Math.PI * (0.15 + 0.7 * Math.random());
      const force = 1 + Math.random() * 2.4;
      return {
        x: x + size / 2,
        y,
        vx: Math.cos(angle) * force,
        vy: Math.sin(angle) * force,
        wait: GIFT_TICKS + pause,
        life: 22 + Math.random() * 22,
        color: colors[i % colors.length],
      };
    });
  }
  showGift();
  $('judul-hadiah').focus({ preventScroll: true });
}

$('buka').addEventListener('click', openGift);
$('kado').addEventListener('click', openGift);

$('bungkus').addEventListener('click', () => {
  live.opened = memory.opened = false;
  live.giftAt = null;
  live.confetti = [];
  $('kabar').textContent = '';
  remember();
  showGift();
  $('buka').focus({ preventScroll: true });
});

$('simpan').addEventListener('click', async () => {
  try {
    const { saveCard } = await import('./card.js');
    const how = await saveCard(qr, touch.matches);
    $('kabar').textContent = how === 'shared' ? 'QR sudah dibagikan atau disimpan.' : 'QR tersimpan sebagai qr-hadiah-natal.png.';
  } catch (error) {
    if (error.name === 'AbortError') return;
    $('kabar').textContent = 'QR belum bisa disimpan. Ambil tangkapan layar sebagai gantinya.';
  }
});

/* ---------- Musik dan salju ---------- */

function showMusic() {
  $('musik').setAttribute('aria-pressed', music.playing);
  dirty = true;
}
music.onchange = showMusic;
$('musik').addEventListener('click', () => {
  if (music.playing) music.stop();
  else music.start();
  memory.muted = !music.wanted;
  remember();
});

/* Musik menyala sejak awal. Browser yang memblokirnya baru mengizinkan setelah ketukan pertama. */
const GESTURES = ['pointerdown', 'pointerup', 'touchend', 'click', 'keydown'];
function firstTouch(event) {
  if (music.playing || memory.muted) GESTURES.forEach((type) => removeEventListener(type, firstTouch, true));
  else if (!event.target.closest?.('#musik')) music.start();
}
if (!memory.muted) {
  music.start();
  GESTURES.forEach((type) => addEventListener(type, firstTouch, { capture: true, passive: true }));
}
document.addEventListener('visibilitychange', () => music.hush(document.hidden));

function setSnow(on) {
  live.snowing = on;
  $('salju').setAttribute('aria-pressed', on);
  dirty = true;
}
$('salju').addEventListener('click', () => setSnow(!live.snowing));

/* ---------- Aplikasi ---------- */

// Tab baru sering diblokir di browser bawaan WhatsApp atau Instagram dan di aplikasi terpasang.
if (touch.matches || installed) $('ambil').removeAttribute('target');

if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  addEventListener('load', () => navigator.serviceWorker.register('/sw.js').catch(() => {}));
}

let installPrompt;
addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  installPrompt = event;
  $('pasang').hidden = false;
});
$('pasang').addEventListener('click', async () => {
  $('pasang').hidden = true;
  await installPrompt?.prompt();
});

/* ---------- Mulai ---------- */

remember();

root.style.setProperty('--gift-rows', giftRows(patch));
setSnow(live.snowing);
countBalls();
showGift();
measure();
new ResizeObserver(measure).observe($('kartu'));
addEventListener('resize', measure);
requestAnimationFrame(loop);
