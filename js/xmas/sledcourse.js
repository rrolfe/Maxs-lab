// The Sled Race courses (Nov 30 2026). Pure data and maths (no screen needed), so a test can run a whole race in a few milliseconds.
// A course is laid out along its length s (downhill, in "units"). The track winds left and right (cx), has a half-width (hw), and carries gift boxes,
// speed pads, jump ramps, slalom gates, quiz gates, rough bumps and ice. Everything is placed by a hand-written list of "pieces", with a seeded random
// number generator, so each course is exactly the same every time (fair, and Max can beat his own best time).

export const VB = 235;            // base speed in units a second (about 3.5 seconds to cross one screen)

export const mulberry = (a) => () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (x) => x * x * (3 - 2 * x);

/** The three courses. `pieces` is the order things come in; the length is worked out from them. */
export const COURSE_DEFS = [
  {
    id: 'bunny', en: 'Bunny Hill', es: 'Colina del Conejo', note: { en: 'Wide and gentle. A good place to learn.', es: 'Ancha y suave. Un buen lugar para aprender.' },
    hw: 250, amp: 165, wl: 4400, ph: 0.4, carry: 0.74, ai: 0.93, aiQuiz: 0.45, aiBudget: 3, gap: 205, seed: 11, sky: '#eaf4ff',
    pieces: ['box', 'pad', 'ramp', 'box', 'slalom5', 'quiz', 'box', 'mound', 'pad', 'ramp', 'box', 'trees', 'slalom6', 'quiz', 'box', 'pad', 'ramp', 'ice', 'box', 'quiz', 'slalom5', 'box', 'padramp', 'quiz'],
  },
  {
    id: 'pines', en: 'Pine Pass', es: 'Paso de los Pinos', note: { en: 'Curvy, with trees and snowmen in the way.', es: 'Con curvas, y árboles y muñecos de nieve en el camino.' },
    hw: 222, amp: 205, wl: 4000, ph: 1.7, carry: 0.6, ai: 0.935, aiQuiz: 0.6, aiBudget: 4, gap: 185, seed: 23, sky: '#e4f1fb',
    pieces: ['box', 'trees', 'pad', 'ramp', 'slalom6', 'box', 'quiz', 'snowmen', 'box', 'padramp', 'slalom6', 'quiz', 'ice', 'box', 'trees', 'ramp', 'box', 'slalom7', 'quiz', 'snowmen', 'pad', 'ramp', 'slalom5', 'quiz', 'box'],
  },
  {
    id: 'aurora', en: 'Aurora Run', es: 'Pista de la Aurora', note: { en: 'Fast and twisty, with big jumps. Under the northern lights!', es: 'Rápida y con muchas curvas y saltos grandes. ¡Bajo la aurora boreal!' },
    hw: 200, amp: 235, wl: 4700, ph: 2.9, carry: 0.5, ai: 0.905, aiQuiz: 0.72, aiBudget: 6, gap: 165, seed: 37, sky: '#16264d', night: true,
    pieces: ['box', 'padramp', 'slalom7', 'quiz', 'snowmen', 'ice', 'pad', 'ramp', 'box', 'trees', 'slalom7', 'quiz', 'padramp', 'box', 'ice', 'snowmen', 'slalom6', 'quiz', 'ramp', 'box', 'slalom7', 'padramp', 'quiz', 'trees', 'ramp', 'box'],
  },
];

// how much course each piece uses (units), counting the gap before the thing and some room after it
const PIECE_LEN = { box: 380, pad: 330, ramp: 600, padramp: 820, mound: 380, trees: 600, snowmen: 600, ice: 560, quiz: 1050 };
const lenOf = (p) => (p.startsWith('slalom') ? Number(p.slice(6)) * 235 + 280 : PIECE_LEN[p]);

export const START_AT = 1500, FINISH_PAD = 1800, RUNOUT = 900;

/** Build a course from its definition: the shape, every thing on it, and the trees along the sides. */
export function makeCourse(def) {
  const rnd = mulberry(def.seed);
  const gap = 70;
  const total = def.pieces.reduce((n, p) => n + lenOf(p) + gap, 0);
  const len = START_AT + total + FINISH_PAD;
  const C = { def, id: def.id, len, hw0: def.hw, carry: def.carry, boxes: [], pads: [], ramps: [], gates: [], quiz: [], obst: [], mounds: [], ice: [], trees: [], spect: [], slalom: [] };

  // ---- the shape: a start straight, wide swings, and a finish straight
  const env = (s) => smooth(clamp((s - 900) / 1000, 0, 1)) * smooth(clamp((len - 300 - s) / 1500, 0, 1));
  C.cx = (s) => env(s) * (def.amp * Math.sin((s / def.wl) * 6.2832 + def.ph) + def.amp * 0.4 * Math.sin((s / (def.wl * 0.47)) * 6.2832 + def.ph * 1.7) + def.amp * 0.1 * Math.sin((s / (def.wl * 0.21)) * 6.2832 + 1.3));
  C.slope = (s) => (C.cx(s + 10) - C.cx(s - 10)) / 20;
  C.hw = (s) => def.hw * (1 + 0.07 * Math.sin(s / 1700 + def.ph));

  // ---- the pieces, laid out one after the other
  let cur = START_AT, nGroup = 0, nQuiz = 0, nBox = 0;
  const hwAt = (s) => C.hw(s);
  const lane = (f) => f * hwAt(cur);
  for (const p of def.pieces) {
    const L = lenOf(p);
    const jit = () => (rnd() - 0.5) * 0.3;
    if (p === 'box') {
      const n = rnd() < 0.55 ? 3 : 2, c = (rnd() - 0.5) * 0.5;
      for (let i = 0; i < n; i++) C.boxes.push({ id: nBox++, s: cur + 190, x: lane(c + (n === 3 ? (i - 1) * 0.5 : (i - 0.5) * 0.55)) });
    } else if (p === 'pad') {
      C.pads.push({ s: cur + 160, x: lane((rnd() - 0.5) * 0.9), w: 120, l: 130 });
    } else if (p === 'ramp') {
      C.ramps.push({ s: cur + 200, x: lane([-0.5, 0, 0.5][Math.floor(rnd() * 3)] + jit() * 0.5), w: 140, l: 80 });
    } else if (p === 'padramp') {
      const x = lane([-0.45, 0, 0.45][Math.floor(rnd() * 3)]);
      C.pads.push({ s: cur + 150, x, w: 130, l: 150 }); C.ramps.push({ s: cur + 520, x, w: 150, l: 90 });
    } else if (p.startsWith('slalom')) {
      const n = Number(p.slice(6)); const g = nGroup++;
      for (let i = 0; i < n; i++) {
        const s = cur + 140 + i * 235, sgn = (i + g) % 2 ? 1 : -1;
        C.gates.push({ s, x: sgn * hwAt(s) * (0.3 + rnd() * 0.12), gap: def.gap, group: g, i, n, last: i === n - 1 });
      }
    } else if (p === 'quiz') {
      C.quiz.push({ s: cur + 780, qi: nQuiz++ });
    } else if (p === 'mound') {
      C.mounds.push({ s: cur + 150, x: lane(-0.45 + rnd() * 0.3), r: 42 }, { s: cur + 270, x: lane(0.15 + rnd() * 0.3), r: 42 });
    } else if (p === 'trees' || p === 'snowmen') {
      let side = rnd() < 0.5 ? -1 : 1;
      for (let i = 0; i < 4; i++) { const s = cur + 150 + i * 120; C.obst.push({ s, x: side * hwAt(s) * (0.42 + rnd() * 0.18), r: 34, kind: p === 'trees' ? 'tree' : 'snowman', v: i }); side = -side; }
    } else if (p === 'ice') {
      const side = rnd() < 0.5 ? -1 : 1;
      C.ice.push({ s: cur + 100, l: 330, x0: side < 0 ? -9999 : 0, x1: side < 0 ? 0 : 9999 });
    }
    cur += L + gap;
  }
  C.finish = len;
  C.end = len + RUNOUT;
  for (const k of ['boxes', 'pads', 'ramps', 'gates', 'quiz', 'obst', 'mounds', 'ice']) C[k].sort((a, b) => a.s - b.s);
  C.nQuiz = nQuiz;

  // ---- trees along both sides, and a few cheering kids at the start and finish (only the picture needs them)
  for (let s = 100; s < len + RUNOUT; s += 55 + rnd() * 60) for (const side of [-1, 1]) {
    if (rnd() < 0.15) continue;
    C.trees.push({ s: s + rnd() * 30, side, off: 80 + rnd() * 420, h: 110 + rnd() * 70, v: Math.floor(rnd() * 4), lit: rnd() < 0.25 });
  }
  C.trees.sort((a, b) => a.s - b.s);
  for (const at of [260, len - 20]) for (let i = 0; i < 9; i++) C.spect.push({ s: at + (rnd() - 0.5) * 120, side: i % 2 ? 1 : -1, off: 40 + rnd() * 70, v: Math.floor(rnd() * 6), jump: rnd() * 6 });
  return C;
}

const cache = {};
export const getCourse = (id) => cache[id] || (cache[id] = makeCourse(COURSE_DEFS.find((d) => d.id === id) || COURSE_DEFS[0]));

/** Index of the first thing in a sorted list whose s is at least `s` (for drawing and checking only what is near). */
export function firstAt(list, s) { let lo = 0, hi = list.length; while (lo < hi) { const m = (lo + hi) >> 1; if (list[m].s < s) lo = m + 1; else hi = m; } return lo; }
