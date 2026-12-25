import test from 'node:test';
import assert from 'node:assert/strict';
import jsQR from 'jsqr';
import { Grid } from '../src/grid.js';
import { TREE_ROWS, drawQr, lettering } from '../src/patterns.js';
import { qrMatrix } from '../src/qr.js';
import { score } from '../src/music.js';

test('judul muat di layar HP 60 jahitan dan semua barisnya rata', () => {
  for (const word of ['SELAMAT', 'NATAL']) {
    const art = lettering(word, 'display');
    assert.equal(art.length, 13);
    assert.equal(new Set(art.map((l) => l.length)).size, 1, word);
    assert.ok(art[0].length <= 56, word);
  }
});

test('huruf kecil lengkap dan berukuran sama', () => {
  const art = lettering('ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789');
  assert.equal(art.length, 7);
  assert.ok(art.every((l) => l.length === 36 * 6 - 1));
});

test('nama beraksen dirajut, aksara lain ditolak dengan rapi', () => {
  assert.deepEqual(lettering('José'), lettering('JOSE'));
  assert.equal(lettering('美咲'), null);
});

test('QR yang dirajut terbaca kembali dengan alamat yang sama', () => {
  const url = 'https://christmast-card.vercel.app/hadiah';
  const qr = qrMatrix(url);
  const size = qr.length + 8;
  const grid = new Grid(size, size);
  drawQr(grid, 0, 0, qr);
  const scale = 4;
  const pixels = new Uint32Array((size * scale) ** 2);
  for (let i = 0; i < pixels.length; i++) {
    const x = Math.floor((i % (size * scale)) / scale);
    const y = Math.floor(i / (size * scale) / scale);
    pixels[i] = grid.get(x, y);
  }
  const found = jsQR(new Uint8ClampedArray(pixels.buffer), size * scale, size * scale);
  assert.equal(found?.data, url);
});

test('pohon melebar dan tidak keluar dari kotaknya', () => {
  assert.ok(TREE_ROWS.every((half) => half >= 1 && half <= 21));
});

test('lagu genap 16 birama 3/4', () => {
  assert.equal(score().length, 48);
});
