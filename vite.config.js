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
        transformIndexHtml: (html) => html.replaceAll('%SITE%', site),
      },
    ],
  };
});
