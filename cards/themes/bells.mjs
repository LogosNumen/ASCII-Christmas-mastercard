// Bells: two golden bells hang from a red bow and holly and swing out and back. Each time the clappers strike,
// rings of sound spread from the bells' mouths and sparkles fly.
import { glyphs, hsl, surface, stars } from '../ascii.mjs';
import { message, stage, camera, ramp, orient, hash, sstep, halo, bow, holly, TAU } from '../theme.mjs';

const H = 0.58, W = 2.2, A = 0.3, KNOT = [0, 0.86];       // bell height; swing speed and size; where the ribbons meet
const METAL = ramp('.:;i1tfLCG08@'), [STAR, PLUS, MID, BAR] = glyphs('*+·|');
const BODY = 1, INNER = 2, CROWN = 3;
const prof = h => 0.085 + 0.065 * h + 0.15 * h ** 4 + 0.03 * sstep(0.84, 1, h);   // radius from the crown (0) to the lip (1)
const BELLS = [[-0.45, 0.42], [0.45, 0.42]];              // where each crown hangs

export default function bells(text) {
  message(text, 44, 32, ['*  ·  *  ·  *  ·  *', 'ding ~ dong ~ ding']);
  const parts = BELLS.map(([bx, by]) => [
    surface((u, v) => { const a = u * TAU, r = prof(v); return [bx + Math.cos(a) * r, by - v * H, Math.sin(a) * r]; }, 170, 64, BODY),
    surface((u, v) => { const a = u * TAU, r = prof(v) * 0.9; return [bx + Math.cos(a) * r, by - v * H, Math.sin(a) * r]; }, 120, 30, INNER),
    surface((u, v) => { const a = u * TAU, r = prof(0) * Math.sin(v * Math.PI / 2); return [bx + Math.cos(a) * r, by + 0.05 * Math.cos(v * Math.PI / 2), Math.sin(a) * r]; }, 80, 10, CROWN),
  ]);
  const g = stage(150, draw, 5), sky = stars(g, 0.003), c = camera(g, 8, 0.12);
  console.assert(parts.flat(2).every(p => Number.isFinite(p.x + p.y + p.z)), 'bell geometry broken');

  const gold = (p, i) => {
    const ry = -2 * c.nz * c.ny;                            // where the reflection points: bright above, dark below
    let s = 0.1 + 0.35 * c.dif + 0.45 * sstep(-0.3, 0.7, ry) + 0.6 * c.spec ** 40;
    if (p.k === INNER) s *= 0.35;
    if (p.k === BODY && [0.5, 0.56, 0.9].some(h => Math.abs(p.v - h) < 0.012)) s *= 0.55;   // rings cast into the bronze
    g.set(i, c.Z, METAL(s), hsl(44 - 8 * (1 - Math.min(1, s)), 0.85 - 0.3 * Math.max(0, s - 0.8), 0.08 + 0.62 * Math.min(1, s)));
  };

  function draw(g, t) {
    sky(t);
    for (let j = 0; j < 9; j++)
      halo(g, -1.5 + 3 * hash(j), -1 + 2 * hash(j + 0.4), 0.15, hsl(30 + 25 * hash(j + 0.1), 0.9, 0.5), 0.045 * (0.6 + 0.4 * Math.sin(t * 0.7 + j * 2)));
    halo(g, 0, 0.1, 0.9, hsl(42, 0.8, 0.45), 0.05);
    BELLS.forEach(([bx, by], k) => {                         // they swing nearly together; strikes come at the ends of each swing
      const ph = W * t - k * 0.4, last = Math.floor((ph - Math.PI / 2) / Math.PI), th = A * Math.sin(ph), mx = bx + Math.sin(th) * H, my = by - Math.cos(th) * H;
      // the ribbon up to the bow
      for (let s = 0; s <= 1; s += 0.01) {
        const x = bx + (KNOT[0] - bx) * s, y = by + 0.05 + (KNOT[1] - by - 0.05) * s;
        g.put(g.c(x), g.r(y), 0.5, orient(Math.atan2(KNOT[1] - by, KNOT[0] - bx)), hsl(356, 0.8, 0.32));
      }
      c.set(0, th, bx, by + 0.05);
      for (const part of parts[k]) c.draw(part, gold);
      c.set();                                               // the clapper lags behind the bell, showing under the lip
      const tc = th * 0.45, L = H + 0.035;
      c.ball(bx + Math.sin(tc) * L, by + 0.05 - Math.cos(tc) * L, 0, 0.045, i => g.set(i, c.Z, METAL(0.2 + 0.6 * c.dif), hsl(35, 0.6, 0.12 + 0.35 * c.dif)));
      for (const n of [last, last - 1]) {                    // rings of sound and sparkles from each strike
        const age = t - (Math.PI / 2 + n * Math.PI + k * 0.4) / W;
        if (age < 0 || age > 1.6) continue;
        const rho = 0.12 + age * 0.55, fade = 1 - age / 1.6;
        for (let a = 0; a < TAU; a += 0.02) {
          const x = mx + Math.cos(a) * rho, y = my + Math.sin(a) * rho * 0.7;
          g.put(g.c(x), g.r(y), 1, orient(a + Math.PI / 2), hsl(46, 0.8, 0.2 + 0.5 * fade));
        }
        for (let j = 0; j < 12; j++) {
          const a = hash(j + n * 13 + k * 7) * TAU, sp = 0.3 + 0.4 * hash(j + n), x = mx + Math.cos(a) * sp * age, y = my + Math.sin(a) * sp * age - 0.3 * age * age;
          g.put(g.c(x), g.r(y), 0.8, age < 0.5 ? STAR : PLUS, hsl(48, 1, 0.4 + 0.5 * fade));
        }
      }
    });
    bow(g, KNOT[0], KNOT[1], 0.55, 0, 356, -1, t);
    holly(g, -0.2, KNOT[1] + 0.02, 0.24, 2.75, -0.5);
    holly(g, 0.2, KNOT[1] + 0.02, 0.24, 0.4, -0.5);
  }
}
