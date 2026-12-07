// Rose theme: a single 3D ASCII rose blooms and turns on the right; the message types out on the left.
// Card text: top block, a line of ---, middle block, a line of ---, bottom block.
// The hub (index.html) reuses head and leaf for the small roses falling round its tree, and ramp for its petals.
import { grid, glyphs, hsl, surface, stars, still } from '../ascii.mjs';

const TAU = Math.PI * 2;
const STEM = 2.6, HEAD = 1.55, YC = 2.2, D = 10, PITCH = 0.55, ROWS = 165;
const PETAL = 1, STALK = 2, LEAF = 3, FALLEN = 4, THORN = 5;
export const RAMP = glyphs('.,:;i1tfLCG08@'), NR = RAMP.length, ramp = s => RAMP[s <= 0 ? 0 : s >= 1 ? NR - 1 : s * NR | 0];
const [MID, PLUS, STAR, DEG] = glyphs('·+*°');
const clamp01 = x => x < 0 ? 0 : x > 1 ? 1 : x, smooth = x => x * x * (3 - 2 * x), rnd = Math.random;

// the classic parametric rose; `bloom` 0..1 opens the petals, outer ones first, and their rims roll outward
export const head = bloom => (a, x) => {
  const t = a * 17 * Math.PI - 2 * Math.PI;
  const open = 0.72 * Math.PI / 2 * Math.exp(-t / (8 * Math.PI));   // 0.72: a cupped bloom, not a flat one
  const shut = 0.15 + 0.25 * (1 - a), k = smooth(clamp01(bloom * 1.5 - a * 0.5));
  const p = shut + (open - shut) * k + 1.8 * k * Math.max(0, x - 0.6) ** 2 * (1 - a);
  const m = 1 - (((3.6 * t) % TAU) + TAU) % TAU / Math.PI;
  const u = 1 - m ** 4 / 2;                                  // petal edge outline
  const y = 2 * (x * x - x) ** 2 * Math.sin(p);
  const r = u * (x * Math.sin(p) + y * Math.cos(p)), S = HEAD * (0.7 + 0.3 * bloom);
  return [r * Math.cos(t) * S * 0.82, STEM - 0.05 + u * (x * Math.cos(p) - y * Math.sin(p)) * S * 1.2, r * Math.sin(t) * S * 0.82];
};

const stemAt = y => [0.12 * Math.sin(y * 0.8), 0.05 * Math.sin(y * 1.3)];
const petalShape = (s, v) => { const a = s * TAU; return [Math.cos(a) * 0.2 * v, 0.07 * v * v, Math.sin(a) * 0.12 * v]; };   // a small cupped oval
function staticParts() {
  const out = [];
  surface((u, v) => { const y = u * STEM, [cx, cz] = stemAt(y), a = v * TAU; return [cx + 0.055 * Math.cos(a), y, cz + 0.055 * Math.sin(a)]; }, 220, 12, STALK, 0, out);
  for (const [y0, dir] of [[0.45, 0.3], [0.85, 2.6], [1.3, 4.6], [1.75, 1.2], [2.15, 3.4]]) {   // thorns, hooked slightly upward
    const [bx, bz] = stemAt(y0), dx = Math.cos(dir), dz = Math.sin(dir);
    surface((s, v) => { const a = v * TAU, r = 0.04 * (1 - s), al = 0.04 + s * 0.15;
      return [bx + dx * al - dz * r * Math.cos(a), y0 + s * s * 0.08 + r * Math.sin(a), bz + dz * al + dx * r * Math.cos(a)]; }, 10, 8, THORN, 0, out);
  }
  for (let i = 0; i < 5; i++)                                 // sepals curling down under the head
    surface((s, v) => { const a = i / 5 * TAU + (v - 0.5) * 0.7 * (1 - s), r = 0.05 + s * 0.55;
      return [Math.cos(a) * r, STEM - 0.02 - s * s * 0.45, Math.sin(a) * r]; }, 30, 8, LEAF, 1, out);
  for (const [px, pz, rot] of [[0.55, 0.25, 0.4], [-0.45, 0.45, 2.1], [0.15, -0.55, 4.0], [0.85, -0.2, 1.2]])
    surface((s, v) => { const [lx, ly, lz] = petalShape(s, v);
      return [px + lx * Math.cos(rot) - lz * Math.sin(rot), 0.02 + ly, pz + lx * Math.sin(rot) + lz * Math.cos(rot)]; }, 34, 7, FALLEN, 0, out);
  return out;
}

// leaves: serrated, arcing out and drooping; `flut` lifts them a little in the breeze
const LEAVES = [[0.95, 0.35, 1.05], [1.65, Math.PI + 0.5, 0.9], [0.55, Math.PI * 1.6, 0.6]];
export const leaf = (y0, dir, len, flut) => (s, v) => {
  const w = (v * 2 - 1) * 0.36 * len * Math.sin(Math.PI * s) ** 0.8 * (1 - 0.25 * (s * 11 % 1)), along = s * len;   // serrated edge
  const [bx, bz] = stemAt(y0), dx = Math.cos(dir), dz = Math.sin(dir);
  const lift = along * (0.55 + flut) - along * along * 0.45 - Math.abs(w) * 0.3;     // arcs up, droops, edges curl
  return [bx + dx * along - dz * w, y0 + lift, bz + dz * along + dx * w];
};

export default function rose(text) {
  const parts = text.trim().split(/\n-{3,}\n/).map(s => s.trim());
  const [top = '', mid = '', bot = ''] = parts;

  // ---- message on the left ----
  document.body.classList.add('rose');
  document.documentElement.classList.add('rose');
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
  const cv = document.createElement('canvas');
  cv.setAttribute('aria-hidden', 'true');
  document.body.prepend(cv);                                  // under card.js's snow canvas
  const g = grid(cv), sky = stars(g, 0.003);
  addEventListener('resize', () => g.resize(ROWS)); g.resize(ROWS);
  const fixed = staticParts(), leafPts = [], headPts = [], falling = [], landed = [];
  const L = [-0.45, 0.75, -0.5], Ll = Math.hypot(...L);
  const motes = Array.from({ length: 55 }, () => ({ x: (rnd() - 0.5) * 5, y: rnd() * 5, z: (rnd() - 0.5) * 5, v: 0.08 + rnd() * 0.15, ph: rnd() * TAU }));
  const dew = Array.from({ length: 9 }, (_, k) => ({ a: 0.02 + 0.28 * ((k * 0.618) % 1), x: 0.55 + 0.35 * ((k * 0.382) % 1), ph: rnd() * TAU }));

  // self-check: an open rose is finite and sits above the stem
  const probe = surface(head(1), 40, 6, PETAL);
  console.assert(probe.every(p => Number.isFinite(p.x + p.y + p.z + p.nx)) && Math.max(...probe.map(p => p.y)) > STEM, 'rose geometry broken');

  let ca = 1, sa = 0, F = 1, cx = 0, cy = 0, sway = 0, PX = 0, PY = 0, PZ = 0;
  const cp = Math.cos(PITCH), sp = Math.sin(PITCH);
  function proj(x, y, z) {
    if (y > 0.1) x += sway * (y / 4.2) ** 2;                    // the breeze bends the stem, the head moves most
    y -= YC;
    const xr = x * ca - z * sa, zr = x * sa + z * ca;
    PZ = -y * sp + zr * cp;
    const d = D + PZ;
    PX = Math.floor((cx + xr * F / d) / g.cw); PY = Math.floor((cy - (y * cp + zr * sp) * F / d) / g.ch);
  }
  function draw(arr) {
    for (const p of arr) {
      proj(p.x, p.y, p.z);
      const i = g.at(PX, PY, PZ);
      if (i < 0) continue;
      let nx = p.nx * ca - p.nz * sa, nz = p.nx * sa + p.nz * ca, ny = p.ny * cp + nz * sp;
      nz = -p.ny * sp + nz * cp;
      const back = nz > 0;
      if (back) { nx = -nx; ny = -ny; nz = -nz; }             // thin surfaces: light the side facing us
      const dif = Math.max(0, (L[0] * nx + L[1] * ny + L[2] * nz) / Ll);
      let s = 0.22 + 0.78 * dif, col;
      if (p.k === PETAL) {
        s *= (0.55 + 0.45 * p.v) * (0.6 + 0.4 * (1 - p.u) ** 0.7);              // deep at the base and in the heart
        s = Math.min(1, (s + 0.32 * (1 + nz) ** 2 + (p.v > 0.92 ? 0.2 : 0)) * (0.92 + 0.03 * p.ph));   // velvet sheen at grazing angles, bright rims
        col = hsl(344 + 12 * p.v - 6 * p.u, 0.92, 0.07 + 0.5 * s);
        if (s > 0.85) g.glow(PX, PY, col, 0.015);
      } else if (p.k === STALK) col = hsl(112, 0.5, 0.08 + 0.32 * s);
      else if (p.k === THORN) col = hsl(100 - 85 * p.u, 0.5, 0.1 + 0.3 * s);
      else if (p.k === LEAF) {
        const vein = !p.h && (Math.abs(p.v - 0.5) < 0.04 || ((p.u * 7 - Math.abs(p.v - 0.5) * 2.4) % 1 + 1) % 1 < 0.12);   // midrib and side veins
        s *= 0.65 + 0.35 * (1 - Math.abs(p.v - 0.5) * 2);                          // darker toward the edges
        if (vein) s = Math.min(1, s + 0.22);
        col = back ? hsl(vein ? 75 : 95, 0.45, 0.13 + 0.36 * s) : hsl(vein ? 85 : 122, 0.55, 0.05 + 0.4 * s);
      } else col = hsl(350, 0.78, 0.07 + 0.42 * s);
      g.set(i, PZ, ramp(s), col);
    }
  }

  const start = performance.now();
  let last = 0, nextFall = 10;
  function frame(now) {
    const t = (now - start) / 1000, dt = Math.min(0.05, t - last);
    last = t;
    const bloom = still ? 1 : smooth(clamp01((t - 0.3) / 8));
    const ang = t * (still ? 0.05 : 0.25);
    ca = Math.cos(ang); sa = Math.sin(ang);
    sway = still ? 0 : 0.1 * Math.sin(t * 0.6) + 0.03 * Math.sin(t * 1.7);
    const wide = innerWidth > 760;
    cx = wide ? g.w * 0.66 : g.w * 0.5; cy = g.h * 0.5;
    F = Math.min(0.84 * g.h * D / 4.6, 0.85 * (wide ? g.w * 0.6 : g.w) * D / 3.4);
    g.clear();
    sky(t);

    if (bloom < 1 || !headPts.done) { surface(head(bloom), 1500, 36, PETAL, 0, headPts, 0); headPts.done = bloom >= 1; }   // static once open
    let at = 0;
    LEAVES.forEach(([y0, dir, len], k) => {
      const flut = still ? 0 : 0.06 * Math.sin(t * 1.7 + k * 2) + 0.025 * Math.sin(t * 4.3 + k);
      surface(leaf(y0, dir + flut * 0.4, len, flut), 64, 18, LEAF, 0, leafPts, at);
      at += 65 * 19;
    });
    draw(fixed); draw(leafPts); draw(headPts); draw(landed);

    // now and then a petal lets go, tumbles down in the breeze and settles on the ground
    if (!still && t > nextFall && bloom >= 1) {
      const a = rnd() * TAU, r = 0.75 + rnd() * 0.25;
      falling.push({ t0: t, x: Math.cos(a) * r, z: Math.sin(a) * r, y: STEM + 0.45, ph: rnd() * TAU, pts: [] });
      nextFall = t + 6 + rnd() * 5;
    }
    for (let k = falling.length - 1; k >= 0; k--) {
      const f = falling[k], e = Math.min(1, (t - f.t0) / 7), T = t - f.t0, flat = smooth(clamp01((e - 0.8) / 0.2));
      const ax = (1 - flat) * (T * 1.3 + f.ph), az = (1 - flat) * T * 0.9, rot = f.ph + T * 0.3;
      const px = f.x + 0.6 * e + 0.25 * Math.sin(T * 1.6 + f.ph) * (1 - flat), pz = f.z + 0.3 * Math.sin(T * 0.9), py = 0.03 + (f.y - 0.03) * (1 - e) ** 1.3;
      surface((s, v) => {
        let [x, y, z] = petalShape(s, v);
        [y, z] = [y * Math.cos(ax) - z * Math.sin(ax), y * Math.sin(ax) + z * Math.cos(ax)];
        [x, y] = [x * Math.cos(az) - y * Math.sin(az), x * Math.sin(az) + y * Math.cos(az)];
        return [px + x * Math.cos(rot) - z * Math.sin(rot), py + y, pz + x * Math.sin(rot) + z * Math.cos(rot)];
      }, 30, 6, FALLEN, 0, f.pts, 0);
      if (e >= 1) { landed.push(...f.pts); falling.splice(k, 1); if (landed.length > 8 * 217) landed.splice(0, 217); }
      else draw(f.pts);
    }

    // dew drops on the outer petals catch the light
    if (bloom > 0.8) for (const w of dew) {
      const [x, y, z] = head(bloom)(w.a, w.x), tw = 0.5 + 0.5 * Math.sin(t * 2.2 + w.ph);
      proj(x * 1.02, y + 0.02, z * 1.02);
      const col = hsl(340, 0.6, 0.6 + 0.35 * tw * (bloom - 0.8) * 5);
      g.put(PX, PY, PZ - 0.02, tw > 0.85 ? STAR : DEG, col);
      g.glow(PX, PY, col, 0.12 * tw);
    }
    // warm light motes drifting up around the rose
    for (const o of motes) {
      if (!still) { o.y += o.v * dt; o.x += Math.sin(t * 0.5 + o.ph) * 0.05 * dt; if (o.y > 5) o.y = 0; }
      proj(o.x, o.y, o.z);
      const tw = 0.5 + 0.5 * Math.sin(t * 1.9 + o.ph), fade = Math.sin(Math.PI * o.y / 5), col = hsl(o.ph > 3 ? 40 : 345, 0.8, 0.3 + 0.45 * tw * fade);
      g.put(PX, PY, PZ, tw > 0.8 ? PLUS : MID, col);
      g.glow(PX, PY, col, 0.1 * tw * fade);
    }
    proj(0, STEM + 0.55, 0);                                   // a soft red halo behind the bloom
    g.glow(PX, PY, hsl(350, 0.9, 0.45), 1.4 * bloom);

    g.draw();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}
