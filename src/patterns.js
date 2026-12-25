// Pola rajut. Tiap huruf adalah kunci warna benang di grid.js.

import { YARN } from './grid.js';

const rows = (spec) =>
  spec.trim().split(/\s+/).flatMap((part) => {
    const [line, times] = part.split('*');
    return Array(Number(times ?? 1)).fill(line);
  });

/* Huruf besar untuk judul, tinggi 13 jahitan. */
const DISPLAY = {
  S: rows('.WWWWW. WWWWWWW WW...WW WW.....*2 WWWWWW. .WWWWWW .....WW*3 WW...WW WWWWWWW .WWWWW.'),
  E: rows('WWWWWWW*2 WW.....*3 WWWWWW.*2 WW.....*4 WWWWWWW*2'),
  L: rows('WW.....*11 WWWWWWW*2'),
  A: rows('.WWWWW. WWWWWWW WW...WW*4 WWWWWWW*2 WW...WW*5'),
  M: rows('WW...WW WWW.WWW WWWWWWW*2 WW.W.WW*2 WW...WW*7'),
  T: rows('WWWWWW*2 ..WW..*11'),
  N: rows('WW...WW WWW..WW*2 WWWW.WW*2 WWWWWWW WW.WWWW*2 WW..WWW*2 WW...WW*3'),
};
export const DISPLAY_HEIGHT = 13;

/* Huruf kecil 5x7 untuk nama. Tiap baris adalah 5 bit. */
const SMALL = {
  A: 'e,11,11,1f,11,11,11', B: '1e,11,11,1e,11,11,1e', C: 'e,11,10,10,10,11,e',
  D: '1e,11,11,11,11,11,1e', E: '1f,10,10,1e,10,10,1f', F: '1f,10,10,1e,10,10,10',
  G: 'e,11,10,17,11,11,e', H: '11,11,11,1f,11,11,11', I: 'e,4,4,4,4,4,e',
  J: '7,2,2,2,2,12,c', K: '11,12,14,18,14,12,11', L: '10,10,10,10,10,10,1f',
  M: '11,1b,15,15,11,11,11', N: '11,19,19,15,13,13,11', O: 'e,11,11,11,11,11,e',
  P: '1e,11,11,1e,10,10,10', Q: 'e,11,11,11,15,12,d', R: '1e,11,11,1e,14,12,11',
  S: 'f,10,10,e,1,1,1e', T: '1f,4,4,4,4,4,4', U: '11,11,11,11,11,11,e',
  V: '11,11,11,11,11,a,4', W: '11,11,11,15,15,1b,11', X: '11,11,a,4,a,11,11',
  Y: '11,11,a,4,4,4,4', Z: '1f,1,2,4,8,10,1f',
  0: 'e,11,13,15,19,11,e', 1: '4,c,4,4,4,4,e', 2: 'e,11,1,2,4,8,1f',
  3: '1e,1,1,e,1,1,1e', 4: '2,6,a,12,1f,2,2', 5: '1f,10,1e,1,1,11,e',
  6: '6,8,10,1e,11,11,e', 7: '1f,1,2,4,8,8,8', 8: 'e,11,11,e,11,11,e', 9: 'e,11,11,f,1,2,c',
};
const small = Object.fromEntries(
  Object.entries(SMALL).map(([ch, bits]) => [
    ch,
    bits.split(',').map((b) => parseInt(b, 16).toString(2).padStart(5, '0').replace(/0/g, '.').replace(/1/g, 'W')),
  ]),
);

/** Susun kata jadi satu pola. Mengembalikan null kalau ada huruf yang tidak bisa dirajut. */
export function lettering(text, font = 'small') {
  const glyphs = font === 'display' ? DISPLAY : small;
  const height = font === 'display' ? DISPLAY_HEIGHT : 7;
  const clean = text.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase();
  const out = Array(height).fill('');
  for (const ch of clean) {
    const glyph = ch === ' ' ? Array(height).fill(font === 'display' ? '....' : '..') : glyphs[ch];
    if (!glyph) return null;
    glyph.forEach((line, i) => (out[i] += (out[i] ? '.' : '') + line));
  }
  return out;
}

/* Opus, 18 x 15 jahitan. Mata, lengan, dan kaki digambar terpisah supaya bisa bergerak. */
export const OPUS = { width: 18, height: 15 };
const HAT = [
  '...........WW.....',
  '.......RRRRWW.....',
  '......RRRRRRr.....',
  '.....RRRRRRRr.....',
  '....RRRRRRRRRr....',
  '...WWWWWWWWWWWW...',
];
const HAT_SWAY = [
  '............WW....',
  '.......RRRRRWW....',
  '......RRRRRRr.....',
  '.....RRRRRRRr.....',
  '....RRRRRRRRRr....',
  '...WWWWWWWWWWWW...',
];
const BODY = [...Array(6).fill('...CCCCCCCCCCCC...'), '...cccccccccccc...'];

/**
 * @param {object} pose
 * @param {number} [pose.lookX] arah mata, -1..1
 * @param {number} [pose.lookY]
 * @param {'open'|'shut'|'happy'} [pose.eyes]
 * @param {boolean} [pose.wave] lengan kanan terangkat
 * @param {boolean} [pose.cheer] dua lengan terangkat
 * @param {0|1} [pose.step] langkah kaki
 */
export function drawOpus(grid, x, y, scale, pose = {}) {
  const { lookX = 0, lookY = 0, eyes = 'open', wave = false, cheer = false, step = 0 } = pose;
  const put = (key, cx, cy, w, h, dx = 0, dy = 0) =>
    grid.sprite(Array(h).fill(key.repeat(w)), x + cx * scale + dx, y + cy * scale + dy, { scale });

  grid.sprite(step ? HAT_SWAY : HAT, x, y, { scale });
  grid.sprite(BODY, x, y + 6 * scale, { scale });

  if (cheer) {
    put('C', 1, 8, 2, 1);
    put('C', 0, 6, 2, 2);
  } else put('C', 1, 9, 2, 2);
  if (cheer || wave) {
    put('C', 15, 8, 2, 1);
    put('C', 16, 6, 2, 2);
  } else put('C', 15, 9, 2, 2);

  for (const [i, cx] of [3, 5, 12, 14].entries()) put('C', cx, 13, 1, step && i % 2 ? 1 : 2);

  if (eyes === 'happy') {
    grid.sprite(['K..', '.K.', 'K..'], x + 4 * scale, y + 7 * scale, { scale });
    grid.sprite(['..K', '.K.', '..K'], x + 11 * scale, y + 7 * scale, { scale });
  } else {
    const shut = eyes === 'shut';
    for (const cx of [5, 12]) put('K', cx, shut ? 9 : 7, 1, shut ? 1 : 2, lookX, shut ? 0 : lookY);
  }
}

/* Pita Fair Isle, diulang ke samping. */
const ZIGZAG = ['Z...', '.Z.Z', '..Z.'];
const MINI_OPUS = [
  '......WW......',
  '....RRRW......',
  '...RRRRR......',
  '..WWWWWWWW....',
  '..CKCCCCKC....',
  '.CCCCCCCCCC...',
  '..CCCCCCCC....',
  '..C.C..C.C....',
];
const BURST = [
  '.....X.....',
  '.X...X...X.',
  '..X..X..X..',
  '...X.X.X...',
  '....XXX....',
  'XXXXX.XXXXX',
  '....XXX....',
  '...X.X.X...',
  '..X..X..X..',
  '.X...X...X.',
  '.....X.....',
];
const FOREST = [
  '....G...........',
  '...GGG....R...R.',
  '..GGGGG..RRR.RRR',
  '...GGG...RRRRRRR',
  '..GGGGG...RRRRR.',
  '.GGGGGGG...RRR..',
  '....B.......R...',
];

export const BANDS = {
  opus: { base: 'P', edge: 'W', motif: MINI_OPUS },
  bintang: { base: 'W', edge: 'R', motif: BURST.map((l) => l + '...'), recolor: { X: 'R' } },
  hutan: { base: 'W', edge: 'G', motif: FOREST },
};
export const bandHeight = (name) => BANDS[name].motif.length + 12;

export function drawBand(grid, y, name) {
  const { base, edge, motif, recolor } = BANDS[name];
  const height = bandHeight(name);
  grid.rect(0, y, grid.cols, height, YARN[base]);
  const tile = (pattern, top, map) => {
    const width = pattern[0].length;
    const shift = Math.floor(grid.cols / 2 - width / 2) % width;
    for (let x = shift - width; x < grid.cols; x += width) grid.sprite(pattern, x, top, { recolor: map });
  };
  tile(ZIGZAG, y + 1, { Z: edge });
  tile(motif, y + 6, recolor);
  tile([...ZIGZAG].reverse(), y + height - 4, { Z: edge });
}

export function drawBurst(grid, x, y, key, scale = 1) {
  grid.sprite(BURST, x, y, { recolor: { X: key }, scale });
}

/* Pohon yang bisa dihias. */
export const TREE = { width: 43, height: 58, top: 9 };
const TIERS = [
  { rows: 11, from: 1, to: 9 },
  { rows: 11, from: 5, to: 13 },
  { rows: 11, from: 8, to: 17 },
  { rows: 11, from: 11, to: 21 },
];
/** Setengah lebar daun di tiap baris, dihitung dari baris TREE.top. */
export const TREE_ROWS = TIERS.flatMap(({ rows: n, from, to }) =>
  Array.from({ length: n }, (_, i) => Math.round(from + ((to - from) * i) / (n - 1))),
);

export function drawTree(grid, x, y) {
  const cx = x + 21;
  const top = y + TREE.top;
  grid.rect(cx - 2, top + TREE_ROWS.length, 5, 5, YARN.B);
  TREE_ROWS.forEach((half, j) => {
    const hem = j === TREE_ROWS.length - 1 || TREE_ROWS[j + 1] < half;
    for (let i = -half; i <= half; i++) {
      const light = (i + j * 2) % 7 === 0 && i < half / 3;
      const snowy = hem && Math.abs(i) % 4 !== 1;
      grid.set(cx + i, top + j, YARN[snowy ? 'W' : light ? 'g' : 'G']);
    }
  });
}

export function drawStar(grid, x, y, lit, twinkle) {
  drawBurst(grid, x + 16, y, lit ? 'M' : 'i');
  if (lit) grid.sprite(['.MMM.', 'MMWMM', 'MWWWM', 'MMWMM', '.MMM.'], x + 19, y + 3);
  if (lit && twinkle) {
    grid.set(x + 14, y + 2, YARN.W);
    grid.set(x + 28, y + 8, YARN.W);
    grid.set(x + 27, y + 1, YARN.W);
  }
}

export function drawBall(grid, x, y, key) {
  grid.sprite([`.${key}.`, `W${key}${key}`, `${key}${key}${key}`, `.${key}.`], x - 1, y - 1);
}

/* Kado: persegi `size` x `size` yang menempati tempat QR sebelum dibuka. */
export function drawGift(grid, x, y, size) {
  const lid = Math.round(size * 0.44);
  const mid = Math.floor(size / 2);
  grid.rect(x + 2, y + lid, size - 4, size - lid, YARN.R);
  for (let j = lid + 2; j < size - 1; j += 5)
    for (let i = 4 + ((j - lid) % 2 ? 0 : 3); i < size - 3; i += 6) grid.set(x + i, y + j, YARN.W);
  grid.rect(x + size - 5, y + lid, 3, size - lid, YARN.r);
  grid.rect(x, y + lid - 7, size, 8, YARN.R);
  grid.rect(x, y + lid, size, 1, YARN.r);
  grid.rect(x + mid - 3, y + lid - 7, 7, size - lid + 7, YARN.M);
  grid.rect(x + mid + 3, y + lid - 7, 1, size - lid + 7, YARN.m);
  const bow = [
    '..MMMM.......MMMM..',
    '.MMMMMM.....MMMMMM.',
    'MMmmmMMM...MMMmmmMM',
    'MMm..mMMM.MMMm..mMM',
    'MMMm..mMMMMMm..mMMM',
    '.MMMMMMMmmmMMMMMMM.',
    '..MMMMMMmmmMMMMMM..',
    '....MMMMmmmMMMM....',
    '...MMMM.....MMMM...',
    '..MMM.........MMM..',
  ];
  grid.sprite(bow, x + mid - 9, y + lid - 16);
}

export function drawQr(grid, x, y, qr) {
  const size = qr.length;
  grid.rect(x, y, size + 8, size + 8, YARN.W);
  qr.forEach((line, j) => line.forEach((dark, i) => dark && grid.set(x + 4 + i, y + 4 + j, YARN.P)));
}

export function drawFir(grid, cx, ground, height) {
  for (let j = 0; j < height; j++) {
    const tier = Math.max(3, Math.round(height / 3));
    const half = Math.floor((j % tier) * 0.8 + Math.floor(j / tier) * 1.4);
    const y = ground - 2 - height + j;
    for (let i = -half; i <= half; i++) {
      const snow = j % tier === tier - 1 && i % 2 === 0;
      grid.set(cx + i, y, YARN[snow ? 'w' : i > half / 3 ? 'G' : 'g']);
    }
  }
  grid.rect(cx - 1, ground - 2, 2, 3, YARN.B);
}

export function drawHouse(grid, x, ground) {
  grid.sprite(
    [
      '..............BB..',
      '.......WW.....BB..',
      '.....WWWWWW...BB..',
      '...WWWWWWWWWW.BB..',
      '.WWWWWWWWWWWWWWW..',
      'WWWWWWWWWWWWWWWWWW',
      '.rrrrrrrrrrrrrrrr.',
      '.rrMMMrrrrrrMMMrr.',
      '.rrMmMrrrrrrMmMrr.',
      '.rrMMMrrBBBrMMMrr.',
      '.rrrrrrrBBBrrrrrr.',
      '.rrrrrrrBBMrrrrrr.',
      '.rrrrrrrBBBrrrrrr.',
      '.rrrrrrrBBBrrrrrr.',
    ],
    x,
    ground - 13,
  );
}
