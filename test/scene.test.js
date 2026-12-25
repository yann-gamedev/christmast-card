import assert from 'node:assert/strict';
import test from 'node:test';
import { createScene, INTRO_SECONDS } from '../src/scene.js';

const layout = {
  cols: 65, cell: 6, clear: 10, rows: 300,
  sections: [
    { y: 0, rows: 110, fabric: 'malam' },
    { y: 110, rows: 60, fabric: 'cranberry' },
    { y: 170, rows: 70, fabric: 'es' },
    { y: 240, rows: 60, fabric: 'pinus' },
  ],
  bands: [], tree: { x: 4, y: 172, rows: 60 }, gift: { x: 14, y: 240 },
};
const live = {
  tick: 5, beat: -1, look: { lookX: 0, lookY: 0 }, jumpAt: -100, waveAt: 46, balls: [], opened: false,
  giftAt: null, confetti: [], snowing: true, wind: 0,
};
const qr = Array.from({ length: 29 }, () => Array(29).fill(false));

test('animasi masuk menutup layar di awal dan berakhir persis di halaman biasa', () => {
  const scene = createScene(layout, 'BUDI', qr);
  const at = (intro) => scene.compose(0, 110, { ...live, intro }).frame.data;
  const page = at(null);
  const differs = (data) => data.reduce((n, yarn, i) => n + (yarn !== page[i]), 0) / page.length;
  assert.ok(differs(at(0)) > 0.9, 'sweater harus menutupi halaman');
  assert.equal(differs(at(INTRO_SECONDS)), 0);
});
