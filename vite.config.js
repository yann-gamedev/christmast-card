import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { defineConfig, loadEnv } from 'vite';
import config from './kartu.config.js';
import { giftLink, redirectToGift, siteUrl } from './lib/gift.js';

export default defineConfig(({ mode }) => {
  const env = { ...loadEnv(mode, process.cwd(), ''), ...process.env };
  const site = siteUrl(env, config);
  // Link yang salah menghentikan build, supaya QR tidak pernah mengarah ke hadiah rusak.
  const ready = giftLink(env, config) !== null;

  const serveGift = (server) => {
    server.middlewares.use('/hadiah', (req, res) => redirectToGift(res, env, config));
  };

  return {
    define: {
      __GIFT_READY__: JSON.stringify(ready),
      __SITE_URL__: JSON.stringify(site),
    },
    plugins: [
      {
        name: 'kartu',
        configureServer: serveGift,
        configurePreviewServer: serveGift,
        // Isi service worker dengan daftar berkas hasil build, supaya kartu bisa dibuka tanpa internet.
        generateBundle(_, bundle) {
          const files = Object.keys(bundle).filter((f) => f !== 'index.html' && !/(greek|cyrillic)/.test(f));
          const list = ['/', '/manifest.webmanifest', '/favicon.svg', ...files.map((f) => `/${f}`)];
          const version = createHash('sha256').update(JSON.stringify([list, ready])).digest('hex').slice(0, 10);
          const source = readFileSync('src/sw.js', 'utf8')
            .replace('__VERSION__', JSON.stringify(version))
            .replace('__FILES__', JSON.stringify(list));
          this.emitFile({ type: 'asset', fileName: 'sw.js', source });
        },
        transformIndexHtml: (html) => html.replaceAll('%SITE%', site),
      },
    ],
  };
});
