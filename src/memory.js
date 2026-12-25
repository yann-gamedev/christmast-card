// Ingatan antar kunjungan: hiasan pohon, kado yang sudah dibuka, dan pilihan musik.

const KEY = 'kartu-natal';
const fresh = () => ({ balls: [], opened: false, music: false, name: '' });

export function load() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY)) ?? {};
    const balls = Array.isArray(saved.balls)
      ? saved.balls.filter((b) => Number.isInteger(b?.x) && Number.isInteger(b?.y) && /^[RMWC]$/.test(b?.color))
      : [];
    return { balls, opened: saved.opened === true, music: saved.music === true, name: typeof saved.name === 'string' ? saved.name : '' };
  } catch {
    return fresh();
  }
}

export function save(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // Mode privat atau penyimpanan penuh: kartu tetap jalan, hanya tidak diingat.
  }
}
