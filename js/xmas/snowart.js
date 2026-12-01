// Canvas drawings for the snow games (Nov 30 2026): the snow crew, the snow knight boss, Max's fort, the arenas and the sled racers.
// Everything here is ORIGINAL art made from circles, rounded boxes and triangles (no known characters). Plain 2D canvas, nothing heavy:
// the arena background is drawn once into an offscreen canvas, so an old iPad only has to draw the moving parts each frame.

export const COL = { red: '#d8342c', green: '#1f7a3f', gold: '#ffcf4a', ink: '#12351f', snow: '#f4f8ff', ice: '#bcd9f2', shade: '#cfe0f2', navy: '#0d1b3d' };

/** Six kids with different hats, scarves and skin tones. Names are made up. */
export const CREW = [
  { name: 'Pip', hat: '#e0463a', coat: '#c93a30', scarf: '#2e8b57', skin: '#f2c6a0' },
  { name: 'Juniper', hat: '#2e8b57', coat: '#237a47', scarf: '#ffd24a', skin: '#c98c5c' },
  { name: 'Biscuit', hat: '#4a7de0', coat: '#3a68c4', scarf: '#e0463a', skin: '#8d5a3b' },
  { name: 'Nori', hat: '#a35bd6', coat: '#8a46bd', scarf: '#ffffff', skin: '#f6d2b0' },
  { name: 'Tuck', hat: '#ff9a3d', coat: '#e8842a', scarf: '#2b6cb0', skin: '#e3ad82' },
  { name: 'Mabel', hat: '#f1f5fb', coat: '#2fa3a3', scarf: '#e0463a', skin: '#a8714a' },
];

const rr = (c, x, y, w, h, r) => { c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); };
const disc = (c, x, y, r, fill, stroke) => { c.beginPath(); c.arc(x, y, r, 0, 6.2832); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = 3; c.stroke(); } };

/** Write text in a box: shrinks the font, and wraps to two lines at a space, until it fits. */
export function fitText(c, text, cx, cy, maxW, maxH, { color = COL.ink, weight = 800, start = 34, min = 13 } = {}) {
  c.save(); c.fillStyle = color; c.textAlign = 'center'; c.textBaseline = 'middle';
  const words = String(text).split(' '); let size = start, lines = [String(text)];
  for (; size >= min; size -= 2) {
    c.font = `${weight} ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
    const out = []; let cur = '';
    for (const w of words) { const tryL = cur ? cur + ' ' + w : w; if (c.measureText(tryL).width <= maxW || !cur) cur = tryL; else { out.push(cur); cur = w; } }
    out.push(cur); lines = out;
    if (out.length * size * 1.12 <= maxH && out.every((l) => c.measureText(l).width <= maxW + 1)) break;
  }
  size = Math.max(size, min); c.font = `${weight} ${size}px system-ui, -apple-system, "Segoe UI", sans-serif`;
  const lh = size * 1.12;
  lines.forEach((ln, k) => c.fillText(ln, cx, cy + (k - (lines.length - 1) / 2) * lh));
  c.restore();
}

/** A wooden sign on a stick. state: '' | 'right' | 'wrong' | 'dim' */
export function drawSign(c, x, y, w, h, text, state = '', stick = true) {
  c.save();
  if (stick) { c.fillStyle = '#8a5a2b'; c.fillRect(x - 5, y + h / 2 - 4, 10, 48); }           // the stick
  rr(c, x - w / 2, y - h / 2, w, h, 12);
  c.fillStyle = state === 'right' ? '#c8f3cf' : state === 'wrong' ? '#f3c9c4' : state === 'dim' ? '#e9edf2' : '#fff8e6'; c.fill();
  c.lineWidth = 4; c.strokeStyle = state === 'right' ? COL.green : state === 'wrong' ? COL.red : COL.ink; c.stroke();
  fitText(c, text, x, y + 1, w - 18, h - 12, { start: 34, min: 13, color: state === 'dim' ? '#7a8793' : COL.ink });
  c.restore();
}

/** How big a sign is for a given answer: long answers get a bigger board so they stay readable. */
export const signSize = (text) => { const n = String(text == null ? '' : text).length; return n > 34 ? { w: 200, h: 104 } : n > 20 ? { w: 172, h: 88 } : { w: 150, h: 62 }; };

/**
 * One kid behind a snow wall holding an answer sign. k = { x, y (ground point), s (scale), crew, pop 0..1, face, text, state, wobble, splat }.
 * face: 'idle' | 'smug' | 'oops' | 'cheer' | 'throw'
 */
export function drawKid(c, k) {
  const { x, y, s } = k, cr = k.crew, pop = k.pop == null ? 1 : k.pop;
  c.save(); c.translate(x + (k.shake || 0), y); c.scale(s, s);
  const dy = (1 - pop) * 96 + (k.sink || 0);
  c.save(); c.translate(0, dy);
  c.rotate((k.tilt || 0) * 0.01745);
  // sign first (behind the head), held up on a stick
  if (k.text != null) { const z = signSize(k.text); drawSign(c, 0, -178 - z.h / 2, z.w, z.h, k.text, k.state || ''); }
  // coat and mittens on the stick
  rr(c, -34, -88, 68, 60, 20); c.fillStyle = cr.coat; c.fill();
  disc(c, -26, -112, 11, '#fff'); disc(c, 26, -112, 11, '#fff');
  // scarf
  rr(c, -30, -98, 60, 15, 7); c.fillStyle = cr.scarf; c.fill();
  // head
  disc(c, 0, -122, 30, cr.skin, COL.ink);
  // hat with pom-pom
  c.beginPath(); c.arc(0, -126, 31, Math.PI, 0); c.closePath(); c.fillStyle = cr.hat; c.fill(); c.lineWidth = 3; c.strokeStyle = COL.ink; c.stroke();
  rr(c, -33, -131, 66, 12, 6); c.fillStyle = '#fffdf6'; c.fill(); c.stroke();
  disc(c, 0, -160, 8, '#fffdf6', COL.ink);
  // face
  const f = k.face || 'idle';
  c.fillStyle = COL.ink;
  if (f === 'oops') { c.lineWidth = 3; c.strokeStyle = COL.ink; [[-11, -118], [11, -118]].forEach(([ex, ey]) => { c.beginPath(); c.moveTo(ex - 5, ey - 5); c.lineTo(ex + 5, ey + 5); c.moveTo(ex + 5, ey - 5); c.lineTo(ex - 5, ey + 5); c.stroke(); }); }
  else if (f === 'cheer') { c.lineWidth = 3.5; c.strokeStyle = COL.ink; [[-11, -118], [11, -118]].forEach(([ex, ey]) => { c.beginPath(); c.arc(ex, ey + 2, 5, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }); }
  else { disc(c, -11, -119, 4.2, COL.ink); disc(c, 11, -119, 4.2, COL.ink); disc(c, -9.6, -120.6, 1.4, '#fff'); disc(c, 12.4, -120.6, 1.4, '#fff'); }
  disc(c, -19, -108, 5, 'rgba(255,120,120,.45)'); disc(c, 19, -108, 5, 'rgba(255,120,120,.45)');
  c.lineWidth = 3; c.strokeStyle = COL.ink; c.beginPath();
  if (f === 'cheer') { c.arc(0, -111, 8, 0.1, Math.PI - 0.1); c.stroke(); c.fillStyle = '#c44'; c.fill(); }
  else if (f === 'oops') { c.arc(0, -101, 6, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); }
  else if (f === 'smug') { c.moveTo(-8, -106); c.quadraticCurveTo(0, -99, 9, -108); c.stroke(); }
  else if (f === 'throw') { c.ellipse(0, -105, 5, 6, 0, 0, 6.2832); c.stroke(); }
  else { c.arc(0, -109, 7, 0.2, Math.PI - 0.2); c.stroke(); }
  if (k.splat > 0) { c.globalAlpha = Math.min(1, k.splat * 2); [[-14, -128, 17], [10, -140, 13], [4, -110, 15], [-6, -96, 12], [20, -116, 10]].forEach(([sx, sy, sr]) => disc(c, sx, sy, sr, '#fff', null)); c.globalAlpha = 1; }
  c.restore();
  // the snow wall in front: a mound of packed snow blocks
  c.beginPath(); c.moveTo(-84, 8); c.quadraticCurveTo(-82, -66, -44, -70); c.lineTo(44, -70); c.quadraticCurveTo(82, -66, 84, 8); c.closePath();
  c.fillStyle = COL.snow; c.fill(); c.lineWidth = 3; c.strokeStyle = '#9db8d3'; c.stroke();
  c.strokeStyle = 'rgba(120,150,185,.55)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-60, -34); c.lineTo(60, -34); c.moveTo(-12, -68); c.lineTo(-12, -34); c.moveTo(30, -34); c.lineTo(30, 6); c.moveTo(-38, -34); c.lineTo(-38, 6); c.stroke();
  c.restore();
}

/** Where a kid can be hit, in canvas pixels. */
export const kidBox = (k) => { const pop = k.pop == null ? 1 : k.pop; if (pop < 0.55) return null; const dy = (1 - pop) * 96 * k.s; const z = signSize(k.text); return { x: k.x - Math.max(78, z.w / 2 + 6) * k.s, y: k.y + dy - (186 + z.h) * k.s, w: Math.max(156, z.w + 12) * k.s, h: (126 + z.h) * k.s }; };

/** The thrower: a kid behind a fort wall. pull 0..1 draws the arm winding back; throwing 0..1 swings it forward. */
export function drawThrower(c, x, y, pull, throwing, skin) {
  c.save(); c.translate(x, y);
  // body and head behind the wall
  rr(c, -38, -118, 76, 90, 24); c.fillStyle = '#c93a30'; c.fill(); c.lineWidth = 3; c.strokeStyle = COL.ink; c.stroke();
  rr(c, -34, -106, 68, 17, 8); c.fillStyle = '#2e8b57'; c.fill();
  disc(c, 0, -146, 34, '#f2c6a0', COL.ink);
  c.beginPath(); c.arc(0, -150, 35, Math.PI, 0); c.closePath(); c.fillStyle = '#d8342c'; c.fill(); c.strokeStyle = COL.ink; c.stroke();
  rr(c, -37, -155, 74, 13, 6); c.fillStyle = '#fffdf6'; c.fill(); c.stroke();
  disc(c, 0, -188, 9, '#fffdf6', COL.ink);
  // face looks to the right
  disc(c, 8, -146, 4.4, COL.ink); disc(c, 24, -146, 4.4, COL.ink); disc(c, 9.4, -147.6, 1.4, '#fff'); disc(c, 25.4, -147.6, 1.4, '#fff');
  c.lineWidth = 3; c.strokeStyle = COL.ink; c.beginPath(); c.arc(17, -135, 7, 0.2, Math.PI - 0.2); c.stroke();
  disc(c, -2, -135, 5, 'rgba(255,120,120,.45)'); disc(c, 33, -135, 5, 'rgba(255,120,120,.45)');
  // throwing arm: mitten + snowball
  const ang = throwing > 0 ? -0.9 + throwing * 1.5 : -0.2 - pull * 1.1;
  c.save(); c.translate(24, -92); c.rotate(ang);
  c.strokeStyle = '#c93a30'; c.lineWidth = 18; c.lineCap = 'round'; c.beginPath(); c.moveTo(0, 0); c.lineTo(48, 0); c.stroke();
  disc(c, 54, 0, 14, '#fff', COL.ink);
  if (!throwing) disc(c, 64, -12, 16, COL.snow, '#9db8d3');
  c.restore();
  void skin;
  c.restore();
  // fort wall in front of it
  c.save(); c.translate(x, y);
  c.beginPath(); c.moveTo(-96, 70); c.quadraticCurveTo(-98, -28, -56, -30); c.lineTo(66, -30); c.quadraticCurveTo(104, -28, 106, 70); c.closePath();
  c.fillStyle = COL.snow; c.fill(); c.lineWidth = 3; c.strokeStyle = '#9db8d3'; c.stroke();
  c.strokeStyle = 'rgba(120,150,185,.55)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-70, 10); c.lineTo(80, 10); c.moveTo(-20, -28); c.lineTo(-20, 10); c.moveTo(34, 10); c.lineTo(34, 60); c.stroke();
  // string lights along the wall top, and a flag
  const cols = ['#ff5a4f', '#3fbf72', '#ffd24a', '#5aa7ff'];
  for (let i = 0; i < 7; i++) disc(c, -56 + i * 20, -26 + (i % 2) * 3, 4.2, cols[i % 4]);
  c.fillStyle = '#8a5a2b'; c.fillRect(-82, -86, 4, 60); c.beginPath(); c.moveTo(-78, -86); c.lineTo(-48, -76); c.lineTo(-78, -66); c.closePath(); c.fillStyle = COL.red; c.fill();
  c.restore();
}

/** A snowball. skin: classic | candy | star | rainbow | comet | gold. */
export function drawBall(c, x, y, r, skin, t, golden) {
  c.save(); c.translate(x, y);
  const gold = golden || skin === 'gold';
  disc(c, 0, 0, r, gold ? '#ffe28a' : COL.snow, gold ? '#d99a00' : '#8fb0d0');
  if (skin === 'candy' && !gold) { c.save(); c.rotate(t * 6); c.strokeStyle = COL.red; c.lineWidth = 4; c.beginPath(); c.moveTo(-r, -3); c.lineTo(r, 3); c.moveTo(-r * 0.6, -r * 0.8); c.lineTo(r * 0.6, r * 0.8); c.stroke(); c.restore(); }
  else if (skin === 'star' && !gold) { c.fillStyle = COL.gold; c.font = `${r * 1.5}px sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.save(); c.rotate(t * 5); c.fillText('★', 0, 1); c.restore(); }
  else if (skin === 'rainbow' && !gold) { ['#ff5a4f', '#ffd24a', '#3fbf72', '#5aa7ff'].forEach((col, i) => { c.strokeStyle = col; c.lineWidth = 2.4; c.beginPath(); c.arc(0, 0, r - 3 - i * 2.4, t * 4, t * 4 + 2.4); c.stroke(); }); }
  else { disc(c, -r * 0.3, -r * 0.3, r * 0.28, 'rgba(255,255,255,.9)'); }
  c.restore();
}

/** The trail colours for each snowball skin (used by the game's particles). */
export const TRAIL = { classic: ['#ffffff', '#d9ecff'], candy: ['#ff5a4f', '#ffffff'], star: ['#ffd24a', '#fff4b8'], rainbow: ['#ff5a4f', '#ffd24a', '#3fbf72', '#5aa7ff'], comet: ['#9fd6ff', '#ffffff', '#6aa9ff'], gold: ['#ffd24a', '#fff4b8', '#ffb300'] };

/** Sir Snowdrift: a big snow knight with a bucket helmet, a lid for a shield and sticks for arms. b = { x, y, s, hp, maxHp, face, sway, hit(0..1), plaques:[{text,state}] } */
export function drawBoss(c, b) {
  const { x, y, s } = b;
  c.save(); c.translate(x + Math.sin(b.sway || 0) * 6, y); c.scale(s, s);
  if (b.fall > 0) { c.rotate(b.fall * 0.6); c.translate(0, b.fall * 40); }
  // body: three snow balls
  disc(c, 0, -60, 62, COL.snow, '#9db8d3'); disc(c, 0, -150, 50, COL.snow, '#9db8d3'); disc(c, 0, -226, 38, COL.snow, '#9db8d3');
  // shield (a round lid) on the left, stick arms
  c.strokeStyle = '#6b4423'; c.lineWidth = 7; c.lineCap = 'round'; c.beginPath(); c.moveTo(-44, -150); c.lineTo(-96, -176); c.moveTo(44, -150); c.lineTo(98, -190); c.stroke();
  if (b.hp > 1) { disc(c, -100, -170, 36, '#9aa7b4', COL.ink); disc(c, -100, -170, 24, '#b9c4cf'); disc(c, -100, -170, 7, '#6e7b88'); }
  // buttons, scarf
  [-134, -112, -88].forEach((by, i) => disc(c, 0, by + i * 0, 5, '#2b3a33'));
  rr(c, -42, -194, 84, 15, 7); c.fillStyle = COL.red; c.fill(); c.lineWidth = 3; c.strokeStyle = COL.ink; c.stroke();
  c.fillStyle = COL.red; c.fillRect(20, -182, 14, 38); c.strokeRect(20, -182, 14, 38);
  // face
  const f = b.face || 'idle';
  if (f === 'oops') { c.strokeStyle = COL.ink; c.lineWidth = 3.5; [[-14, -232], [14, -232]].forEach(([ex, ey]) => { c.beginPath(); c.moveTo(ex - 6, ey - 6); c.lineTo(ex + 6, ey + 6); c.moveTo(ex + 6, ey - 6); c.lineTo(ex - 6, ey + 6); c.stroke(); }); }
  else { disc(c, -14, -232, 5.4, '#222'); disc(c, 14, -232, 5.4, '#222'); }
  c.beginPath(); c.moveTo(0, -224); c.lineTo(34, -218); c.lineTo(0, -213); c.closePath(); c.fillStyle = '#ff8a2b'; c.fill(); c.lineWidth = 2; c.strokeStyle = COL.ink; c.stroke();
  c.lineWidth = 3; c.strokeStyle = '#222'; c.beginPath(); if (f === 'laugh') { c.arc(0, -207, 11, 0.1, Math.PI - 0.1); c.stroke(); c.fillStyle = '#7a2a2a'; c.fill(); } else if (f === 'oops') { c.arc(0, -198, 8, Math.PI * 1.1, Math.PI * 1.9); c.stroke(); } else { c.arc(0, -210, 10, 0.2, Math.PI - 0.2); c.stroke(); }
  // bucket helmet (comes off after the second hit)
  if (b.hp > 2) { c.beginPath(); c.moveTo(-34, -252); c.lineTo(34, -252); c.lineTo(28, -290); c.lineTo(-28, -290); c.closePath(); c.fillStyle = '#8f9ba8'; c.fill(); c.lineWidth = 3; c.strokeStyle = COL.ink; c.stroke(); rr(c, -40, -256, 80, 10, 4); c.fillStyle = '#a9b4c0'; c.fill(); c.stroke(); disc(c, 22, -270, 4, '#c44'); }
  else { disc(c, 0, -262, 7, '#fff'); }
  c.restore();
}

// ---------------------------------------------------------------------------------------------- arena backgrounds
function pine(c, x, y, h, light, snowcap = true) {
  c.fillStyle = light ? '#2f8f55' : '#1d6a40';
  for (let i = 0; i < 3; i++) { const w = h * (0.34 - i * 0.07), top = y - h + i * h * 0.27; c.beginPath(); c.moveTo(x, top); c.lineTo(x + w, top + h * 0.38); c.lineTo(x - w, top + h * 0.38); c.closePath(); c.fill(); if (snowcap) { c.fillStyle = '#f4f8ff'; c.beginPath(); c.moveTo(x, top); c.lineTo(x + w * 0.55, top + h * 0.2); c.lineTo(x - w * 0.55, top + h * 0.2); c.closePath(); c.fill(); c.fillStyle = light ? '#2f8f55' : '#1d6a40'; } }
  c.fillStyle = '#6b4423'; c.fillRect(x - 5, y - h * 0.08, 10, h * 0.1);
}
function lit(c, x, y, h, i) { const cols = ['#ff5a4f', '#ffd24a', '#5aa7ff', '#3fbf72']; for (let k = 0; k < 6; k++) disc(c, x + Math.sin(k * 2.1 + i) * h * 0.18, y - h * (0.18 + k * 0.12), 3.2, cols[(k + i) % 4]); }

export const ARENAS = [
  { id: 'yard', icon: '🏡', en: 'Backyard', es: 'El patio', sky: ['#8fd0ff', '#eaf7ff'], night: false, wind: 0, move: 0, hide: false, wall: false, time: 32, hp: 3 },
  { id: 'pines', icon: '🌲', en: 'Pine Forest', es: 'El bosque de pinos', sky: ['#f6b7a2', '#c9d6ff'], night: false, wind: 2, move: 0, hide: false, wall: true, time: 30, hp: 4 },
  { id: 'lake', icon: '🧊', en: 'Frozen Lake', es: 'El lago helado', sky: ['#7cc4ff', '#e4f4ff'], night: false, wind: 2, move: 46, hide: false, wall: false, time: 28, hp: 4 },
  { id: 'aurora', icon: '🌌', en: 'Aurora Hill', es: 'La colina de la aurora', sky: ['#0a1840', '#2a4a8a'], night: true, wind: 3, move: 58, hide: true, wall: false, time: 26, hp: 5 },
  { id: 'pole', icon: '🎅', en: 'North Pole Fort', es: 'El fuerte del Polo Norte', sky: ['#0d1b3d', '#3b2a6b'], night: true, wind: 4, move: 70, hide: true, wall: true, time: 24, hp: 5 },
];

/** Draw an arena once (960 x 540 logical pixels) into an offscreen canvas. */
export function makeArenaBg(arena, W, H, scale) {
  const cv = document.createElement('canvas'); cv.width = Math.round(W * scale); cv.height = Math.round(H * scale);
  const c = cv.getContext('2d'); c.scale(scale, scale);
  const g = c.createLinearGradient(0, 0, 0, 400); g.addColorStop(0, arena.sky[0]); g.addColorStop(1, arena.sky[1]); c.fillStyle = g; c.fillRect(0, 0, W, 420);
  if (arena.night) {
    for (let i = 0; i < 70; i++) { const x = (i * 137.5) % W, y = (i * 71.3) % 260; disc(c, x, y, i % 7 === 0 ? 1.8 : 1, 'rgba(255,255,255,.85)'); }
    if (arena.id === 'aurora' || arena.id === 'pole') { for (let b = 0; b < 3; b++) { const gr = c.createLinearGradient(0, 40, 0, 250); const col = b === 1 ? '120,80,230' : '60,230,150'; gr.addColorStop(0, `rgba(${col},0)`); gr.addColorStop(0.5, `rgba(${col},.34)`); gr.addColorStop(1, `rgba(${col},0)`); c.fillStyle = gr; c.beginPath(); c.moveTo(0, 120 + b * 24); for (let x = 0; x <= W; x += 40) c.lineTo(x, 100 + b * 28 + Math.sin(x * 0.012 + b * 1.7) * 38); c.lineTo(W, 260); c.lineTo(0, 260); c.closePath(); c.fill(); } }
    disc(c, 830, 70, 28, '#fdf6d8'); disc(c, 840, 64, 24, arena.sky[0]);
  } else { disc(c, 150, 84, 34, 'rgba(255,255,255,.75)'); [[300, 70, 70], [560, 110, 56], [780, 62, 80]].forEach(([x, y, w]) => { c.fillStyle = 'rgba(255,255,255,.85)'; rr(c, x - w, y - 16, w * 2, 30, 15); c.fill(); rr(c, x - w * 0.5, y - 32, w, 30, 15); c.fill(); }); }
  // far mountains
  c.fillStyle = arena.night ? '#26396b' : '#b7cde8'; c.beginPath(); c.moveTo(0, 330); [[90, 250], [190, 320], [320, 220], [450, 318], [590, 240], [720, 322], [850, 232], [960, 312]].forEach(([x, y]) => c.lineTo(x, y)); c.lineTo(W, 400); c.lineTo(0, 400); c.closePath(); c.fill();
  c.fillStyle = arena.night ? '#c9d8ff' : '#ffffff'; [[320, 220], [590, 240], [850, 232], [90, 250]].forEach(([x, y]) => { c.beginPath(); c.moveTo(x, y); c.lineTo(x + 26, y + 30); c.lineTo(x - 26, y + 30); c.closePath(); c.fill(); });
  // the pole fort: a candy-cane pole and workshop windows far away
  if (arena.id === 'pole') { for (let i = 0; i < 4; i++) { rr(c, 80 + i * 56, 300, 42, 70, 4); c.fillStyle = '#7a4a22'; c.fill(); c.fillStyle = '#ffd24a'; c.fillRect(90 + i * 56, 316, 22, 22); } c.fillStyle = '#fff'; c.fillRect(398, 214, 10, 150); c.fillStyle = COL.red; for (let k = 0; k < 6; k++) { c.beginPath(); c.moveTo(398, 220 + k * 24); c.lineTo(408, 208 + k * 24); c.lineTo(408, 220 + k * 24); c.lineTo(398, 232 + k * 24); c.closePath(); c.fill(); } disc(c, 403, 214, 9, '#fff', COL.ink); }
  // frozen lake sheen
  if (arena.id === 'lake') { const lg = c.createLinearGradient(0, 380, 0, 470); lg.addColorStop(0, '#d7f0ff'); lg.addColorStop(1, '#9fd0f2'); c.fillStyle = lg; c.beginPath(); c.ellipse(560, 440, 420, 52, 0, 0, 6.2832); c.fill(); c.strokeStyle = 'rgba(255,255,255,.8)'; c.lineWidth = 2; for (let k = 0; k < 7; k++) { c.beginPath(); c.moveTo(250 + k * 90, 430 + (k % 3) * 8); c.lineTo(290 + k * 90, 436 + (k % 3) * 8); c.stroke(); } }
  // tree line (denser in the forest)
  const n = arena.id === 'pines' ? 16 : 9;
  for (let i = 0; i < n; i++) { const x = (i * (W / n) + (i % 3) * 18) % W, hh = 120 + ((i * 37) % 70); pine(c, x, 392, hh, i % 2 === 0, true); if (i % 3 === 0) lit(c, x, 392, hh, i); }
  // snowy ground
  const gg = c.createLinearGradient(0, 388, 0, H); gg.addColorStop(0, '#f8fbff'); gg.addColorStop(1, '#dce8f6'); c.fillStyle = gg;
  c.beginPath(); c.moveTo(0, 400); c.quadraticCurveTo(240, 380, 480, 396); c.quadraticCurveTo(760, 410, W, 388); c.lineTo(W, H); c.lineTo(0, H); c.closePath(); c.fill();
  c.fillStyle = 'rgba(150,180,215,.22)'; for (let k = 0; k < 14; k++) { c.beginPath(); c.ellipse(60 + k * 70 + (k % 2) * 20, 470 + (k % 4) * 17, 46, 6, 0, 0, 6.2832); c.fill(); }
  if (arena.id === 'lake') { const lg2 = c.createLinearGradient(0, 410, 0, 480); lg2.addColorStop(0, 'rgba(215,240,255,.9)'); lg2.addColorStop(1, 'rgba(160,208,242,.9)'); c.fillStyle = lg2; c.beginPath(); c.ellipse(590, 462, 430, 46, 0, 0, 6.2832); c.fill(); }
  return cv;
}

/** A tall snow block that shots must arc over (used in some arenas). */
export function drawWall(c, x, y, w, h) {
  rr(c, x, y, w, h, 18); c.fillStyle = COL.snow; c.fill(); c.lineWidth = 3; c.strokeStyle = '#9db8d3'; c.stroke();
  c.strokeStyle = 'rgba(120,150,185,.55)'; c.lineWidth = 2; c.beginPath(); for (let k = 1; k < 4; k++) { c.moveTo(x + 4, y + k * h / 4); c.lineTo(x + w - 4, y + k * h / 4); } c.stroke();
  // two coal buttons and a scarf: a snow-wall guard
  disc(c, x + w / 2, y + h * 0.3, 4, '#222'); disc(c, x + w / 2, y + h * 0.52, 4, '#222'); rr(c, x - 4, y + 6, w + 8, 12, 6); c.fillStyle = COL.red; c.fill();
}

// ---------------------------------------------------------------------------------------------- sled racers
/** A sled seen from above, pointing down the hill. r = { x, y, rot(rad), col, rider, crew, air 0..1, spin(rad), glow } */
export function drawSled(c, r) {
  const air = r.air || 0, sc = 1 + air * 0.32;
  c.save(); c.translate(r.x, r.y);
  // shadow stays on the ground
  c.save(); c.translate(air * 18, air * 26); c.scale(1, 0.55); disc(c, 0, 8, 22 * sc, 'rgba(40,70,110,' + (0.28 - air * 0.12) + ')'); c.restore();
  c.translate(0, -air * 30); c.scale(sc, sc); c.rotate((r.rot || 0) + (r.spin || 0));
  if (r.glow) { disc(c, 0, 0, 34, 'rgba(255,221,90,.35)'); }
  // runners
  c.strokeStyle = '#8a95a3'; c.lineWidth = 4; c.lineCap = 'round'; c.beginPath(); c.moveTo(-12, -30); c.lineTo(-12, 30); c.moveTo(12, -30); c.lineTo(12, 30); c.stroke();
  // sled body
  rr(c, -18, -30, 36, 62, 14); c.fillStyle = r.col; c.fill(); c.lineWidth = 3; c.strokeStyle = COL.ink; c.stroke();
  c.fillStyle = 'rgba(255,255,255,.35)'; rr(c, -9, -18, 18, 40, 8); c.fill();
  // rider: a hat and scarf from above
  const cr = r.crew || CREW[0];
  rr(c, -13, -8, 26, 24, 10); c.fillStyle = cr.coat; c.fill(); c.stroke();
  disc(c, 0, -10, 12, cr.skin, COL.ink); c.beginPath(); c.arc(0, -11, 12.5, Math.PI, 0); c.closePath(); c.fillStyle = cr.hat; c.fill(); c.stroke(); disc(c, 0, -23, 4.5, '#fffdf6', COL.ink);
  c.fillStyle = cr.scarf; rr(c, -11, 2, 22, 6, 3); c.fill();
  c.restore();
}

export function drawTree(c, x, y, h, i) { pine(c, x, y, h, i % 2 === 0, true); if (i % 3 === 0) lit(c, x, y, h, i); }
export { rr as roundRect, disc };
