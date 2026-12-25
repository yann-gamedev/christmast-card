// Kotak musik kecil: "We Wish You a Merry Christmas" (lagu tradisional), disintesis langsung di browser.

const NOTE = { D4: 293.66, E4: 329.63, 'F#4': 369.99, G4: 392, A4: 440, B4: 493.88, C5: 523.25, D5: 587.33 };
const CHORD = {
  G: [196, 246.94, 293.66], C: [130.81, 261.63, 329.63], A: [220, 277.18, 329.63],
  D: [146.83, 220, 293.66], B: [123.47, 246.94, 311.13], Em: [164.81, 246.94, 329.63],
};

const MELODY = `
D4 1, G4 1, G4 .5, A4 .5, G4 .5, F#4 .5, E4 1, E4 1, E4 1, A4 1, A4 .5, B4 .5, A4 .5, G4 .5, F#4 1, D4 1, D4 1,
B4 1, B4 .5, C5 .5, B4 .5, A4 .5, G4 1, E4 1, D4 .5, D4 .5, E4 1, A4 1, F#4 1, G4 2,
D4 1, G4 1, G4 1, G4 1, F#4 2, F#4 1, G4 1, F#4 1, E4 1, D4 2, A4 1, B4 1, A4 1, G4 1, D5 1, D4 1, D4 .5, D4 .5, E4 1, A4 1, F#4 1, G4 2`
  .trim()
  .split(/,\s*/)
  .map((s) => s.split(' '))
  .map(([name, beats]) => ({ freq: NOTE[name], beats: Number(beats) }));

const BARS = ['G', 'C', 'A', 'D', 'B', 'Em', 'D', 'G', 'G', 'D', 'C', 'D', 'G', 'D', 'D', 'G'];

/** Jadwal satu putaran dalam ketukan. Ketukan 0 adalah nada ancang-ancang. */
export function score() {
  const events = [];
  let beat = 0;
  for (const { freq, beats } of MELODY) {
    events.push({ beat, freq: freq * 2, level: 0.16, ring: 1.6 });
    beat += beats;
  }
  BARS.forEach((chord, bar) =>
    CHORD[chord].forEach((freq, i) => {
      events.push({ beat: 1 + bar * 3 + i, freq, level: i ? 0.045 : 0.09, ring: i ? 0.9 : 1.8 });
    }),
  );
  return { events: events.sort((a, b) => a.beat - b.beat), length: beat };
}

const SECONDS_PER_BEAT = 60 / 152;

export function createMusic() {
  const { events, length } = score();
  let ctx;
  let out;
  let timer;
  let origin = 0;
  let next = 0;
  let playing = false;
  let wanted = false;
  let changed = () => {};

  const pluck = ({ freq, level, ring }, at) => {
    for (const [ratio, gain, decay] of [[1, level, ring], [3.98, level * 0.18, ring * 0.3]]) {
      const osc = ctx.createOscillator();
      const env = ctx.createGain();
      osc.frequency.value = freq * ratio;
      env.gain.setValueAtTime(0, at);
      env.gain.linearRampToValueAtTime(gain, at + 0.006);
      env.gain.exponentialRampToValueAtTime(0.0001, at + decay);
      osc.connect(env).connect(out);
      osc.start(at);
      osc.stop(at + decay);
    }
  };

  const schedule = () => {
    // Tab di latar belakang bisa menunda timer; lanjutkan dari sekarang, jangan menumpuk nada.
    for (;;) {
      const event = events[next % events.length];
      const loop = Math.floor(next / events.length);
      const at = origin + (loop * length + event.beat) * SECONDS_PER_BEAT;
      if (at > ctx.currentTime + 0.3) return;
      if (at >= ctx.currentTime) pluck(event, at);
      next++;
    }
  };

  const begin = () => {
    if (playing || !wanted || ctx.state !== 'running') return;
    playing = true;
    out.gain.setTargetAtTime(1, ctx.currentTime, 0.02);
    origin = ctx.currentTime + 0.1;
    next = 0;
    schedule();
    timer = setInterval(schedule, 100);
    changed();
  };

  return {
    get playing() {
      return playing;
    },
    /** Ketukan saat ini, atau -1 kalau musik mati. */
    get beat() {
      return playing ? Math.max(0, Math.floor((ctx.currentTime - origin) / SECONDS_PER_BEAT)) : -1;
    },
    /** Pengunjung ingin musik, walau browser mungkin masih memblokirnya. */
    get wanted() {
      return wanted;
    },
    set onchange(listener) {
      changed = listener;
    },
    /** Boleh dipanggil berulang; suara baru keluar setelah browser mengizinkan. */
    start() {
      const Context = window.AudioContext ?? window.webkitAudioContext;
      if (!Context) return;
      wanted = true;
      if (!ctx) {
        ctx = new Context();
        out = ctx.createGain();
        out.connect(ctx.destination);
        ctx.onstatechange = begin;
      }
      if (ctx.state === 'running') begin();
      else ctx.resume().then(begin, () => {});
    },
    stop() {
      wanted = false;
      if (!playing) return;
      playing = false;
      clearInterval(timer);
      out.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
      changed();
    },
    /** Diam selama halaman tidak terlihat, lalu lanjut lagi. */
    hush(hidden) {
      if (!playing) return;
      if (hidden) ctx.suspend();
      else ctx.resume().catch(() => {});
    },
  };
}
