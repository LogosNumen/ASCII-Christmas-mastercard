// Snowman: a 3D snowman in a top hat and striped scarf, looking about under a crescent moon. Now and then he waves
// a twig arm; the end of his scarf flaps in the breeze and frost glints on the snow.
import { glyphs, hsl, surface, stars } from '../ascii.mjs';
import { message, stage, camera, ramp, orient, hash, sstep, halo, clamp01, TAU } from '../theme.mjs';

const SNOW = ramp('.:-=+*%#@'), PACK = ramp('.,:;i1tfLCG08@'), [STAR, BAR, EQ, HASH, AT] = glyphs('*|=#@');
const HAT = 1, CARROT = 2, TWIG = 3, SCARF = 4, TAIL = 5, GROUND = 6;
const BALLS = [[-0.52, 0.42], [0.07, 0.31], [0.53, 0.21]];   // centre height and radius, bottom to top
const onBall = (x, y, [cy, r]) => -Math.sqrt(Math.max(0, r * r - x * x - (y - cy) ** 2));   // z of its front at (x, y)
const PROFILE = [[0, 0.7], [0.235, 0.7], [0.24, 0.72], [0.14, 0.725], [0.14, 0.99], [0, 0.995]];   // the hat, turned on a lathe
const LENS = PROFILE.map((p, i) => i ? Math.hypot(p[0] - PROFILE[i - 1][0], p[1] - PROFILE[i - 1][1]) : 0).map((d, i, a) => a.slice(0, i + 1).reduce((s, x) => s + x));
const LT = LENS.at(-1), BAND = [LENS[3] / LT, (LENS[3] + 0.06) / LT];

function lathe(v) {
  const L = v * LT;
  let i = 1;
  while (i < LENS.length - 1 && LENS[i] < L) i++;
  const k = (L - LENS[i - 1]) / (LENS[i] - LENS[i - 1] || 1), a = PROFILE[i - 1], b = PROFILE[i];
  return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k];
}

export default function snowman(text) {
  message(text, 205, 225, ['*  .  *  .  *  .  *', '( : )']);
  const tilt = 0.16, ct = Math.cos(tilt), st = Math.sin(tilt);
  const hat = surface((u, v) => {
    const [r, y] = lathe(v), x = Math.cos(u * TAU) * r, z = Math.sin(u * TAU) * r, dy = y - 0.7;
    return [x * ct - dy * st, 0.7 + x * st + dy * ct, z];          // cocked a little to one side
  }, 200, 90, HAT);
  const carrot = surface((u, v) => { const r = 0.036 * (1 - v) + 0.002, a = u * TAU; return [r * Math.cos(a), 0.515 + r * Math.sin(a) - 0.04 * v, -0.19 - 0.24 * v]; }, 48, 30, CARROT);
  const scarf = surface((u, v) => { const a = u * TAU, R = 0.17 + 0.045 * Math.cos(v * TAU); return [Math.cos(a) * R, 0.345 + 0.045 * Math.sin(v * TAU), Math.sin(a) * R]; }, 220, 24, SCARF);
  const ground = surface((u, v) => { const a = u * TAU, rho = 1.05 * v; return [Math.cos(a) * rho, -0.86 + 0.05 * (1 - v * v) + 0.012 * Math.sin(a * 23) * v, Math.sin(a) * rho]; }, 240, 48, GROUND);
  const coal = [[-0.07, 0.6], [0.07, 0.6], ...[-2, -1, 0, 1, 2].map(j => [0.045 * j, 0.455 + 0.008 * j * j])].map(([x, y]) => [x, y, onBall(x, y, BALLS[2]) - 0.005])
    .concat([0.18, 0.07, -0.04].map(y => [0, y, onBall(0, y, BALLS[1]) - 0.008]));
  const arms = [], tail = [];
  const g = stage(150, draw, 3), sky = stars(g, 0.003), c = camera(g, 7, 0.22);
  console.assert(hat.every(p => Number.isFinite(p.x + p.y + p.z)) && coal.every(p => p[2] < 0), 'snowman geometry broken');

  function twig(at, ax, ay, ang, len) {                      // one stick of an arm, thinning to its tip
    const bx = ax + Math.cos(ang) * len, by = ay + Math.sin(ang) * len, nx = -Math.sin(ang), ny = Math.cos(ang), gl = orient(ang);
    surface((u, v) => { const r = 0.016 * (1 - 0.6 * u), a = v * TAU; return [ax + (bx - ax) * u + nx * r * Math.cos(a), ay + (by - ay) * u + ny * r * Math.cos(a), 0.02 + r * Math.sin(a)]; }, 40, 6, TWIG, 0, arms, at);
    for (let k = at; k < at + 41 * 7; k++) arms[k].h = gl;
    return [bx, by];
  }

  function shade(p, i) {
    let s, gl, col;
    if (p.k === HAT) {
      const band = p.v > BAND[0] && p.v < BAND[1];
      s = band ? 0.25 + 0.6 * c.dif : 0.12 + 0.35 * c.dif + 0.6 * c.spec ** 16;
      gl = PACK(s); col = band ? hsl(355, 0.8, 0.12 + 0.4 * s) : hsl(225, 0.25, 0.05 + 0.5 * s);
    } else if (p.k === CARROT) { s = 0.2 + 0.7 * c.dif; gl = (p.v * 9) % 1 < 0.2 ? EQ : SNOW(s); col = hsl(24, 0.95, 0.15 + 0.4 * s); }
    else if (p.k === TWIG) { gl = p.h; col = hsl(25, 0.45, 0.12 + 0.28 * c.dif); }
    else if (p.k === SCARF || p.k === TAIL) {
      s = 0.25 + 0.65 * c.dif;
      const stripe = Math.floor(p.u * (p.k === SCARF ? 24 : 8)) % 3;
      gl = p.k === TAIL && p.u > 0.93 ? BAR : SNOW(s); col = stripe === 1 ? hsl(45, 0.3, 0.2 + 0.55 * s) : hsl(stripe ? 140 : 355, 0.75, 0.08 + 0.38 * s);
    } else {
      s = (0.12 + 0.55 * c.dif) * (p.v < 0.4 ? 0.55 + 0.45 * p.v / 0.4 : 1);   // his shadow round his base
      if (hash(i * 0.37 + Math.floor(g.t * 3)) > 0.996) { g.set(i, c.Z, STAR, hsl(200, 0.4, 0.9)); return; }
      gl = SNOW(s * 0.8); col = hsl(215, 0.35, 0.06 + 0.5 * s);
    }
    g.set(i, c.Z, gl, col);
  }
  const snowBall = i => {                                    // packed snow: lumpy, blue in the shade, glinting
    const lump = 0.05 * Math.sin(c.mx * 25 + c.my * 17) * Math.sin(c.mz * 21 + c.my * 13);
    const s = clamp01(0.2 + 0.8 * c.dif + 0.12 * (1 + c.nz) ** 3 + lump);
    if (hash(i * 0.73 + Math.floor(g.t * 2.5)) > 0.997) return g.set(i, c.Z, STAR, hsl(200, 0.4, 0.95));
    g.set(i, c.Z, PACK(s), hsl(212, 0.4 - 0.3 * s, 0.1 + 0.82 * s));
  };

  function draw(g, t) {
    g.t = t;
    sky(t);
    // a crescent moon in the corner
    const mx = 0.95, my = 0.88;
    g.scan(mx - 0.13, my - 0.13, mx + 0.13, my + 0.13, (cc, r, x, y) => {
      const d = Math.hypot(x - mx, y - my), e = Math.hypot(x - mx - 0.05, y - my - 0.03);
      if (d < 0.12 && e > 0.11) g.put(cc, r, 1e7, d > 0.1 ? orient(Math.atan2(y - my, x - mx) + Math.PI / 2) : AT, hsl(50, 0.6, 0.55 + 0.3 * (e - 0.11) / 0.05));
    });
    halo(g, mx, my, 0.4, hsl(50, 0.5, 0.5), 0.06);

    const tau = t % 9, wave = sstep(0, 0.4, tau) * (1 - sstep(2.3, 2.7, tau));   // every 9 s he waves for a while
    c.set(0.5 * Math.sin(t * 0.35));
    for (const [cy, r] of BALLS) c.ball(0, cy, 0, r, snowBall);
    for (const [x, y, z] of coal) c.ball(x, y, z, 0.027, i => g.set(i, c.Z, c.spec > 0.95 ? AT : HASH, hsl(220, 0.1, 0.05 + 0.55 * c.spec ** 20)));
    let at = 0;
    twig(at, -0.27, 0.14, 2.55, 0.42); at += 287;               // left arm, with two little forks
    twig(at, -0.52, 0.3, 3.1, 0.12); at += 287;
    twig(at, -0.6, 0.36, 2.0, 0.1); at += 287;
    const th = 0.55 + 0.65 * wave + 0.3 * Math.sin(tau * 10) * wave, [ex, ey] = twig(at, 0.27, 0.14, th, 0.42); at += 287;   // right arm, waving
    twig(at, 0.27 + Math.cos(th) * 0.27, 0.14 + Math.sin(th) * 0.27, th - 0.55, 0.12); at += 287;
    twig(at, ex, ey, th + 0.45, 0.08);
    surface((s, v) => {                                       // the scarf's loose end, draped over his front and flapping
      const x = 0.07 + (v - 0.5) * 0.085 + 0.02 * Math.sin(s * 4 - t * 3) * s, y = 0.33 - 0.32 * s;
      return [x, y, onBall(x, y, BALLS[1]) - 0.025 - 0.035 * (1 + Math.sin(s * 5 - t * 4)) * s];
    }, 34, 10, TAIL, 0, tail, 0);
    for (const part of [hat, carrot, scarf, tail, arms, ground]) c.draw(part, shade);
  }
}
