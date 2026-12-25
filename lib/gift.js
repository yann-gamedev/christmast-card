// Dipakai bersama oleh build, server lokal, dan fungsi Vercel.

/** Link hadiah yang sudah dirapikan, atau null kalau belum diisi. Melempar error kalau isinya salah. */
export function parseGiftLink(raw) {
  const text = (raw ?? '').trim();
  if (!text) return null;
  const candidate = /^[a-z][a-z\d+.-]*:/i.test(text) ? text : `https://${text}`;
  let url;
  try {
    url = new URL(candidate);
  } catch {
    url = null;
  }
  if (!url || url.protocol !== 'https:' || !url.hostname.includes('.')) {
    throw new Error(`Link hadiah "${text}" tidak valid. Pakai link lengkap yang diawali https://`);
  }
  return url.href;
}

export function giftLink(env, config) {
  return parseGiftLink(env.GIFT_URL) ?? parseGiftLink(config.linkHadiah);
}

/** Alamat produksi tanpa garis miring di akhir, atau '' kalau belum diketahui. */
export function siteUrl(env, config) {
  const raw = config.alamatSitus?.trim() || env.VERCEL_PROJECT_PRODUCTION_URL || '';
  if (!raw) return '';
  return (/^https?:\/\//.test(raw) ? raw : `https://${raw}`).replace(/\/+$/, '');
}

export function redirectToGift(res, env, config) {
  let target = null;
  try {
    target = giftLink(env, config);
  } catch (error) {
    console.error(error.message);
  }
  res.statusCode = 302;
  res.setHeader('Location', target ?? '/#hadiah');
  // Tanpa cache, supaya link bisa diganti tanpa mengganti QR.
  res.setHeader('Cache-Control', 'no-store');
  res.end();
}
