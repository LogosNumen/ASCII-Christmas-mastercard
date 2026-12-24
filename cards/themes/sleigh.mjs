// Sleigh: over a snowy village with lit windows and smoking chimneys, a sleigh pulled by four galloping reindeer
// flies across a huge full moon, trailing sparkles.
import { glyphs, hsl, stars } from '../ascii.mjs';
import { message, stage, ramp, orient, hash, sstep, halo } from '../theme.mjs';

const MX = 0.4, MY = 0.5, MR = 0.33, P = 16, T = 12, SC = 0.8;   // the moon; seconds per pass and in flight; team scale
const MOON = ramp('.:;=+*#%@'), [HASH, AT, EQ, US, TILDE, LP, RP, DOT, MID, PLUS, STAR, CARET] = glyphs('#@=_~().·+*^');
const CRATERS = [[-0.12, 0.1, 0.07], [0.1, -0.06, 0.09], [0.05, 0.16, 0.04], [-0.06, -0.15, 0.06], [0.17, 0.08, 0.035]];
const seg = (x, y, ax, ay, bx, by) => {                     // distance to the segment a-b
  const vx = bx - ax, vy = by - ay, k = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy)));
  return Math.hypot(x - ax - vx * k, y - ay - vy * k);
};
const ell = (x, y, cx, cy, rx, ry) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2;
const BROWN = hsl(24, 0.5, 0.3), TAN = hsl(35, 0.4, 0.55), RED = hsl(356, 0.85, 0.42), WHITE = hsl(40, 0.2, 0.85), GOLD = hsl(44, 0.9, 0.55);

// the team in its own frame (sleigh runners at the origin, flying towards +x); [glyph, colour] or null
function team(x, y, t) {
  for (let k = 0; k < 4; k++) {                             // reindeer, galloping out of step
    const rx = x - 0.36 - 0.22 * k, ph = t * 9 + k * 1.3, ry = y - 0.012 * Math.sin(ph);
    if (rx < -0.13 || rx > 0.16) continue;
    for (const [hx, sw] of [[0.055, -0.6 * Math.sin(ph)], [-0.055, 0.6 * Math.sin(ph + 0.8)]])
      for (const off of [0, 0.012]) {
        const fx = hx + off + 0.1 * Math.sin(sw + off * 20), fy = 0.13 - 0.1 * Math.cos(sw);
        if (seg(rx, ry, hx + off, 0.13, fx, fy) < 0.009) return [orient(Math.atan2(fy - 0.13, fx - hx)), off ? BROWN : hsl(24, 0.45, 0.22)];
      }
    if (seg(rx, ry, 0.105, 0.245, 0.085, 0.31) < 0.006 || seg(rx, ry, 0.092, 0.28, 0.06, 0.3) < 0.005 || seg(rx, ry, 0.088, 0.3, 0.11, 0.33) < 0.005)
      return [orient(1.9), TAN];                            // antlers
    if (ell(rx, ry, 0.125, 0.232, 0.036, 0.018) < 1) return [ell(rx, ry, 0.152, 0.23, 0.01, 0.01) < 1 ? AT : HASH, BROWN];   // head
    if (seg(rx, ry, 0.055, 0.16, 0.1, 0.22) < 0.019) return [HASH, BROWN];   // neck
    if (ell(rx, ry, 0, 0.15, 0.085, 0.036) < 1) return [HASH, ry < 0.135 ? TAN : BROWN];   // body, paler underneath
    if (seg(rx, ry, -0.085, 0.16, -0.1, 0.175) < 0.01) return [HASH, TAN];   // tail
  }
  if (x > 0 && x < 1.06 && seg(x, y, 0.0, 0.17, 1.06, 0.16) < 0.004) return [orient(0), GOLD];   // reins and harness
  if (ell(x, y, -0.035, 0.218, 0.022, 0.024) < 1) return [AT, hsl(20, 0.5, 0.65)];   // Santa: face, beard, hat, coat
  if (ell(x, y, -0.03, 0.19, 0.035, 0.03) < 1) return [AT, WHITE];
  if (Math.hypot(x + 0.1, y - 0.3) < 0.014) return [AT, WHITE];
  if (y > 0.232 && y < 0.3 && Math.abs(x + 0.04 + (y - 0.232) * 0.9) < 0.035 * (0.3 - y) / 0.068) return [HASH, RED];
  if (Math.abs(y - 0.234) < 0.008 && Math.abs(x + 0.035) < 0.038) return [EQ, WHITE];
  if (seg(x, y, -0.03, 0.16, 0.0, 0.17) < 0.014) return [HASH, RED];   // arm holding the reins
  if (ell(x, y, -0.06, 0.14, 0.058, 0.07) < 1) return [Math.abs(y - 0.12) < 0.008 ? EQ : HASH, Math.abs(y - 0.12) < 0.008 ? hsl(30, 0.3, 0.15) : RED];
  if (ell(x, y, -0.16, 0.16, 0.065, 0.065) < 1) return [AT, hsl(30, 0.45, 0.35)];   // the sack, with presents poking out
  for (const [px, py, hue] of [[-0.19, 0.225, 130], [-0.15, 0.23, 210], [-0.13, 0.215, 50]])
    if (Math.abs(x - px) < 0.018 && Math.abs(y - py) < 0.02) return [HASH, hsl(hue, 0.7, 0.45)];
  // the sleigh: a curved red body with a gold rim, struts, and runners curling up at the front
  const top = 0.11 + 0.08 * sstep(-0.08, -0.2, x);
  if (x > -0.21 && x < 0.13 && y > 0.03 + 0.02 * ((x + 0.04) / 0.17) ** 2 && y < top - Math.max(0, x - 0.06) * 0.9)
    return y > top - Math.max(0, x - 0.06) * 0.9 - 0.014 ? [EQ, GOLD] : [HASH, RED];
  if ((Math.abs(x + 0.12) < 0.008 || Math.abs(x - 0.05) < 0.008) && y > 0 && y < 0.04) return [orient(Math.PI / 2), GOLD];
  if (x > -0.22 && x < 0.17 && y > -0.012 && y < 0.004) return [EQ, GOLD];
  const cr = Math.hypot(x - 0.17, y - 0.035);
  if (x > 0.17 && cr > 0.025 && cr < 0.04) return [orient(Math.atan2(y - 0.035, x - 0.17) + Math.PI / 2), GOLD];
  return null;
}

export default function sleigh(text) {
  message(text, 45, 230, ['*   .   *   .   *   .', '~~~~=<\\_/']);
  const g = stage(140, draw, 7.5), sky = stars(g, 0.004);

  function draw(g, t) {
    sky(t);
    const xL = g.u(0), xR = g.u(g.cols - 1), yB = g.v(g.rows - 1), yG = yB + 0.14;
    // the moon: shaded, with craters, in a wide halo
    g.scan(MX - MR, MY - MR, MX + MR, MY + MR, (c, r, x, y) => {
      const dx = x - MX, dy = y - MY, d = Math.hypot(dx, dy) / MR;
      if (d >= 1) return;
      let s = 0.55 + 0.4 * Math.sqrt(1 - d * d) - 0.12 * (dx + dy) / MR;
      for (const [cx, cy, cr] of CRATERS) { const e = Math.hypot(dx - cx * MR / 0.33, dy - cy * MR / 0.33) / (cr * MR / 0.33); if (e < 1) s -= 0.18 * (1 - e * e); }
      g.put(c, r, 50, MOON(s), hsl(48, 0.55, 0.3 + 0.5 * s));
    });
    halo(g, MX, MY, MR * 2.6, hsl(48, 0.5, 0.45), 0.09);

    // far hills with a few lights, then a row of houses and a church, all deep in snow
    const houses = [];
    for (let i = 0, x = xL - 0.1; x < xR + 0.1; i++) {
      const w = 0.2 + 0.18 * hash(i), church = i % 7 === 3;
      houses.push({ i, x0: x, x1: x + w, wall: yG + (church ? 0.3 : 0.12 + 0.12 * hash(i + 0.3)), roof: w * (0.35 + 0.2 * hash(i + 0.6)), church });
      x += w + 0.03 + 0.08 * hash(i + 0.9);
    }
    g.scan(xL, yB, xR, yG + 0.75, (c, r, x, y) => {
      if (y < yG) return g.put(c, r, 20, hash(c * 3.3 + r * 7.1) > 0.7 ? DOT : US, hsl(215, 0.3, 0.2 + 0.25 * sstep(yB, yG, y)));   // snow
      const hv = houses.find(h => x >= h.x0 - 0.02 && x <= h.x1 + 0.02);
      if (hv) {
        const cx = (hv.x0 + hv.x1) / 2, half = (hv.x1 - hv.x0) / 2 + 0.02, roofY = hv.wall + hv.roof * (1 - Math.abs(x - cx) / half);
        const chx = hv.x0 + 0.7 * (hv.x1 - hv.x0);
        if (!hv.church && Math.abs(x - chx) < 0.018 && y < roofY + 0.07 && y > roofY - 0.05) return g.put(c, r, 18, HASH, hsl(220, 0.25, 0.1));   // chimney
        if (hv.church && Math.abs(x - cx) < 0.04 * (1 - (y - hv.wall - hv.roof) / 0.25) && y < hv.wall + hv.roof + 0.25) {   // steeple and its star
          if (y > hv.wall + hv.roof + 0.22) return g.put(c, r, 18, STAR, hsl(48, 1, 0.7));
          return g.put(c, r, 18, y > hv.wall + hv.roof + 0.2 ? CARET : HASH, hsl(220, 0.25, 0.1));
        }
        if (y < roofY && y > hv.wall - 0.005) return g.put(c, r, 18, roofY - y < 0.022 ? TILDE : orient(x < cx ? 0.5 : -0.5), roofY - y < 0.022 ? hsl(210, 0.3, 0.75) : hsl(220, 0.25, 0.12));
        if (y <= hv.wall && x > hv.x0 && x < hv.x1) {
          const wx = (x - hv.x0 - 0.035) % 0.075, wy = (y - yG - 0.04) % 0.08, wi = Math.floor((x - hv.x0) / 0.075) * 7 + Math.floor((y - yG) / 0.08);
          const win = hv.church ? Math.hypot(x - cx, y - hv.wall + 0.09) < 0.04 : wx > 0 && wx < 0.035 && wy > 0 && wy < 0.042 && x < hv.x1 - 0.03 && y < hv.wall - 0.03;
          if (win && hash(hv.i * 13 + wi + Math.floor(t / 6 + hash(wi + hv.i))) > 0.3) {
            g.glow(c, r, hsl(40, 1, 0.5), 0.05);
            return g.put(c, r, 18, HASH, hsl(42 - 10 * hash(wi), 0.95, 0.5 + 0.06 * Math.sin(t * 5 + wi)));
          }
          return g.put(c, r, 18, HASH, hsl(225, 0.3, 0.07));
        }
      }
      const hill = yG + 0.2 + 0.07 * Math.sin(x * 1.3 + 1) + 0.03 * Math.sin(x * 3.1);
      if (y < hill) g.put(c, r, 25, hash(c * 1.7 + r * 5.3) > 0.993 ? DOT : US, hash(c * 1.7 + r * 5.3) > 0.993 ? hsl(42, 1, 0.55) : hsl(220, 0.3, 0.06 + 0.04 * (hill - y)));
    });
    for (const hv of houses) {                                // smoke curling up from each chimney
      if (hv.church) continue;
      const chx = hv.x0 + 0.7 * (hv.x1 - hv.x0), cx = (hv.x0 + hv.x1) / 2, half = (hv.x1 - hv.x0) / 2 + 0.02;
      const y0 = hv.wall + hv.roof * (1 - Math.abs(chx - cx) / half) + 0.07;
      for (let k = 0; k < 9; k++) {
        const e = (t * 0.12 + k / 9 + hash(hv.i)) % 1, y = y0 + e * 0.35, x = chx + 0.05 * Math.sin(e * 9 - t * 1.4 + hv.i) * e;
        g.put(g.c(x), g.r(y), 15, e < 0.3 ? TILDE : e < 0.6 ? (Math.cos(e * 9 - t * 1.4 + hv.i) > 0 ? RP : LP) : MID, hsl(220, 0.1, 0.35 * (1 - e)));
      }
    }

    // the sleigh and reindeer: across the sky once a pass, in silhouette against the moon, sparkles streaming behind
    const tau = t % P, path = p => { const x = xL - 1.2 + (xR - xL + 1.6) * p; return [x, MY + 0.1 * (x - MX) - 0.04 * (x - MX) ** 2]; };
    for (let k = 1; k <= 60; k++) {
      const id = Math.floor(tau / 0.05) - k, age = tau - id * 0.05, p = id * 0.05 / T;
      if (p < 0 || p > 1 || age > 2.5) continue;
      const [x, y] = path(p), sx = x - 0.2 * SC + (hash(id) - 0.5) * 0.12 * age, sy = y + 0.1 * SC - 0.06 * age * age + (hash(id + 0.5) - 0.5) * 0.08 * age;
      const tw = 0.5 + 0.5 * Math.sin(t * 9 + id), col = hsl(45 + 20 * hash(id + 0.2), 0.9, (0.35 + 0.5 * tw) * (1 - age / 2.5));
      g.put(g.c(sx), g.r(sy), 9, age < 0.6 ? STAR : tw > 0.6 ? PLUS : MID, col);
      if (age < 0.8) g.glow(g.c(sx), g.r(sy), col, 0.12);
    }
    if (tau < T) {
      const [ox, oy] = path(tau / T), a = Math.atan(0.1 - 0.08 * (ox - MX)), ca = Math.cos(a), sa = Math.sin(a);
      g.scan(ox - 0.3 * SC, oy - 0.2 * SC, ox + 1.25 * SC, oy + 0.45 * SC, (c, r, x, y) => {
        const dx = (x - ox) / SC, dy = (y - oy) / SC, hit = team(dx * ca + dy * sa, dy * ca - dx * sa, t);
        if (!hit) return;
        const front = Math.hypot(x - MX, y - MY) < MR;     // in front of the moon: a black cut-out
        g.put(c, r, 8, hit[0], front ? hsl(230, 0.4, 0.05) : hit[1]);
      });
    }
  }
}
