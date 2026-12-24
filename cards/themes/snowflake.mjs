// Snowflake: a giant six-armed snowflake grows from a seed crystal, branch by branch, then turns slowly and glitters.
// After a while it melts into sparkles, and a new, different one grows.
import { glyphs, hsl, stars } from '../ascii.mjs';
import { message, stage, orient, hash, sstep, halo, TAU } from '../theme.mjs';

const P = 24, W = Math.PI / 3, SPEED = 0.2;               // seconds per flake; one arm's sector; growth in units per second
const [STAR, PLUS, MID, DOT] = glyphs('*+·.');
const segDist = (x, y, ax, ay, bx, by) => {
  const vx = bx - ax, vy = by - ay, k = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy || 1)));
  return Math.hypot(x - ax - vx * k, y - ay - vy * k);
};

// one arm in its own frame (along +x), as segments [x0, y0, x1, y1, birth, width]; birth = how far growth has to
// travel to reach its root. Branches stay inside the arm's 30° half-sector, so mirroring it 12 times never overlaps.
export function crystal(seed) {
  const r = k => hash(seed * 31.7 + k);
  const segs = [[0, 0, 0.92, 0, 0, 0.024]], n = 4 + (r(1) * 3 | 0);
  for (let k = 0; k < n; k++) {
    const s = 0.2 + (k + 0.3 + 0.5 * r(k + 2)) / n * 0.64;
    const len = Math.min(s * 0.85, (0.1 + 0.32 * r(k + 9)) * (1 - 0.6 * ((s - 0.5) / 0.5) ** 2));
    segs.push([s, 0, s + len * Math.cos(W), len * Math.sin(W), s, 0.016]);
    if (len > 0.14) for (const f of [0.4, 0.7]) {         // twigs off each long branch, parallel to the arm
      const px = s + f * len * Math.cos(W), py = f * len * Math.sin(W);
      segs.push([px, py, px + (1 - f) * len * (0.4 + 0.4 * r(k * 5 + f * 10)), py, s + f * len, 0.011]);
    }
  }
  return segs;
}

export default function snowflake(text) {
  message(text, 192, 212, ['*  ·  *  ·  *  ·  *', '\\|/  -*-  /|\\']);
  for (let s = 0; s < 20; s++) console.assert(crystal(s).every(([, , x1, y1]) => Math.atan2(y1, x1) <= W / 2 + 1e-9), 'snowflake branch leaves its sector');
  let seed = -1, segs = [];
  const g = stage(150, draw, 14), sky = stars(g, 0.003);

  function draw(g, t) {
    sky(t);
    if (Math.floor(t / P) !== seed) { seed = Math.floor(t / P); segs = crystal(seed); }
    const tau = t % P, G = tau * SPEED, fade = 1 - sstep(19, 21.5, tau), rot = t * 0.06, plate = 0.1 * sstep(0, 0.5, tau);
    if (fade > 0) g.scan(-1, -1, 1, 1, (c, r, x, y) => {
      const rho = Math.hypot(x, y);
      if (rho > 0.98 || hash(c * 1.3 + r * 7.1) > fade + 0.05) return;   // melting: cells drop away
      const th = ((Math.atan2(y, x) - rot) % TAU + TAU) % TAU, k = Math.floor(th / W), loc = th - k * W, mir = loc > W / 2, a = mir ? W - loc : loc;
      const px = rho * Math.cos(a), py = rho * Math.sin(a), turn = rot + k * W;
      let best = 1, dir = 0;
      for (const [x0, y0, x1, y1, birth, w] of segs) {
        const L = Math.hypot(x1 - x0, y1 - y0), grown = Math.min(1, (G - birth) / L);
        if (grown <= 0) continue;
        const d = segDist(px, py, x0, y0, x0 + (x1 - x0) * grown, y0 + (y1 - y0) * grown) / (w * (1 - 0.35 * Math.min(1, rho)));
        if (d < best) { best = d; dir = Math.atan2(y1 - y0, x1 - x0); }
      }
      const hx = px * 0.866 + py * 0.5;                    // distance across the hexagonal plate in the middle
      if (best >= 1 && hx < plate * 0.866) {
        const rim = Math.abs(hx - plate * 0.866) < 0.008 || Math.abs(hx - plate * 0.5) < 0.006;
        return g.put(c, r, 2, rim ? orient(turn + (mir ? W - 2 * W : 2 * W)) : DOT, hsl(200, 0.5, (rim ? 0.75 : 0.35) * fade));
      }
      if (best >= 1) return;
      const s = 1 - best, tw = hash(c * 7.3 + r * 3.1 + Math.floor(t * 4));
      if (tw > 0.985) { g.glow(c, r, hsl(200, 0.6, 0.7), 0.4); return g.put(c, r, 1, STAR, hsl(190, 0.3, 0.95)); }
      g.put(c, r, 2, orient(turn + (mir ? W - dir : dir)), hsl(192 + 28 * rho + 8 * Math.sin(t + rho * 6), 0.65, (0.3 + 0.6 * s) * fade));
    });
    if (tau > 18.5) for (let j = 0; j < 90; j++) {            // the melt: sparkles drifting out and away
      const e = (tau - 18.5) / 5.5, a = hash(j + seed) * TAU + rot, r0 = 0.15 + 0.8 * hash(j * 3 + seed), rr = r0 + e * (0.3 + 0.4 * hash(j));
      const x = Math.cos(a) * rr, y = Math.sin(a) * rr - e * e * 0.3, tw = Math.sin(t * 8 + j);
      if (e < 1) g.put(g.c(x), g.r(y), 1.5, tw > 0.5 ? STAR : tw > 0 ? PLUS : MID, hsl(195, 0.5, (0.4 + 0.5 * Math.abs(tw)) * (1 - e)));
    }
    halo(g, 0, 0, 1.15, hsl(205, 0.7, 0.45), 0.07 * fade * Math.min(1, G));
  }
}
