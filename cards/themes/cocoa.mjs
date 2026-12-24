// Cocoa: a big mug of hot chocolate on a saucer, a cream swirl turning on top, marshmallows bobbing round it, a candy
// cane leaning in, a cookie beside it, and curls of steam rising into the warm dark.
import { glyphs, hsl } from '../ascii.mjs';
import { message, stage, ramp, hash, sstep, halo, TAU } from '../theme.mjs';

const CX = -0.08, TOP = 0.08, BOT = -0.72, MW = 0.4, E = 0.09;   // the mug: centre, rim, base, half width, rim ellipse depth
const GLAZE = ramp('.:;i1tfLCG08@'), [HASH, AT, O, TILDE, LP, RP, EQ, DOT, MINUS, STAR] = glyphs('#@o~()=.-*');

export default function cocoa(text) {
  message(text, 30, 22, ['~  ~  ~  ~  ~  ~  ~', 'c[_]  c[_]']);
  const g = stage(150, draw, 6);

  function cane(x, y) {                                       // candy cane leaning in, from the cocoa up and out to the left
    const ax = CX - 0.18, ay = TOP - 0.02, bx = CX - 0.36, by = TOP + 0.6, vx = bx - ax, vy = by - ay, L = Math.hypot(vx, vy);
    const k = ((x - ax) * vx + (y - ay) * vy) / (L * L), d = Math.abs((x - ax) * vy - (y - ay) * vx) / L;
    if (k > 0 && k < 1 && d < 0.03) return ((k * 14 + d * 8) % 1) < 0.5;
    const hx = bx + 0.075, hd = Math.hypot(x - hx, y - by);
    if (y > by && Math.abs(hd - 0.075) < 0.03) return ((Math.atan2(y - by, x - hx) * 2) % 1 + 1) % 1 < 0.5;
    return null;
  }

  function draw(g, t) {
    g.scan(g.u(0), -1.25, g.u(g.cols - 1), 1.2, (c, r, x, y) => {
      const n = (x - CX) / MW, face = Math.sqrt(Math.max(0, 1 - n * n)), rimFront = TOP - E * face, rimBack = TOP + E * face;
      // the opening: inside the rim ellipse, the cocoa with its turning swirl and the marshmallows
      if (Math.abs(n) < 1 && y < rimBack && y > rimFront) {
        const ex = (x - CX) / (MW - 0.025), ey = (y - TOP + 0.012) / (E - 0.01), er = ex * ex + ey * ey;
        if (er > 1) return g.put(c, r, 3, GLAZE(0.75), hsl(355, 0.15, 0.75));   // the lip of the mug
        for (let k = 0; k < 4; k++) {
          const a = t * 0.25 + k * TAU / 4, mx = CX + 0.2 * Math.cos(a), my = TOP + 0.05 * Math.sin(a) + 0.006 * Math.sin(t * 2 + k);
          if (Math.abs(x - mx) < 0.05 && Math.abs(y - my) < 0.03) return g.put(c, r, 2, y > my + 0.01 ? AT : HASH, hsl(20, 0.3, y > my + 0.01 ? 0.92 : 0.75));
        }
        const rho = Math.sqrt(er), phi = Math.atan2(ey, ex), cream = Math.sin(phi + rho * 7 - t * 0.6) > 0.55 - 0.3 * (1 - rho);
        return g.put(c, r, 3, cream ? TILDE : GLAZE(0.4 + 0.2 * Math.sin(phi * 3 + rho * 9)), cream ? hsl(32, 0.5, 0.62) : hsl(22, 0.55, 0.16 + 0.06 * rho));
      }
      const k = cane(x, y);
      if (k !== null && y > rimFront) return g.put(c, r, 2.5, k ? HASH : AT, k ? hsl(355, 0.85, 0.45) : hsl(0, 0.05, 0.88));
      // the mug: glossy red with a white band of snowflakes, and its handle on the right
      if (Math.abs(n) < 1 && y <= rimFront && y > BOT - E * face) {
        const lit = 0.2 + 0.65 * Math.max(0, -0.6 * n + 0.8 * face), streak = Math.exp(-(((n + 0.45) / 0.07) ** 2)) * 0.5;
        const ang = Math.asin(Math.max(-1, Math.min(1, n))), band = y < -0.22 && y > -0.38;
        if (band) {
          const fx = (ang * 4 % 1 + 1) % 1 - 0.5, fy = (y + 0.3) / 0.06, flake = Math.hypot(fx * 1.4 * face, fy * 0.25) < 0.16;
          return g.put(c, r, 3, flake ? STAR : GLAZE(lit + streak), flake ? hsl(355, 0.8, 0.4 + 0.3 * lit) : hsl(40, 0.25, 0.3 + 0.55 * lit + streak));
        }
        return g.put(c, r, 3, GLAZE(lit + streak), hsl(355, 0.8, 0.1 + 0.4 * lit + streak));
      }
      const hx = x - CX - MW - 0.02, hy = y + 0.3, hd = Math.hypot(hx / 0.17, hy / 0.24);
      if (hx > -0.04 && hd > 0.6 && hd < 1) {
        const s = 0.25 + 0.6 * Math.max(0, 1 - Math.abs(hd - 0.8) / 0.2) * (hy > 0 ? 1 : 0.7);
        return g.put(c, r, 3.5, GLAZE(s), hsl(355, 0.8, 0.1 + 0.4 * s));
      }
      // a cookie leaning on the saucer, with chocolate chips
      const kx = x - 0.52, ky = y + 0.74;
      if (Math.hypot(kx / 0.13, ky / 0.12) < 1) {
        const chip = hash(Math.floor(kx * 40) * 13 + Math.floor(ky * 40)) > 0.8;
        return g.put(c, r, 2.8, chip ? AT : GLAZE(0.5 + 0.3 * hash(c + r * 3)), chip ? hsl(20, 0.5, 0.12) : hsl(34, 0.65, 0.3 + 0.15 * (0.5 - kx)));
      }
      // the saucer: a white plate with a blue edge
      const sx = (x - CX) / 0.68, sy = (y - BOT + 0.03) / 0.14, se = sx * sx + sy * sy;
      if (se < 1) {
        const edge = se > 0.78;
        return g.put(c, r, 4, edge ? EQ : GLAZE(0.6 - 0.3 * sy), edge ? hsl(215, 0.6, 0.35 + 0.15 * (1 - sy)) : hsl(40, 0.1, 0.3 + 0.35 * (0.6 - 0.3 * sy)));
      }
      if (y < BOT - 0.12) {                                    // a wooden table
        const grain = Math.sin(y * 70 + Math.sin(x * 4 + y * 9) * 2);
        return g.put(c, r, 6, grain > 0.6 ? EQ : MINUS, hsl(24, 0.45, 0.05 + 0.06 * (grain + 1) + 0.06 * sstep(-1.25, BOT, y)));
      }
      // steam: wisps curling up from the cup and thinning out
      const h = y - TOP;
      if (h > 0.05 && h < 1.1 && Math.abs(x - CX) < 0.55) {
        let d = 0, slope = 0;
        for (let w = 0; w < 3; w++) {
          const base = CX + (w - 1) * 0.15, ph = t * 1.3 - h * 5 + w * 2.1;
          const wx = base + (0.07 * Math.sin(ph) + 0.03 * Math.sin(ph * 2.3 + w)) * (0.4 + h * 1.4);
          const k2 = Math.exp(-(((x - wx) / (0.012 + 0.035 * h)) ** 2));
          if (k2 > d) { d = k2; slope = Math.cos(ph); }
        }
        d *= sstep(0.05, 0.2, h) * (1 - sstep(0.5, 1.1, h));
        if (d > 0.35) g.put(c, r, 5, d > 0.75 ? TILDE : slope > 0.3 ? RP : slope < -0.3 ? LP : DOT, hsl(30, 0.1, 0.1 + 0.32 * d));
      }
    });
    for (let j = 0; j < 8; j++)                               // fairy lights out of focus behind
      halo(g, -1.6 + 3.4 * hash(j), 0.2 + 0.9 * hash(j + 0.4), 0.14, hsl(30 + 20 * hash(j + 0.2), 0.9, 0.5), 0.05 * (0.6 + 0.4 * Math.sin(t * 0.8 + j * 2)));
    halo(g, CX, TOP + 0.1, 0.5, hsl(30, 0.8, 0.5), 0.05);
  }
}
