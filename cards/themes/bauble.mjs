// Bauble: a big glass bauble hangs from a pine branch on a red ribbon, swinging gently and slowly turning. Its glaze
// has a gold band, white stars and glitter, and it mirrors a window and the coloured lights of the room.
import { glyphs, hsl, surface, stars } from '../ascii.mjs';
import { message, stage, camera, ramp, orient, hash, halo, bow, clamp01, TAU } from '../theme.mjs';

const R = 0.56, PIV = 1.06;                                 // the bauble's radius; the pivot on the branch above its centre
const GLAZE = ramp('.,:;i1tfLCG08@'), [STAR, PLUS, AT, EQ, TILDE] = glyphs('*+@=~');
const LIGHTS = [[-0.55, 0.3, 0], [-0.2, 0.62, 45], [0.38, 0.5, 130], [0.62, 0.12, 210], [0.12, 0.78, 300], [-0.75, -0.05, 45], [0.3, -0.35, 0]];
const branchY = x => PIV - 0.04 * x - 0.03 * x * x;

export default function bauble(text) {
  message(text, 290, 275, ['*  °  *  °  *  °  *', '-=( o )=-']);
  const cap = surface((u, v) => { const a = u * TAU, r = 0.11 * (1 + 0.05 * Math.cos(a * 16)) * (v < 0.85 ? 1 : (1 - v) / 0.15); return [Math.cos(a) * r, R - 0.03 + Math.min(v, 0.85) * 0.15, Math.sin(a) * r]; }, 140, 24, 1);
  const loop = surface((u, v) => { const a = u * TAU, w = 0.042 + 0.008 * Math.cos(v * TAU); return [Math.cos(a) * w, R + 0.17 + Math.sin(a) * w, 0.008 * Math.sin(v * TAU)]; }, 70, 8, 2);
  const g = stage(150, draw, 5), sky = stars(g, 0.002), c = camera(g, 8, 0.1);
  let spin = 0;

  const glass = i => {
    const lon = Math.atan2(c.mz, c.mx) + spin, lat = Math.asin(Math.max(-1, Math.min(1, c.my)));
    const rx = -2 * c.nz * c.nx, ry = -2 * c.nz * c.ny, rim = (1 + c.nz) ** 2;   // the reflected view direction; more mirror at the rim
    // the pattern: a zigzag gold band, two gold rings, rows of white stars, glitter in the gold
    const gold = Math.abs(lat) < 0.13 + 0.035 * Math.sin(lon * 12) || Math.abs(Math.abs(lat) - 0.52) < 0.03;
    const row = lat > 0 ? 0 : 0.5, sl = (((lon / TAU) * 6 + row) % 1 + 1) % 1 - 0.5, sx = sl * TAU / 6 * Math.cos(lat), sy = Math.abs(lat) - 0.3;
    const star = Math.hypot(sx, sy) < 0.13 * (0.55 + 0.45 * Math.cos(5 * Math.atan2(sy, sx) - Math.PI / 2));
    let b = 0.2 + 0.7 * c.dif, col;
    if (gold) col = hsl(44, 0.85, 0.15 + 0.5 * b);
    else if (star) col = hsl(285, 0.2, 0.35 + 0.55 * b);
    else col = hsl(292 - 14 * c.dif, 0.75, 0.08 + 0.45 * b);
    if (gold && hash(i * 0.31 + Math.floor(g.t * 5)) > 0.9) return g.set(i, c.Z, STAR, hsl(48, 1, 0.8));
    // reflections: a window with a cross bar, coloured lights, and the light source itself
    const wx = rx + 0.42, wy = ry - 0.42;
    if (Math.abs(wx) < 0.13 && Math.abs(wy) < 0.16) {
      const bar = Math.abs(wx) < 0.012 || Math.abs(wy) < 0.014;
      return g.set(i, c.Z, bar ? GLAZE(b) : GLAZE(0.75 + 0.25 * rim), bar ? col : hsl(210, 0.35, 0.55 + 0.25 * rim));
    }
    for (const [lx, ly, hue] of LIGHTS) if ((rx - lx) ** 2 + (ry - ly) ** 2 < 0.0022) { g.glow(c.X, c.Y, hsl(hue, 1, 0.5), 0.05); return g.set(i, c.Z, AT, hsl(hue, 0.9, 0.65)); }
    const hi = c.spec ** 140;
    if (hi > 0.25) return g.set(i, c.Z, hi > 0.6 ? AT : GLAZE(0.8), hsl(300, 0.3, 0.7 + 0.25 * hi));
    b = clamp01(b + 0.25 * rim + (ry > 0.3 ? 0.08 : 0));
    g.set(i, c.Z, GLAZE(b), col);
  };
  const metal = (p, i) => { const s = 0.15 + 0.5 * c.dif + 0.5 * c.spec ** 20; g.set(i, c.Z, p.k === 1 && (p.u * 16) % 1 < 0.3 ? EQ : GLAZE(s), hsl(44, 0.8, 0.1 + 0.55 * s)); };

  function draw(g, t) {
    g.t = t;
    sky(t);
    for (let j = 0; j < 11; j++) {                            // out-of-focus lights of the room
      const x = -1.6 + 3.2 * hash(j) + 0.05 * Math.sin(t * 0.2 + j), y = -1 + 2 * hash(j + 0.4) + 0.04 * Math.cos(t * 0.25 + j);
      halo(g, x, y, 0.16 + 0.1 * hash(j + 0.7), hsl([0, 45, 130, 210, 300][j % 5], 0.9, 0.5), 0.05 * (0.6 + 0.4 * Math.sin(t * 0.7 + j * 2)));
    }
    const th = 0.09 * Math.sin(t * 1.15);
    spin = t * 0.35;
    c.set(0, th, 0, PIV);
    c.ball(0, 0, 0, R, glass);
    c.draw(cap, metal); c.draw(loop, metal);
    // the ribbon from the loop up to the branch, and a bow where it's tied
    const top = R + 0.21, bx = -Math.sin(th) * (PIV - top), by = PIV - Math.cos(th) * (PIV - top), gl = orient(Math.PI / 2 + th);
    for (let k = 0; k <= 30; k++) { const e = k / 30, x = bx * (1 - e), y = by + (PIV - by) * e; g.put(g.c(x), g.r(y), -0.5, gl, hsl(356, 0.85, 0.35 + 0.1 * Math.sin(k))); }
    // the branch: a twig with needles on both sides
    for (let x = -1.6; x < 1.6; x += 0.006) g.put(g.c(x), g.r(branchY(x)), -0.8, TILDE, hsl(25, 0.45, 0.25));
    for (let j = 0; j < 150; j++) {
      const x0 = -1.6 + j * 0.021, y0 = branchY(x0), side = j % 2 ? 1 : -1, a = side * (0.9 + 0.5 * hash(j)) + Math.PI / 2 * (1 - side) - 0.15;
      const len = 0.09 + 0.06 * hash(j + 0.5), gl2 = orient(a);
      for (let s = 0; s < len; s += 0.008) g.put(g.c(x0 + Math.cos(a) * s), g.r(y0 + Math.sin(a) * s), -0.7 - (j % 3) * 0.01, gl2, hsl(125 + 20 * hash(j + 0.2), 0.5, 0.12 + 0.18 * hash(j + 0.8) + 0.1 * s / len));
    }
    bow(g, 0, PIV + 0.02, 0.3, 0, 356, -1, t);
    for (let k = 0; k < 14; k++) {                            // glitter floating in the air
      const e = (t * 0.05 + hash(k)) % 1, x = (hash(k + 0.3) - 0.5) * 2.2, y = -1.1 + 2.2 * e, tw = Math.sin(t * 3 + k * 5);
      if (tw > 0.3) g.put(g.c(x), g.r(y), 0.9, tw > 0.85 ? STAR : PLUS, hsl(45, 0.9, 0.4 + 0.4 * tw));
    }
    halo(g, 0, 0, R * 1.5, hsl(290, 0.8, 0.45), 0.06);
  }
}
