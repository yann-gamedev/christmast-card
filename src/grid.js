// Semua gambar di situs ini adalah grid jahitan: satu sel = satu jahitan = satu warna benang.

const hex = {
  P: '#0c2f2a', // pinus tua
  p: '#17493f', // pinus
  G: '#1f6b4a', // daun
  g: '#2f8a5d', // daun terang
  R: '#c22b35', // cranberry
  r: '#9d1f2b', // cranberry tua
  q: '#8a1925', // cranberry gelap, untuk pola senada
  W: '#f7f2e8', // wol
  w: '#d9d6cd', // wol teduh
  C: '#d97757', // clay
  c: '#bd5f41', // clay teduh
  K: '#1d1a18', // mata
  M: '#f2b84b', // marigold
  m: '#c98a24', // marigold tua
  I: '#bcd9dd', // es
  i: '#a6c9cf', // es teduh
  B: '#6b4430', // kayu
};

const pack = (h) => {
  const n = parseInt(h.slice(1), 16);
  return ((255 << 24) | ((n & 255) << 16) | (n & 0xff00) | (n >> 16)) >>> 0;
};

export const YARN = Object.fromEntries(Object.entries(hex).map(([k, v]) => [k, pack(v)]));
export const cssColor = (key) => hex[key];

export class Grid {
  constructor(cols, rows, data = new Uint32Array(cols * rows), offsetY = 0) {
    this.cols = cols;
    this.rows = rows;
    this.data = data;
    this.offsetY = offsetY; // baris dunia yang jatuh di baris 0
  }

  get(x, y) {
    y -= this.offsetY;
    return x < 0 || y < 0 || x >= this.cols || y >= this.rows ? 0 : this.data[y * this.cols + x];
  }

  set(x, y, color) {
    y -= this.offsetY;
    if (x >= 0 && y >= 0 && x < this.cols && y < this.rows) this.data[y * this.cols + x] = color;
  }

  rect(x, y, w, h, color) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, color);
  }

  /** Gambar pola teks. '.' dan ' ' tembus pandang. `recolor` mengganti kunci warna. */
  sprite(pattern, x, y, { scale = 1, recolor } = {}) {
    pattern.forEach((line, j) => {
      for (let i = 0; i < line.length; i++) {
        const key = recolor?.[line[i]] ?? line[i];
        if (key in YARN) this.rect(x + i * scale, y + j * scale, scale, scale, YARN[key]);
      }
    });
  }
}
