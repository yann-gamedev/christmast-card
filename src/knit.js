// Mengubah grid warna menjadi kain rajut. Tiap sel digambar sebagai satu jahitan berbentuk V.

const VERTEX = `attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}`;

const FRAGMENT = `
precision highp float;
uniform sampler2D u_cells;
uniform vec2 u_grid;
uniform vec2 u_size;
uniform float u_cell;
uniform float u_row0;
uniform float u_shift;
uniform vec3 u_pointer;
uniform vec4 u_flat;
uniform vec3 u_void;

float hash(vec2 p){
  p = fract(p * vec2(123.34, 456.21));
  p += dot(p, p + 45.32);
  return fract(p.x * p.y);
}

void main(){
  vec2 p = vec2(gl_FragCoord.x, u_size.y - gl_FragCoord.y + u_shift) / u_cell;

  // Kain terangkat di bawah jari, kecuali di area QR yang harus tetap rata.
  vec2 d = p - u_pointer.xy;
  float lift = u_pointer.z * exp(-dot(d, d) / 38.0);
  vec2 inFlat = step(u_flat.xy, p) * step(p, u_flat.zw);
  float flatness = inFlat.x * inFlat.y;
  lift *= 1.0 - flatness;
  float glow = lift * dot(d, vec2(-0.045, -0.06));
  p -= d * lift * 0.22;

  // Baris yang digeser membentuk huruf V, jadi jahitan saling mengunci tanpa celah.
  float edge = abs(fract(p.x) - 0.5) * 2.0;
  float y = p.y + 0.62 * (edge - 0.5);
  // Modul QR memakai kotak lurus; bentuk V-nya hanya tersisa sebagai bayangan.
  vec2 id = vec2(floor(p.x), floor(mix(y, p.y, flatness)));
  float along = fract(y);

  vec4 yarn = texture2D(u_cells, (id + 0.5) / u_grid);
  float across = 2.0 * edge - 1.0;
  float body = sqrt(max(0.0, 1.0 - across * across));
  float leaf = smoothstep(0.0, 0.42, along) * smoothstep(1.0, 0.72, along);
  float height = body * (0.45 + 0.55 * leaf);

  float side = sign(0.5 - fract(p.x));
  float shade = mix(0.52, 1.06, smoothstep(0.0, 0.85, height));
  shade += 0.035 * side * body;
  shade += 0.045 * sin((along * 2.2 + across * 0.55) * 9.0) * body;

  shade = mix(shade, 0.8 + 0.2 * shade, flatness);

  vec2 world = vec2(id.x, id.y + u_row0);
  shade += (hash(world) - 0.5) * 0.07 * (1.0 - flatness);
  shade += (1.0 - flatness) * 0.035 * sin(world.x * 0.09 + sin(world.y * 0.05) * 2.0);
  shade += glow;

  vec3 color = mix(u_void, yarn.rgb * shade, step(0.5, yarn.a));
  gl_FragColor = vec4(color, 1.0);
}`;

const VOID = [0.031, 0.118, 0.106];

function createGl(canvas) {
  const gl = canvas.getContext('webgl', { alpha: false, antialias: false, depth: false, powerPreference: 'low-power' });
  if (!gl) return null;

  let uniforms;
  const compile = (type, source) => {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    return shader;
  };
  const init = () => {
    const program = gl.createProgram();
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERTEX));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAGMENT));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return false;
    gl.useProgram(program);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const a = gl.getAttribLocation(program, 'a');
    gl.enableVertexAttribArray(a);
    gl.vertexAttribPointer(a, 2, gl.FLOAT, false, 0, 0);
    gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
    for (const [key, value] of [
      [gl.TEXTURE_MIN_FILTER, gl.NEAREST],
      [gl.TEXTURE_MAG_FILTER, gl.NEAREST],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, key, value);
    uniforms = Object.fromEntries(
      ['grid', 'size', 'cell', 'row0', 'shift', 'pointer', 'flat', 'void'].map((n) => [n, gl.getUniformLocation(program, `u_${n}`)]),
    );
    return true;
  };
  if (!init()) return null;

  canvas.addEventListener('webglcontextlost', (event) => event.preventDefault());
  canvas.addEventListener('webglcontextrestored', init);

  return ({ grid, cell, shift = 0, pointer = [0, 0, 0], flat = [0, 0, 0, 0] }) => {
    if (gl.isContextLost()) return;
    gl.viewport(0, 0, canvas.width, canvas.height);
    const bytes = new Uint8Array(grid.data.buffer, grid.data.byteOffset, grid.data.byteLength);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, grid.cols, grid.rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
    gl.uniform2f(uniforms.grid, grid.cols, grid.rows);
    gl.uniform2f(uniforms.size, canvas.width, canvas.height);
    gl.uniform1f(uniforms.cell, cell);
    gl.uniform1f(uniforms.row0, grid.offsetY);
    gl.uniform1f(uniforms.shift, shift);
    gl.uniform3fv(uniforms.pointer, pointer);
    gl.uniform4fv(uniforms.flat, flat);
    gl.uniform3fv(uniforms.void, VOID);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}

/* Cadangan tanpa WebGL: piksel diperbesar, lalu ditimpa bayangan jahitan. */
export function create2d(canvas) {
  const ctx = canvas.getContext('2d');
  const source = document.createElement('canvas');
  let tile = null;
  let tileCell = 0;

  const stitches = (cell) => {
    if (tile && tileCell === cell) return tile;
    const size = Math.max(4, Math.round(cell));
    const c = document.createElement('canvas');
    c.width = c.height = size;
    const t = c.getContext('2d');
    t.strokeStyle = 'rgba(0,0,0,.34)';
    t.lineWidth = Math.max(1, size * 0.12);
    t.beginPath();
    for (const dy of [-size, 0, size]) {
      t.moveTo(0, dy);
      t.lineTo(size / 2, dy + size * 0.6);
      t.lineTo(size, dy);
    }
    t.moveTo(0, 0);
    t.lineTo(0, size);
    t.stroke();
    tileCell = cell;
    tile = ctx.createPattern(c, 'repeat');
    tile.setTransform(new DOMMatrix().scale(cell / size));
    return tile;
  };

  return ({ grid, cell, shift = 0, flat = [0, 0, 0, 0] }) => {
    source.width = grid.cols;
    source.height = grid.rows;
    const bytes = new Uint8ClampedArray(grid.data.buffer.slice(grid.data.byteOffset, grid.data.byteOffset + grid.data.byteLength));
    source.getContext('2d').putImageData(new ImageData(bytes, grid.cols, grid.rows), 0, 0);
    ctx.setTransform(1, 0, 0, 1, 0, -shift);
    ctx.fillStyle = `rgb(${VOID.map((v) => v * 255).join(' ')})`;
    ctx.fillRect(0, 0, canvas.width, canvas.height + shift);
    ctx.imageSmoothingEnabled = false;
    ctx.drawImage(source, 0, 0, grid.cols * cell, grid.rows * cell);
    ctx.fillStyle = stitches(cell);
    const [x0, y0, x1, y1] = flat.map((v) => v * cell);
    const everywhereElse = new Path2D();
    everywhereElse.rect(0, 0, canvas.width, canvas.height + shift);
    everywhereElse.rect(x0, y0, x1 - x0, y1 - y0);
    ctx.fill(everywhereElse, 'evenodd');
  };
}

/** Mengembalikan fungsi draw({ grid, cell, shift, pointer, flat }) dengan cell dan shift dalam piksel kanvas. */
export function createKnitter(canvas) {
  return createGl(canvas) ?? create2d(canvas);
}
