// Wreath: a 3D pine wreath with red berries, gold baubles and a big ribbon bow, hanging on a ribbon and turning
// gently. A string of lights wound round it plays patterns: chasing, twinkling, alternating and a colour wheel.
import { glyphs, hsl, surface, stars } from '../ascii.mjs';
import { message, stage, camera, ramp, hash, halo, bow, TAU } from '../theme.mjs';

const RR = 0.58, TR = 0.16, TOP = 1.3;                     // ring radius, tube radius, where its ribbon is tied
const NEEDLE = glyphs("/\\|-',`"), SHINE = ramp('.:;oO0@'), [AT, O, BAR] = glyphs('@o|'), PALETTE = [0, 45, 130, 210, 300];
const BERRIES = Array.from({ length: 9 }, (_, k) => k / 9 * TAU + 0.35).flatMap(a => [[-0.04, 0.02], [0.035, 0.03], [0, -0.035]].map(([dr, da]) =>
  [Math.cos(a + da) * (RR + dr), Math.sin(a + da) * (RR + dr), -TR - 0.01]));
const GOLD = [0.9, 2.3, 3.9, 5.3].map(a => [Math.cos(a) * (RR + 0.06), Math.sin(a) * (RR + 0.06), -TR + 0.01]);

export default function wreath(text) {
  message(text, 0, 140, ['*  o  *  o  *  o  *', '( @ )']);
  const pine = surface((u, v) => {                          // a ring of needles, bushy and uneven
    const a = u * TAU, b = v * TAU, bump = 0.5 + 0.5 * Math.sin(u * 311 + Math.sin(v * 17) * 2) * Math.sin(v * 23 + u * 97);
    const r = TR * (0.8 + 0.5 * bump), R = RR + r * Math.cos(b);
    return [Math.cos(a) * R, Math.sin(a) * R, r * Math.sin(b)];
  }, 900, 40, 1);
  pine.forEach((p, k) => { p.h = NEEDLE[hash(k * 0.7) * NEEDLE.length | 0]; p.u = hash(k * 1.3); });
  const g = stage(150, draw, 4), sky = stars(g, 0.003), c = camera(g, 8, 0.05);

  const needles = (p, i) => {
    const s = 0.12 + 0.75 * c.dif, frost = c.ny > 0.55 && p.u > 0.72;   // frost on the upward tips
    g.set(i, c.Z, p.h, frost ? hsl(190, 0.25, 0.35 + 0.45 * s) : hsl(118 + 30 * p.u, 0.55, 0.07 + 0.38 * s));
  };
  const berry = i => g.set(i, c.Z, c.spec ** 30 > 0.5 ? AT : SHINE(0.2 + 0.7 * c.dif), hsl(356, 0.85, c.spec ** 30 > 0.5 ? 0.85 : 0.15 + 0.4 * c.dif));
  const gold = i => { const s = 0.15 + 0.5 * c.dif + 0.6 * c.spec ** 25; g.set(i, c.Z, SHINE(s), hsl(44, 0.85, 0.12 + 0.6 * Math.min(1, s))); };

  function draw(g, t) {
    sky(t);
    for (let j = 0; j < 9; j++)                               // soft lights far behind
      halo(g, -1.5 + 3 * hash(j), -1 + 2 * hash(j + 0.4), 0.16, hsl(PALETTE[j % 5], 0.9, 0.5), 0.04 * (0.6 + 0.4 * Math.sin(t * 0.6 + j * 2)));
    halo(g, 0, 0, 1.1, hsl(30, 0.8, 0.4), 0.05);
    const th = 0.035 * Math.sin(t * 0.9);
    c.set(0.28 * Math.sin(t * 0.45), th, 0, TOP);
    // the ribbon it hangs from
    c.proj(0, RR + TR * 0.5, 0.02); const ax = c.X, ay = c.Y; c.proj(0, TOP, 0.02);
    for (let r = Math.min(ay, c.Y); r <= Math.max(ay, c.Y); r++) {
      const k = (r - ay) / (c.Y - ay || 1), x = Math.round(ax + (c.X - ax) * k);
      for (let d = -2; d <= 2; d++) g.put(x + d, r, 0.3, BAR, hsl(356, 0.8, 0.28 + 0.06 * (2 - Math.abs(d))));
    }
    c.draw(pine, needles);
    for (const [x, y, z] of BERRIES) c.ball(x, y, z, 0.03, berry);
    for (const [x, y, z] of GOLD) c.ball(x, y, z, 0.045, gold);
    // the lights, wound seven times round the ring; the pattern changes every 7 s
    const mode = Math.floor(t / 7) % 4, N = 40;
    for (let j = 0; j < N; j++) {
      const a = j / N * TAU, b = a * 7, R = RR + TR * 1.4 * Math.cos(b);
      const lx = Math.cos(a) * R, ly = Math.sin(a) * R, lz = TR * 1.4 * Math.sin(b);
      let on, hue = PALETTE[j % 5];
      if (mode === 0) on = ((j - Math.floor(t * 6)) % 5 + 5) % 5 < 2 ? 1 : 0.15;
      else if (mode === 1) on = 0.5 + 0.5 * Math.sin(t * 3 + j * 2.3);
      else if (mode === 2) on = (j + Math.floor(t * 2)) % 2 ? 1 : 0.15;
      else { on = 1; hue = (j / N * 360 + t * 90) % 360; }
      const col = hsl(hue, 0.9, 0.25 + 0.5 * on), hot = hsl(hue, 0.6, 0.45 + 0.45 * on);
      c.ball(lx, ly, lz, 0.03, i => g.set(i, c.Z, c.spec > 0.9 ? AT : O, c.spec > 0.9 ? hot : col));
      c.proj(lx, ly, lz);
      if (c.Z < 0.05) g.glow(c.X, c.Y, col, 0.35 * on);
    }
    c.proj(0, -RR - 0.02, -TR - 0.05);                         // the bow, tied at the bottom
    bow(g, g.u(c.X), g.v(c.Y), 0.6, th, 356, c.Z - 0.2, t);
  }
}
