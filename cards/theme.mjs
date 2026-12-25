// Shared parts of the themed cards (cards/themes/<name>.mjs): the message typed out down the left, a full-screen
// ASCII stage for the art (right of the words on wide screens, behind them on phones), a camera for 3D art, and
// motifs that more than one theme draws.
import { grid, glyphs, hsl, still } from './ascii.mjs';

export const TAU = Math.PI * 2;
export const clamp01 = x => x < 0 ? 0 : x > 1 ? 1 : x;
export const sstep = (a, b, x) => { const k = clamp01((x - a) / (b - a)); return k * k * (3 - 2 * k); };
export const hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };   // 0..1, fixed for each n
export const ramp = s => { const R = glyphs(s), n = R.length; return x => R[x <= 0 ? 0 : x >= 1 ? n - 1 : x * n | 0]; };
const LINE = glyphs('-/|\\');
export const orient = a => LINE[Math.round((a % Math.PI + Math.PI) / (Math.PI / 4)) % 4];   // the glyph for a line at angle a

// Card text: title, a line of ---, message, a line of ---, sign-off. `hue` colours the title, `tint` the backdrop.
export function message(text, hue, tint, [orn1, orn2]) {
  const [top = '', mid = '', bot = ''] = text.trim().split(/\n-{3,}\n/).map(s => s.trim());
  const root = document.documentElement;
  root.classList.add('themed');
  root.style.setProperty('--h', hue); root.style.setProperty('--t', tint);
  document.body.classList.add('themed');
  const el = (tag, cls, txt = '') => Object.assign(document.createElement(tag), { className: cls, textContent: txt });
  const box = el('main', 'msg'), h = el('h1', 'top'), m = el('p', mid.length > 450 ? 'mid long' : 'mid'), b = el('p', 'bot');
  for (const x of [h, m, b]) x.setAttribute('aria-hidden', 'true');   // screen readers get the `sr` copy in one go
  const g1 = el('div', 'grp'), g2 = el('div', 'grp'), g3 = el('div', 'grp');
  g1.append(h, el('p', 'orn', orn1)); g2.append(m); g3.append(el('p', 'orn', orn2), b);
  const back = document.querySelector('body > a');
  if (back) g3.append(back);
  box.append(el('p', 'sr', [top, mid, bot].join('\n\n')), g1, g2, g3);
  document.body.append(box);
  if (still) { h.textContent = top; m.textContent = mid; b.textContent = bot; return; }
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  const type = async (node, s, ms) => {
    node.classList.add('typing');
    for (let i = 1; i <= s.length; i++) { node.textContent = s.slice(0, i); await sleep(ms); }
    node.classList.remove('typing');
  };
  (async () => { await sleep(1400); await type(h, top, 70); await sleep(400); await type(m, mid, 24); await sleep(400); await type(b, bot, 55); })();
}

// A full-screen canvas under card.js's snow, cleared each frame and painted by draw(g, t, dt). Art is laid out in
// units: origin at (g.ox, g.oy) px, y up, g.s px per unit, so about ±1.2 units fit top to bottom.
// With reduced motion it paints one frame at time `rest`, and again on resize.
export function stage(rows, draw, rest = 12) {
  const cv = document.createElement('canvas');
  cv.setAttribute('aria-hidden', 'true');
  document.body.prepend(cv);
  const g = grid(cv);
  g.u = c => ((c + 0.5) * g.cw - g.ox) / g.s;            // column -> unit x
  g.v = r => (g.oy - (r + 0.5) * g.ch) / g.s;            // row -> unit y
  g.c = x => Math.floor((g.ox + x * g.s) / g.cw);        // unit x -> column
  g.r = y => Math.floor((g.oy - y * g.s) / g.ch);        // unit y -> row
  g.scan = (x0, y0, x1, y1, fn) => {                     // fn(c, r, x, y) for every cell in the unit box
    const c0 = Math.max(0, g.c(x0)), c1 = Math.min(g.cols - 1, g.c(x1)), r0 = Math.max(0, g.r(y1)), r1 = Math.min(g.rows - 1, g.r(y0));
    for (let r = r0; r <= r1; r++) { const y = g.v(r); for (let c = c0; c <= c1; c++) fn(c, r, g.u(c), y); }
  };
  const t0 = performance.now();
  let last = 0;
  const frame = now => {
    const t = still ? rest : (now - t0) / 1000, dt = Math.min(0.05, Math.max(0, t - last)), wide = innerWidth > 760;
    last = t;
    g.ox = g.w * (wide ? 0.66 : 0.5); g.oy = g.h * 0.5; g.s = Math.min(g.h * 0.42, g.w * (wide ? 0.27 : 0.45));
    g.clear(); draw(g, t, dt); g.draw();
    if (!still) requestAnimationFrame(frame);
  };
  addEventListener('resize', () => { g.resize(rows); if (still) requestAnimationFrame(frame); });
  g.resize(rows);
  requestAnimationFrame(frame);
  return g;
}

// A camera for 3D art. set(yaw, roll, px, py): the model turns by yaw about the y axis, then by roll about the z axis
// round (px, py); the view looks down by `pitch` from D units away. proj(x, y, z) sets cell X, Y and depth Z.
export function camera(g, D = 8, pitch = 0.15) {
  const cp = Math.cos(pitch), sp = Math.sin(pitch);
  const Ll = Math.hypot(-0.45, 0.75, -0.5), LX = -0.45 / Ll, LY = 0.75 / Ll, LZ = -0.5 / Ll;   // light from the upper left, in front
  const Hl = Math.hypot(LX, LY, LZ - 1), HX = LX / Hl, HY = LY / Hl, HZ = (LZ - 1) / Hl;       // half way between the light and the eye
  let ca = 1, sa = 0, cr = 1, sr = 0, px = 0, py = 0, F = 1;
  const c = { X: 0, Y: 0, Z: 0, vx: 0, vy: 0, nx: 0, ny: 0, nz: 0, mx: 0, my: 0, mz: 0, dif: 0, spec: 0, back: false };
  c.set = (yaw = 0, roll = 0, x = 0, y = 0) => { ca = Math.cos(yaw); sa = Math.sin(yaw); cr = Math.cos(roll); sr = Math.sin(roll); px = x; py = y; F = g.s * D; };
  c.proj = (x, y, z) => {
    const x1 = x * ca - z * sa, z1 = x * sa + z * ca, dx = x1 - px, dy = y - py;
    const x2 = px + dx * cr - dy * sr, y2 = py + dx * sr + dy * cr;
    c.vx = x2; c.vy = y2 * cp + z1 * sp; c.Z = -y2 * sp + z1 * cp;
    const k = F / (D + c.Z);
    c.X = Math.floor((g.ox + c.vx * k) / g.cw); c.Y = Math.floor((g.oy - c.vy * k) / g.ch);
  };
  const light = () => {
    c.back = c.nz > 0;
    if (c.back) { c.nx = -c.nx; c.ny = -c.ny; c.nz = -c.nz; }       // thin surfaces: light the side facing us
    c.dif = Math.max(0, LX * c.nx + LY * c.ny + LZ * c.nz); c.spec = Math.max(0, HX * c.nx + HY * c.ny + HZ * c.nz);
  };
  // points from surface(): shade(p, i) runs for each point that is nearest in its cell, with the normal and light set
  c.draw = (pts, shade) => {
    for (const p of pts) {
      c.proj(p.x, p.y, p.z);
      const i = g.at(c.X, c.Y, c.Z);
      if (i < 0) continue;
      const x1 = p.nx * ca - p.nz * sa, z1 = p.nx * sa + p.nz * ca, x2 = x1 * cr - p.ny * sr, y2 = x1 * sr + p.ny * cr;
      c.nx = x2; c.ny = y2 * cp + z1 * sp; c.nz = -y2 * sp + z1 * cp;
      light(); shade(p, i);
    }
  };
  // a sphere, ray-cast cell by cell so it has no holes and a clean edge; shade(i) also gets c.mx, c.my, c.mz,
  // the normal in the model's own frame (for patterns that turn with it)
  c.ball = (x, y, z, R, shade) => {
    c.proj(x, y, z);
    const qx = c.vx, qy = c.vy, qz = c.Z + D, qq = qx * qx + qy * qy + qz * qz - R * R;
    if (qz <= R) return;
    const X0 = g.ox + qx * F / qz, Y0 = g.oy - qy * F / qz, rp = R * F / (qz - R) + g.ch;
    const c0 = Math.max(0, Math.floor((X0 - rp) / g.cw)), c1 = Math.min(g.cols - 1, Math.floor((X0 + rp) / g.cw));
    const r0 = Math.max(0, Math.floor((Y0 - rp) / g.ch)), r1 = Math.min(g.rows - 1, Math.floor((Y0 + rp) / g.ch));
    for (let r = r0; r <= r1; r++) {
      const dy = (g.oy - (r + 0.5) * g.ch) / F;
      for (let col = c0; col <= c1; col++) {
        const dx = ((col + 0.5) * g.cw - g.ox) / F, a = dx * dx + dy * dy + 1, b = dx * qx + dy * qy + qz, disc = b * b - a * qq;
        if (disc < 0) continue;
        const s = (b - Math.sqrt(disc)) / a, i = g.at(col, r, s - D);
        if (i < 0) continue;
        c.X = col; c.Y = r; c.Z = s - D;
        c.nx = (dx * s - qx) / R; c.ny = (dy * s - qy) / R; c.nz = (s - qz) / R;
        const y2 = c.ny * cp - c.nz * sp, z1 = c.ny * sp + c.nz * cp, x1 = c.nx * cr + y2 * sr;   // undo pitch, roll, yaw
        c.my = -c.nx * sr + y2 * cr; c.mx = x1 * ca + z1 * sa; c.mz = -x1 * sa + z1 * ca;
        light(); shade(i);
      }
    }
  };
  return c;
}

// soft light round (x, y): glow on every glow cell within rad units, strongest in the middle
export function halo(g, x, y, rad, rgb, amt) {
  const c0 = g.c(x), r0 = g.r(y), rc = rad * g.s / g.cw, rr = rad * g.s / g.ch;
  for (let r = -Math.floor(rr / 4) * 4; r <= rr; r += 4) for (let c = -Math.floor(rc / 4) * 4; c <= rc; c += 4) {
    const d = (c / rc) ** 2 + (r / rr) ** 2;
    if (d < 1) g.glow(c0 + c, r0 + r, rgb, amt * (1 - d) ** 2);
  }
}

const RIB = ramp('.:;=+*#%@');
// a ribbon bow centred on (x, y), s units across, tilted by a: two loops, a knot, and two tails that flutter
export function bow(g, x, y, s, a, hue, z, t) {
  const ca = Math.cos(a), sa = Math.sin(a), k = 2 / s;
  g.scan(x - s * 0.6, y - s * 0.6, x + s * 0.6, y + s * 0.3, (c, r, ux, uy) => {
    const dx = (ux - x) * k, dy = (uy - y) * k, lx = dx * ca + dy * sa, ly = dy * ca - dx * sa;   // bow frame: ±1 across
    let b = -1, trim = false;
    const kx = (lx / 0.17) ** 2 + ((ly - 0.04) / 0.2) ** 2;
    if (kx < 1) { b = 0.75 - 0.35 * lx / 0.17 - 0.2 * kx; trim = false; }
    else for (const side of [-1, 1]) {
      const qx = lx - side * 0.52, qy = ly - 0.13 - side * qx * 0.35, e = (qx / 0.5) ** 2 + (qy / 0.34) ** 2;
      if (e < 1) {
        const hole = ((qx - side * 0.1) / 0.2) ** 2 + ((qy + 0.01) / 0.08) ** 2 < 1;
        b = hole ? 0.22 : 0.45 + 0.4 * qy / 0.34 - 0.2 * e; trim = !hole && e > 0.82;
      }
    }
    if (b < 0) for (const side of [-1, 1]) {                   // tails, cut in a V at the ends
      const ex = side * 0.42 + 0.06 * Math.sin(t * 2.3 + side), ey = -0.95, L = Math.hypot(ex - side * 0.08, ey + 0.05);
      const ax = (ex - side * 0.08) / L, ay = (ey + 0.05) / L, px = lx - side * 0.08, py = ly + 0.05;
      const along = px * ax + py * ay, across = px * ay - py * ax;
      if (along > 0 && Math.abs(across) < 0.17 && along < L - 0.22 + Math.abs(across) * 1.3) {
        b = 0.4 + 0.25 * across / 0.17 * side; trim = Math.abs(across) > 0.14;
      }
    }
    if (b >= 0) g.put(c, r, z, RIB(b), trim ? hsl(44, 0.9, 0.3 + 0.4 * b) : hsl(hue, 0.85, 0.08 + 0.5 * b));
  });
}

const [O, AT] = glyphs('o@');
// a holly sprig at (x, y): three spiky leaves fanning round angle a, s units long, and three red berries
export function holly(g, x, y, s, a, z) {
  g.scan(x - s, y - s, x + s, y + s, (c, r, ux, uy) => {
    const dx = (ux - x) / s, dy = (uy - y) / s;
    for (const [bx, by] of [[-0.09, 0.02], [0.08, 0.05], [0, -0.08]]) {
      const ex = dx - bx, ey = dy - by, e = (ex * ex + ey * ey) / 0.0121;
      if (e < 1) { const lit = clamp01(0.6 - 2.5 * (ex - ey)); g.put(c, r, z, lit > 0.8 && e < 0.3 ? AT : O, hsl(356, 0.85, 0.22 + 0.4 * lit)); return; }
    }
    for (let j = 0; j < 3; j++) {
      const an = a + (j - 1) * 0.85, along = dx * Math.cos(an) + dy * Math.sin(an), across = dy * Math.cos(an) - dx * Math.sin(an);
      if (along < 0.05 || along > 1) continue;
      const w = 0.27 * Math.sin(Math.PI * along) ** 0.6 * (1 - 0.32 * Math.abs(Math.sin(along * Math.PI * 4)));
      if (Math.abs(across) > w) continue;
      const rib = Math.abs(across) < 0.025, s = rib ? 0.7 : (across > 0 ? 0.6 : 0.35) * (1 - 0.4 * Math.abs(across) / w) + 0.15 * hash(c + r * 7.7);
      g.put(c, r, z + 0.01, rib ? orient(an) : RIB(s), hsl(rib ? 80 : 135, 0.55, 0.08 + 0.32 * s));
      return;
    }
  });
}
