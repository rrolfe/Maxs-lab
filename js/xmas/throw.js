// A snowball that flies across the screen and splats on a little target when Max answers right (Nov 30 2026, Christmas season only).
// Rob's rule: only if it flies SEAMLESSLY. So: (1) the flight is plain transforms on the compositor (Web Animations: one linear slide sideways + one eased arc up and down),
// no per-frame JavaScript while it flies; (2) a quick frame-rate check runs the first time, and if this device is not smooth the throw is switched off for the visit and
// the answer feedback works exactly as before; (3) nothing waits for it (it never delays the "Correct!" message or the next question); (4) off for "reduce motion"
// and for browsers without Web Animations (very old iPads).
import { h, reduceMotion } from '../core/dom.js';
import { xmasActive } from './theme.js';

let smooth = null;               // null = not measured yet, true / false after the check
let measuring = null;
let lastTap = null;
if (typeof document !== 'undefined') document.addEventListener('pointerdown', (e) => { lastTap = { x: e.clientX, y: e.clientY, t: Date.now() }; }, { capture: true, passive: true });

/** Measure about 14 frames (a quarter of a second). Smooth means a typical frame under 26 ms (better than ~38 frames a second). */
function measure() {
  if (smooth !== null) return Promise.resolve(smooth);
  if (measuring) return measuring;
  measuring = new Promise((resolve) => {
    const gaps = []; let last = 0, n = 0;
    const tick = (now) => {
      if (last) gaps.push(now - last); last = now; n++;
      if (n < 16) return requestAnimationFrame(tick);
      const g = gaps.slice(3).sort((a, b) => a - b), median = g[Math.floor(g.length / 2)] || 16;
      smooth = median < 26; resolve(smooth);
    };
    requestAnimationFrame(tick);
  });
  return measuring;
}

export const supported = () => typeof Element !== 'undefined' && typeof Element.prototype.animate === 'function';
/** Is the throw switched on for this screen right now? (season, motion setting, Web Animations, and a measured smooth device) */
export const throwReady = () => xmasActive() && !reduceMotion() && supported() && smooth !== false;
/** Call when a question appears: starts the quick frame check so the answer after it can fly at once. */
export function warmThrow() { if (xmasActive() && !reduceMotion() && supported() && smooth === null) measure(); }
export const _setSmooth = (v) => { smooth = v; };      // for tests

const NS = 'http://www.w3.org/2000/svg';
/** The little target (a wooden-rimmed bullseye in red, white and green) that sits on the corner of the question card. */
export function targetMark() {
  const svg = `<svg viewBox="0 0 80 80" width="100%" height="100%" aria-hidden="true" focusable="false"><circle cx="40" cy="40" r="37" fill="#8a5a2b" stroke="#12351f" stroke-width="3"/><circle cx="40" cy="40" r="31" fill="#fff" stroke="#12351f" stroke-width="2"/><circle cx="40" cy="40" r="24" fill="#d8342c"/><circle cx="40" cy="40" r="16.5" fill="#fff"/><circle cx="40" cy="40" r="9.5" fill="#1f7a3f"/><circle cx="40" cy="40" r="3.2" fill="#ffcf4a"/></svg>`;
  const splat = `<svg class="xm-splat" viewBox="0 0 80 80" width="100%" height="100%" aria-hidden="true" focusable="false"><g fill="#fff" stroke="#9db8d3" stroke-width="2"><circle cx="40" cy="40" r="20"/><circle cx="23" cy="30" r="10"/><circle cx="57" cy="28" r="9"/><circle cx="26" cy="56" r="9"/><circle cx="58" cy="55" r="11"/><circle cx="40" cy="14" r="6"/><circle cx="66" cy="42" r="5"/></g></svg>`;
  void NS;
  return h('div', { class: 'xmark', 'aria-hidden': 'true' }, h('span', { class: 'xm-board', html: svg }), h('span', { class: 'xm-sp', html: splat }));
}

const ballEl = (size, cls) => h('div', { class: 'xsb-ball ' + cls, style: { width: size + 'px', height: size + 'px', left: -size / 2 + 'px', top: -size / 2 + 'px' } });

/**
 * Throw a snowball from where Max just tapped to the target element. Resolves when it has landed (or at once when the throw is off).
 * It never throws an error and never blocks anything: callers do not need to await it.
 */
export async function snowThrow(markEl, from) {
  try {
    if (!markEl || !markEl.isConnected || !throwReady()) return false;
    if (smooth === null) { const ok = await measure(); if (!ok) { markEl.remove(); return false; } if (!markEl.isConnected) return false; }
    const r = markEl.getBoundingClientRect();
    if (!r.width) return false;
    const tx = r.left + r.width / 2, ty = r.top + r.height / 2;
    const tap = from || (lastTap && Date.now() - lastTap.t < 4000 ? lastTap : null);
    const sx = tap ? tap.x : innerWidth * 0.2, sy = tap ? tap.y : innerHeight * 0.85;
    const dx = tx - sx, dy = ty - sy, dist = Math.hypot(dx, dy);
    const dur = Math.round(Math.min(950, Math.max(520, 380 + dist * 0.55)));
    const rise = Math.max(70, Math.min(210, Math.abs(dx) * 0.22 + 60));
    const peak = Math.min(0.62, Math.max(0.3, 0.5 - dy / (rise * 9)));                   // when the ball is highest (a target above the start peaks earlier)
    const layer = h('div', { class: 'xsb', 'aria-hidden': 'true' });
    const balls = [[30, 'main', 0, 1], [22, 'ghost', 36, 0.5], [16, 'ghost', 72, 0.3], [11, 'ghost', 108, 0.18]];
    const anims = [];
    for (const [size, cls, delay, alpha] of balls) {
      const outer = h('div', { class: 'xsb-x', style: { left: sx + 'px', top: sy + 'px' } }), mid = h('div', { class: 'xsb-y' }), ball = ballEl(size, cls);
      if (alpha < 1) ball.style.opacity = String(alpha);
      mid.append(ball); outer.append(mid); layer.append(outer);
      const opt = { duration: dur, delay, fill: 'both' };
      anims.push(outer.animate([{ transform: 'translate3d(0,0,0)' }, { transform: `translate3d(${dx}px,0,0)` }], { ...opt, easing: 'linear' }));
      anims.push(mid.animate([
        { transform: 'translate3d(0,0,0)', offset: 0, easing: 'cubic-bezier(.25,.46,.45,.94)' },
        { transform: `translate3d(0,${-rise}px,0)`, offset: peak, easing: 'cubic-bezier(.55,.085,.68,.53)' },
        { transform: `translate3d(0,${dy}px,0)`, offset: 1 }], opt));
      if (cls === 'main') anims.push(ball.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(560deg)' }], { ...opt, easing: 'linear' }));
    }
    document.body.append(layer);
    const total = dur + 108 + 40;
    await new Promise((res) => setTimeout(res, dur));
    // landed: splat on the target, a wobble, and a little burst of snow
    markEl.classList.remove('hit'); void markEl.offsetWidth; markEl.classList.add('hit');
    if (markEl.animate) markEl.animate([{ transform: 'rotate(0) scale(1)' }, { transform: 'rotate(-12deg) scale(1.14)' }, { transform: 'rotate(8deg) scale(.96)' }, { transform: 'rotate(0) scale(1)' }], { duration: 520, easing: 'ease-out' });
    burst(tx, ty);
    setTimeout(() => { anims.forEach((a) => { try { a.cancel(); } catch { /* ok */ } }); layer.remove(); }, Math.max(0, total - dur));
    return true;
  } catch { return false; }
}

/** Six little snow puffs that fly out from the target (compositor transforms again). */
function burst(x, y) {
  const layer = h('div', { class: 'xsb', 'aria-hidden': 'true' });
  const cols = ['#fff', '#d9ecff', '#ffd24a', '#e0463a', '#3fbf72', '#fff'];
  const list = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * 6.2832 + Math.random() * 0.5, d = 46 + Math.random() * 34, p = h('div', { class: 'xsb-puff', style: { left: x + 'px', top: y + 'px', background: cols[i % cols.length] } });
    layer.append(p); list.push([p, Math.cos(a) * d, Math.sin(a) * d]);
  }
  document.body.append(layer);
  list.forEach(([p, dx, dy]) => { try { p.animate([{ transform: 'translate3d(0,0,0) scale(1)', opacity: 1 }, { transform: `translate3d(${dx}px,${dy}px,0) scale(.3)`, opacity: 0 }], { duration: 520, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'forwards' }); } catch { /* ok */ } });
  setTimeout(() => layer.remove(), 600);
}
