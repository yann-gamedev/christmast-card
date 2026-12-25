// Kartu QR siap cetak: dirajut seperti di situs, tetapi modul QR-nya dibuat polos supaya mudah dipindai.

import { Grid, YARN, cssColor } from './grid.js';
import { createKnitter } from './knit.js';
import { drawOpus, drawQr, lettering } from './patterns.js';

const COLS = 108;
const ROWS = 162;
const CELL = 10;

export function renderCard(qr) {
  const grid = new Grid(COLS, ROWS);
  grid.rect(0, 0, COLS, ROWS, YARN.P);
  for (let y = 0; y < ROWS; y += 4) for (let x = y % 8 ? 3 : 0; x < COLS; x += 6) grid.set(x, y, YARN.p);
  const center = (art, y, recolor) => grid.sprite(art, Math.round((COLS - art[0].length) / 2), y, { recolor });
  center(lettering('SELAMAT NATAL', 'display'), 8);
  drawOpus(grid, 36, 26, 2, { eyes: 'happy', cheer: true });

  const modules = qr.length + 8;
  const scale = Math.floor(90 / modules);
  const size = modules * scale;
  const left = Math.floor((COLS - size) / 2);
  const top = 56;
  grid.rect(left, top, size, size, YARN.W);
  center(lettering('PINDAI AKU'), top + size + 7, { W: 'M' });

  const knit = document.createElement('canvas');
  knit.width = COLS * CELL;
  knit.height = ROWS * CELL;
  createKnitter(knit)({ grid, cell: CELL });

  const canvas = document.createElement('canvas');
  canvas.width = knit.width;
  canvas.height = knit.height;
  const ctx = canvas.getContext('2d');
  ctx.drawImage(knit, 0, 0);
  const sheet = new Grid(modules, modules);
  drawQr(sheet, 0, 0, qr);
  const px = scale * CELL;
  for (let y = 0; y < modules; y++)
    for (let x = 0; x < modules; x++) {
      ctx.fillStyle = cssColor(sheet.get(x, y) === YARN.P ? 'P' : 'W');
      ctx.fillRect(left * CELL + x * px, top * CELL + y * px, px, px);
    }
  return canvas;
}

const NAME = 'qr-hadiah-natal.png';

/** Di HP membuka menu bagikan (bisa langsung ke Galeri atau WhatsApp), di desktop mengunduh berkas. */
export async function saveCard(qr, preferShare) {
  const blob = await new Promise((resolve) => renderCard(qr).toBlob(resolve, 'image/png'));
  if (!blob) throw new Error('Gambar tidak bisa dibuat');
  const files = [new File([blob], NAME, { type: 'image/png' })];
  if (preferShare && navigator.canShare?.({ files })) {
    await navigator.share({ files });
    return 'shared';
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = NAME;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
  return 'saved';
}
