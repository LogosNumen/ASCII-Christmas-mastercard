// Shared card look: renderCard(text) puts the text in an ASCII frame of twinkling bulbs under an ASCII tree,
// adds a back link, and ASCII snow falls behind it at three depths.
const span = (t, c, delay) => {
  const s = Object.assign(document.createElement('span'), { className: c, textContent: t });
  if (delay !== undefined) s.style.animationDelay = `${delay.toFixed(2)}s`;
  return s;
};
const BULBS = ['r', 'g', 'f', 'b', 'p'];

function renderCard(text) {
  const pre = document.getElementById('card');
  const lines = text.replace(/^\s*\n|\s+$/g, '').split('\n');
  const inner = Math.max(24, ...lines.map(l => l.length)) + 4;   // width inside the frame
  const total = inner + 2, out = [];
  const row = (pieces, len) => out.push(' '.repeat(Math.max(0, Math.floor((total - len) / 2))), ...pieces, '\n');

  // the tree: needles, a garland in swags, baubles and twinkling lights, a star, a trunk and two presents
  row([span('*', 'f tw star', 0)], 1);
  const ROWS = 9;
  for (let i = 1; i <= ROWS; i++) {
    const pieces = [span('/', 'g')];
    for (let j = 0; j < 2 * i - 1; j++) {
      const r = Math.random();
      if ((j + 2 * i) % 9 < 2 && i > 1) pieces.push(span('~', 'f'));
      else if (r < 0.12) pieces.push(span('o', BULBS[Math.random() * 5 | 0]));
      else if (r < 0.22) pieces.push(span('*', `${BULBS[Math.random() * 5 | 0]} tw`, Math.random() * 2));
      else pieces.push(span(r < 0.6 ? '.' : ':', 'g'));
    }
    pieces.push(span('\\', 'g'));
    row(pieces, 2 * i + 1);
  }
  row([span('[#]', 'r'), span(' |||', 't'), span(' [%]', 'b')], 11);

  // frame: a string of bulbs along the top and bottom
  const edge = (corner) => {
    const s = [];
    for (let k = 0; k < total; k++) {
      const ch = '.~*~'[k % 4];
      s.push(ch === '*' ? span('*', `${BULBS[(k >> 2) % 5]} tw`, (k % 9) * 0.23) : span(ch === '.' ? corner : ch, 'f'));
    }
    return s;
  };
  out.push(...edge('.'), '\n', span('*' + ' '.repeat(inner) + '*\n', 'f'));
  for (const l of lines) out.push(span('|  ', 'f'), l.padEnd(inner - 4), span('  |\n', 'f'));
  out.push(span('*' + ' '.repeat(inner) + '*\n', 'f'), ...edge("'"));
  pre.replaceChildren(...out);
  pre.style.fontSize = `min(16px, ${(92 / (total * 0.6)).toFixed(2)}vw)`;  // fit phones without sideways scroll
  pre.setAttribute('aria-label', lines.join(' '));
}

const back = Object.assign(document.createElement('a'), { href: '../index.html', textContent: '[ < back to the tree ]' });
document.body.append(back);

// ASCII snow at three depths: far flakes are small, dim and slow; near ones big, bright and quick
const cv = document.createElement('canvas'), ctx = cv.getContext('2d');
cv.setAttribute('aria-hidden', 'true');
document.body.prepend(cv);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const LAYERS = [{ n: 110, px: 9, v: 0.015, a: 0.3, ch: '.·' }, { n: 70, px: 14, v: 0.035, a: 0.55, ch: '+*·' }, { n: 22, px: 22, v: 0.07, a: 0.85, ch: '*' }];
const flakes = LAYERS.map(L => Array.from({ length: L.n }, () => ({ x: Math.random(), y: Math.random(), v: L.v * (0.7 + Math.random() * 0.6),
  ph: Math.random() * 7, ch: L.ch[Math.random() * L.ch.length | 0] })));
let W, H;
function size() { const d = devicePixelRatio || 1; W = innerWidth; H = innerHeight; cv.width = W * d; cv.height = H * d; ctx.setTransform(d, 0, 0, d, 0, 0); }
addEventListener('resize', size); size();
let last = 0;
function snow(ms) {
  const dt = Math.min(0.05, (ms - last) / 1000), t = ms / 1000, wind = 0.02 * Math.sin(t * 0.13) + 0.012 * Math.sin(t * 0.41);   // slow gusts
  last = ms;
  ctx.clearRect(0, 0, W, H);
  LAYERS.forEach((L, k) => {
    ctx.font = `${Math.max(7, L.px * Math.min(1, 0.4 + W / 1000))}px ui-monospace, Menlo, Consolas, monospace`;   // smaller flakes on phones
    ctx.shadowBlur = k === 2 ? 8 : 0; ctx.shadowColor = 'rgba(200,220,255,.7)';
    for (const f of flakes[k]) {
      if (!still) {
        f.y += f.v * dt; f.x += (wind * (k + 1) + Math.sin(t * 0.9 + f.ph) * 0.004) * dt;
        if (f.y > 1.02) { f.y = -0.02; f.x = Math.random(); }
        f.x = (f.x + 1) % 1;
      }
      ctx.fillStyle = `rgba(230,236,255,${L.a * (0.75 + 0.25 * Math.sin(t * 2 + f.ph))})`;
      ctx.fillText(f.ch, f.x * W, f.y * H);
    }
  });
  if (!still) requestAnimationFrame(snow);
}
requestAnimationFrame(snow);
