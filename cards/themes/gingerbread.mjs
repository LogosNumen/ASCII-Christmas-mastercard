// Gingerbread: a gingerbread house with an iced roof dripping at the eaves, sweets on the ridge, glowing windows,
// candy canes and a chimney puffing smoke. Lights chase along the eaves, and a gingerbread man waves and hops.
import { glyphs, hsl, stars } from '../ascii.mjs';
import { message, stage, ramp, hash, sstep, halo } from '../theme.mjs';

const BAKE = ramp('.:;=+*#%'), ICE = ramp(".:'~*o@"), [O, AT, HASH, EQ, TILDE, DOT, CARET, BAR, PLUS, LP, RP, STAR] = glyphs('o@#=~.^|+()*');
const SWEET = [355, 130, 50, 200, 300];
const RIDGE = 0.7, EAVE = 0.08, HW = 0.56, OVER = 0.72;      // roof apex and eave heights; wall and roof half widths
const roofAt = x => EAVE + (RIDGE - EAVE) * (1 - Math.abs(x) / OVER);
const drip = x => 0.02 + 0.06 * hash(Math.floor(x * 40)) * (0.5 + 0.5 * Math.cos((x * 40 % 1) * Math.PI * 2 - Math.PI));   // icing hanging below the eave
const seg = (x, y, ax, ay, bx, by) => {
  const vx = bx - ax, vy = by - ay, k = Math.max(0, Math.min(1, ((x - ax) * vx + (y - ay) * vy) / (vx * vx + vy * vy)));
  return Math.hypot(x - ax - vx * k, y - ay - vy * k);
};
// a candy cane at x, its hook turning towards `dir`: white with red stripes
function cane(x, y, cx, dir) {
  const hx = cx + dir * 0.07, d = Math.hypot(x - hx, y + 0.25);
  if (Math.abs(x - cx) < 0.025 && y > -0.9 && y < -0.25) return (((y + x * 0.4) * 14) % 1 + 1) % 1 < 0.5;
  if (y > -0.25 && Math.abs(d - 0.07) < 0.025 && (x - hx) * dir < 0.07) return (Math.atan2(y + 0.25, x - hx) * 2.2 % 1 + 1) % 1 < 0.5;
  return null;
}

export default function gingerbread(text) {
  message(text, 28, 22, ['o  *  o  *  o  *  o', '(o)(o)(o)']);
  const g = stage(150, draw, 5), sky = stars(g, 0.003);

  // the gingerbread man: head, body, arms (one waving), legs, with icing eyes, smile, buttons and cuffs
  function man(x, y, t) {
    const tau = t % 7, hop = Math.max(0, Math.sin(Math.min(1, tau / 0.6) * Math.PI)) * 0.06, mx = 0.9, my = -0.55 + hop;
    const wave = tau > 2 && tau < 4.5 ? Math.sin((tau - 2) * 9) * 0.5 : 0;
    const dx = x - mx, dy = y - my;
    if (Math.hypot(dx, dy - 0.14) < 0.075) {
      if (Math.hypot(Math.abs(dx) - 0.025, dy - 0.155) < 0.011) return [AT, hsl(40, 0.2, 0.9)];
      if (Math.abs(Math.hypot(dx, dy - 0.135) - 0.035) < 0.008 && dy < 0.13) return [TILDE, hsl(40, 0.2, 0.9)];
      return [HASH, hsl(28, 0.65, 0.4)];
    }
    const armL = seg(dx, dy, -0.04, 0.03, -0.13, -0.03), armR = seg(dx, dy, 0.04, 0.03, 0.04 + 0.09 * Math.cos(0.5 + wave), 0.03 + 0.09 * Math.sin(0.5 + wave));
    const legL = seg(dx, dy, -0.03, -0.08, -0.06, -0.2), legR = seg(dx, dy, 0.03, -0.08, 0.06, -0.2);
    const body = Math.abs(dx) < 0.055 && dy > -0.1 && dy < 0.07;
    if (body || armL < 0.032 || armR < 0.032 || legL < 0.034 || legR < 0.034) {
      if (body && Math.abs(dx) < 0.012 && [0.03, -0.01, -0.05].some(b => Math.abs(dy - b) < 0.012)) return [O, hsl(SWEET[Math.round(dy * 50 + 5) % 5], 0.8, 0.55)];
      const cuff = [armL, armR, legL, legR].some(d => d < 0.034 && d > 0.02) && !body;
      return cuff ? [TILDE, hsl(40, 0.2, 0.85)] : [HASH, hsl(28, 0.65, 0.33 + 0.08 * Math.sin(dx * 40))];
    }
    return null;
  }

  function draw(g, t) {
    sky(t);
    g.scan(g.u(0), -1.25, g.u(g.cols - 1), 0.95, (c, r, x, y) => {
      const m = Math.abs(x - 0.9) < 0.18 && y > -0.8 && y < -0.25 && man(x, y, t);
      if (m) return g.put(c, r, 1, m[0], m[1]);
      if (y > -0.9 && y < -0.15) for (const [cx, dir] of [[-0.68, 1], [0.66, -1]]) {   // candy canes standing in the snow
        if (Math.abs(x - cx - dir * 0.07) > 0.1) continue;
        const k = cane(x, y, cx, dir);
        if (k !== null) return g.put(c, r, 1.5, k ? HASH : AT, k ? hsl(355, 0.85, 0.45) : hsl(0, 0.1, 0.88));
      }
      if (y < -0.78) {                                     // snow, with a path of gumdrops to the door
        const path = Math.abs(x) < 0.14 - (y + 0.78) * 0.25;
        if (path && hash(Math.floor(x * 30) + Math.floor(y * 30) * 31) > 0.55) return g.put(c, r, 3, O, hsl(SWEET[hash(Math.floor(x * 30) * 7 + Math.floor(y * 30)) * 5 | 0], 0.8, 0.5));
        return g.put(c, r, 6, hash(c * 5.1 + r * 3.7) > 0.8 ? DOT : TILDE, hsl(210, 0.25, 0.55 + 0.25 * sstep(-1.1, -0.78, y)));
      }
      // the chimney and its iced cap
      if (x > 0.26 && x < 0.38 && y < 0.72 && y > roofAt(x) - 0.02) return g.put(c, r, 4, y > 0.68 ? ICE(0.8) : HASH, y > 0.68 ? hsl(40, 0.15, 0.9) : hsl(10, 0.55, 0.3 + 0.1 * (((y * 25) | 0) % 2)));
      // the roof: thick icing along its edges, candy shingles in rows, sweets on the ridge, icing dripping at the eaves
      const rf = roofAt(x);
      if (Math.abs(x) < OVER && y <= rf + 0.035 && y > EAVE - drip(x)) {
        if (y > rf - 0.005 && Math.abs(x) < 0.66) {
          const k = Math.floor((x + 1) * 9);
          if (Math.hypot(((x + 1) * 9 % 1 - 0.5) / 9, y - rf - 0.012) < 0.028) return g.put(c, r, 3, O, hsl(SWEET[k % 5], 0.85, 0.5));
        }
        if (y > rf) return;
        if (rf - y < 0.04 || y < EAVE + 0.025) return g.put(c, r, 3, ICE(0.5 + 0.5 * hash(c + r * 3)), hsl(40, 0.12, 0.85));
        const row = Math.floor((rf - y) / 0.06), sx = ((x + row * 0.04) * 12 % 1 + 1) % 1;
        return g.put(c, r, 3, sx < 0.5 ? LP : RP, hsl([350, 120, 330][row % 3], 0.6, 0.35 + 0.25 * Math.sin(sx * Math.PI)));
      }
      if (Math.abs(x) < 0.08 && y > 0.25 && y < 0.45 && Math.hypot(x, y - 0.35) < 0.08) {   // round window in the gable
        const frame = Math.hypot(x, y - 0.35) > 0.06 || Math.abs(x) < 0.008 || Math.abs(y - 0.35) < 0.01;
        return g.put(c, r, 3, frame ? ICE(0.9) : HASH, frame ? hsl(40, 0.12, 0.9) : hsl(42, 1, 0.55 + 0.05 * Math.sin(t * 6)));
      }
      if (Math.abs(x) > HW || y > EAVE || y < -0.78) return;
      // the walls: windows with icing frames, an arched door, icing piped along the corners and the base
      if (Math.abs(x) > HW - 0.03 || y < -0.75) return g.put(c, r, 4, ICE(0.6 + 0.4 * hash(c + r)), hsl(40, 0.12, 0.85));
      for (const wx of [-0.32, 0.32]) {
        const dx = x - wx, dy = y + 0.3;
        if (Math.abs(dx) < 0.11 && Math.abs(dy) < 0.12) {
          const frame = Math.abs(dx) > 0.09 || Math.abs(dy) > 0.1 || Math.abs(dx) < 0.01 || Math.abs(dy) < 0.012;
          return g.put(c, r, 4, frame ? ICE(0.8) : HASH, frame ? hsl(40, 0.12, 0.88) : hsl(40 + 8 * Math.sin(t * 1.3 + wx), 1, 0.5 + 0.05 * Math.sin(t * 7 + wx * 9)));
        }
      }
      const door = Math.abs(x) < 0.11 && (y < -0.42 || Math.hypot(x, y + 0.42) < 0.11);
      if (door) {
        const edge = Math.abs(x) > 0.095 || (y > -0.42 && Math.hypot(x, y + 0.42) > 0.095);
        if (Math.hypot(x - 0.06, y + 0.58) < 0.015) return g.put(c, r, 4, O, hsl(50, 0.9, 0.6));
        return g.put(c, r, 4, edge ? ICE(0.8) : BAR, edge ? hsl(40, 0.12, 0.88) : hsl(20, 0.55, 0.15 + 0.04 * Math.sin(x * 120)));
      }
      const s = 0.45 + 0.3 * (1 - (x + HW) / (2 * HW)) + 0.15 * hash(c * 1.3 + r * 7.9);   // baked dough, freckled
      g.put(c, r, 5, BAKE(s), hsl(27, 0.65, 0.16 + 0.22 * s));
    });
    // lights chasing along the eaves
    for (let j = 0; j <= 28; j++) {
      const x = -OVER + j * (2 * OVER / 28), y = EAVE - 0.045, on = (j + Math.floor(t * 4)) % 4 === 0, col = hsl(SWEET[j % 5], 0.9, on ? 0.7 : 0.35);
      g.put(g.c(x), g.r(y), 2, on ? AT : O, col);
      if (on) g.glow(g.c(x), g.r(y), col, 0.4);
    }
    for (let k = 0; k < 10; k++) {                           // smoke from the chimney
      const e = (t * 0.1 + k / 10) % 1, y = 0.75 + e * 0.45, x = 0.32 + 0.06 * Math.sin(e * 8 - t * 1.3) * e;
      g.put(g.c(x), g.r(y), 2, e < 0.35 ? TILDE : Math.cos(e * 8 - t * 1.3) > 0 ? RP : LP, hsl(30, 0.1, 0.5 * (1 - e)));
    }
    for (const wx of [-0.32, 0.32]) halo(g, wx, -0.3, 0.3, hsl(40, 1, 0.5), 0.07);
    halo(g, 0, 0.35, 0.18, hsl(40, 1, 0.5), 0.06);
  }
}
