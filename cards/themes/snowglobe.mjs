// Snow globe: a cottage and a pine inside a glass globe on a wooden stand. Every few seconds the globe is shaken:
// the snow flies up, swirls round and slowly settles again.
import { glyphs, hsl, stars } from '../ascii.mjs';
import { message, stage, ramp, orient, hash, sstep, halo, TAU } from '../theme.mjs';

const R = 0.72, GY = 0.22, P = 11;                        // globe radius and centre height, seconds between shakes
const SNOW = ramp('.,:;i1tfLCG08@'), GRAIN = ramp('-=#');
const [DOT, MID, PLUS, STAR, SL, BS, CARET, O, HASH, EQ, BAR, TILDE, DEG] = glyphs('.·+*/\\^o#=|~°');
const ground = x => -0.3 + 0.035 * Math.cos(x * 5);       // the snow inside, in globe coordinates
const TIERS = [[-0.25, 0.05, 0.27], [-0.09, 0.21, 0.21], [0.06, 0.37, 0.15]];   // the pine: bottom, top, half width
const BULB = [0, 45, 120, 200, 300];

export default function snowglobe(text) {
  message(text, 205, 218, ['*  .  °  .  *  .  °  .  *', '( * )']);
  const flakes = Array.from({ length: 260 }, (_, k) => ({ x: (hash(k) * 2 - 1) * 0.6, up: 0.2 + 0.7 * hash(k + 0.5),
    v: 0.09 + 0.15 * hash(k + 0.7), ph: TAU * hash(k + 0.3), z: k % 2 ? 2 : 3.5, ch: [DOT, MID, PLUS, STAR][k % 4] }));
  const g = stage(150, draw, 4), sky = stars(g, 0.003);

  function stand(c, r, lx, y) {
    const hw = 0.5 + (-0.44 - y) * 0.25, q = lx / hw;
    if (y < -1 || Math.abs(q) > 1) return;
    const s = (0.3 + 0.6 * Math.sqrt(1 - q * q)) * (0.85 - 0.25 * q);
    if (Math.abs(lx) < 0.17 && y < -0.62 && y > -0.8) {        // a little brass plaque with a star
      const mid = Math.abs(lx) < 0.025 && Math.abs(y + 0.71) < 0.03;
      return g.put(c, r, 3, mid ? STAR : EQ, hsl(44, 0.8, mid ? 0.75 : 0.2 + 0.45 * s));
    }
    if (y > -0.49 || y < -0.95) return g.put(c, r, 3, EQ, hsl(44, 0.75, 0.12 + 0.5 * s));   // brass bands
    g.put(c, r, 3, GRAIN(0.5 + 0.5 * Math.sin(y * 95 + Math.sin(lx * 7) * 2)), hsl(22, 0.55, 0.06 + 0.3 * s));
  }

  function scene(c, r, lx, ly, d, t) {
    const gy = ground(lx);
    if (ly < gy) { const s = 0.6 + 0.3 * Math.cos(lx * 3) - (gy - ly) * 1.5; return g.put(c, r, 4, SNOW(s), hsl(210, 0.3, 0.2 + 0.55 * s)); }
    const tx = lx - 0.17;                                      // the pine: lights, snow on each brim
    for (const [b, top, w] of TIERS) {
      if (ly < b || ly > top) continue;
      const hw = w * (top - ly) / (top - b);
      if (Math.abs(tx) > hw) continue;
      const id = c * 7.31 + r * 3.17, q = tx / hw;
      if (hash(id) > 0.92) return g.put(c, r, 3, O, hsl(BULB[id % 5 | 0], 0.9, 0.35 + 0.3 * (0.5 + 0.5 * Math.sin(t * 3 + id))));
      if (ly - b < 0.022) return g.put(c, r, 3, TILDE, hsl(205, 0.3, 0.78));
      return g.put(c, r, 3, q < -0.2 ? SL : q > 0.2 ? BS : CARET, hsl(140, 0.5, 0.12 + 0.25 * (0.7 - 0.4 * q)));
    }
    if (Math.abs(tx) < 0.025 && ly < -0.24) return g.put(c, r, 3, BAR, hsl(25, 0.5, 0.25));
    const hx = lx + 0.32;                                      // the cottage: a lit window, a door, a snowy roof, a chimney
    if (Math.abs(hx) < 0.15 && ly < -0.12) {
      if (ly > -0.24 && ly < -0.16 && hx > -0.11 && hx < -0.03) return g.put(c, r, 3, HASH, hsl(42, 0.95, 0.55 + 0.08 * Math.sin(t * 7)));
      if (hx > 0.03 && hx < 0.09 && ly < -0.17) return g.put(c, r, 3, BAR, hsl(15, 0.5, 0.16));
      return g.put(c, r, 3, EQ, hsl(25, 0.5, 0.16 + 0.12 * (1 - hx / 0.15)));
    }
    const roof = 0.02 - Math.abs(hx) / 0.18 * 0.14;
    if (Math.abs(hx) < 0.18 && ly >= -0.12 && ly < roof) {
      const top = ly > roof - 0.03;
      return g.put(c, r, 3, top ? TILDE : SNOW(0.7 - 0.3 * hx), hsl(210, 0.25, top ? 0.85 : 0.5 - 0.15 * hx / 0.18));
    }
    if (hx > 0.08 && hx < 0.12 && ly < 0.03 && ly >= roof) return g.put(c, r, 3, HASH, hsl(10, 0.4, 0.25));
    if (d > 0.8) g.put(c, r, 5, DOT, hsl(205, 0.4, 0.06 + 0.3 * (d - 0.8) / 0.165));   // the glass curving away
  }

  function draw(g, t) {
    sky(t);
    const tau = ((t - 1.5) % P + P) % P, sx = 0.045 * Math.exp(-tau * 2.2) * Math.sin(tau * 20);   // the shake
    g.scan(sx - 0.75, -1.02, sx + 0.75, GY + R + 0.02, (c, r, x, y) => {
      const lx = x - sx, ly = y - GY;
      if (y < -0.44) return stand(c, r, lx, y);
      const d = Math.hypot(lx, ly) / R;
      if (d >= 1) return;
      const a = Math.atan2(ly, lx);                            // glass: the rim, and two curved glints
      if (d > 0.965) return g.put(c, r, 1, orient(a + Math.PI / 2), hsl(205, 0.45, 0.22 + 0.45 * (0.5 + 0.5 * Math.cos(a - 2.3))));
      const shine = Math.exp(-(((a - 2.25) / 0.3) ** 2) - ((d - 0.84) / 0.035) ** 2) + 0.6 * Math.exp(-(((a + 0.9) / 0.18) ** 2) - ((d - 0.88) / 0.03) ** 2);
      if (shine > 0.35) return g.put(c, r, 1, orient(a + Math.PI / 2), hsl(200, 0.35, 0.4 + 0.5 * Math.min(1, shine)));
      scene(c, r, lx, ly, d, t);
    });
    // snow: thrown up by the shake, swirling, then falling to rest on the ground
    for (const f of flakes) {
      const air = tau < 0.5 ? f.up * sstep(0, 0.5, tau) : Math.max(0, f.up - f.v * (tau - 0.5)), k = air / f.up;
      let x = f.x + (0.22 * Math.exp(-tau / 2.5) * Math.sin(tau * 1.9 + f.ph) + 0.05 * Math.sin(tau * 1.1 + f.ph * 2)) * k;
      let y = ground(f.x) + 0.012 + air;
      const d = Math.hypot(x, y) / (R * 0.92);
      if (d > 1) { x /= d; y /= d; }
      const tw = 0.5 + 0.5 * Math.sin(t * 4 + f.ph * 3);
      g.put(g.c(x + sx), g.r(y + GY), k > 0.01 ? f.z : 3.9, k > 0.01 ? f.ch : DOT, hsl(210, 0.3, 0.55 + 0.4 * tw * k));
    }
    for (let k = 0; k < 7; k++) {                              // chimney smoke
      const e = (t * 0.07 + k / 7) % 1, y = 0.05 + e * 0.3, x = -0.22 + 0.04 * Math.sin(y * 18 - t * 1.5) * e;
      g.put(g.c(x + sx), g.r(y + GY), 3.2, e > 0.5 ? DEG : TILDE, hsl(220, 0.1, 0.45 * (1 - e)));
    }
    const sc = g.c(0.17 + sx), sr = g.r(GY + 0.39);             // the star on the pine
    g.put(sc, sr, 2.9, STAR, hsl(48, 1, 0.75));
    g.glow(sc, sr, hsl(48, 1, 0.6), 0.5 + 0.3 * Math.sin(t * 2));
    g.glow(g.c(sx - 0.39), g.r(GY - 0.2), hsl(40, 1, 0.5), 0.5);
    halo(g, sx, GY, R * 0.95, hsl(210, 0.6, 0.45), 0.05);
  }
}
