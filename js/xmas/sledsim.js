// The Sled Race engine (Nov 30 2026): no screen in here, only numbers, so a test can race a whole course in a blink and the picture code just reads the result.
// Everything lives in (s, x): s = how far down the hill, x = how far left or right of the middle of the track. The track winds (see sledcourse.js) and carries the sled
// along with it most of the way, so Max steers to pick a lane, line up a jump, thread a gate or dodge a snowball, not to fight every bend.
import { VB, firstAt, mulberry } from './sledcourse.js';

export const K = {
  VB, BOOSTX: 1.55, STEER: 285, GRIP: 6.5, ACC: 2.4, ZMAX: 52, R: 24, DT: 1 / 60,
  TRICK_T: 0.45, BALL_V: 560, BALL_LIFE: 1.7, STUN: 1.0, INV: 1.8, SHIELD_T: 9,
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const PROFILES = [
  { pace: 1.0, skill: 0.85, lane: 0.2 }, { pace: 0.98, skill: 0.7, lane: -0.25 }, { pace: 1.02, skill: 0.6, lane: 0.35 },
  { pace: 0.96, skill: 0.8, lane: -0.1 }, { pace: 1.01, skill: 0.5, lane: 0 },
];
const GRID = [[270, -82], [270, 82], [170, -82], [170, 82], [70, -82], [70, 82]];
export const PLAYER_SLOT = 3;

function newRacer(crew, s, x, me) {
  return { crew, me, s, x, v: 0, vx: 0, u: 0, boost: 0, stun: 0, slow: 0, inv: 0, bonkCool: 0, air: 0, airT: 0, z: 0, trick: 0, trickDone: false, trickBoost: false, spin: 0,
    item: null, itemT: 0, volley: 0, volleyT: 0, shield: 0, streak: 0, lastGroup: -1, lastI: -1, taken: new Set(), padId: -1, rampId: -1, moundId: -1, plan: new Map(),
    finished: false, finishT: 0, place: 0, quizRight: 0, quizSeen: 0, pace: 1, skill: 0.7, lane: 0, rough: false, onIce: false, rot: 0, hurtT: 0, spinOut: 0, phase: 0 };
}

/** Start a race on course C. `quizzes` are the questions for the quiz gates (prepared, with `shown` and `correctShown`). */
export function makeRace(C, { pick = 0, quizzes = [], seed = 1, countdown = 3.2 } = {}) {
  const rng = mulberry(seed * 7919 + 13);
  const R = { C, rng, t: 0, phase: 'count', cd: countdown, tRace: 0, racers: [], balls: [], events: [], quizzes, over: false, finishedN: 0, finishAt: 0, noAiThrow: false, aiThrows: 0,
    stats: { tricks: 0, hits: 0, hurts: 0, bonks: 0, gates: 0, slalom: 0, quizRight: 0, quizSeen: 0, throws: 0, boxes: 0 } };
  const crews = [0, 1, 2, 3, 4, 5].filter((i) => i !== pick);
  let a = 0;
  for (let g = 0; g < 6; g++) {
    const me = g === PLAYER_SLOT, r = newRacer(me ? pick : crews[a], GRID[g][0], GRID[g][1], me);
    if (!me) { const p = PROFILES[a % PROFILES.length]; r.pace = p.pace; r.skill = p.skill; r.lane = p.lane; r.phase = rng() * 6.28; a++; }
    R.racers.push(r);
  }
  R.me = R.racers[PLAYER_SLOT];
  return R;
}

// ----------------------------------------------------------------------------------------------- movement (the same for Max and the computer racers)
function moveRacer(R, r, u, dt) {
  const C = R.C, hw = C.hw(r.s);
  r.boost = Math.max(0, r.boost - dt); r.stun = Math.max(0, r.stun - dt); r.slow = Math.max(0, r.slow - dt); r.inv = Math.max(0, r.inv - dt); r.bonkCool = Math.max(0, r.bonkCool - dt);
  r.shield = Math.max(0, r.shield - dt); r.hurtT = Math.max(0, r.hurtT - dt);
  // the ground under us
  r.onIce = false;
  for (let i = firstAt(C.ice, r.s - 420); i < C.ice.length && C.ice[i].s <= r.s; i++) { const p = C.ice[i]; if (r.s <= p.s + p.l && r.x >= p.x0 && r.x <= p.x1) r.onIce = true; }
  const over = Math.abs(r.x) - hw; r.rough = over > 0;
  let grip = K.GRIP, vT = K.VB * (r.me ? 1 : r.pace * C.def.ai * (1 + R.band(r)));
  if (r.onIce) { grip *= 0.2; vT *= 1.05; }
  if (r.rough) vT *= 0.62;
  if (r.slow > 0) vT *= 0.6;
  if (r.boost > 0) vT *= K.BOOSTX;
  if (r.stun > 0) { vT *= 0.3; u = 0; }
  if (r.finished) { vT = K.VB * 0.3; u = clamp(-r.x / 80, -1, 1); }
  if (r.air > 0) grip *= 0.3;
  r.v += (vT - r.v) * Math.min(1, K.ACC * dt);
  const vxT = u * K.STEER * (0.7 + 0.3 * Math.min(1, r.v / K.VB));
  r.vx += (vxT - r.vx) * Math.min(1, grip * dt);
  r.s += r.v * dt;
  r.x += (r.vx - (1 - C.carry) * C.slope(r.s) * r.v) * dt;
  // the soft bank: deep snow slows us down, and past that there is a wall
  const lim = hw + 70;
  if (r.x > lim || r.x < -lim) { r.x = clamp(r.x, -lim, lim); r.vx *= -0.35; if (r.bonkCool <= 0) { r.bonkCool = 0.5; r.v *= 0.85; if (r.me) { R.stats.bonks++; R.events.push({ type: 'wall' }); } } }
  // in the air
  if (r.air > 0) {
    r.air -= dt; r.z = Math.sin(Math.PI * clamp(1 - r.air / r.airT, 0, 1)) * K.ZMAX;
    if (r.trick > 0) { r.trick -= dt; r.spin = 6.2832 * (1 - Math.max(0, r.trick) / K.TRICK_T); if (r.trick <= 0) { r.trick = 0; r.trickDone = true; r.trickBoost = true; r.spin = 6.2832; R.events.push({ type: 'trick', r }); } }
    if (r.air <= 0) {
      r.air = 0; r.z = 0;
      if (r.trick > 0) { r.trick = 0; if (r.me) R.events.push({ type: 'trickMiss' }); }
      r.spin = 0;
      if (r.trickBoost) { r.boost = Math.max(r.boost, 1.5); r.trickBoost = false; if (r.me) R.stats.tricks++; R.events.push({ type: 'trickLand', r }); }
      else R.events.push({ type: 'land', r });
    }
  }
  if (r.stun > 0) r.spinOut = (r.spinOut + dt * 13) % 6.2832; else r.spinOut = 0;
  const wv = r.vx + C.carry * C.slope(r.s) * r.v;                   // how fast we really slide sideways over the ground
  r.rot = r.stun > 0 ? r.spinOut : -clamp(Math.atan2(wv, Math.max(60, r.v)) * 1.15, -0.8, 0.8);   // the nose points where we are going (a plus turn is to the left)
}

function startTrick(R, r) { if (r.air > 0 && r.trick <= 0 && !r.trickDone) { r.trick = K.TRICK_T; R.events.push({ type: 'trickStart', r }); return true; } return false; }

function hit(R, victim, by) {
  if (victim.inv > 0 || victim.finished) return false;
  if (victim.shield > 0) { victim.shield = 0; victim.inv = 0.6; R.events.push({ type: 'block', r: victim }); return false; }
  victim.stun = K.STUN; victim.v *= 0.45; victim.boost = 0; victim.inv = victim.me ? 3 : K.INV; victim.hurtT = 1.2;
  if (by && by.me) R.stats.hits++;
  if (victim.me) R.stats.hurts++;
  R.events.push({ type: 'hit', r: victim, by });
  return true;
}

function rollItem(R, r) {
  const rank = rankOf(R, r), x = R.rng();
  if (rank >= 4) return x < 0.3 ? 'snow3' : x < 0.6 ? 'cocoa' : x < 0.9 ? 'snow' : 'shield';
  if (rank <= 2) return x < 0.42 ? 'snow' : x < 0.72 ? 'shield' : x < 0.87 ? 'cocoa' : 'snow3';
  return x < 0.4 ? 'snow' : x < 0.6 ? 'snow3' : x < 0.82 ? 'cocoa' : 'shield';
}

/** Nearest racer within range, ahead first, then behind (so the leader can still use a snowball on the ones chasing). */
export function findTarget(R, r) {
  let best = null, bd = 1e9;
  for (const o of R.racers) {
    if (o === r || o.finished || (r.me ? false : !o.me)) continue;
    const ds = o.s - r.s; if (ds < 30 || ds > 900 || Math.abs(o.x - r.x) > 280) continue;
    if (ds < bd) { bd = ds; best = o; }
  }
  if (best || !r.me) return best;
  for (const o of R.racers) { if (o === r || o.finished) continue; const ds = r.s - o.s; if (ds < 30 || ds > 600 || Math.abs(o.x - r.x) > 280) continue; if (ds < bd) { bd = ds; best = o; } }
  return best;
}

function fireBall(R, r, target) {
  const back = target && target.s < r.s;
  const vb = back ? r.v - 640 : r.v + K.BALL_V;
  const rel = target ? Math.abs(target.s - r.s) : 400, closing = Math.max(120, Math.abs(vb - (target ? target.v : r.v)));
  const T = clamp(rel / closing, 0.2, 1.5);
  const err = r.me ? 0 : (R.rng() - 0.5) * 70;
  const vx = target ? clamp((target.x + err - r.x) / T, -460, 460) : 0;
  R.balls.push({ s: r.s + (back ? -34 : 34), x: r.x, vs: vb, vx, life: K.BALL_LIFE, by: r, tgt: target, home: r.me && !!target });
  R.events.push({ type: 'throw', r });
  if (r.me) R.stats.throws++;
}

/** The throw / use button. Returns true when something happened. */
export function useItem(R, r) {
  if (!r.item || r.stun > 0 || r.finished) return false;
  const it = r.item;
  if (it === 'snow' || it === 'snow3') {
    const tg = findTarget(R, r);
    fireBall(R, r, tg);
    if (it === 'snow3') { r.volley = 2; r.volleyT = 0.17; }
  } else if (it === 'cocoa') { r.boost = Math.max(r.boost, 2.2); R.events.push({ type: 'cocoa', r }); }
  else if (it === 'shield') { r.shield = K.SHIELD_T; R.events.push({ type: 'shield', r }); }
  r.item = null; r.itemT = 0;
  return true;
}

// ----------------------------------------------------------------------------------------------- the computer racers
function plan(r, key, p, rng) { if (!r.plan.has(key)) r.plan.set(key, rng() < p); return r.plan.get(key); }

export function autoSteer(R, r, skillOverride) {
  const C = R.C, hw = C.hw(r.s), sk = skillOverride == null ? r.skill : skillOverride;
  let tx = r.lane * hw, prio = 0, set = (x, p) => { if (p > prio) { tx = x; prio = p; } };
  // things to dodge
  for (let i = firstAt(C.obst, r.s - 40); i < C.obst.length && C.obst[i].s < r.s + 250; i++) { const o = C.obst[i]; if (Math.abs(o.x - r.x) < o.r + 50) set(o.x + (r.x >= o.x ? 1 : -1) * (o.r + 70), 9); }
  for (let i = firstAt(C.mounds, r.s - 40); i < C.mounds.length && C.mounds[i].s < r.s + 220; i++) { const o = C.mounds[i]; if (Math.abs(o.x - r.x) < o.r + 40 && plan(r, 'm' + i, 0.75, R.rng)) set(o.x + (r.x >= o.x ? 1 : -1) * (o.r + 60), 8); }
  // things to aim for
  for (let i = firstAt(C.gates, r.s + 5); i < C.gates.length && C.gates[i].s < r.s + 330; i++) { const g = C.gates[i]; if (plan(r, 'g' + i, 0.45 + 0.5 * sk, R.rng)) { set(g.x, 6); break; } }
  for (let i = firstAt(C.quiz, r.s); i < C.quiz.length && C.quiz[i].s < r.s + 700; i++) {
    const q = R.quizzes[C.quiz[i].qi]; if (!q) break;
    const key = 'ql' + i, n = q.shown.length;
    if (!r.plan.has(key)) { let ln = q.correctShown; if (R.rng() >= clamp(C.def.aiQuiz * (0.6 + 0.8 * sk), 0.15, 0.95)) ln = (q.correctShown + 1 + Math.floor(R.rng() * (n - 1))) % n; r.plan.set(key, ln); }
    const hq = C.hw(C.quiz[i].s); set(-hq + ((2 * hq) / n) * (r.plan.get(key) + 0.5), 7); break;
  }
  for (let i = firstAt(C.ramps, r.s); i < C.ramps.length && C.ramps[i].s < r.s + 380; i++) { const p = C.ramps[i]; if (Math.abs(p.x - r.x) < 230 && plan(r, 'r' + i, 0.4 + 0.5 * sk, R.rng)) { set(p.x, 5); break; } }
  for (let i = firstAt(C.pads, r.s); i < C.pads.length && C.pads[i].s < r.s + 320; i++) { const p = C.pads[i]; if (Math.abs(p.x - r.x) < 180 && plan(r, 'p' + i, 0.5 + 0.45 * sk, R.rng)) { set(p.x, 4); break; } }
  if (!r.item) for (let i = firstAt(C.boxes, r.s); i < C.boxes.length && C.boxes[i].s < r.s + 300; i++) { const b = C.boxes[i]; if (!r.taken.has(b.id) && Math.abs(b.x - r.x) < 190) { set(b.x, 3); break; } }
  if (r.finished) tx = 0;
  tx = clamp(tx, -hw * 0.84, hw * 0.84);
  return clamp((tx - r.x) / 55, -1, 1);
}

function aiActions(R, r, dt) {
  if (r.air > 0 && !r.trickDone && r.trick <= 0 && r.air < r.airT - 0.12 && R.rng() < 0.5 + 0.4 * r.skill) startTrick(R, r);
  if (!r.item) return;
  r.itemT += dt;
  if (r.item === 'cocoa' || r.item === 'shield') { if (r.itemT > 1.2) useItem(R, r); return; }
  if (R.noAiThrow || r.itemT < 1.0) return;
  const me = R.me, ds = me.s - r.s;
  if (R.aiThrows < R.C.def.aiBudget && ds > 100 && ds < 620 && Math.abs(me.x - r.x) < 170 && !me.finished && R.rng() < dt * (0.4 + 0.5 * r.skill)) {
    fireBall(R, r, me); R.aiThrows++; if (r.item === 'snow3') { r.volley = 2; r.volleyT = 0.22; } r.item = null; r.itemT = 0;
  }
}

// ----------------------------------------------------------------------------------------------- the rules: things on the course
function triggers(R, r, prevS) {
  const C = R.C;
  // gift boxes
  for (let i = firstAt(C.boxes, r.s - 40); i < C.boxes.length && C.boxes[i].s <= r.s + 40; i++) {
    const b = C.boxes[i]; if (r.taken.has(b.id) || r.air > 0 || Math.abs(b.x - r.x) > 36 || Math.abs(b.s - r.s) > 36) continue;
    r.taken.add(b.id);
    if (!r.item) { r.item = rollItem(R, r); r.itemT = 0; if (r.me) R.stats.boxes++; R.events.push({ type: 'box', r, item: r.item }); }
    else R.events.push({ type: 'boxFull', r });
  }
  // speed pads
  for (let i = firstAt(C.pads, r.s - 160); i < C.pads.length && C.pads[i].s <= r.s; i++) {
    const p = C.pads[i]; if (r.s > p.s + p.l || Math.abs(p.x - r.x) > p.w / 2 + 6) { if (r.padId === i) r.padId = -1; continue; }
    if (r.padId !== i) { r.padId = i; r.boost = Math.max(r.boost, 1.15); R.events.push({ type: 'pad', r }); }
  }
  // jump ramps
  for (let i = firstAt(C.ramps, r.s - 120); i < C.ramps.length && C.ramps[i].s <= r.s; i++) {
    const p = C.ramps[i]; if (r.s > p.s + p.l || Math.abs(p.x - r.x) > p.w / 2 + 4) { if (r.rampId === i) r.rampId = -1; continue; }
    if (r.rampId !== i && r.air <= 0 && r.v > 130) { r.rampId = i; r.airT = 0.95 + clamp((r.v - 200) / 600, 0, 0.5); r.air = r.airT; r.trick = 0; r.trickDone = false; r.trickBoost = false; R.events.push({ type: 'ramp', r }); }
  }
  // snow bumps and obstacles
  for (let i = firstAt(C.mounds, r.s - 80); i < C.mounds.length && C.mounds[i].s <= r.s + 60; i++) {
    const o = C.mounds[i]; if (r.air > 0 || r.moundId === i) continue; if (Math.hypot(o.s - r.s, o.x - r.x) < o.r + 14) { r.moundId = i; r.slow = Math.max(r.slow, 0.6); R.events.push({ type: 'mound', r }); }
  }
  for (let i = firstAt(C.obst, r.s - 80); i < C.obst.length && C.obst[i].s <= r.s + 80; i++) {
    const o = C.obst[i]; if (r.air > 0) continue; const dx = r.x - o.x, ds = r.s - o.s, d = Math.hypot(dx, ds), lim = o.r + K.R - 4;
    if (d < lim) {
      r.x += (dx >= 0 ? 1 : -1) * Math.max(2, (lim - d) * 0.8); r.vx = (dx >= 0 ? 1 : -1) * 90;
      if (r.bonkCool <= 0) { r.bonkCool = 0.7; r.v *= 0.5; r.boost = 0; if (r.me) R.stats.bonks++; R.events.push({ type: 'bonk', r }); }
    }
  }
  // slalom gates
  for (let i = firstAt(C.gates, prevS + 0.0001); i < C.gates.length && C.gates[i].s <= r.s; i++) {
    const g = C.gates[i]; if (g.s <= prevS) continue;
    const inside = Math.abs(r.x - g.x) < g.gap / 2;
    if (inside) {
      r.streak = r.lastGroup === g.group && r.lastI === g.i - 1 ? r.streak + 1 : 1; r.boost = Math.max(r.boost, 0.45);
      if (r.me) { R.stats.gates++; R.events.push({ type: 'gate', streak: r.streak, r, gi: i }); }
      if (g.last && r.streak === g.n) { r.boost = Math.max(r.boost, 1.3); if (r.me) { R.stats.slalom++; R.events.push({ type: 'slalom', r }); } }
    } else { if (r.me) R.events.push({ type: 'gateMiss', gi: i }); r.streak = 0; }
    r.lastGroup = g.group; r.lastI = g.i;
  }
  // quiz gates
  for (let i = firstAt(C.quiz, prevS + 0.0001); i < C.quiz.length && C.quiz[i].s <= r.s; i++) {
    const qg = C.quiz[i]; if (qg.s <= prevS) continue; const q = R.quizzes[qg.qi]; if (!q) continue;
    const n = q.shown.length, hw = C.hw(qg.s), lane = clamp(Math.floor(((r.x + hw) / (2 * hw)) * n), 0, n - 1), ok = lane === q.correctShown;
    if (r.me) { R.stats.quizSeen++; if (ok) R.stats.quizRight++; R.events.push({ type: 'quiz', ok, lane, qi: qg.qi, q }); }
    if (ok) { r.boost = Math.max(r.boost, 1.9); r.quizRight++; } else { r.slow = Math.max(r.slow, 0.45); }
  }
}

function stepBalls(R, dt) {
  for (const b of R.balls) {
    b.life -= dt;
    if (b.home && b.tgt && !b.tgt.finished) b.vx += clamp((b.tgt.x - b.x) * 5 - b.vx, -1000 * dt, 1000 * dt);
    b.s += b.vs * dt; b.x += b.vx * dt;
    for (const o of R.racers) {
      if (o === b.by || o.finished || b.life <= 0 || (b.by.me ? o.me : !o.me)) continue;
      if (Math.abs(b.s - o.s) < 32 && Math.abs(b.x - o.x) < 30 && o.air <= 0) { b.life = 0; hit(R, o, b.by); }
    }
  }
  R.balls = R.balls.filter((b) => b.life > 0);
}

function bump(R) {
  const L = R.racers;
  for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
    const a = L[i], b = L[j]; if (a.air > 0 || b.air > 0) continue;
    const ds = a.s - b.s, dx = a.x - b.x;
    if (Math.abs(ds) < 74 && Math.abs(dx) < 46) { const p = (46 - Math.abs(dx)) / 2 + 0.5, sg = dx >= 0 ? 1 : -1; a.x += sg * p; b.x -= sg * p; if (ds > 0) b.v *= 0.996; else a.v *= 0.996; }
  }
}

export function rankOf(R, r) {
  let n = 1;
  for (const o of R.racers) { if (o === r) continue; if (o.finished && !r.finished) n++; else if (o.finished && r.finished) { if (o.place < r.place) n++; } else if (!o.finished && !r.finished && o.s > r.s) n++; }
  return n;
}

/** Everyone, in finishing order (the ones still racing are sorted by how far they got). */
export function standings(R) {
  const L = R.racers.slice().sort((a, b) => (a.finished && b.finished ? a.place - b.place : a.finished ? -1 : b.finished ? 1 : b.s - a.s));
  return L.map((r, i) => ({ r, place: i + 1, time: r.finished ? r.finishT : 0 }));
}

// ----------------------------------------------------------------------------------------------- one step of the race
/** input = { steer: -1..1 (held), trick: true on the frame the button goes down, item: true on the frame the button goes down } */
export function step(R, dt, input = {}) {
  R.t += dt;
  const C = R.C;
  // keeps the pack together: a computer racer far behind Max speeds up a little, one far ahead eases off, and each has slow ups and downs of its own
  // (a racer far ahead of Max eases off faster than one far behind him hurries, so a slower driver still stays in the pack)
  R.band = (r) => { const d = R.me.s - r.s; return (d >= 0 ? clamp(d / 1100, 0, 1) * 0.1 : -clamp(-d / 520, 0, 1.3) * 0.1) + 0.035 * Math.sin(R.t * 0.21 + r.phase); };
  if (R.phase === 'count') {
    R.cd -= dt;
    for (const r of R.racers) { r.u = 0; r.v = 0; }
    if (R.cd <= 0) { R.phase = 'race'; R.events.push({ type: 'go' }); }
    return;
  }
  R.tRace += dt;
  for (const r of R.racers) {
    const prevS = r.s;
    let u;
    if (r.me && !r.finished) {
      const want = clamp(input.steer || 0, -1, 1); r.u += (want - r.u) * Math.min(1, 12 * dt); u = r.u;
      if (input.trick) startTrick(R, r);
      if (input.item) useItem(R, r);
    } else { u = autoSteer(R, r); r.u = u; if (!r.me) aiActions(R, r, dt); }
    if (r.volley > 0) { r.volleyT -= dt; if (r.volleyT <= 0) { r.volley--; r.volleyT = 0.17; fireBall(R, r, findTarget(R, r)); } }
    moveRacer(R, r, u, dt);
    if (!r.finished) triggers(R, r, prevS);
    if (!r.finished && r.s >= C.finish) { r.finished = true; r.finishT = R.tRace - (r.s - C.finish) / Math.max(1, r.v); R.finishedN++; r.place = R.finishedN; R.events.push({ type: 'finish', r, place: r.place }); if (r.me && !R.finishAt) R.finishAt = R.tRace; }
    if (r.s > C.end) { r.s = C.end; r.v = 0; }
  }
  bump(R); stepBalls(R, dt);
  if (R.me.finished && R.tRace - R.finishAt > 1.6) R.over = true;
  if (R.tRace > 300 && !R.me.finished) { R.me.finished = true; R.finishedN++; R.me.place = R.finishedN; R.me.finishT = R.tRace; R.finishAt = R.tRace; R.over = true; }
}

/** Run the race with nobody touching anything, or with a simple helper standing in for Max (tests only). */
export function simulate(R, { auto = null, maxT = 400 } = {}) {
  const n = Math.round(maxT / K.DT);
  for (let i = 0; i < n && !R.over; i++) {
    const input = { steer: 0 };
    if (auto != null) { input.steer = autoSteer(R, R.me, auto); if (R.me.air > 0 && R.me.trick <= 0 && !R.me.trickDone && R.me.air < R.me.airT - 0.1) input.trick = true; if (R.me.item && R.t > 1 && R.rng() < 0.01) input.item = true; }
    step(R, K.DT, input); R.events.length = 0;
  }
  return R;
}
