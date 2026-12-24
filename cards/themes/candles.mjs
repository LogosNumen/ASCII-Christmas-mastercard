// Candles: three pillar candles with dripping wax and holly at their feet. The flames flicker and lean in the
// draught; now and then a gust blows the first one out, a curl of smoke rises, and it lights again.
import { glyphs, hsl, stars } from '../ascii.mjs';
import { message, stage, ramp, hash, sstep, halo, holly } from '../theme.mjs';

const BOT = -0.82, E = 0.035, P = 16;                       // candle bottoms, top ellipse depth, seconds between gusts
const CANDLES = [[-0.45, 0.15, 0.02, 355], [0.02, 0.17, 0.4, 45], [0.47, 0.14, -0.22, 355]];   // x, radius, top, hue
const WAX = ramp('.:;i1tfLCG08'), FLAME = ramp("'^*oO@");
const [BAR, TILDE, LP, RP, MINUS] = glyphs('|~()-');
const wob = (t, k) => Math.sin(t * 7.3 + k) * 0.5 + Math.sin(t * 13.1 + k * 2) * 0.3 + Math.sin(t * 2.9 + k * 3) * 0.2;

export default function candles(text) {
  message(text, 42, 30, ['.  *  .  *  .  *  .', ')  (  )  (']);
  const drips = CANDLES.map(([, w], k) => Array.from({ length: 4 }, (_, j) => ({ x: (hash(k * 9 + j) * 2 - 1) * w * 0.8,
    len: 0.05 + hash(k * 9 + j + 0.5) * 0.22, w: 0.014 + 0.012 * hash(k + j * 3) })));
  const g = stage(150, draw, 6), sky = stars(g, 0.0015);

  function draw(g, t) {
    sky(t);
    const tau = ((t - 3) % P + P) % P, gust = Math.sin(Math.PI * sstep(0, 1.4, tau)) * 0.9;
    const lit = CANDLES.map((_, k) => k ? 1 : tau < 0.7 ? 1 - sstep(0.35, 0.7, tau) : sstep(5, 5.6, tau));
    const flames = CANDLES.map(([cx, , top], k) => ({ x: cx, y: top + 0.035, h: 0.2 * (1 + 0.12 * wob(t, k)) * Math.max(0.05, lit[k]),
      w: 0.052 * (0.4 + 0.6 * lit[k]), lean: (0.12 * wob(t * 0.7, k + 5) + gust) * (k === 1 ? 0.7 : 1), on: lit[k] > 0.02 }));

    g.scan(-0.75, -1.2, 0.75, 0.8, (c, r, x, y) => {
      for (const f of flames) {                              // flames: blue at the root, a white core, orange edges
        if (!f.on) continue;
        const fy = (y - f.y) / f.h;
        if (fy < 0 || fy > 1) continue;
        const fx = (x - f.x - f.lean * fy * fy * f.h) / f.w, rad = 2.6 * (1 - fy) * Math.sqrt(fy);
        if (Math.abs(fx) >= rad) continue;
        const I = 1 - Math.abs(fx) / rad;
        const col = fy < 0.18 && I < 0.7 ? hsl(215, 0.8, 0.35 + 0.25 * I) : I > 0.55 && fy < 0.65 ? hsl(52, 1, 0.82 + 0.12 * I) : hsl(22 + 24 * I, 1, 0.42 + 0.3 * I - 0.15 * fy);
        return g.put(c, r, 1, FLAME(I * (1 - 0.4 * fy)), col);
      }
      for (let k = 0; k < 3; k++) {
        const [cx, w, top, hue] = CANDLES[k], dx = x - cx;
        if (Math.abs(dx) < 0.006 && y > top && y < top + 0.04) return g.put(c, r, 2, BAR, hsl(20, 0.2, 0.12));   // wick
        if (Math.abs(dx) >= w) continue;
        const n = dx / w, face = Math.sqrt(1 - n * n), e = n * n + ((y - top) / E) ** 2;
        if (e < 1) {                                         // the top: a melted pool inside a rim
          const s = e > 0.6 ? 0.75 : 0.35 + 0.35 * lit[k];
          return g.put(c, r, 3, WAX(s), hsl(hue === 45 ? 40 : 8, hue === 45 ? 0.55 : 0.75, 0.15 + 0.45 * s));
        }
        if (y < BOT || y > top) continue;
        let b = 0.2 + 0.6 * Math.max(0, -0.55 * n + 0.83 * face);
        for (const d of drips[k]) {                          // runs of wax down from the rim, each ending in a bead
          const dd = Math.abs(dx - d.x);
          if ((dd < d.w && y > top - d.len) || Math.hypot(dd, (y - top + d.len) * 1.2) < d.w * 1.4) b += 0.14;
        }
        const glow = Math.exp(-(top - y) / 0.12) * lit[k] * 0.5;   // light through the wax near the flame
        return g.put(c, r, 3, WAX(b + glow * 0.5), hue === 45 ? hsl(45 - 15 * glow, 0.45, 0.12 + 0.55 * b + 0.2 * glow) : hsl(hue + 20 * glow, 0.75, 0.08 + 0.4 * b + 0.25 * glow));
      }
      if (y < BOT) {                                         // a dark table with the flames' reflections
        let refl = 0;
        for (let k = 0; k < 3; k++) refl += lit[k] * Math.exp(-(((x - CANDLES[k][0]) / 0.07) ** 2)) * Math.exp((y - BOT) / 0.12);
        g.put(c, r, 6, MINUS, hsl(30, 0.5, 0.04 + 0.2 * refl));
      }
    });

    // smoke curling up from the blown-out wick
    if (tau > 0.5 && tau < 6) {
      const [cx, , top] = CANDLES[0], fade = sstep(0.5, 0.9, tau) * (1 - sstep(3.5, 6, tau));
      g.scan(cx - 0.25, top + 0.04, cx + 0.25, top + 0.75, (c, r, x, y) => {
        const h = y - top - 0.04, wx = cx + 0.06 * Math.sin(h * 11 - t * 2.6) * h * 2.2 + gust * 0.05 * h, d = Math.exp(-(((x - wx) / (0.012 + 0.05 * h)) ** 2));
        if (d > 0.35) g.put(c, r, 2, Math.cos(h * 11 - t * 2.6) > 0.3 ? RP : Math.cos(h * 11 - t * 2.6) < -0.3 ? LP : TILDE, hsl(220, 0.06, 0.45 * d * fade * (1 - h / 0.75)));
      });
    }
    holly(g, -0.62, -0.86, 0.3, 2.55, 0.5);
    holly(g, 0.62, -0.88, 0.3, 0.55, 0.5);
    holly(g, 0.03, -0.92, 0.26, -1.57, 0.4);
    for (const f of flames) if (f.on) {
      const fy = f.y + f.h * 0.35, amt = f.h / 0.2;
      halo(g, f.x, fy, 0.55, hsl(35, 1, 0.5), 0.09 * amt);
      g.glow(g.c(f.x), g.r(fy), hsl(45, 1, 0.6), 0.9 * amt);
    }
    for (let j = 0; j < 7; j++)                                // out-of-focus lights far behind
      halo(g, -1.2 + 2.6 * hash(j), 0.95 - 0.5 * hash(j + 0.3), 0.12, hsl(25 + 30 * hash(j + 0.6), 0.9, 0.5), 0.07 * (0.6 + 0.4 * Math.sin(t * 0.6 + j)));
  }
}
