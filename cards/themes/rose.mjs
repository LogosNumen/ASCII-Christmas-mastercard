// Rose theme: a single 3D ASCII rose blooms and turns on the right; the message types out on the left.
// Card text: top block, a line of ---, middle block, a line of ---, bottom block.
const TAU = Math.PI * 2;
const RAMP = '.,:;i1tfLCG08@';
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const STEM = 2.6, HEAD = 1.55, YC = 2.2, D = 10, PITCH = 0.55;
const PETAL = 0, STALK = 1, LEAF = 2, FALLEN = 3;
const clamp01 = x => Math.max(0, Math.min(1, x));
const smooth = x => x * x * (3 - 2 * x);

// sample fn(u, v) on a grid and give each point a normal from its neighbours
function grid(fn, nu, nv, k, out = []) {
  const n = nv + 1, P = [];
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) P.push(fn(i / nu, j / nv));
  for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) {
    const a = P[Math.min(i + 1, nu) * n + j], b = P[Math.max(i - 1, 0) * n + j];
    const c = P[i * n + Math.min(j + 1, nv)], d = P[i * n + Math.max(j - 1, 0)];
    const ux = a[0] - b[0], uy = a[1] - b[1], uz = a[2] - b[2], vx = c[0] - d[0], vy = c[1] - d[1], vz = c[2] - d[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.hypot(nx, ny, nz) || 1;
    const p = P[i * n + j];
    out.push({ x: p[0], y: p[1], z: p[2], nx: nx / l, ny: ny / l, nz: nz / l, k, u: i / nu, v: j / nv });
  }
  return out;
}

// the classic parametric rose; `bloom` 0..1 opens the petals, outer ones first
const head = bloom => (a, x) => {
  const t = a * 17 * Math.PI - 2 * Math.PI;
  const open = 0.72 * Math.PI / 2 * Math.exp(-t / (8 * Math.PI));   // 0.72: a cupped bloom, not a flat one
  const shut = 0.15 + 0.25 * (1 - a);
  const p = shut + (open - shut) * smooth(clamp01(bloom * 1.5 - a * 0.5));
  const m = 1 - (((3.6 * t) % TAU) + TAU) % TAU / Math.PI;
  const u = 1 - m ** 4 / 2;                                  // petal edge outline
  const y = 2 * (x * x - x) ** 2 * Math.sin(p);
  const r = u * (x * Math.sin(p) + y * Math.cos(p)), S = HEAD * (0.7 + 0.3 * bloom);
  const Sw = S * 0.82, Sh = S * 1.2;                          // taller and narrower than the raw formula
  return [r * Math.cos(t) * Sw, STEM - 0.05 + u * (x * Math.cos(p) - y * Math.sin(p)) * Sh, r * Math.sin(t) * Sw];
};

const stemAt = y => [0.12 * Math.sin(y * 0.8), 0.05 * Math.sin(y * 1.3)];
function staticParts() {
  const out = [];
  grid((u, v) => { const y = u * STEM, [cx, cz] = stemAt(y), a = v * TAU; return [cx + 0.055 * Math.cos(a), y, cz + 0.055 * Math.sin(a)]; }, 140, 10, STALK, out);
  for (let i = 0; i < 5; i++)                                 // sepals curling down under the head
    grid((s, v) => { const a = i / 5 * TAU + (v - 0.5) * 0.7 * (1 - s), r = 0.05 + s * 0.55;
      return [Math.cos(a) * r, STEM - 0.02 - s * s * 0.45, Math.sin(a) * r]; }, 24, 6, LEAF, out);
  const leaf = (y0, dir, len) => (s, v) => {
    const w = (v * 2 - 1) * 0.36 * len * Math.sin(Math.PI * s) ** 0.8, along = s * len;
    const [bx, bz] = stemAt(y0), dx = Math.cos(dir), dz = Math.sin(dir);
    const lift = along * 0.55 - along * along * 0.45 - Math.abs(w) * 0.3;   // arcs up, droops, edges curl
    return [bx + dx * along - dz * w, y0 + lift, bz + dz * along + dx * w];
  };
  grid(leaf(0.95, 0.35, 1.05), 60, 16, LEAF, out);
  grid(leaf(1.65, Math.PI + 0.5, 0.9), 55, 16, LEAF, out);
  grid(leaf(0.55, Math.PI * 1.6, 0.6), 36, 12, LEAF, out);
  for (const [px, pz, rot] of [[0.55, 0.25, 0.4], [-0.45, 0.45, 2.1], [0.15, -0.55, 4.0], [0.85, -0.2, 1.2]])
    grid((s, v) => { const a = s * TAU, lx = Math.cos(a) * 0.2 * v, lz = Math.sin(a) * 0.12 * v;
      return [px + lx * Math.cos(rot) - lz * Math.sin(rot), 0.02 + 0.07 * v * v, pz + lx * Math.sin(rot) + lz * Math.cos(rot)]; }, 30, 6, FALLEN, out);
  return out;
}

export default function rose(text) {
  const parts = text.trim().split(/\n-{3,}\n/).map(s => s.trim());
  const [top = '', mid = '', bot = ''] = parts;

  // ---- message on the left ----
  document.body.classList.add('rose');
  const box = document.createElement('main');
  box.className = 'rose-msg';
  const el = (tag, cls, txt = '') => Object.assign(document.createElement(tag), { className: cls, textContent: txt });
  const h = el('h1', 'top'), m = el('p', 'mid'), b = el('p', 'bot');
  const sr = el('p', 'sr', [top, mid, bot].join('\n\n'));
  for (const x of [h, m, b]) x.setAttribute('aria-hidden', 'true');   // screen readers get `sr` in one go
  const g1 = el('div', 'grp'), g2 = el('div', 'grp'), g3 = el('div', 'grp');
  g1.append(h, el('p', 'orn', '·:·:·:·~*~·:·:·:·'));
  g2.append(m);
  g3.append(el('p', 'orn', "@}-,-'---"), b);
  const back = document.querySelector('body > a');
  if (back) g3.append(back);
  box.append(sr, g1, g2, g3);
  document.body.append(box);

  const sleep = ms => new Promise(r => setTimeout(r, ms));
  async function type(node, s, ms) {
    node.classList.add('typing');
    for (let i = 1; i <= s.length; i++) { node.textContent = s.slice(0, i); await sleep(ms); }
    node.classList.remove('typing');
  }
  if (still) { h.textContent = top; m.textContent = mid; b.textContent = bot; }
  else (async () => { await sleep(1400); await type(h, top, 70); await sleep(400); await type(m, mid, 24); await sleep(400); await type(b, bot, 55); })();

  // ---- the rose ----
  const cv = document.createElement('canvas'), ctx = cv.getContext('2d');
  cv.setAttribute('aria-hidden', 'true');
  document.body.prepend(cv);                                  // under card.js's snow canvas
  const fixed = staticParts();
  const L = [-0.45, 0.75, -0.5], Ll = Math.hypot(...L);
  let W, H, FS, CW, COLS, ROWS, N, zb, CH, CL, sky;
  function size() {
    const d = devicePixelRatio || 1;
    W = innerWidth; H = innerHeight;
    cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0);
    FS = Math.max(6, Math.round(H / 115));
    ctx.font = `${FS}px ui-monospace, Menlo, Consolas, monospace`; ctx.textBaseline = 'top';
    CW = ctx.measureText('M').width;
    COLS = Math.ceil(W / CW); ROWS = Math.ceil(H / FS); N = COLS * ROWS;
    zb = new Float32Array(N); CH = new Array(N); CL = new Array(N);
    sky = Array.from({ length: Math.round(N * 0.004) }, () => ({ i: Math.floor(Math.random() * N), ph: Math.random() * TAU }));
  }
  addEventListener('resize', size); size();

  // self-check: an open rose is finite and sits above the stem
  const probe = grid(head(1), 40, 6, PETAL);
  console.assert(probe.every(p => Number.isFinite(p.x + p.y + p.z + p.nx)) && Math.max(...probe.map(p => p.y)) > STEM, 'rose geometry broken');

  const start = performance.now();
  function frame(now) {
    const t = (now - start) / 1000;
    const bloom = still ? 1 : smooth(clamp01((t - 0.3) / 8));
    const ang = t * (still ? 0.05 : 0.3), ca = Math.cos(ang), sa = Math.sin(ang), cp = Math.cos(PITCH), sp = Math.sin(PITCH);
    const wide = W > 760, cx = wide ? W * 0.66 : W * 0.5, cy = H * 0.5;
    const F = Math.min(0.84 * H * D / 4.6, 0.85 * (wide ? W * 0.6 : W) * D / 3.4);
    zb.fill(1e9); CH.fill('');
    for (const s of sky) {
      const v = 0.5 + 0.5 * Math.sin(t * 1.3 + s.ph);
      if (v > 0.2) { zb[s.i] = 1e8; CH[s.i] = v > 0.85 ? '+' : '.'; CL[s.i] = `rgba(225,230,255,${v * 0.7})`; }
    }
    const pts = grid(head(bloom), 760, 32, PETAL).concat(fixed);
    for (const p of pts) {
      const y = p.y - YC, xr = p.x * ca - p.z * sa, zr = p.x * sa + p.z * ca;
      const z = -y * sp + zr * cp, d = D + z;
      const c = Math.round((cx + xr * F / d) / CW), r = Math.round((cy - (y * cp + zr * sp) * F / d) / FS);
      if (c < 0 || r < 0 || c >= COLS || r >= ROWS) continue;
      const i = r * COLS + c;
      if (z >= zb[i]) continue;
      let nx = p.nx * ca - p.nz * sa, nz0 = p.nx * sa + p.nz * ca, ny = p.ny * cp + nz0 * sp, nz = -p.ny * sp + nz0 * cp;
      if (nz > 0) { nx = -nx; ny = -ny; nz = -nz; }            // thin surfaces: light the side facing us
      let s = 0.22 + 0.78 * Math.max(0, (L[0] * nx + L[1] * ny + L[2] * nz) / Ll);
      let col;
      if (p.k === PETAL) {
        s = Math.min(1, s * (0.7 + 0.3 * p.v) * (0.75 + 0.25 * (1 - p.u)) + (p.v > 0.9 ? 0.25 : 0));   // bright petal rims
        col = `hsl(${350 + p.v * 8},95%,${14 + s * 46}%)`;
      }
      else if (p.k === STALK) col = `hsl(112,55%,${10 + s * 32}%)`;
      else if (p.k === LEAF) col = Math.abs(p.v - 0.5) < 0.07 ? `hsl(90,55%,${22 + s * 35}%)` : `hsl(118,55%,${7 + s * 40}%)`;
      else col = `hsl(350,75%,${7 + s * 42}%)`;
      zb[i] = z; CH[i] = RAMP[Math.min(RAMP.length - 1, Math.floor(s * RAMP.length))]; CL[i] = col;
    }
    ctx.clearRect(0, 0, W, H);
    for (let i = 0; i < N; i++) if (CH[i]) { ctx.fillStyle = CL[i]; ctx.fillText(CH[i], (i % COLS) * CW, Math.floor(i / COLS) * FS); }
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
