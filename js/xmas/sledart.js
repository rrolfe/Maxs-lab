// Canvas drawings for the Sled Race (Nov 30 2026). Original art made of circles, rounded boxes and triangles. Plain 2D canvas: the snow tile is drawn once and
// re-used, and everything else is a handful of simple shapes, so an old iPad keeps up. Every function takes SCREEN positions (the screen turns course
// positions into pixels) and k, the zoom, so sizes follow the picture.
import { COL, CREW, drawSled, drawTree, fitText, roundRect as rr, disc } from './snowart.js';
export { drawSled, drawTree, fitText, rr, disc, COL, CREW };

export const PAL = {
  day: { ground: '#f1f7ff', speck: '#d5e4f6', track: '#ffffff', alt: '#edf4ff', groove: 'rgba(130,165,210,.38)', bank: '#cfe2f6', bankLine: '#9db9d6', shade: 'rgba(60,90,140,.18)' },
  night: { ground: '#c5d3f1', speck: '#a8bbe3', track: '#e9efff', alt: '#d9e3fb', groove: 'rgba(90,120,190,.4)', bank: '#a9bde8', bankLine: '#7e95c9', shade: 'rgba(20,30,80,.25)' },
};
export const LANE = ['#e0463a', '#2e8b57', '#4a7de0'];
export const BOXCOL = ['#e0463a', '#2e8b57', '#4a7de0', '#e7a82a'];

/** One square of speckled snow, drawn once; the screen lays it out like floor tiles that slide with the camera. */
export function makeTile(night, dpr, size = 256) {
  const cv = document.createElement('canvas'); cv.width = cv.height = Math.round(size * dpr); const c = cv.getContext('2d'); c.scale(dpr, dpr);
  const P = night ? PAL.night : PAL.day; c.fillStyle = P.ground; c.fillRect(0, 0, size, size);
  let a = 12345; const rnd = () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
  for (let i = 0; i < 70; i++) { const x = rnd() * size, y = rnd() * size, r = 1 + rnd() * 3; c.fillStyle = P.speck; c.beginPath(); c.ellipse(x, y, r * 2.2, r, rnd() * 3, 0, 6.2832); c.fill(); }
  for (let i = 0; i < 14; i++) { const x = rnd() * size, y = rnd() * size; c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x - 3, y); c.lineTo(x + 3, y); c.moveTo(x, y - 3); c.lineTo(x, y + 3); c.stroke(); }
  return cv;
}

export function drawBox(c, x, y, k, t, id) {
  const s = 46 * k, bob = Math.sin(t * 3 + id) * 2 * k, col = BOXCOL[id % 4];
  c.fillStyle = 'rgba(40,70,110,.25)'; c.beginPath(); c.ellipse(x + 4 * k, y + s * 0.42, s * 0.55, s * 0.22, 0, 0, 6.2832); c.fill();
  c.save(); c.translate(x, y + bob); c.rotate(Math.sin(t * 2 + id) * 0.08);
  rr(c, -s / 2, -s / 2, s, s, 8 * k); c.fillStyle = col; c.fill(); c.lineWidth = 3; c.strokeStyle = COL.ink; c.stroke();
  c.fillStyle = 'rgba(255,255,255,.28)'; rr(c, -s / 2 + 4, -s / 2 + 4, s - 8, s * 0.32, 5 * k); c.fill();
  c.fillStyle = '#fff6d2'; c.fillRect(-s * 0.1, -s / 2, s * 0.2, s); c.fillRect(-s / 2, -s * 0.1, s, s * 0.2);
  c.strokeStyle = COL.ink; c.lineWidth = 1.5; c.strokeRect(-s * 0.1, -s / 2, s * 0.2, s); c.strokeRect(-s / 2, -s * 0.1, s, s * 0.2);
  disc(c, -s * 0.13, -s * 0.02, s * 0.14, '#ffe27a', COL.ink); disc(c, s * 0.13, -s * 0.02, s * 0.14, '#ffe27a', COL.ink); disc(c, 0, 0, s * 0.09, '#fff6d2', COL.ink);
  c.restore();
  const tw = (Math.sin(t * 5 + id * 2) + 1) / 2; c.fillStyle = 'rgba(255,255,255,' + (0.4 + 0.5 * tw) + ')';
  c.beginPath(); c.arc(x + s * 0.5, y - s * 0.5 + bob, 2.5 + 2 * tw, 0, 6.2832); c.fill();
}

export function drawPad(c, x, y, k, w, l, t) {
  const W = w * k, L = l * k;
  c.save(); c.translate(x, y + L / 2);
  rr(c, -W / 2, -L / 2, W, L, 14 * k); const g = c.createLinearGradient(0, -L / 2, 0, L / 2); g.addColorStop(0, '#7fe3ff'); g.addColorStop(1, '#2f8fe8'); c.fillStyle = g; c.fill(); c.lineWidth = 3; c.strokeStyle = '#173f78'; c.stroke();
  c.save(); rr(c, -W / 2, -L / 2, W, L, 14 * k); c.clip();
  c.strokeStyle = '#fff'; c.lineWidth = 7 * k; c.lineCap = 'round'; c.lineJoin = 'round';
  const off = (t * 70) % (L / 2);
  for (let i = -1; i < 3; i++) { const yy = -L / 2 + i * (L / 2) + off, a = W * 0.26; c.beginPath(); c.moveTo(-a, yy - a * 0.5); c.lineTo(0, yy + a * 0.3); c.lineTo(a, yy - a * 0.5); c.stroke(); }
  c.restore(); c.restore();
}

export function drawRamp(c, x, y, k, w, l) {
  const W = w * k, L = l * k;
  c.save(); c.translate(x, y + L / 2);
  c.fillStyle = 'rgba(40,70,110,.25)'; rr(c, -W / 2 + 6, -L / 2 + 8, W, L, 8 * k); c.fill();
  rr(c, -W / 2, -L / 2, W, L, 8 * k); const g = c.createLinearGradient(0, -L / 2, 0, L / 2); g.addColorStop(0, '#b87a3c'); g.addColorStop(1, '#f0c27c'); c.fillStyle = g; c.fill(); c.lineWidth = 3; c.strokeStyle = COL.ink; c.stroke();
  c.strokeStyle = 'rgba(80,45,15,.45)'; c.lineWidth = 2; for (let i = 1; i < 5; i++) { c.beginPath(); c.moveTo(-W / 2 + (W * i) / 5, -L / 2 + 4); c.lineTo(-W / 2 + (W * i) / 5, L / 2 - 4); c.stroke(); }
  c.fillStyle = '#d8342c'; c.fillRect(-W / 2, -L / 2, W * 0.07, L); c.fillRect(W / 2 - W * 0.07, -L / 2, W * 0.07, L);
  c.fillStyle = '#fff'; for (let i = 0; i < 4; i++) { c.fillRect(-W / 2, -L / 2 + i * (L / 4), W * 0.07, L / 8); c.fillRect(W / 2 - W * 0.07, -L / 2 + i * (L / 4), W * 0.07, L / 8); }
  c.strokeStyle = '#fff6d2'; c.lineWidth = 6 * k; c.lineCap = 'round'; c.lineJoin = 'round'; c.beginPath(); c.moveTo(-W * 0.14, -L * 0.1); c.lineTo(0, L * 0.12); c.lineTo(W * 0.14, -L * 0.1); c.stroke();
  c.fillStyle = '#fff6d2'; c.fillRect(-W / 2, L / 2 - 6 * k, W, 6 * k);
  c.restore();
}

/** A slalom gate: a red flag on the left, a green flag on the right, and a line that turns gold when Max goes through. */
export function drawGate(c, x, y, k, g, state, t) {
  const hw = (g.gap / 2) * k, wob = Math.sin(t * 6 + g.i) * 2 * k;
  c.strokeStyle = state === 1 ? 'rgba(255,200,40,.9)' : state === 2 ? 'rgba(160,170,190,.35)' : 'rgba(255,255,255,.0)'; c.lineWidth = 3 * k; c.setLineDash([8 * k, 8 * k]);
  c.beginPath(); c.moveTo(x - hw, y); c.lineTo(x + hw, y); c.stroke(); c.setLineDash([]);
  for (const sd of [-1, 1]) {
    const px = x + sd * hw, col = sd < 0 ? '#e0463a' : '#2e8b57';
    c.fillStyle = 'rgba(40,70,110,.25)'; c.beginPath(); c.ellipse(px + 3, y + 8 * k, 9 * k, 4 * k, 0, 0, 6.2832); c.fill();
    c.strokeStyle = COL.ink; c.lineWidth = 3.5 * k; c.beginPath(); c.moveTo(px, y); c.lineTo(px, y - 56 * k); c.stroke();
    c.fillStyle = col; c.beginPath(); c.moveTo(px, y - 56 * k); c.lineTo(px - sd * (-30 * k - wob), y - 46 * k + wob * 0.5); c.lineTo(px, y - 34 * k); c.closePath(); c.fill(); c.lineWidth = 2.5; c.strokeStyle = COL.ink; c.stroke();
    disc(c, px, y, 5 * k, '#fff', COL.ink);
  }
}

/** The quiz gate: one big painted panel on the snow for each answer. */
export function drawQuizPanels(c, pts, k, q, state) {
  // pts = [{x (screen centre), y (screen centre), w (screen width)}] for each lane
  pts.forEach((p, j) => {
    const w = p.w * 0.92, h = 168 * k, col = LANE[j % 3];
    const dim = state && state.done && j !== q.correctShown ? 0.45 : 1;
    c.save(); c.globalAlpha = dim; c.translate(p.x, p.y);
    c.fillStyle = 'rgba(40,70,110,.22)'; rr(c, -w / 2 + 5, -h / 2 + 7, w, h, 16 * k); c.fill();
    rr(c, -w / 2, -h / 2, w, h, 16 * k); c.fillStyle = col; c.fill(); c.lineWidth = 4; c.strokeStyle = COL.ink; c.stroke();
    c.strokeStyle = 'rgba(255,255,255,.65)'; c.lineWidth = 3; rr(c, -w / 2 + 8, -h / 2 + 8, w - 16, h - 16, 11 * k); c.stroke();
    fitText(c, q.shown[j], 0, 0, w - 26, h - 30, { color: '#fff', start: 62 * Math.min(1, k * 1.2), min: 14 });
    if (state && state.done && j === q.correctShown) { c.strokeStyle = '#ffd24a'; c.lineWidth = 6; rr(c, -w / 2 - 3, -h / 2 - 3, w + 6, h + 6, 18 * k); c.stroke(); }
    c.restore();
  });
}

export function drawMound(c, x, y, k, r) {
  const R = r * k;
  c.fillStyle = 'rgba(40,70,110,.22)'; c.beginPath(); c.ellipse(x + 4, y + R * 0.5, R * 1.1, R * 0.45, 0, 0, 6.2832); c.fill();
  c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(x, y, R, R * 0.74, 0, 0, 6.2832); c.fill(); c.lineWidth = 3; c.strokeStyle = '#9db9d6'; c.stroke();
  c.fillStyle = '#e1ecf9'; c.beginPath(); c.ellipse(x + R * 0.2, y + R * 0.18, R * 0.7, R * 0.4, 0, 0, 6.2832); c.fill();
}

export function drawSnowman(c, x, y, k, v) {
  const s = 1.15 * k;
  c.fillStyle = 'rgba(40,70,110,.25)'; c.beginPath(); c.ellipse(x + 5, y + 6 * s, 30 * s, 10 * s, 0, 0, 6.2832); c.fill();
  disc(c, x, y - 12 * s, 26 * s, '#ffffff', '#9db9d6'); disc(c, x, y - 48 * s, 19 * s, '#ffffff', '#9db9d6');
  const hat = ['#e0463a', '#2e8b57', '#4a7de0', '#e7a82a'][v % 4];
  c.fillStyle = hat; c.beginPath(); c.arc(x, y - 56 * s, 17 * s, Math.PI, 0); c.closePath(); c.fill(); c.lineWidth = 2.5; c.strokeStyle = COL.ink; c.stroke(); disc(c, x, y - 74 * s, 5 * s, '#fffdf6', COL.ink);
  c.fillStyle = COL.ink; c.beginPath(); c.arc(x - 7 * s, y - 52 * s, 2.4 * s, 0, 6.2832); c.arc(x + 7 * s, y - 52 * s, 2.4 * s, 0, 6.2832); c.fill();
  c.fillStyle = '#ff8a2b'; c.beginPath(); c.moveTo(x, y - 47 * s); c.lineTo(x + 17 * s, y - 43 * s); c.lineTo(x, y - 41 * s); c.closePath(); c.fill();
  c.fillStyle = '#e0463a'; rr(c, x - 17 * s, y - 36 * s, 34 * s, 7 * s, 3 * s); c.fill(); c.lineWidth = 2; c.strokeStyle = COL.ink; c.stroke();
  c.strokeStyle = '#6b4423'; c.lineWidth = 3 * s; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 24 * s, y - 20 * s); c.lineTo(x - 42 * s, y - 34 * s); c.moveTo(x + 24 * s, y - 20 * s); c.lineTo(x + 42 * s, y - 32 * s); c.stroke();
  for (const dy of [-22, -8]) disc(c, x, y + dy * s, 2.6 * s, COL.ink);
}

/** Ice: a see-through blue patch with shiny streaks. pts = four screen corners [x,y] (top-left, top-right, bottom-right, bottom-left). */
export function drawIce(c, p) {
  c.beginPath(); c.moveTo(p[0][0], p[0][1]); for (let i = 1; i < 4; i++) c.lineTo(p[i][0], p[i][1]); c.closePath();
  c.fillStyle = 'rgba(150,210,255,.55)'; c.fill(); c.lineWidth = 3; c.strokeStyle = 'rgba(90,160,230,.8)'; c.stroke();
  c.save(); c.clip(); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 4; c.lineCap = 'round';
  const w = Math.abs(p[1][0] - p[0][0]), hh = Math.abs(p[3][1] - p[0][1]);
  for (let i = 0; i < 5; i++) { const x = p[0][0] + w * (0.1 + i * 0.2), y = p[0][1] + hh * (0.15 + ((i * 37) % 60) / 100); c.beginPath(); c.moveTo(x, y); c.lineTo(x + 16, y - 10); c.stroke(); }
  c.restore();
}

/** A peppermint post along the edge of the track. */
export function drawPost(c, x, y, k) {
  const r = 10 * k;
  c.fillStyle = 'rgba(40,70,110,.22)'; c.beginPath(); c.ellipse(x + 2, y + r * 0.7, r * 1.1, r * 0.5, 0, 0, 6.2832); c.fill();
  disc(c, x, y, r, '#ffffff', COL.ink); c.fillStyle = '#e0463a';
  for (let i = 0; i < 3; i++) { c.beginPath(); c.moveTo(x, y); c.arc(x, y, r - 1, (i * 2.0944), (i * 2.0944) + 1.0472); c.closePath(); c.fill(); }
}

export function drawChecker(c, x0, x1, y, cell, rows = 2) {
  const n = Math.max(2, Math.round((x1 - x0) / cell)), w = (x1 - x0) / n;
  for (let r = 0; r < rows; r++) for (let i = 0; i < n; i++) { c.fillStyle = (i + r) % 2 ? '#12351f' : '#ffffff'; c.fillRect(x0 + i * w, y + r * cell, w + 0.5, cell); }
}

export function drawKidFan(c, x, y, k, v, t, jump) {
  const cr = CREW[v % CREW.length], bob = Math.abs(Math.sin(t * 5 + jump)) * 5 * k, s = k * 1.05;
  c.fillStyle = 'rgba(40,70,110,.2)'; c.beginPath(); c.ellipse(x, y + 4, 11 * s, 4 * s, 0, 0, 6.2832); c.fill();
  c.fillStyle = cr.coat; rr(c, x - 9 * s, y - 20 * s - bob, 18 * s, 22 * s, 7 * s); c.fill(); c.lineWidth = 2; c.strokeStyle = COL.ink; c.stroke();
  disc(c, x, y - 28 * s - bob, 9 * s, cr.skin, COL.ink); c.fillStyle = cr.hat; c.beginPath(); c.arc(x, y - 29 * s - bob, 9.5 * s, Math.PI, 0); c.closePath(); c.fill(); c.stroke();
  c.strokeStyle = cr.coat; c.lineWidth = 4 * s; c.lineCap = 'round'; c.beginPath(); c.moveTo(x - 9 * s, y - 14 * s - bob); c.lineTo(x - 17 * s, y - 28 * s - bob - bob); c.moveTo(x + 9 * s, y - 14 * s - bob); c.lineTo(x + 17 * s, y - 28 * s - bob - bob); c.stroke();
}

export function drawItemIcon(c, item, x, y, s) {
  c.save(); c.translate(x, y);
  const ball = (bx, by, r) => { const g = c.createRadialGradient(bx - r * 0.3, by - r * 0.35, r * 0.1, bx, by, r); g.addColorStop(0, '#fff'); g.addColorStop(1, '#bcd6f0'); c.fillStyle = g; c.beginPath(); c.arc(bx, by, r, 0, 6.2832); c.fill(); c.lineWidth = 2.5; c.strokeStyle = '#6f94bb'; c.stroke(); };
  if (item === 'snow') ball(0, 0, s * 0.34);
  else if (item === 'snow3') { ball(-s * 0.2, s * 0.12, s * 0.24); ball(s * 0.2, s * 0.12, s * 0.24); ball(0, -s * 0.2, s * 0.24); }
  else if (item === 'cocoa') {
    c.fillStyle = '#7a4a2a'; rr(c, -s * 0.28, -s * 0.12, s * 0.5, s * 0.42, s * 0.08); c.fill(); c.lineWidth = 3; c.strokeStyle = COL.ink; c.stroke();
    c.beginPath(); c.arc(s * 0.26, s * 0.08, s * 0.14, -1.5, 1.5); c.stroke(); c.fillStyle = '#fff'; c.fillRect(-s * 0.2, -s * 0.12, s * 0.34, s * 0.07);
    c.strokeStyle = 'rgba(120,120,140,.7)'; c.lineWidth = 3; c.lineCap = 'round'; for (const dx of [-0.1, 0.06]) { c.beginPath(); c.moveTo(s * dx, -s * 0.2); c.quadraticCurveTo(s * (dx + 0.08), -s * 0.3, s * dx, -s * 0.4); c.stroke(); }
  } else if (item === 'shield') {
    c.fillStyle = 'rgba(120,190,255,.55)'; c.beginPath(); c.arc(0, 0, s * 0.36, 0, 6.2832); c.fill(); c.lineWidth = 3; c.strokeStyle = '#2f6fb8'; c.stroke();
    c.fillStyle = '#ffe27a'; c.beginPath(); for (let i = 0; i < 10; i++) { const a = -1.5708 + i * 0.6283, r = i % 2 ? s * 0.07 : s * 0.17; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.lineWidth = 2; c.strokeStyle = COL.ink; c.stroke();
  }
  c.restore();
}

/** A snowball in flight with a short tail. */
export function drawFlyBall(c, x, y, k, back) {
  const r = 11 * k, d = back ? -1 : 1;
  for (let i = 3; i >= 1; i--) { c.fillStyle = 'rgba(255,255,255,' + (0.18 * (4 - i)) + ')'; c.beginPath(); c.arc(x, y - d * i * 11 * k, r * (1 - i * 0.18), 0, 6.2832); c.fill(); }
  const g = c.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r); g.addColorStop(0, '#fff'); g.addColorStop(1, '#b9d3ee'); c.fillStyle = g; c.beginPath(); c.arc(x, y, r, 0, 6.2832); c.fill(); c.lineWidth = 2; c.strokeStyle = '#6f94bb'; c.stroke();
}

export function drawTag(c, x, y, text, col, you) {
  c.save(); c.font = '800 15px system-ui, -apple-system, sans-serif'; const w = c.measureText(text).width + 16;
  rr(c, x - w / 2, y - 12, w, 22, 11); c.fillStyle = you ? '#ffd24a' : 'rgba(255,255,255,.92)'; c.fill(); c.lineWidth = 2.5; c.strokeStyle = col || COL.ink; c.stroke();
  c.fillStyle = COL.ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(text, x, y); c.restore();
  if (you) { c.fillStyle = '#ffd24a'; c.strokeStyle = COL.ink; c.lineWidth = 2.5; c.beginPath(); c.moveTo(x - 7, y + 12); c.lineTo(x + 7, y + 12); c.lineTo(x, y + 21); c.closePath(); c.fill(); c.stroke(); }
}

/** Slow ribbons of northern lights across the top of the picture (Aurora Run only). */
export function drawAurora(c, W, t) {
  const cols = ['rgba(90,255,170,', 'rgba(130,120,255,', 'rgba(80,220,255,'];
  for (let b = 0; b < 3; b++) {
    c.beginPath(); c.moveTo(0, 0);
    for (let x = 0; x <= W; x += 40) c.lineTo(x, 46 + b * 18 + Math.sin(x / 130 + t * (0.5 + b * 0.2) + b) * 22);
    c.lineTo(W, 0); c.closePath();
    const g = c.createLinearGradient(0, 0, 0, 110); g.addColorStop(0, cols[b] + '0)'); g.addColorStop(0.55, cols[b] + '0.34)'); g.addColorStop(1, cols[b] + '0)'); c.fillStyle = g; c.fill();
  }
}
