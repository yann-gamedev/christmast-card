import assert from 'node:assert/strict';
import test from 'node:test';
import { load, save } from '../src/memory.js';

const store = new Map();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) },
});

test('musik menyala untuk pengunjung baru', () => {
  store.clear();
  assert.equal(load().muted, false);
});

test('data lama dengan music:false bukan pilihan pengunjung, jadi musik tetap menyala', () => {
  store.set('kartu-natal', JSON.stringify({ balls: [], opened: true, music: false }));
  assert.equal(load().muted, false);
  assert.equal(load().opened, true);
});

test('pilihan mematikan musik diingat', () => {
  store.clear();
  save({ ...load(), muted: true });
  assert.equal(load().muted, true);
});
