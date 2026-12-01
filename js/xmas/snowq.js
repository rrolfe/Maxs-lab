// Quiz questions turned into 2 or 3 short answers for the snow games (Snowball Fight signs, Sled Race lanes). Nov 30 2026.
// The questions are the quiz's own (adaptive to his level, never repeated) plus fresh math, so playing is also practice.
import { S, levelOf } from '../core/store.js';
import { shuffle } from '../core/dom.js';
import { buildRound, prepare } from '../quiz/engine.js';
import { makeMath } from '../quiz/math.js';

/** A quiz question as 2 or 3 signs: choice questions keep the right answer and up to two wrong ones; number questions get made-up neighbours. */
export function toSigns(q) {
  let opts, a;
  if (q.type === 'choice' && q.opts?.length >= 2) {
    const right = q.opts[q.a], wrong = shuffle(q.opts.filter((_, i) => i !== q.a)).slice(0, q.opts.length === 2 ? 1 : 2);
    opts = q.opts.length === 2 ? q.opts.slice() : [right, ...wrong]; a = opts.indexOf(right);
  } else if (q.type === 'number' && Number.isFinite(Number(q.a))) {
    const n = Number(q.a), set = new Set([n]);
    for (const c of shuffle([n + 1, n - 1, n + 10, n - 10, n + 2, n - 2, n * 2, Math.round(n / 2), n + 5, n - 5])) { if (set.size >= 3) break; if (Number.isFinite(c) && !set.has(c) && (n < 0 || c >= 0)) set.add(c); }
    opts = [...set].map(String); a = 0; const right = opts[0];
    opts = shuffle(opts); a = opts.indexOf(right);
  } else return null;
  return prepare({ ...q, type: 'choice', opts, a });
}

export async function pickQuestions(topic, need) {
  const out = [], ids = new Set();
  for (let k = 0; k < 3 && out.length < need; k++) {
    let round = []; try { round = await buildRound({ topic: topic === 'mix' ? null : topic, size: 8 }); } catch { round = []; }
    for (const q of round) { if (out.length >= need) break; if (ids.has(q.id)) continue; const c = toSigns(q); if (c) { ids.add(q.id); out.push(c); } }
  }
  let guard = 0;
  while (out.length < need && guard++ < 60) { const m = makeMath(levelOf('math'), Math.random, S.lang), c = toSigns({ ...m, slot: 'at' }); if (c && !ids.has(m.q)) { ids.add(m.q); out.push(c); } }
  return out;
}
