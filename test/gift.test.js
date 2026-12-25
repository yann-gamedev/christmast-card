import test from 'node:test';
import assert from 'node:assert/strict';
import { giftLink, parseGiftLink, redirectToGift, siteUrl } from '../lib/gift.js';

function visit(env, config) {
  const res = { headers: {}, setHeader(k, v) { this.headers[k] = v; }, end() {} };
  redirectToGift(res, env, config);
  return res;
}

test('link kosong berarti hadiah belum siap', () => {
  assert.equal(parseGiftLink(''), null);
  assert.equal(parseGiftLink(undefined), null);
});

test('https ditambahkan kalau lupa ditulis', () => {
  assert.equal(parseGiftLink(' example.com/kaget?c=abc '), 'https://example.com/kaget?c=abc');
});

test('link yang tidak aman atau rusak ditolak', () => {
  for (const bad of ['http://example.com', 'javascript:alert(1)', 'data:text/html,x', 'belum ada']) {
    assert.throws(() => parseGiftLink(bad), /tidak valid/, bad);
  }
});

test('environment variable menang atas file config', () => {
  const config = { linkHadiah: 'https://a.example/1' };
  assert.equal(giftLink({ GIFT_URL: 'https://b.example/2' }, config), 'https://b.example/2');
  assert.equal(giftLink({}, config), 'https://a.example/1');
});

test('/hadiah mengarah ke hadiah tanpa cache', () => {
  const res = visit({ GIFT_URL: 'https://b.example/2' }, {});
  assert.equal(res.statusCode, 302);
  assert.equal(res.headers.Location, 'https://b.example/2');
  assert.equal(res.headers['Cache-Control'], 'no-store');
});

test('/hadiah kembali ke kartu kalau hadiah belum siap atau rusak', () => {
  assert.equal(visit({}, { linkHadiah: '' }).headers.Location, '/#hadiah');
  assert.equal(visit({ GIFT_URL: 'javascript:alert(1)' }, {}).headers.Location, '/#hadiah');
});

test('alamat situs diambil dari config, lalu domain produksi Vercel', () => {
  const env = { VERCEL_PROJECT_PRODUCTION_URL: 'kartu.vercel.app' };
  assert.equal(siteUrl(env, {}), 'https://kartu.vercel.app');
  assert.equal(siteUrl(env, { alamatSitus: 'https://natal.example/' }), 'https://natal.example');
  assert.equal(siteUrl({}, {}), '');
});
