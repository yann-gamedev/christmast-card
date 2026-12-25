// Menyusun seluruh halaman menjadi satu lembar kain, lalu menambahkan yang bergerak di atasnya.

import { Grid, YARN } from './grid.js';
import {
  DISPLAY_HEIGHT, OPUS, drawBall, drawBand, drawBurst, drawFir, drawGift, drawHouse, drawOpus, drawQr, drawStar,
  drawTree, lettering,
} from './patterns.js';

export const STAR_AT = 7;
const GIFT_HEADROOM = 23;
const NAME_ROWS = 10;
const UNRAVEL = 14;
const KNIT = 24;
/* Animasi masuk, dalam detik: Opus menuruni ritsleting, sweater terbuka, hurufnya jatuh. */
const RIDE = [0.3, 1.75];
const PART = [1.55, 2.4];
const DROP = 1.7;
export const LANDING = RIDE[1];
export const INTRO_SECONDS = 3.5;

const clamp = (v) => Math.max(0, Math.min(1, v));
const glide = (t) => (t < 0.5 ? 2 * t * t : 1 - (2 - 2 * t) ** 2 / 2);
const settle = (t) => {
  if (t < 0.55) return (t / 0.55) ** 2;
  if (t < 0.82) return 1 - 0.14 * (1 - ((t - 0.685) / 0.135) ** 2);
  return 1 - 0.04 * (1 - ((t - 0.91) / 0.09) ** 2);
};

const JUMP = [2, 5, 7, 8, 8, 7, 5, 2, 0];

const oneLine = (cols) => cols >= 104;
/** Hamparan salju harus cukup tinggi untuk tombol di bawah kaki Opus. */
const groundRows = (cell) => Math.max(12, Math.ceil(108 / cell));
/** `clear` = baris kosong di atas judul supaya tidak tertutup tombol musik dan salju. */
export const heroMinRows = (cols, cell, clear, named) =>
  clear + (oneLine(cols) ? 13 : 29) + (named ? NAME_ROWS : 0) + (oneLine(cols) ? 15 : 30) + 2 + groundRows(cell);
export const giftRows = (patch) => patch + GIFT_HEADROOM;

const FABRIC = {
  malam: { base: 'P', lice: 'p' },
  cranberry: { base: 'R', lice: 'r', bursts: 'r' },
  es: { base: 'I', lice: 'i' },
  pinus: { base: 'p', lice: 'P' },
  rib: { base: 'R', rib: 'r' },
};

function weave(grid, y, rows, name) {
  const { base, lice, bursts, rib } = FABRIC[name];
  grid.rect(0, y, grid.cols, rows, YARN[base]);
  if (rib) {
    for (let x = 0; x < grid.cols; x += 4) grid.rect(x, y, 2, rows, YARN[rib]);
    return;
  }
  if (bursts) {
    const middle = Math.floor(grid.cols / 2) - 5;
    for (let j = 0, top = y + 5; top + 11 < y + rows; j++, top += 15)
      for (let x = middle - 20 * 9 + (j % 2) * 10; x < grid.cols; x += 20) {
        drawBurst(grid, x, top, bursts);
        grid.set(x + 15, top + 5, YARN.W);
      }
    return;
  }
  for (let j = 0; j < rows; j += 4)
    for (let x = (j % 8 ? 3 : 0) + (Math.floor(grid.cols / 2) % 6); x < grid.cols; x += 6) grid.set(x, y + j, YARN[lice]);
}

/**
 * @param {object} layout posisi elemen HTML dalam satuan jahitan
 * @param {number} layout.cols
 * @param {number} layout.cell ukuran satu jahitan dalam piksel CSS
 * @param {number} layout.rows
 * @param {number} layout.clear baris kosong di atas judul
 * @param {{y:number, rows:number, fabric:string}[]} layout.sections
 * @param {{y:number, name:string}[]} layout.bands
 * @param {{x:number, y:number, rows:number}} layout.tree
 * @param {{x:number, y:number}} layout.gift
 * @param {string} name nama penerima
 * @param {boolean[][]} qr
 */
export function createScene(layout, name, qr) {
  const { cols, cell, clear, rows, sections, bands, tree, gift } = layout;
  const cloth = new Grid(cols, rows);
  const patch = qr.length + 8;

  for (const s of sections) weave(cloth, s.y, s.rows, s.fabric);

  /* Pembuka */
  const heroRows = sections[0].rows;
  const ground = heroRows - groundRows(cell);
  const lines = oneLine(cols) ? ['SELAMAT NATAL'] : ['SELAMAT', 'NATAL'];
  const title = lines.map((l) => lettering(l, 'display'));
  const titleRows = title.length * (DISPLAY_HEIGHT + 3) - 3;
  const names = name ? [`UNTUK ${name}`, name].map((t) => lettering(t)) : [];
  const nameArt = names.find((art) => art && art[0].length <= cols - 6);
  const nameRows = nameArt ? NAME_ROWS : 0;
  const space = ground - titleRows - nameRows;
  const scale = Math.max(1, Math.min(3, Math.floor((space - clear - 4) / OPUS.height), Math.floor((cols * 0.9) / OPUS.width)));
  const top = Math.max(clear, Math.round((space - OPUS.height * scale) * 0.45));
  const opus = {
    x: Math.round((cols - OPUS.width * scale) / 2),
    y: ground + 1 - OPUS.height * scale,
    scale,
  };

  const hill = (x) => {
    const away = Math.min(1, Math.max(0, Math.abs(x - cols / 2) - 10 * scale) / 12);
    return ground - Math.round(away * (2.4 + 2.2 * Math.sin(x * 0.11 + 1)));
  };
  const firs = cols >= 100 ? [[7, 25], [19, 17], [cols - 7, 21]] : [[4, 19], [cols - 4, 15]];
  for (const [x, height] of firs) drawFir(cloth, x, hill(x) + 1, Math.min(height, ground - top - titleRows - 6));
  for (let x = 0; x < cols; x++) {
    for (let y = hill(x); y < heroRows; y++) cloth.set(x, y, (x * 7 + y * 13) % 23 === 0 ? YARN.w : YARN.W);
  }

  if (cols >= 100) {
    const left = cols - 34;
    drawHouse(cloth, left, Math.max(...Array.from({ length: 18 }, (_, i) => hill(left + i))));
  }

  const letters = [];
  title.forEach((art, i) => {
    let x = Math.round((cols - art[0].length) / 2);
    for (const ch of lines[i]) {
      const glyph = lettering(ch, 'display');
      if (ch !== ' ') letters.push({ glyph, x, y: top + i * (DISPLAY_HEIGHT + 3), line: i });
      x += glyph[0].length + 1;
    }
  });
  // Baris bawah jatuh lebih dulu supaya tidak menembus baris di atasnya.
  letters.sort((a, b) => b.line - a.line || a.x - b.x);
  const nameTop = top + titleRows + 3;

  for (const b of bands) drawBand(cloth, b.y, b.name);

  /* Pohon berdiri di atas salju */
  const treeGround = tree.y + tree.rows - 4;
  const treeSection = sections.find((s) => s.fabric === 'es');
  for (let x = 0; x < cols; x++) {
    const y = treeGround - Math.round(1 + Math.sin(x * 0.13) + Math.sin(x * 0.05));
    for (let j = Math.max(y, treeSection.y); j < treeSection.y + treeSection.rows; j++) cloth.set(x, j, YARN.W);
  }
  drawTree(cloth, tree.x, tree.y);
  const helper = { x: tree.x + 39, y: treeGround + 1 - OPUS.height };

  /* Sweater yang menutupi layar saat kartu dibuka */
  const cover = new Grid(cols, heroRows);
  weave(cover, 0, heroRows, 'cranberry');
  weave(cover, 0, 5, 'rib');
  cover.rect(0, 5, cols, 1, YARN.W);

  /** Mengembalikan baris tempat Opus bergelantung di kepala ritsleting. */
  function drawCover(frame, from, visibleRows, seconds) {
    const ride = glide(clamp((seconds - RIDE[0]) / (RIDE[1] - RIDE[0])));
    const part = clamp((seconds - PART[0]) / (PART[1] - PART[0])) ** 2;
    const start = -OPUS.height * scale;
    const y = Math.round(start + (opus.y - start) * ride);
    const slider = y + 2 * scale;
    const middle = Math.floor(cols / 2);
    for (let row = from; row < Math.min(rows, from + visibleRows); row++) {
      const gap = Math.round(Math.max(0, slider - row) * 0.3 + part * cols * 0.75);
      const line = row % heroRows;
      for (let i = 0; i + gap <= middle; i++) {
        let teeth = 0;
        if (i === 0) teeth = row % 2 ? YARN.m : YARN.M;
        if (i === 1 && row % 2) teeth = YARN.M;
        frame.set(middle - 1 - gap - i, row, teeth || cover.get(Math.max(0, middle - 1 - i), line));
        frame.set(middle + gap + i, row, teeth || cover.get(Math.min(cols - 1, middle + i), line));
      }
    }
    if (ride < 1) {
      frame.rect(middle - scale, y - 2 * scale, 2 * scale, 4 * scale, YARN.m);
      frame.rect(middle - scale, y - 2 * scale, 2 * scale, scale, YARN.M);
    }
    return y;
  }

  /* Salju: posisi dihitung dari detak, jadi tidak ada keadaan yang perlu disimpan. */
  const flakes = Array.from({ length: Math.round((cols * heroRows) / 95) }, (_, i) => ({
    x: ((i * 0.7549) % 1) * cols,
    y: ((i * 0.5698) % 1) * heroRows,
    speed: 0.18 + ((i * 7) % 5) * 0.07,
    sway: (i * 13) % 7,
    yarn: i % 3 ? YARN.i : YARN.w,
  }));
  // Nama harus tetap terbaca, jadi salju lewat di belakang seluruh barisnya.
  const nameHalf = nameArt ? nameArt[0].length / 2 + 1 : 0;
  const hidesName = (x, y) => Math.abs(x - cols / 2) <= nameHalf && y >= nameTop - 1 && y <= nameTop + 7;

  const giftTop = gift.y + GIFT_HEADROOM;
  const qrBox = { x: gift.x, y: giftTop, size: patch };

  /** Gambar ulang bagian kain yang terlihat. */
  function compose(from, visibleRows, live) {
    const { tick, beat, look, jumpAt, waveAt, balls, giftAt, confetti, snowing, wind, intro = null } = live;
    const start = from * cols;
    const frame = new Grid(cols, visibleRows, cloth.data.slice(start, start + visibleRows * cols), from);
    const sees = (y, h) => y < from + visibleRows && y + h > from;
    const dancing = beat >= 0 && snowing;
    const step = dancing ? beat % 2 : 0;
    const blink = snowing && tick % 47 < 2 ? 'shut' : 'open';

    if (sees(0, heroRows)) {
      for (const f of flakes) {
        const y = Math.floor((f.y + tick * f.speed) % heroRows);
        let x = Math.floor(f.x + Math.sin(tick * 0.05 + f.sway) * 2 + wind * (0.6 + f.speed));
        x = ((x % cols) + cols) % cols;
        const under = frame.get(x, y);
        if ((under === YARN.P || under === YARN.p) && !hidesName(x, y)) frame.set(x, y, f.yarn);
      }
      letters.forEach(({ glyph, x, y }, i) => {
        const fall = intro === null ? 1 : settle(clamp((intro - DROP - i * 0.06) / 0.6));
        const at = Math.round(y - (y + DISPLAY_HEIGHT + 3) * (1 - fall));
        frame.sprite(glyph, x + 1, at + 1, { recolor: { W: 'R' } });
        frame.sprite(glyph, x, at);
      });
      if (nameArt) {
        const width = nameArt[0].length;
        const shown = intro === null ? width : Math.round(width * clamp((intro - 2.7) / 0.6));
        if (shown) frame.sprite(nameArt.map((l) => l.slice(0, shown)), Math.round((cols - width) / 2), nameTop, { recolor: { W: 'M' } });
      }

      const riding = intro !== null && intro < LANDING;
      const hanging = intro !== null && intro < PART[1] ? drawCover(frame, from, visibleRows, intro) : opus.y;
      if (riding) {
        // Garis tepi gelap, supaya topi merahnya terlihat di atas sweater merah.
        const shape = new Grid(OPUS.width * scale + 2, OPUS.height * scale + 2);
        drawOpus(shape, 1, 1, scale, { cheer: true });
        for (let j = 0; j < shape.rows; j++)
          for (let i = 0; i < shape.cols; i++) {
            const near = [[0, 1], [0, -1], [1, 0], [-1, 0]].some(([dx, dy]) => shape.get(i + dx, j + dy));
            if (near) frame.set(opus.x + i - 1, hanging + j - 1, YARN.P);
          }
      }
      const jump = JUMP[tick - jumpAt] ?? 0;
      const waving = snowing && tick - waveAt < 24;
      drawOpus(frame, opus.x, (riding ? hanging : opus.y) - jump * scale + (dancing && beat % 2 ? 1 : 0), scale, {
        ...look,
        eyes: jump || riding ? 'happy' : blink,
        cheer: jump > 0 || riding,
        wave: waving && Math.floor((tick - waveAt) / 3) % 2 === 0,
        step: jump ? 1 : step,
      });
    }

    if (sees(tree.y, tree.rows)) {
      const lit = balls.length >= STAR_AT;
      for (const b of balls) drawBall(frame, tree.x + b.x, tree.y + b.y, b.color);
      drawStar(frame, tree.x, tree.y, lit, Math.floor(tick / 8) % 2 === 0);
      drawOpus(frame, helper.x, helper.y - (dancing && beat % 2 ? 1 : 0), 1, {
        lookX: 0,
        eyes: lit ? 'happy' : blink,
        cheer: lit,
        step,
      });
    }

    let flat = null;
    if (sees(gift.y, patch + GIFT_HEADROOM)) {
      const age = giftAt === null ? Infinity : tick - giftAt;
      const { x, y, size } = qrBox;
      // Umur negatif berarti kado masih menunggu layar selesai bergulir.
      const opened = live.opened && age >= 0;
      const bowTop = y + Math.round(size * 0.44) - 16;
      const unraveling = opened && age < UNRAVEL;
      const knitting = opened && age >= UNRAVEL && age < UNRAVEL + KNIT;

      // Kado terurai dari atas, lalu benangnya dirajut naik jadi QR. Opus ikut turun dan terangkat lagi.
      let shown = size;
      if (unraveling) shown = Math.round(size * (1 - (age + 1) / UNRAVEL));
      if (knitting) shown = Math.round((size * (age - UNRAVEL + 1)) / KNIT);
      const edge = y + size - shown;

      const sheet = new Grid(size, size);
      if (!opened || unraveling) drawGift(sheet, 0, 0, size);
      else drawQr(sheet, 0, 0, qr);
      for (let j = size - shown; j < size; j++)
        for (let i = 0; i < size; i++) {
          const yarn = sheet.get(i, j);
          if (yarn) frame.set(x + i, y + j, yarn);
        }
      if (shown < size) for (let i = 0; i < size; i++) if ((i + age) % 3) frame.set(x + i, edge, YARN.M);
      if (opened && !unraveling) flat = [x, edge - from, x + size, y + size - from];

      const floor = opened ? edge : bowTop + 1;
      const landed = opened && age >= UNRAVEL + KNIT ? age - UNRAVEL - KNIT : -1;
      const hop = JUMP[landed] ?? 0;
      const cheering = landed >= 0 && landed < 30;
      drawOpus(frame, x + Math.floor(size / 2) - 9, floor - OPUS.height - hop - (dancing && beat % 2 && !hop ? 1 : 0), 1, {
        lookY: unraveling || knitting ? 1 : 0,
        eyes: cheering ? 'happy' : blink,
        cheer: cheering || unraveling,
        step: unraveling || knitting ? age % 2 : step,
      });
    }

    for (const c of confetti) {
      const x = Math.floor(c.x);
      const y = Math.floor(c.y);
      const onQr = x >= qrBox.x && x < qrBox.x + patch && y >= qrBox.y && y < qrBox.y + patch;
      if (c.wait <= 0 && !onQr) frame.set(x, y, YARN[c.color]);
    }
    return { frame, flat };
  }

  return { compose, opus: { ...opus, size: OPUS.width * scale, height: OPUS.height * scale }, qrBox };
}

export const GIFT_TICKS = UNRAVEL + KNIT;
