// Aurora: the northern lights ripple over snowy mountains and a pine forest, mirrored in a still lake, with a
// lit cabin on the shore. The curtains are rays hanging from wavy bright edges, green below and violet above.
import { glyphs, hsl, stars } from '../ascii.mjs';
import { message, stage, ramp, hash, sstep } from '../theme.mjs';

const SHORE = 0.62, LAKE = 0.64, GAP = 0.018;            // as fractions of the screen height, from the top
const RAYS = ramp(".'`:;!|"), ROCK = ramp(':;=+'), [US, MINUS, TILDE, EQ, HASH, BAR, CARET] = glyphs('_-~=#|^');
const ridge = X => 0.6 - 0.07 * Math.abs(Math.sin(X * 1.9 + 0.6)) - 0.035 * Math.abs(Math.sin(X * 4.7 + 2)) - 0.01 * Math.abs(Math.sin(X * 13 + 1));

export default function aurora(text) {
  message(text, 150, 190, ['.  *  .   *   .  *  .', '^^  ^^^  ^^']);
  let edge = [], ray = [], rid, cols = 0;
  const g = stage(140, draw, 20), sky = stars(g, 0.004);

  // which pine (if any) covers (X, Y), and how near its edge: trees stand in a row along the shore
  function tree(X, Y) {
    if (Y < SHORE - 0.11 || Y > SHORE) return -1;           // trees are at most 0.11 tall
    const i0 = Math.floor(X / GAP);
    for (let i = i0 - 3; i <= i0 + 3; i++) {
      const tx = (i + 0.5 * hash(i)) * GAP, h = 0.03 + 0.08 * hash(i + 0.3) ** 2, top = SHORE - h;
      if (Y < top || Y > SHORE) continue;
      const w = (Y - top) * 0.3 * (0.62 + 0.38 * (((Y - top) / 0.016) % 1));   // tiers of branches
      if (Math.abs(X - tx) < w) return 1 - Math.abs(X - tx) / w;
    }
    return -1;
  }

  function draw(g, t) {
    sky(t);
    const H = g.h, wide = innerWidth > 760;
    if (cols !== g.cols) { cols = g.cols; edge = [0, 1, 2].map(() => new Float32Array(cols)); ray = [0, 1, 2].map(() => new Float32Array(cols)); rid = new Float32Array(cols); }
    for (let c = 0; c < cols; c++) {                         // each curtain's lower edge and ray brightness, per column
      const X = (c + 0.5) * g.cw / H; rid[c] = ridge(X);
      const keep = wide ? 0.3 + 0.7 * sstep(0.3, 0.6, c / cols) : 1;   // dimmer behind the words
      for (let k = 0; k < 3; k++) {
        edge[k][c] = 0.27 + 0.07 * k + 0.07 * Math.sin(X * 2.3 + t * 0.05 * (k + 1) + k * 1.7) + 0.03 * Math.sin(X * 6.1 - t * 0.09 + k * 2.3) + 0.012 * Math.sin(X * 17 + t * 0.3 + k);
        const s = 0.55 + 0.45 * Math.sin(X * 260 + 4 * Math.sin(X * 11 + t * 0.35 + k) + t * 0.8 * (k % 2 ? 1 : -1));
        ray[k][c] = s * s * (0.45 + 0.55 * Math.sin(X * 3.7 - t * 0.4 + k * 2) ** 2) * keep * [1.3, 1, 0.75][k];
      }
    }
    const light = (c, Y) => {                                // aurora brightness and colour at a column and height
      let I = 0, hd = 0;
      for (let k = 0; k < 3; k++) {
        const h = edge[k][c] - Y;
        if (h < -0.006) continue;
        const i = Math.exp(-Math.max(0, h) / 0.16) * sstep(-0.006, 0.01, h) * ray[k][c];
        if (i > I * 0.6) hd = h;
        I += i;
      }
      return [Math.min(1, I), 135 + 155 * sstep(0.01, 0.2, hd)];
    };
    const cabin = 0.8 * g.w / H;
    for (let r = 0; r < g.rows; r++) {
      const Y = (r + 0.5) * g.ch / H;
      for (let c = 0; c < g.cols; c++) {
        const X = (c + 0.5) * g.cw / H, m = rid[c];
        if (Y > LAKE) {                                      // the lake: a rippled mirror of the sky, darker
          const Ym = 2 * LAKE - Y, cc = Math.min(cols - 1, Math.max(0, c + Math.round(Math.sin(Y * 260 + t * 1.2) * 1.5)));
          if (Math.abs(X - cabin) < 0.004 && Ym > SHORE - 0.04) { g.put(c, r, 5, BAR, hsl(40, 0.9, 0.3 + 0.15 * Math.sin(t * 3 + Y * 90))); continue; }
          if (Ym > m || tree(X, Ym) >= 0) { g.put(c, r, 5, TILDE, hsl(220, 0.3, 0.05)); continue; }
          const [I, hue] = light(cc, Ym);
          if (I > 0.04) g.put(c, r, 5, I > 0.45 ? EQ : I > 0.2 ? TILDE : MINUS, hsl(hue, 0.8, 0.05 + 0.3 * I));
          continue;
        }
        if (Y > SHORE) { g.put(c, r, 5, US, hsl(190, 0.25, 0.22 + 0.25 * light(c, 0.3)[0])); continue; }   // snowy shore
        if (Math.abs(X - cabin) < 0.028 && Y > SHORE - 0.045) {   // the cabin: log walls, a snowy roof, a lit window
          const roof = SHORE - 0.045 + Math.abs(X - cabin) * 0.75;
          if (Y < roof) continue;
          const win = Math.abs(X - cabin - 0.008) < 0.005 && Math.abs(Y - SHORE + 0.015) < 0.005;
          g.put(c, r, 3, win ? HASH : Y < roof + 0.006 ? CARET : EQ, win ? hsl(40, 1, 0.6) : Y < roof + 0.006 ? hsl(200, 0.2, 0.7) : hsl(25, 0.4, 0.12));
          if (win) g.glow(c, r, hsl(40, 1, 0.5), 0.15);
          continue;
        }
        const tr = tree(X, Y);
        if (tr >= 0) { g.put(c, r, 3, tr < 0.3 ? CARET : HASH, tr < 0.3 ? hsl(175, 0.3, 0.2 + 0.3 * light(c, 0.3)[0]) : hsl(195, 0.45, 0.07)); continue; }
        if (Y > m) {                                         // mountains: rock, with snow on the tops lit by the sky
          const snow = Y - m < 0.015 + 0.03 * hash(Math.floor(X * 60)), lit = light(c, 0.3)[0];
          g.put(c, r, 4, snow ? CARET : ROCK(0.4 + 0.3 * Math.sin(X * 40 + Y * 30)), snow ? hsl(170, 0.25, 0.3 + 0.4 * lit) : hsl(225, 0.2, 0.12 + 0.1 * lit));
          continue;
        }
        const [I, hue] = light(c, Y);
        if (I < 0.04) continue;
        const col = hsl(hue, 0.85, 0.06 + 0.6 * I);
        g.put(c, r, 10, RAYS(I), col);
        if (!(c & 3) && !(r & 3)) g.glow(c, r, col, I * 0.22);
      }
    }
  }
}
