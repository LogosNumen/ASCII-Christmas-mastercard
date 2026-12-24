// Fireplace: a crackling fire in a brick hearth, knitted stockings swaying from the mantel, a garland of lights,
// and presents waiting on top. The fire is a heat field: each cell takes the heat below it, a little cooler.
import { glyphs, hsl, still } from '../ascii.mjs';
import { message, stage, ramp, hash, sstep, halo } from '../theme.mjs';

const OW = 0.44, OT = 0.04, OB = -0.86;                    // the fire opening: half width, top, bottom
const FIRE = ramp("'^*x%#&@@"), BRICK = ramp('.:;=#'), KNIT = ramp(':vV');
const [US, BAR, EQ, O, DOT, STAR, TILDE, AT, AMP, PCT, HASH] = glyphs('_|=o.*~@&%#');
const BULB = [0, 45, 130, 210];
const inOpening = (x, y) => Math.abs(x) < OW && y > OB && y < OT + 0.1 * Math.sqrt(Math.max(0, 1 - (x / OW) ** 2));
const capsule = (x, y, ax, ay, bx, by) => {               // distance from (x, y) to the segment a-b, and how far along
  const vx = bx - ax, vy = by - ay, k = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy)));
  return [Math.hypot(x - ax - vx * k, y - ay - vy * k), k];
};
const LOGS = [[-0.32, -0.8, 0.3, -0.75, 0.055], [-0.27, -0.72, 0.29, -0.81, 0.05]];

export default function fireplace(text) {
  message(text, 24, 14, ['~*~  ~*~  ~*~  ~*~', '\\_/  \\_/  \\_/']);
  let heat = new Float32Array(0), fw = 0, fh = 0, acc = 0;

  stage(150, (g, t, dt) => {
    // the fire, one step every 1/60 s
    const c0 = g.c(-OW), r0 = g.r(OT + 0.1), w = g.c(OW) - c0 + 1, h = g.r(OB) - r0 + 1;
    if (w !== fw || h !== fh) { fw = w; fh = h; heat = new Float32Array(w * h); }
    const cool = 2.5 / fh;
    for (acc += still ? 2 : dt; acc > 1 / 60; acc -= 1 / 60) {
      for (let x = 0; x < fw; x++) {                          // fuel along the logs, in tongues that come and go
        const u = x / fw, tongue = 0.6 + 0.4 * Math.sin(u * 19 + t * 2.3 + 2 * Math.sin(t * 0.7 + u * 5));
        heat[(fh - 1) * fw + x] = sstep(0.1, 0.3, u) * sstep(0.92, 0.72, u) * tongue * (0.8 + 0.2 * Math.random());
      }
      for (let y = 0; y < fh - 1; y++) for (let x = 0; x < fw; x++) {
        const xx = Math.min(fw - 1, Math.max(0, x + (Math.random() * 3 | 0) - 1));
        heat[y * fw + xx] = Math.max(0, heat[(y + 1) * fw + x] - Math.random() * cool);
      }
    }
    const fl = 0.85 + 0.1 * Math.sin(t * 9.1) + 0.05 * Math.sin(t * 23.7);   // flicker of the firelight
    for (let y = 0; y < fh; y++) for (let x = 0; x < fw; x++) {
      const q = heat[y * fw + x], c = c0 + x, r = r0 + y;
      if (q > 0.13 && inOpening(g.u(c), g.v(r))) g.put(c, r, 3, FIRE(q), hsl(4 + 50 * q, 1, Math.min(0.92, 0.12 + 0.6 * q + (q > 0.85 ? 0.2 : 0))));
    }
    const light = (x, y) => fl / (1 + (x * x + (y + 0.6) ** 2) * 2.5);

    g.scan(-0.95, -1.04, 0.95, 0.78, (c, r, x, y) => {
      // stockings: a knitted leg and foot under a fluffy cuff, each swinging on its hook
      for (let k = 0; k < 3; k++) {
        const th = 0.06 * Math.sin(t * 1.3 + k * 2.1), dx = x - (k - 1) * 0.47, dy = 0.41 - y;
        const lx = dx * Math.cos(th) - dy * Math.sin(th), ly = dx * Math.sin(th) + dy * Math.cos(th);
        if (Math.abs(lx) < 0.072 && ly > -0.005 && ly < 0.075) return g.put(c, r, 1, [AT, AMP, PCT, O][hash(c * 3.1 + r) * 4 | 0], hsl(40, 0.2, 0.62 + 0.25 * hash(c + r * 9.7)));
        const foot = ((lx - 0.035) / 0.1) ** 2 + ((ly - 0.27) / 0.06) ** 2 < 1;
        if (foot || (Math.abs(lx) < 0.06 && ly > 0 && ly < 0.27)) {
          const cap = (lx > 0.085 || lx < -0.035) && ly > 0.25, stripe = k === 1 && ((ly * 22) | 0) % 2;
          const s = (0.55 + 0.45 * Math.cos(Math.min(1, Math.abs(lx) / 0.11) * 1.5)) * (0.6 + 0.6 * light(x, y));
          return g.put(c, r, 1, KNIT(s), cap || stripe ? hsl(40, 0.2, 0.25 + 0.5 * s) : hsl(k === 1 ? 135 : 355, 0.7, 0.1 + 0.32 * s));
        }
      }
      // a garland in swags under the mantel shelf
      const sw = 0.415 - 0.065 * Math.sin(Math.PI * (((x + 0.9) / 0.3) % 1));
      if (Math.abs(x) < 0.9 && Math.abs(y - sw) < 0.017) return g.put(c, r, 1.5, [TILDE, PCT, AMP][hash(c + r * 3.3) * 3 | 0], hsl(130, 0.5, 0.12 + 0.18 * hash(c * 1.7 + r)));
      // presents on the mantel, wrapped with a ribbon
      for (const [px, pw, ph, hue] of [[-0.72, 0.07, 0.11, 355], [-0.58, 0.05, 0.07, 130], [0.66, 0.06, 0.09, 215]]) {
        if (Math.abs(x - px) < pw && y > 0.52 && y < 0.52 + ph) {
          const rib = Math.abs(x - px) < 0.012 || Math.abs(y - 0.52 - ph * 0.55) < 0.012;
          return g.put(c, r, 2, rib ? EQ : HASH, rib ? hsl(46, 0.9, 0.55) : hsl(hue, 0.7, 0.2 + 0.15 * (1 - (x - px) / pw)));
        }
      }
      if (Math.abs(x) < 0.9 && y > 0.42 && y < 0.52) {          // the mantel shelf
        const s = y > 0.505 ? 0.8 : 0.45 + 0.2 * Math.sin(x * 40 + Math.sin(x * 7) * 3);
        return g.put(c, r, 2, y > 0.505 ? US : EQ, hsl(28, 0.55, 0.08 + 0.3 * s));
      }
      for (const [ax, ay, bx, by, rad] of LOGS) {               // logs, with embers glowing in the bark
        const [d, k] = capsule(x, y, ax, ay, bx, by);
        if (d < rad) {
          const ember = hash(c * 5.3 + r * 1.9) > 0.8 && y > ay + (by - ay) * k;
          const top = y > ay + (by - ay) * k + rad * 0.4;
          return g.put(c, r, 2, ember ? STAR : top ? TILDE : EQ, ember ? hsl(20, 1, 0.3 + 0.3 * fl * hash(c + Math.floor(t * 6))) : hsl(top ? 22 : 28, 0.5, 0.12 + 0.22 * (1 - d / rad) + (top ? 0.12 * fl : 0)));
        }
      }
      if (Math.abs(x) < 0.95 && y < -0.92) return g.put(c, r, 4, EQ, hsl(30, 0.08, 0.1 + 0.3 * light(x, y)));   // the hearth stone
      if (Math.abs(x) > 0.78 || y > 0.42 || y < -0.92) return;
      // bricks: staggered rows; inside the opening they are sooty and only lit by the fire
      const row = Math.floor((y + 1.1) / 0.07), fx = ((x + 1 + (row & 1) * 0.095) % 0.19) / 0.19, fy = ((y + 1.1) % 0.07) / 0.07;
      const id = row * 31 + Math.floor((x + 1 + (row & 1) * 0.095) / 0.19), lit = light(x, y), back = inOpening(x, y);
      const l = back ? 0.02 + 0.3 * lit : 0.09 + 0.4 * lit * (0.75 + 0.5 * hash(id));
      if (fy < 0.2) g.put(c, r, 5, US, hsl(30, 0.12, l * 0.8));
      else if (fx < 0.05) g.put(c, r, 5, BAR, hsl(30, 0.12, l * 0.8));
      else g.put(c, r, 5, BRICK(0.25 + l * 1.5), hsl(8 + 14 * hash(id), back ? 0.3 : 0.6, l));
    });

    // lights on the garland, twinkling one after another
    for (let j = 0; j <= 24; j++) {
      const x = -0.9 + j * 0.075, y = 0.415 - 0.065 * Math.sin(Math.PI * (((x + 0.9) / 0.3) % 1)) - 0.02, tw = 0.5 + 0.5 * Math.sin(t * 2.2 - j * 0.9);
      const col = hsl(BULB[j % 4], 0.9, 0.3 + 0.4 * tw), c = g.c(x), r = g.r(y);
      g.put(c, r, 1.4, O, col); g.glow(c, r, col, 0.25 * tw);
    }
    // sparks rising from the fire
    for (let k = 0; k < 24; k++) {
      const life = 1.2 + hash(k) * 1.4, ph = t / life + hash(k + 0.2), n = Math.floor(ph), e = ph - n;
      const x = (hash(k * 7 + n) - 0.5) * 0.5 + 0.04 * Math.sin(e * 6 + k), y = -0.7 + e * (0.5 + 0.3 * hash(k + n));
      if (inOpening(x, y)) g.put(g.c(x), g.r(y), 2.5, e < 0.6 ? STAR : DOT, hsl(35, 1, 0.75 - 0.4 * e));
    }
    halo(g, 0, -0.55, 0.75, hsl(25, 1, 0.5), 0.1 * fl);
    halo(g, 0, -0.72, 0.35, hsl(35, 1, 0.55), 0.18 * fl);
  });
}
