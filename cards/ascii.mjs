// Shared ASCII renderer for the tree and the card themes. A scene depth-tests glyphs into a grid of
// character cells (plus a coarse glow layer) and draw() turns the whole grid into pixels in one WebGL
// pass, so a fine grid of tens of thousands of cells stays smooth. Without WebGL it falls back to 2D text.
export const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
export const GLYPHS = ' ' + String.fromCharCode(...Array.from({ length: 94 }, (_, i) => 33 + i)) + '·°';
export const glyphs = s => Uint8Array.from(s, ch => Math.max(0, GLYPHS.indexOf(ch)));
const TAU = Math.PI * 2, FONT = 'ui-monospace, Menlo, Consolas, monospace', GF = 4;   // one glow cell covers GF x GF text cells

export function hsl(h, s, l) {                         // hue in degrees, s and l 0..1 -> 0xRRGGBB
  h = (h % 360 + 360) % 360 / 30; l = l < 0 ? 0 : l > 1 ? 1 : l;
  const a = s * Math.min(l, 1 - l);
  const f = n => { const k = (n + h) % 12; return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1))) + 0.5 | 0; };
  return f(0) << 16 | f(8) << 8 | f(4);
}

// every scene point has the same shape (fast loops): position, unit normal, kind, hue, two params, random phase
export const pt = (x, y, z, nx, ny, nz, k, h = 0, u = 0, v = 0) => ({ x, y, z, nx, ny, nz, k, h, u, v, ph: Math.random() * TAU });

// sample fn(u, v) -> [x, y, z] on a grid; normals come from neighbours. Writes from out[at] on, reusing
// points already there, so a surface rebuilt every frame keeps each point's random phase.
export function surface(fn, nu, nv, k, h = 0, out = [], at = out.length) {
  const n = nv + 1, P = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) P.push(fn(i / nu, j / nv));
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const a = P[Math.min(i + 1, nu) * n + j], b = P[Math.max(i - 1, 0) * n + j], c = P[i * n + Math.min(j + 1, nv)], d = P[i * n + Math.max(j - 1, 0)];
    const ux = a[0] - b[0], uy = a[1] - b[1], uz = a[2] - b[2], vx = c[0] - d[0], vy = c[1] - d[1], vz = c[2] - d[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1;
    const p = P[i * n + j], o = out[at];
    if (o) { o.x = p[0]; o.y = p[1]; o.z = p[2]; o.nx = nx / l; o.ny = ny / l; o.nz = nz / l; }
    else out[at] = pt(p[0], p[1], p[2], nx / l, ny / l, nz / l, k, h, i / nu, j / nv);
    at++;
  }
  return out;
}

const VS = 'attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }';
const FS = `#ifdef GL_FRAGMENT_PRECISION_HIGH
precision highp float;
#else
precision mediump float;
#endif
uniform sampler2D cells, atlas, glow;
uniform vec2 grid, cell, glowPx;
uniform float n, h;
void main() {
  vec2 p = vec2(gl_FragCoord.x, h - gl_FragCoord.y), c = floor(p / cell), q = p - c * cell;
  vec4 d = texture2D(cells, (c + 0.5) / grid);                       // r = glyph, gba = colour
  float a = texture2D(atlas, vec2((floor(d.r * 255.0 + 0.5) * cell.x + q.x) / (n * cell.x), q.y / cell.y)).a;
  vec3 g = texture2D(glow, p / glowPx).rgb;                            // coarse and linearly filtered: a soft halo
  gl_FragColor = vec4(d.gba * a + g, min(1.0, a + max(g.r, max(g.g, g.b))));
}`;

export function grid(cv, minPx = 7) {
  const g = { cols: 0, rows: 0, cw: 1, ch: 1, w: 0, h: 0, zb: null, kind: null };
  const atlas = document.createElement('canvas');
  const gl = cv.getContext('webgl', { antialias: false }), c2 = gl ? null : cv.getContext('2d');
  let cells, glowF, glowT, glowU, gc = 0, gr = 0, wantRows = 100, U = {};

  function setup() {
    const prog = gl.createProgram();
    for (const [type, src] of [[gl.VERTEX_SHADER, VS], [gl.FRAGMENT_SHADER, FS]]) {
      const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); gl.attachShader(prog, s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) console.error(gl.getShaderInfoLog(s));
    }
    gl.bindAttribLocation(prog, 0, 'p'); gl.linkProgram(prog); gl.useProgram(prog);
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);   // one triangle over the screen
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    ['cells', 'atlas', 'glow'].forEach((name, unit) => {
      gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, gl.createTexture());
      const f = name === 'glow' ? gl.LINEAR : gl.NEAREST;
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      gl.uniform1i(gl.getUniformLocation(prog, name), unit);
    });
    for (const k of ['grid', 'cell', 'glowPx', 'n', 'h']) U[k] = gl.getUniformLocation(prog, k);
  }
  if (gl) {
    setup();
    cv.addEventListener('webglcontextlost', e => e.preventDefault());
    cv.addEventListener('webglcontextrestored', () => { setup(); g.resize(); });
  }

  // aim for about `rows` rows of text, but never glyphs smaller than minPx device pixels
  g.resize = (rows = wantRows) => {
    wantRows = rows;
    const d = devicePixelRatio || 1, a = atlas.getContext('2d');
    g.w = cv.width = Math.round(innerWidth * d); g.h = cv.height = Math.round(innerHeight * d);
    const ch = g.ch = Math.max(minPx, Math.round(g.h / rows));
    a.font = `${ch}px ${FONT}`;
    g.cw = Math.max(1, Math.round(a.measureText('M').width));
    g.cols = Math.ceil(g.w / g.cw); g.rows = Math.ceil(g.h / ch);
    const n = g.cols * g.rows;
    g.zb = new Float32Array(n); g.kind = new Uint8Array(n); cells = new Uint8Array(n * 4);
    gc = Math.ceil(g.cols / GF); gr = Math.ceil(g.rows / GF);
    glowF = new Float32Array(gc * gr * 3); glowT = new Float32Array(gc * gr * 3); glowU = new Uint8ClampedArray(gc * gr * 4);
    atlas.width = GLYPHS.length * g.cw; atlas.height = ch;               // resizing resets the context state
    Object.assign(a, { font: `${ch}px ${FONT}`, fillStyle: '#fff', textAlign: 'center', textBaseline: 'middle' });
    for (let i = 1; i < GLYPHS.length; i++) a.fillText(GLYPHS[i], (i + 0.5) * g.cw, ch / 2);
    if (gl) {
      gl.viewport(0, 0, g.w, g.h);
      gl.activeTexture(gl.TEXTURE1); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, atlas);
      gl.uniform2f(U.grid, g.cols, g.rows); gl.uniform2f(U.cell, g.cw, ch); gl.uniform2f(U.glowPx, gc * GF * g.cw, gr * GF * ch);
      gl.uniform1f(U.n, GLYPHS.length); gl.uniform1f(U.h, g.h);
    } else Object.assign(c2, { font: `${ch}px ${FONT}`, textAlign: 'center', textBaseline: 'middle' });
    g.clear();
  };

  g.clear = () => { g.zb.fill(Infinity); g.kind.fill(0); cells.fill(0); glowF.fill(0); };
  // index of cell (c, r) if depth z is nearer than what it holds, else -1
  g.at = (c, r, z) => {
    if (c < 0 || r < 0 || c >= g.cols || r >= g.rows) return -1;
    const i = r * g.cols + c;
    return z < g.zb[i] ? i : -1;
  };
  g.set = (i, z, glyph, rgb, kind = 0) => {
    g.zb[i] = z; g.kind[i] = kind;
    const j = i * 4; cells[j] = glyph; cells[j + 1] = rgb >> 16; cells[j + 2] = rgb >> 8; cells[j + 3] = rgb;   // Uint8Array keeps the low byte
  };
  g.put = (c, r, z, glyph, rgb, kind) => { const i = g.at(c, r, z); if (i >= 0) g.set(i, z, glyph, rgb, kind); };
  g.glow = (c, r, rgb, amt) => {                        // add light around cell (c, r)
    if (c < 0 || r < 0 || c >= g.cols || r >= g.rows) return;
    const j = ((r / GF | 0) * gc + (c / GF | 0)) * 3;
    glowF[j] += (rgb >> 16 & 255) * amt; glowF[j + 1] += (rgb >> 8 & 255) * amt; glowF[j + 2] += (rgb & 255) * amt;
  };

  const blur = (src, dst, across) => {                   // [1 2 1] along rows or columns of the glow grid
    const s = across ? 3 : 3 * gc;
    for (let y = 0; y < gr; y++) for (let x = 0; x < gc; x++) {
      const i = (y * gc + x) * 3, lo = (across ? x : y) > 0 ? i - s : i, hi = (across ? x < gc - 1 : y < gr - 1) ? i + s : i;
      for (let k = 0; k < 3; k++) dst[i + k] = (src[lo + k] + 2 * src[i + k] + src[hi + k]) * 0.25;
    }
  };
  g.draw = () => {
    if (!gl) {
      c2.clearRect(0, 0, g.w, g.h);
      for (let i = 0, n = g.cols * g.rows; i < n; i++) {
        const q = cells[i * 4]; if (!q) continue;
        c2.fillStyle = `rgb(${cells[i * 4 + 1]},${cells[i * 4 + 2]},${cells[i * 4 + 3]})`;
        c2.fillText(GLYPHS[q], (i % g.cols + 0.5) * g.cw, ((i / g.cols | 0) + 0.5) * g.ch);
      }
      return;
    }
    if (gl.isContextLost()) return;
    for (let k = 0; k < 2; k++) { blur(glowF, glowT, true); blur(glowT, glowF, false); }
    for (let j = 0, k = 0; j < glowF.length; j += 3, k += 4) { glowU[k] = glowF[j]; glowU[k + 1] = glowF[j + 1]; glowU[k + 2] = glowF[j + 2]; }
    gl.activeTexture(gl.TEXTURE0); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, g.cols, g.rows, 0, gl.RGBA, gl.UNSIGNED_BYTE, cells);
    gl.activeTexture(gl.TEXTURE2); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gc, gr, 0, gl.RGBA, gl.UNSIGNED_BYTE, glowU);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
  return g;
}

// twinkling stars in the empty cells, and now and then a shooting star
export function stars(g, density = 0.004) {
  const [DOT, MID, PLUS, STAR, TAIL, TAIL2] = glyphs('.·+*\\/');
  let list = [], size = 0, meteor = null, last = 0;
  return t => {
    const n = g.cols * g.rows, dt = Math.min(0.1, t - last); last = t;
    if (n !== size) {
      size = n;
      list = Array.from({ length: Math.round(n * density) }, () => ({ c: Math.random() * g.cols | 0, r: Math.random() * g.rows | 0,
        ph: Math.random() * TAU, w: 0.5 + Math.random() * 1.8, ch: [DOT, DOT, MID, PLUS][Math.random() * 4 | 0], hue: Math.random() < 0.2 ? 40 : 220 }));
    }
    for (const s of list) {
      const b = 0.5 + 0.5 * Math.sin(t * s.w + s.ph);
      if (b > 0.15) g.put(s.c, s.r, 1e8, s.ch === PLUS && b > 0.9 ? STAR : s.ch, hsl(s.hue, 0.45, 0.18 + 0.6 * b));
    }
    if (still) return;
    if (!meteor && Math.random() < dt * 0.07)
      meteor = { c: g.cols * (0.15 + 0.7 * Math.random()), r: g.rows * (0.04 + 0.3 * Math.random()), d: Math.random() < 0.5 ? -1 : 1, t0: t };
    if (meteor) {
      const e = (t - meteor.t0) / 1.3, fade = Math.sin(Math.PI * Math.min(1, e));
      if (e > 1) meteor = null;
      else for (let k = 0; k < 22; k++) {
        const s = e * 55 - k * 0.7, b = fade * (1 - k / 22), c = Math.round(meteor.c + meteor.d * 2 * s), r = Math.round(meteor.r + s);
        const col = hsl(205, 0.5, 0.3 + 0.6 * b);
        g.put(c, r, 1e8 - 1, k ? (meteor.d > 0 ? TAIL : TAIL2) : STAR, col);
        if (!k) g.glow(c, r, col, 0.6 * fade);
      }
    }
  };
}
