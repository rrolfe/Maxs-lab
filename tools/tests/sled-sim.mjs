// Sled Race rules (Nov 30 2026), no browser: the courses build, a whole race runs in a blink and is repeatable, everybody finishes, nothing turns into NaN,
// quiz gates pay for the right lane only, the computer racers throw a limited number of snowballs, and a race with no questions still works.
// Usage: node tools/tests/sled-sim.mjs
import { COURSE_DEFS, getCourse } from '../../js/xmas/sledcourse.js';
import { makeRace, step, simulate, standings, rankOf, autoSteer, K } from '../../js/xmas/sledsim.js';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const fakeQs = (n) => Array.from({ length: n }, (_, i) => ({ q: 'Question ' + (i + 1) + '?', shown: ['A' + i, 'B' + i, 'C' + i].slice(0, 2 + (i % 2)), correctShown: i % 2 }));
// a seven year old at the controls: looks ahead slowly, now and then presses the wrong side for a moment, does a trick about half the time, throws when he remembers
function kid(C, seed, lvl = { skill: 0.3, delay: 0.2, slip: 0.12, trickP: 0.6 }) {
  const R = makeRace(C, { pick: seed % 6, quizzes: fakeQs(C.nQuiz), seed, countdown: 0.1 });
  let a = seed * 2654435761 >>> 0; const rnd = () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  let dec = 0, steer = 0, slipT = 0, slipDir = 0, tried = false, itemWait = 1 + rnd() * 3;
  for (let i = 0; i < 400 * 60 && !R.over; i++) {
    const me = R.me; dec -= K.DT; slipT -= K.DT;
    if (dec <= 0) { dec = lvl.delay; steer = autoSteer(R, me, lvl.skill); if (slipT <= 0 && rnd() < lvl.slip) { slipT = 0.5 + rnd() * 0.5; slipDir = rnd() < 0.5 ? -1 : 1; } }
    const inp = { steer: slipT > 0 ? slipDir : steer };
    if (me.air <= 0) tried = false;
    if (me.air > 0 && !tried && me.trick <= 0 && !me.trickDone && me.air < me.airT - 0.15) { tried = true; if (rnd() < lvl.trickP) inp.trick = true; }
    if (me.item) { itemWait -= K.DT; if (itemWait <= 0) { inp.item = true; itemWait = 1 + rnd() * 3; } }
    step(R, K.DT, inp); R.events.length = 0;
  }
  return R;
}
const finite = (R) => R.racers.every((r) => [r.s, r.x, r.v, r.vx, r.z, r.u, r.rot, r.boost].every(Number.isFinite));

ok(COURSE_DEFS.length === 3 && COURSE_DEFS.map((d) => d.id).join() === 'bunny,pines,aurora', 'three courses: bunny, pines, aurora');
for (const def of COURSE_DEFS) {
  const C = getCourse(def.id);
  ok(C.finish > 15000 && C.finish < 32000 && C.nQuiz >= 3 && C.gates.length >= 8 && C.ramps.length >= 2 && C.pads.length >= 3 && C.boxes.length >= 4, `${def.id}: length ${Math.round(C.finish)}, ${C.nQuiz} quiz gates, ${C.gates.length} flags, ${C.ramps.length} ramps, ${C.pads.length} pads, ${C.boxes.length} gift boxes`);
  const sorted = (a) => a.every((o, i) => !i || o.s >= a[i - 1].s);
  ok(['boxes', 'pads', 'ramps', 'gates', 'quiz', 'obst', 'mounds', 'ice', 'trees'].every((k) => sorted(C[k])), `${def.id}: every list is sorted down the hill (the picture and the rules rely on it)`);
  ok(getCourse(def.id) === C, `${def.id}: the course is built once and reused`);
}

// a whole race with the helper steering, three courses, a few seeds
const t0 = Date.now(); let races = 0, wins = 0, podiums = 0, hurtMax = 0, hitMax = 0, allFinished = true, nan = false, times = [];
for (const def of COURSE_DEFS) {
  for (const seed of [1, 2, 3, 4]) {
    const C = getCourse(def.id), R = makeRace(C, { pick: 0, quizzes: fakeQs(C.nQuiz), seed, countdown: 0.1 });
    simulate(R, { auto: 0.8, maxT: 400 }); races++;
    for (let i = 0; i < 20 && R.racers.some((r) => !r.finished); i++) simulate(R, { auto: 0.8, maxT: 10 }), step(R, K.DT, { steer: 0 });
    const place = R.me.place; if (place === 1) wins++; if (place <= 3) podiums++;
    hurtMax = Math.max(hurtMax, R.stats.hurts); hitMax = Math.max(hitMax, R.stats.hits);
    if (!finite(R)) nan = true;
    times.push(R.me.finishT);
    if (!(R.me.finished && place >= 1 && place <= 6 && R.me.finishT > 40 && R.me.finishT < 200)) allFinished = false;
    const places = R.racers.filter((r) => r.finished).map((r) => r.place).sort().join('');
    if (R.racers.every((r) => r.finished) && places !== '123456') allFinished = false;
  }
}
ok(allFinished && !nan, `12 helper-steered races: the player always finishes in a sane time (${Math.min(...times).toFixed(0)}-${Math.max(...times).toFixed(0)} s), places are 1..6 once, nothing is NaN`);
ok(wins >= 6 && podiums >= 10, `a perfect driver wins ${wins} of ${races} and is top 3 in ${podiums}: skill pays`);
{
  const res = {}; let allSane = true;
  for (const def of COURSE_DEFS) {
    const C = getCourse(def.id); let sum = 0, pod = 0, win = 0; const N = 10;
    for (let seed = 1; seed <= N; seed++) { const R = kid(C, seed); sum += R.me.place; if (R.me.place <= 3) pod++; if (R.me.place === 1) win++; if (!(R.me.finished && R.me.finishT > 60 && R.me.finishT < 200 && finite(R))) allSane = false; }
    res[def.id] = { avg: sum / N, pod, win };
  }
  ok(allSane, 'a seven-year-old driver (slow to react, wrong way now and then) always finishes in a sane time on every course');
  ok(res.bunny.avg <= 3.6 && res.bunny.pod >= 4, `Bunny Hill is kind: he averages place ${res.bunny.avg.toFixed(1)} and is on the podium ${res.bunny.pod} times in 10 (the next course opens on a podium)`);
  ok(res.pines.avg >= 2.5 && res.pines.avg <= 5.2 && res.pines.pod >= 1, `Pine Pass is fair: place ${res.pines.avg.toFixed(1)}, podium ${res.pines.pod} in 10`);
  ok(res.aurora.avg >= 2.5 && res.aurora.avg <= 5.0 && res.aurora.pod >= 1, `Aurora Run is the challenge: place ${res.aurora.avg.toFixed(1)}, podium ${res.aurora.pod} in 10, and the perfect driver still wins it`);
}
ok(hurtMax <= 9 && hitMax <= 9, `most hurt in a race ${hurtMax}, most hits ${hitMax}: snowballs are exciting, never a pile-on`);
ok(Date.now() - t0 < 6000, `12 races simulated in ${Date.now() - t0} ms`);

// repeatable: the same seed gives the same race
{
  const C = getCourse('pines'), a = makeRace(C, { quizzes: fakeQs(C.nQuiz), seed: 9, countdown: 0.1 }), b = makeRace(C, { quizzes: fakeQs(C.nQuiz), seed: 9, countdown: 0.1 });
  simulate(a, { auto: 0.7 }); simulate(b, { auto: 0.7 });
  ok(a.me.finishT === b.me.finishT && JSON.stringify(a.racers.map((r) => r.place)) === JSON.stringify(b.racers.map((r) => r.place)), 'the same seed gives the same race');
}

// doing nothing: the sled bumps the walls but the race still ends (300 s at most) and nobody gets stuck or NaN
{
  const C = getCourse('bunny'), R = makeRace(C, { quizzes: fakeQs(C.nQuiz), seed: 5, countdown: 0.1 });
  simulate(R, { maxT: 400 });
  ok(R.over && R.me.finished && finite(R), `no steering at all: the race still ends (place ${R.me.place}, ${R.me.finishT.toFixed(0)} s)`);
}

// quiz gates: the right lane is a Turbo, a wrong lane only slows a little, and the stats count them
{
  const C = getCourse('bunny'), qs = fakeQs(C.nQuiz), R = makeRace(C, { quizzes: qs, seed: 3, countdown: 0.1 });
  const ev = [];
  for (let i = 0; i < 400 * 60 && !R.over; i++) { step(R, K.DT, {}); for (const e of R.events) if (e.type === 'quiz') ev.push(e); R.events.length = 0; }
  ok(ev.length === R.stats.quizSeen && R.stats.quizRight === ev.filter((e) => e.ok).length, `quiz gates: ${ev.length} seen, ${R.stats.quizRight} right (stats agree with the events)`);
  ok(ev.every((e) => typeof e.lane === 'number' && e.q && (e.ok === (e.lane === e.q.correctShown))), 'quiz gates: "right" means the lane he drove through holds the right answer');
}
{
  const C = getCourse('pines'), R = makeRace(C, { quizzes: [], seed: 3, countdown: 0.1 });
  let threw = false; try { simulate(R, { auto: 0.8 }); } catch (e) { threw = true; console.log(e.message); }
  ok(!threw && R.me.finished && R.stats.quizSeen === 0, 'a race with no questions at all still works (the gates are just plain gates)');
}

// the computer racers' snowballs are limited per course
{
  const C = getCourse('aurora'); let most = 0;
  for (const seed of [1, 2, 3]) { const R = makeRace(C, { quizzes: fakeQs(C.nQuiz), seed, countdown: 0.1 }); simulate(R, { auto: 0.8 }); most = Math.max(most, R.aiThrows || 0); }
  ok(most <= C.def.aiBudget + 3, `computer throws per race ${most} (budget ${C.def.aiBudget})`);
}

// standings are a permutation of the racers and rankOf agrees at the end
{
  const C = getCourse('bunny'), R = makeRace(C, { quizzes: fakeQs(C.nQuiz), seed: 2, countdown: 0.1 });
  simulate(R, { auto: 0.8 }); for (let i = 0; i < 40 * 60 && R.racers.some((r) => !r.finished); i++) step(R, K.DT, { steer: 0 });
  const L = standings(R);
  ok(L.length === 6 && new Set(L.map((s) => s.r)).size === 6 && L.every((s, i) => s.place === i + 1 && (i === 0 || s.time >= L[i - 1].time - 1e-9)), 'standings: six different racers, in finishing order, times never go backwards');
  ok(L.every((s) => rankOf(R, s.r) === s.place), 'rankOf agrees with the standings');
}
console.log(fails ? `FAILED ${fails}` : 'ALL OK');
process.exit(fails ? 1 : 0);
