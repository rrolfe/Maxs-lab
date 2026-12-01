// Sled Race (Nov 30 2026): a downhill race against five computer sledders. Steer through the bends and the slalom gates, fly off the ramps and do a trick in the air,
// ride the speed pads, grab gift boxes and throw snowballs at the others, and drive through the lane with the right answer at the quiz gates for a Turbo.
// The rules and the computer racers live in js/xmas/sledsim.js (no screen needed, so they are tested by racing a whole course in a blink); the courses in
// sledcourse.js; the pictures in sledart.js. This file is the screen: menu, controls, the loop, the drawing and the pearls.
import { S, save, addPearls, today } from '../core/store.js';
import { REWARD } from '../core/economy.js';
import { h, confetti, flyPoints, clamp, reduceMotion } from '../core/dom.js';
import { icons } from '../core/icons.js';
import { t, addStrings } from '../core/i18n.js';
import { go } from '../core/router.js';
import { sfx, stopSpeaking } from '../core/audio.js';
import { recordAnswer } from '../quiz/engine.js';
import { pickQuestions } from '../xmas/snowq.js';
import { TOPIC_META } from '../quiz/missions.js';
import { awardBadges } from '../core/badges.js';
import { markPlayed } from '../progress/newgames.js';
import { COURSE_DEFS, getCourse, firstAt } from '../xmas/sledcourse.js';
import { makeRace, step, rankOf, standings, autoSteer, K as SK } from '../xmas/sledsim.js';
import * as A from '../xmas/sledart.js';

addStrings({
  en: {
    slTitle: 'Sled Race', slSub: 'Race down the hill against five sledders! Steer through the gates, fly off the jumps, grab gifts and splat the others with snowballs.',
    slPick: 'Pick a course', slLocked: 'Finish in the top 3 on {c} to open', slSubject: 'Quiz gate subject', slMix: 'Mix', slRider: 'Your sledder', slGo: 'Race!', slBest: 'Best time: {t}', slWins: '{n} wins',
    slHow: ['Hold ◀ ▶ (or touch the left or right side) to steer.', 'Drive up a ramp to fly. Press TRICK in the air for a speed boost when you land!', 'Drive over a 🎁 gift box, then press the snowball button to splat a racer.', 'Quiz gates: drive through the lane with the right answer for a Turbo!'],
    slLoading: 'Getting the course ready…', slLeave: 'Leave', slLeaveAsk: 'Leave the race?', slStay: 'Keep racing', slLeaveYes: 'Leave',
    slPlace: ['1st', '2nd', '3rd', '4th', '5th', '6th'], slOf: 'of 6', slGo2: 'GO!', slTrickBtn: 'TRICK', slThrow: 'THROW', slUse: 'USE', slNoItem: 'Gift box?',
    slLeftA: 'Steer left', slRightA: 'Steer right', slItemA: 'Use your item', slTrickA: 'Do a trick',
    slItems: ['Snowball', '3 snowballs', 'Hot cocoa', 'Shield'], slGot: 'Got {i}!', slTurbo: 'Turbo!', slWrong: 'It was {a}', slTrick: 'Trick!', slTrickBoost: 'Trick boost!', slAlmost: 'Almost!', slPerfect: 'Perfect slalom!', slGateN: 'Gate ×{n}',
    slHit: 'Splat!', slHurt: 'Ouch!', slBlock: 'Blocked!', slCocoa: 'Hot cocoa boost!', slShield: 'Shield on!', slWatch: 'Snowball!', slBank: 'Bump!',
    slQHint: 'Drive through the right answer', slRotate: 'Turn your phone sideways to race.',
    slFin: ['You won! 🏆', 'Second place! 🥈', 'Third place! 🥉', 'Fourth place', 'Fifth place', 'You finished!'], slTime: 'Time: {t}', slPearlsN: '+{n} pearls', slStand: 'Results',
    slBPlace: 'Finishing place', slBGates: 'Quiz gates right ({n})', slBTricks: 'Tricks ({n})', slBSlalom: 'Perfect slalom ({n})', slBFirst: 'First race today', slBMedal: 'First medal on this course',
    slAgain: 'Race again', slNext: 'Next course', slHome: 'Home', slOpen: 'New course open: {c}!', slYou: 'YOU', slCourseBest: 'New best time!',
  },
  es: {
    slTitle: 'Carrera de trineos', slSub: '¡Corre colina abajo contra cinco trineos! Pasa por las puertas, vuela en los saltos, recoge regalos y lanza bolas de nieve a los demás.',
    slPick: 'Elige una pista', slLocked: 'Termina entre los 3 primeros en {c} para abrirla', slSubject: 'Tema de las puertas de preguntas', slMix: 'Mezcla', slRider: 'Tu trineo', slGo: '¡Correr!', slBest: 'Mejor tiempo: {t}', slWins: '{n} victorias',
    slHow: ['Mantén ◀ ▶ (o toca el lado izquierdo o derecho) para girar.', 'Sube por una rampa para volar. ¡Pulsa TRUCO en el aire para un impulso al aterrizar!', 'Pasa sobre un 🎁 regalo y pulsa el botón de bola de nieve para golpear a un corredor.', 'Puertas de preguntas: ¡pasa por el carril con la respuesta correcta para un Turbo!'],
    slLoading: 'Preparando la pista…', slLeave: 'Salir', slLeaveAsk: '¿Salir de la carrera?', slStay: 'Seguir corriendo', slLeaveYes: 'Salir',
    slPlace: ['1.º', '2.º', '3.º', '4.º', '5.º', '6.º'], slOf: 'de 6', slGo2: '¡YA!', slTrickBtn: 'TRUCO', slThrow: 'LANZAR', slUse: 'USAR', slNoItem: '¿Regalo?',
    slLeftA: 'Girar a la izquierda', slRightA: 'Girar a la derecha', slItemA: 'Usar tu objeto', slTrickA: 'Hacer un truco',
    slItems: ['Bola de nieve', '3 bolas de nieve', 'Chocolate caliente', 'Escudo'], slGot: '¡Tienes {i}!', slTurbo: '¡Turbo!', slWrong: 'Era {a}', slTrick: '¡Truco!', slTrickBoost: '¡Impulso de truco!', slAlmost: '¡Casi!', slPerfect: '¡Eslalon perfecto!', slGateN: 'Puertas ×{n}',
    slHit: '¡Pum!', slHurt: '¡Ay!', slBlock: '¡Bloqueado!', slCocoa: '¡Impulso de chocolate!', slShield: '¡Escudo puesto!', slWatch: '¡Bola de nieve!', slBank: '¡Choque!',
    slQHint: 'Pasa por la respuesta correcta', slRotate: 'Gira el teléfono de lado para correr.',
    slFin: ['¡Ganaste! 🏆', '¡Segundo lugar! 🥈', '¡Tercer lugar! 🥉', 'Cuarto lugar', 'Quinto lugar', '¡Terminaste!'], slTime: 'Tiempo: {t}', slPearlsN: '+{n} perlas', slStand: 'Resultados',
    slBPlace: 'Lugar al terminar', slBGates: 'Puertas de preguntas correctas ({n})', slBTricks: 'Trucos ({n})', slBSlalom: 'Eslalon perfecto ({n})', slBFirst: 'Primera carrera de hoy', slBMedal: 'Primera medalla en esta pista',
    slAgain: 'Correr otra vez', slNext: 'Siguiente pista', slHome: 'Inicio', slOpen: '¡Pista nueva abierta: {c}!', slYou: 'TÚ', slCourseBest: '¡Nuevo mejor tiempo!',
  },
});

const W = 960, H = 540, ZOOM = 0.8, Y0 = 170, STEP = 30, SLED_SIZE = 1.35;
const SLED_COL = ['#d8342c', '#1f7a3f', '#3a68c4', '#8a46bd', '#e8842a', '#2fa3a3'];
const ITEMS = ['snow', 'snow3', 'cocoa', 'shield'];
const MEDAL = ['🥇', '🥈', '🥉'];
const COL_INK = '#12351f';
const fmt = (sec) => { const m = Math.floor(sec / 60), s = sec - m * 60; return m + ':' + (s < 10 ? '0' : '') + s.toFixed(1); };
const cname = (d) => (S.lang === 'es' ? d.es : d.en);
const crewName = (i) => A.CREW[i % A.CREW.length].name;

// ---------------------------------------------------------------------------------------------- the picture of the course (also used for the menu picture)
/** Draws the hill, everything on it and the racers. v = { R, camS, camX, k, t, tile, night, gs, parts, quizDone } */
function renderWorld(c, v) {
  const { R, camS, camX, k, t: tm, tile, night } = v, C = R.C, P = night ? A.PAL.night : A.PAL.day;
  const sx = (X) => W / 2 + (X - camX) * k, sy = (s) => Y0 + (s - camS) * k;
  const sTop = camS - (Y0 + 90) / k, sBot = camS + (H - Y0 + 140) / k;
  // snow
  const T = 256, ox = -((((camX * k) % T) + T) % T), oy = -((((camS * k) % T) + T) % T);
  for (let y = oy - T; y < H; y += T) for (let x = ox - T; x < W; x += T) c.drawImage(tile, x, y, T, T);
  // the track
  const s0 = Math.floor(sTop / STEP) * STEP, pts = [];
  for (let s = s0; s <= sBot + STEP; s += STEP) { const cx = C.cx(s), hw = C.hw(s); pts.push({ s, y: sy(s), l: sx(cx - hw), r: sx(cx + hw), m: sx(cx), hw }); }
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1]; c.fillStyle = Math.floor(a.s / STEP) % 6 < 3 ? P.track : P.alt;
    c.beginPath(); c.moveTo(a.l, a.y); c.lineTo(a.r, a.y); c.lineTo(b.r, b.y + 1); c.lineTo(b.l, b.y + 1); c.closePath(); c.fill();
  }
  for (const side of ['l', 'r']) {
    c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(p[side], p.y) : c.moveTo(p[side], p.y))); c.lineJoin = 'round';
    c.strokeStyle = P.bank; c.lineWidth = 22 * k; c.stroke(); c.strokeStyle = P.bankLine; c.lineWidth = 3; c.stroke();
  }
  c.strokeStyle = P.groove; c.lineWidth = 2.5;
  for (const f of [-0.42, 0.42]) { c.beginPath(); pts.forEach((p, i) => { const x = p.m + f * (p.r - p.l) / 2 * 1; if (i) c.lineTo(x, p.y); else c.moveTo(x, p.y); }); c.stroke(); }
  for (let s = Math.ceil(sTop / 220) * 220; s < sBot; s += 220) for (const sd of [-1, 1]) A.drawPost(c, sx(C.cx(s) + sd * (C.hw(s) + 20)), sy(s), k);
  // ice, start and finish lines, pads, ramps
  for (let i = firstAt(C.ice, sTop - 400); i < C.ice.length && C.ice[i].s < sBot; i++) {
    const p = C.ice[i], q = [[p.s, p.x0], [p.s, p.x1], [p.s + p.l, p.x1], [p.s + p.l, p.x0]].map(([s, x]) => { const hw = C.hw(s); return [sx(C.cx(s) + clamp(x, -hw, hw)), sy(s)]; });
    A.drawIce(c, q);
  }
  const lineAt = (s, cell) => { const hw = C.hw(s), x = C.cx(s); A.drawChecker(c, sx(x - hw), sx(x + hw), sy(s) - cell, cell, 2); };
  if (300 > sTop && 300 < sBot) lineAt(300, 12 * k);
  if (C.finish > sTop && C.finish < sBot) lineAt(C.finish, 16 * k);
  for (let i = firstAt(C.pads, sTop - 200); i < C.pads.length && C.pads[i].s < sBot; i++) { const p = C.pads[i]; A.drawPad(c, sx(C.cx(p.s) + p.x), sy(p.s), k, p.w, p.l, tm); }
  for (let i = firstAt(C.ramps, sTop - 200); i < C.ramps.length && C.ramps[i].s < sBot; i++) { const p = C.ramps[i]; A.drawRamp(c, sx(C.cx(p.s) + p.x), sy(p.s), k, p.w, p.l); }
  // quiz panels
  for (let i = firstAt(C.quiz, sTop - 150); i < C.quiz.length && C.quiz[i].s < sBot; i++) {
    const g = C.quiz[i], q = R.quizzes[g.qi]; if (!q) continue;
    const n = q.shown.length, hw = C.hw(g.s), lw = (2 * hw) / n, cx = C.cx(g.s);
    A.drawQuizPanels(c, q.shown.map((_, j) => ({ x: sx(cx - hw + lw * (j + 0.5)), y: sy(g.s), w: lw * k })), k, q, { done: v.quizDone && v.quizDone[i] });
  }
  for (let i = firstAt(C.mounds, sTop - 100); i < C.mounds.length && C.mounds[i].s < sBot; i++) { const o = C.mounds[i]; A.drawMound(c, sx(C.cx(o.s) + o.x), sy(o.s), k, o.r); }
  // trees and cheering kids at the sides
  for (let i = firstAt(C.trees, sTop - 60); i < C.trees.length && C.trees[i].s < sBot + 120; i++) {
    const o = C.trees[i], X = C.cx(o.s) + o.side * (C.hw(o.s) + 50 + o.off), px = sx(X); if (px < -70 || px > W + 70) continue;
    if (!v.lite) { c.fillStyle = 'rgba(40,70,110,.2)'; c.beginPath(); c.ellipse(sx(X) + 10, sy(o.s) + 4, o.h * k * 0.28, o.h * k * 0.1, 0, 0, 6.2832); c.fill(); }
    A.drawTree(c, px, sy(o.s), o.h * k, o.lit ? (o.v + 1) * 3 : o.v * 3 + 1 + (o.v & 1));
  }
  if (!v.lite) for (const o of C.spect) { if (o.s < sTop - 60 || o.s > sBot) continue; A.drawKidFan(c, sx(C.cx(o.s) + o.side * (C.hw(o.s) + 40 + o.off)), sy(o.s), k, o.v, tm, o.jump); }
  // things in the way, gift boxes, slalom flags
  for (let i = firstAt(C.obst, sTop - 120); i < C.obst.length && C.obst[i].s < sBot; i++) {
    const o = C.obst[i], px = sx(C.cx(o.s) + o.x), py = sy(o.s);
    if (o.kind === 'tree') { c.fillStyle = 'rgba(40,70,110,.22)'; c.beginPath(); c.ellipse(px + 8, py + 6, 38 * k, 13 * k, 0, 0, 6.2832); c.fill(); A.drawTree(c, px, py + 14 * k, 130 * k, o.v + 2); } else A.drawSnowman(c, px, py + 8 * k, k, o.v);
  }
  for (let i = firstAt(C.boxes, sTop - 60); i < C.boxes.length && C.boxes[i].s < sBot; i++) { const b = C.boxes[i]; if (R.me.taken.has(b.id)) continue; A.drawBox(c, sx(C.cx(b.s) + b.x), sy(b.s), k, tm, b.id); }
  for (let i = firstAt(C.gates, sTop - 60); i < C.gates.length && C.gates[i].s < sBot; i++) { const g = C.gates[i]; A.drawGate(c, sx(C.cx(g.s) + g.x), sy(g.s), k, g, v.gs ? v.gs[i] || 0 : 0, tm); }
  // racers, the ones further up the hill first
  const order = R.racers.slice().sort((a, b) => (a.air > 0) - (b.air > 0) || a.s - b.s);
  for (const r of order) {
    const X = C.cx(r.s) + r.x, px = sx(X), py = sy(r.s) - r.z * k * 0.9;
    if (py < -80 || py > H + 80) continue;
    c.save(); c.translate(px, py); c.scale(k * SLED_SIZE, k * SLED_SIZE);
    A.drawSled(c, { x: 0, y: 0, rot: r.rot, col: SLED_COL[r.crew % 6], crew: A.CREW[r.crew % 6], air: r.z / SK.ZMAX, spin: r.spin, glow: r.boost > 0 });
    c.restore();
    if (r.shield > 0) { c.fillStyle = 'rgba(120,190,255,.30)'; c.strokeStyle = 'rgba(60,130,220,.9)'; c.lineWidth = 3; c.beginPath(); c.arc(px, py, 46 * k * 1.15, 0, 6.2832); c.fill(); c.stroke(); }
    if (r.stun > 0) for (let q = 0; q < 3; q++) { const a = tm * 7 + q * 2.0944; c.fillStyle = '#ffd24a'; c.beginPath(); c.arc(px + Math.cos(a) * 28, py - 40 * k + Math.sin(a) * 8, 4.5, 0, 6.2832); c.fill(); }
    if (!v.hero) { if (r.me) A.drawTag(c, px, py - 62 * k - r.z * 0.2, t('slYou'), COL_INK, true); else A.drawTag(c, px, py - 58 * k, crewName(r.crew), SLED_COL[r.crew % 6], false); }
  }
  // the finish banner stands over the line
  if (C.finish > sTop - 100 && C.finish < sBot + 100) {
    const y = sy(C.finish) - 78 * k, hw = C.hw(C.finish), x0 = sx(C.cx(C.finish) - hw), x1 = sx(C.cx(C.finish) + hw);
    c.fillStyle = 'rgba(40,70,110,.18)'; c.fillRect(x0, sy(C.finish) - 10, 8, 10); c.fillRect(x1 - 8, sy(C.finish) - 10, 8, 10);
    c.fillStyle = COL_INK; c.fillRect(x0 - 5, y, 10, 78 * k); c.fillRect(x1 - 5, y, 10, 78 * k);
    A.rr(c, x0 - 8, y - 46 * k, x1 - x0 + 16, 58 * k, 10); c.fillStyle = '#d8342c'; c.fill(); c.lineWidth = 4; c.strokeStyle = COL_INK; c.stroke();
    c.fillStyle = '#fff'; for (let i = 0; i < 14; i++) c.fillRect(x0 + 6 + ((x1 - x0 - 12) / 14) * i + 2, y + 2 * k, (x1 - x0 - 12) / 28, 4);
    A.fitText(c, 'FINISH', (x0 + x1) / 2, y - 18 * k, (x1 - x0) * 0.5, 36 * k, { color: '#fff', start: 34 });
  }
  // snowballs and snow spray
  for (const b of R.balls) A.drawFlyBall(c, sx(C.cx(b.s) + b.x), sy(b.s), k, b.vs < b.by.v);
  if (v.parts) for (const p of v.parts) { const a = Math.max(0, p.life / p.max); c.fillStyle = p.col; c.globalAlpha = a * (p.kind === 'spark' ? 1 : 0.8); c.beginPath(); c.arc(sx(C.cx(p.s) + p.x), sy(p.s) - (p.z || 0), p.r * k * (p.kind === 'puff' ? 2 - a : 1), 0, 6.2832); c.fill(); }
  c.globalAlpha = 1;
}

// ---------------------------------------------------------------------------------------------- the screen
export function mount(el) {
  const sled = S.sled, cleanups = [];
  el.replaceChildren();
  const root = h('div', { class: 'sf' });
  el.append(root);
  document.documentElement.dataset.game = 'sled';       // lets the CSS give the picture the room on a phone held sideways
  const open = (i) => i === 0 || (sled.cups[COURSE_DEFS[i - 1].id] || 0) >= 1;
  const pickTopic = () => (['mix', ...Object.keys(TOPIC_META)].includes(sled.topic) ? sled.topic : 'mix');
  const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const tiles = {};
  const tileFor = (night) => tiles[night ? 'n' : 'd'] || (tiles[night ? 'n' : 'd'] = A.makeTile(night, dpr));

  // ---------- menu
  function start(courseIdx) {
    root.className = 'sf';
    let picked = courseIdx == null ? COURSE_DEFS.reduce((m, d, i) => (open(i) ? i : m), 0) : courseIdx;
    const hero = h('canvas', { class: 'sfHero', width: 480, height: 270, 'aria-hidden': 'true' });
    const drawHero = () => {
      const def = COURSE_DEFS[picked], C = getCourse(def.id), R = makeRace(C, { pick: sled.pick || 0, quizzes: [], seed: 5 });
      const at = (C.ramps[0] ? C.ramps[0].s : 2000) - 260; R.racers.forEach((r, i) => { r.s = at + [60, 20, 150, 110, -20, 80][i]; r.x = [-70, 85, 70, -95, 40, -10][i]; r.rot = [0.05, -0.1, 0.1, 0, -0.06, 0.04][i]; });
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
      renderWorld(c, { R, camS: at + 60, camX: C.cx(at + 60) * 1 + 0, k: ZOOM, t: 0.5, tile: tileFor(def.night), night: def.night, hero: true });
      const hc = hero.getContext('2d'); hc.clearRect(0, 0, 480, 270); hc.drawImage(cv, 0, 0, 480, 270);
    };
    const courseRow = h('div', { class: 'sfArenas' }, COURSE_DEFS.map((d, i) => {
      const ok = open(i), cup = sled.cups[d.id] || 0, best = sled.best[d.id];
      return h('button', { class: 'sfArena' + (i === picked ? ' on' : '') + (ok ? '' : ' locked'), 'data-i': i, 'aria-pressed': String(i === picked), disabled: !ok, title: ok ? '' : t('slLocked', { c: cname(COURSE_DEFS[i - 1]) }),
        onclick: () => { sfx.pop(); picked = i; courseRow.querySelectorAll('.sfArena').forEach((b, j) => { b.classList.toggle('on', j === i); b.setAttribute('aria-pressed', String(j === i)); }); drawHero(); showNote(); } },
      h('span', { class: 'ai', 'aria-hidden': 'true' }, ok ? (cup ? MEDAL[3 - cup] : ['🐰', '🌲', '🌌'][i]) : '🔒'), h('strong', {}, cname(d)),
      h('small', {}, ok ? (best ? t('slBest', { t: fmt(best) }) : ' ') : t('slLocked', { c: cname(COURSE_DEFS[i - 1]) })));
    }));
    const note = h('div', { class: 'sfNote' });
    const showNote = () => { note.textContent = COURSE_DEFS[picked].note[S.lang === 'es' ? 'es' : 'en']; };
    const topics = ['mix', ...Object.keys(TOPIC_META)];
    const topicRow = h('div', { class: 'sfChips' }, topics.map((k) => h('button', { class: 'chip' + (pickTopic() === k ? ' on' : ''), 'data-topic': k, 'aria-pressed': String(pickTopic() === k), onclick: () => { sfx.pop(); sled.topic = k; save(); topicRow.querySelectorAll('.chip').forEach((b) => { b.classList.toggle('on', b.dataset.topic === k); b.setAttribute('aria-pressed', String(b.dataset.topic === k)); }); } },
      k === 'mix' ? '✨ ' + t('slMix') : [h('span', { html: icons[TOPIC_META[k].icon](22) }), ' ', t(TOPIC_META[k].key)])));
    const riderRow = h('div', { class: 'sfChips sfSkins' }, A.CREW.map((cr, i) => h('button', { class: 'chip' + ((sled.pick || 0) === i ? ' on' : ''), 'data-rider': i, 'aria-pressed': String((sled.pick || 0) === i),
      onclick: () => { sfx.pop(); sled.pick = i; save(); riderRow.querySelectorAll('.chip').forEach((b) => { b.classList.toggle('on', Number(b.dataset.rider) === i); b.setAttribute('aria-pressed', String(Number(b.dataset.rider) === i)); }); } },
    h('canvas', { width: 36, height: 36, class: 'sfSkinDot', 'aria-hidden': 'true' }), ' ', cr.name)));
    root.replaceChildren(
      h('div', { class: 'sfTop' }, h('button', { class: 'btn ghost icon', 'aria-label': t('back'), onclick: () => go('/home'), html: icons.back(34) }), h('h1', {}, '🛷 ' + t('slTitle'))),
      h('div', { class: 'slMenuTop' }, h('div', { class: 'sfHeroBox' }, hero), h('div', { class: 'slInfo' }, h('p', { class: 'slSub' }, t('slSub')), h('ul', { class: 'slHow' }, t('slHow').map((x) => h('li', {}, x))))),
      h('h2', {}, t('slPick')), courseRow, note,
      h('div', { class: 'sfCols' }, h('div', {}, h('h3', {}, t('slSubject')), topicRow), h('div', {}, h('h3', {}, t('slRider')), riderRow)),
      sled.races ? h('div', { class: 'sfBestLine' }, t('slWins', { n: sled.wins || 0 }) + ' · ' + (sled.podiums || 0) + ' 🏅 · ' + sled.races + ' 🛷') : null,
      h('div', { class: 'slGoBar' }, h('button', { class: 'btn big', 'data-act': 'play', onclick: () => { sfx.pop(); begin(picked); } }, h('span', { 'aria-hidden': 'true' }, '🛷'), ' ', t('slGo'))));
    showNote(); drawHero();
    riderRow.querySelectorAll('canvas.sfSkinDot').forEach((cv, i) => { const c = cv.getContext('2d'); c.translate(18, 18); c.scale(0.42, 0.42); A.drawSled(c, { x: 0, y: 4, rot: 0, col: SLED_COL[i], crew: A.CREW[i] }); });
  }

  // ---------- getting ready, then the race
  async function begin(courseIdx) {
    root.replaceChildren(h('div', { class: 'sfLoading' }, t('slLoading')));
    const def = COURSE_DEFS[courseIdx], C = getCourse(def.id);
    const qs = await pickQuestions(pickTopic(), C.nQuiz);
    if (!root.isConnected) return;
    play(courseIdx, def, C, qs);
  }

  function play(courseIdx, def, C, qs) {
    root.className = 'sf sfPlaying slPlaying';
    const calm = reduceMotion();
    const R = makeRace(C, { pick: sled.pick || 0, quizzes: qs, seed: window.__sledSeed != null ? window.__sledSeed : (Date.now() >>> 4) % 100000, countdown: 3.4 });
    const me = R.me;
    const st = { q: 0, lite: false, auto: null, paused: false, over: false, quizAt: [], quizDone: [], gs: [], parts: [], pops: [], shake: 0, zoom: ZOOM, boostMix: 0, camS: me.s, camX: C.cx(me.s) + me.x, t: 0, shown: 0, alert: 0, t0: performance.now(), qStart: 0, lastGoFlash: 0 };
    let dprNow = dpr;
    const cv = h('canvas', { class: 'sfCan', width: Math.round(W * dpr), height: Math.round(H * dpr), 'aria-label': t('slTitle') });
    const ctx = cv.getContext('2d'); const tile = tileFor(def.night);
    const card = h('div', { class: 'sfCard', hidden: true });
    const qEl = h('div', { class: 'slQ', hidden: true, 'aria-hidden': 'true' }, h('strong', {}), h('small', {}, '▼ ' + t('slQHint') + ' ▼'));
    const stage = h('div', { class: 'sfStage' }, cv, qEl, card);
    const setU = () => { const w = cv.clientWidth; if (w) stage.style.setProperty('--u', (w / W).toFixed(3)); };
    addEventListener('resize', setU);
    const leave = h('button', { class: 'btn ghost small', 'data-act': 'leave', onclick: () => askLeave() }, '✕ ', t('slLeave'));
    const pearlEl = h('span', { class: 'sfPearls', style: { visibility: sled.best[def.id] ? 'visible' : 'hidden' } }, sled.best[def.id] ? t('slBest', { t: fmt(sled.best[def.id]) }) : ' ');
    const held = { left: new Set(), right: new Set() }, edge = { trick: false, item: false };
    const padBtn = (cls, label, aria, on, off) => {
      const b = h('button', { class: 'slBtn ' + cls, 'aria-label': aria, 'data-act': cls.split(' ')[0] }, label);
      b.addEventListener('pointerdown', (e) => { e.preventDefault(); try { b.setPointerCapture(e.pointerId); } catch { /* ok */ } b.classList.add('down'); on(e.pointerId); });
      const up = (e) => { b.classList.remove('down'); off(e.pointerId); };
      b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up); b.addEventListener('lostpointercapture', up);
      b.addEventListener('contextmenu', (e) => e.preventDefault());
      return b;
    };
    const bLeft = padBtn('slL', '◀', t('slLeftA'), (id) => held.left.add('b' + id), (id) => held.left.delete('b' + id));
    const bRight = padBtn('slR', '▶', t('slRightA'), (id) => held.right.add('b' + id), (id) => held.right.delete('b' + id));
    const bTrick = padBtn('slT', h('span', {}, '🤸 ', t('slTrickBtn')), t('slTrickA'), () => { edge.trick = true; }, () => {});
    const itemIco = h('canvas', { width: 64, height: 64, class: 'slItemIco', 'aria-hidden': 'true' }), itemLab = h('span', {}, t('slNoItem'));
    const bItem = padBtn('slI', [itemIco, itemLab], t('slItemA'), () => { edge.item = true; }, () => {});
    root.replaceChildren(h('div', { class: 'sfBar' }, leave, h('strong', { class: 'sfRound' }, cname(def)), pearlEl),
      h('div', { class: 'sfWrap slWrap' }, stage),
      h('div', { class: 'slPad' }, h('div', { class: 'slPadL' }, bLeft, bRight), h('div', { class: 'slPadR' }, bTrick, bItem)),
      h('div', { class: 'sfRotate' }, t('slRotate')));

    // a phone held sideways has no room over the picture: the question goes to the column beside it
    const mqSide = window.matchMedia ? window.matchMedia('(orientation: landscape) and (max-height: 520px)') : null;
    const placeQ = () => { const side = !!(mqSide && mqSide.matches); if (side && qEl.parentNode !== root) root.append(qEl); else if (!side && qEl.parentNode !== stage) stage.insertBefore(qEl, card); qEl.classList.toggle('slQside', side); };
    placeQ();
    if (mqSide) { if (mqSide.addEventListener) mqSide.addEventListener('change', placeQ); else if (mqSide.addListener) mqSide.addListener(placeQ); cleanups.push(() => { if (mqSide.removeEventListener) mqSide.removeEventListener('change', placeQ); else if (mqSide.removeListener) mqSide.removeListener(placeQ); }); }

    // ----- steering from the picture itself: touch the left or the right side
    const sides = new Map();
    cv.addEventListener('pointerdown', (e) => { e.preventDefault(); const r = cv.getBoundingClientRect(), left = e.clientX < r.left + r.width / 2; sides.set(e.pointerId, left ? 'left' : 'right'); held[left ? 'left' : 'right'].add('c' + e.pointerId); try { cv.setPointerCapture(e.pointerId); } catch { /* ok */ } });
    const upC = (e) => { const s = sides.get(e.pointerId); if (s) held[s].delete('c' + e.pointerId); sides.delete(e.pointerId); };
    cv.addEventListener('pointerup', upC); cv.addEventListener('pointercancel', upC);
    const keys = { left: false, right: false };
    const onKey = (e) => {
      const down = e.type === 'keydown', k = e.key;
      if (k === 'ArrowLeft' || k === 'a' || k === 'A') { keys.left = down; e.preventDefault(); }
      else if (k === 'ArrowRight' || k === 'd' || k === 'D') { keys.right = down; e.preventDefault(); }
      else if (down && (k === ' ' || k === 'ArrowUp' || k === 'Enter')) { edge.item = true; e.preventDefault(); }
      else if (down && (k === 'ArrowDown' || k === 'Shift' || k === 't' || k === 'T')) { edge.trick = true; e.preventDefault(); }
      else if (down && k === 'Escape') askLeave();
    };
    addEventListener('keydown', onKey); addEventListener('keyup', onKey);
    const steer = () => ((held.right.size || keys.right) ? 1 : 0) - ((held.left.size || keys.left) ? 1 : 0);

    // ----- popups and spray
    const pop = (text, col, big) => { st.pops.push({ text, col: col || '#fff', big: !!big, life: 1.5, max: 1.5, x: W / 2 - 24, y: Math.max(240 + st.pops.length * 44, st.pops.length ? st.pops[st.pops.length - 1].y + 40 : 0) }); if (st.pops.length > 2) st.pops.shift(); };
    const burst = (r, col, n, kind) => { if (calm) return; const X = r.x; for (let i = 0; i < n && st.parts.length < 160; i++) st.parts.push({ s: r.s + (Math.random() - 0.5) * 40, x: X + (Math.random() - 0.5) * 40, z: 20 + Math.random() * 20, life: 0.6, max: 0.6, r: 4 + Math.random() * 4, col, kind: kind || 'spark' }); };

    function handleEvents() {
      for (const e of R.events) {
        const mine = e.r && e.r.me;
        switch (e.type) {
          case 'go': sfx.boost(); pop(t('slGo2'), '#ffd24a', true); break;
          case 'box': if (mine) { sfx.pop(); pop(t('slGot', { i: t('slItems')[ITEMS.indexOf(e.item)] }), '#ffd24a'); } break;
          case 'ramp': if (mine) { sfx.pop(); } break;
          case 'land': if (mine) sfx.thump(); break;
          case 'trick': if (mine) { sfx.trick(); pop(t('slTrick'), '#ffd24a', true); } break;
          case 'trickLand': if (mine) { sfx.boost(); pop(t('slTrickBoost'), '#7ff0a8'); } break;
          case 'trickMiss': pop(t('slAlmost'), '#ffffff'); break;
          case 'pad': if (mine) sfx.boost(); break;
          case 'gate': if (mine) { st.gs[e.gi] = 1; sfx.tap(); if (e.streak >= 3 && e.streak % 3 === 0) pop(t('slGateN', { n: e.streak }), '#7ff0a8'); } break;
          case 'gateMiss': st.gs[e.gi] = 2; break;
          case 'slalom': sfx.boost(); pop(t('slPerfect'), '#ffd24a', true); break;
          case 'cocoa': if (mine) { sfx.boost(); pop(t('slCocoa'), '#ffb86b'); } break;
          case 'shield': if (mine) { sfx.pop(); pop(t('slShield'), '#9fd6ff'); } break;
          case 'throw': if (mine) sfx.thwip(); else { sfx.thwip(); st.alert = 1.2; } break;
          case 'hit':
            if (e.r.me) { sfx.bonk(); pop(t('slHurt'), '#ff8f86', true); st.shake = 0.3; } else if (e.by && e.by.me) { sfx.splat(); pop(t('slHit'), '#ffffff', true); burst(e.r, '#ffffff', 14, 'puff'); }
            break;
          case 'block': if (e.r.me) { sfx.pop(); pop(t('slBlock'), '#9fd6ff'); } break;
          case 'bonk': case 'wall': if (mine || e.type === 'wall') { sfx.bonk(); st.shake = 0.18; } break;
          case 'mound': if (mine) sfx.thump(); break;
          case 'quiz': {
            const hit = e.ok; st.quizDone[C.quiz.findIndex((g) => g.qi === e.qi)] = true;
            if (hit) { sfx.hardCorrect(); pop(t('slTurbo'), '#7ff0a8', true); confetti(innerWidth / 2, innerHeight / 3); } else { sfx.soft(); pop(t('slWrong', { a: e.q.shown[e.q.correctShown] }), '#ffd0cc', true); }
            try { recordAnswer(e.q, hit ? 1 : 0, { ms: performance.now() - st.qStart }); } catch { /* the lab keeps going */ }
            break;
          }
          case 'finish': if (mine) { sfx.fanfare(); st.finishAt = performance.now(); } break;
          default: break;
        }
      }
      R.events.length = 0;
    }

    // ----- one step and one picture
    function stepOnce() {
      const before = R.phase;
      let inp;
      if (st.auto != null) { inp = { steer: autoSteer(R, me, st.auto), trick: me.air > 0 && me.trick <= 0 && !me.trickDone && me.air < me.airT - 0.1, item: !!me.item && R.tRace > 2 && R.rng() < 0.02 }; }
      else inp = { steer: steer(), trick: edge.trick, item: edge.item };
      step(R, SK.DT, inp); edge.trick = false; edge.item = false;
      handleEvents();
      if (before === 'count' && R.phase === 'count') { const n = Math.ceil(R.cd - 0.2); if (n !== st.lastN && n >= 1 && n <= 3) { st.lastN = n; sfx.tap(); } }
      // snow spray and boost sparks
      if (!calm && !st.lite) for (const r of R.racers) {
        if (r.v > 90 && r.air <= 0 && st.parts.length < 150 && (R.t * 60 | 0) % 3 === 0) st.parts.push({ s: r.s - 30, x: r.x + (Math.random() - 0.5) * 16, vs: -40, vx: (Math.random() - 0.5) * 80, z: 3, life: 0.5, max: 0.5, r: 2.5 + Math.random() * 2.5, col: '#ffffff', kind: 'puff' });
        if (r.boost > 0 && st.parts.length < 160) st.parts.push({ s: r.s - 34, x: r.x + (Math.random() - 0.5) * 18, vs: -90, vx: (Math.random() - 0.5) * 60, z: 6, life: 0.45, max: 0.45, r: 3, col: Math.random() < 0.5 ? '#ffd24a' : '#ff8f2b', kind: 'spark' });
      }
    }
    function updateFx(dt) {
      for (const p of st.parts) { p.life -= dt; if (p.vs) p.s += p.vs * dt; if (p.vx) p.x += p.vx * dt; if (p.kind === 'spark' || p.z > 0) p.z = (p.z || 0) + (p.kind === 'puff' ? 0 : 30) * dt; }
      st.parts = st.parts.filter((p) => p.life > 0);
      st.pops = st.pops.filter((p) => (p.life -= dt) > 0);
      st.pops.forEach((p, i) => { p.y += (236 + i * 44 - p.y) * Math.min(1, 12 * dt); });
      st.shake = Math.max(0, st.shake - dt); st.alert = Math.max(0, st.alert - dt);
      st.boostMix += ((me.boost > 0 ? 1 : 0) - st.boostMix) * Math.min(1, 5 * dt);
      st.zoom = ZOOM * (1 - (calm ? 0 : 0.055) * st.boostMix);
      st.camS = me.s; const X = C.cx(me.s) + me.x; st.camX += (X + me.vx * 0.2 - st.camX) * Math.min(1, 7 * dt);
    }

    let lastItem = 'x';
    function hudItem() {
      if (lastItem !== me.item) { lastItem = me.item; const ic = itemIco.getContext('2d'); ic.clearRect(0, 0, 64, 64); if (me.item) A.drawItemIcon(ic, me.item, 32, 32, 64); }
      const lab = me.item ? (me.item === 'snow' || me.item === 'snow3' ? t('slThrow') : t('slUse')) : t('slNoItem');
      if (itemLab.textContent !== lab) itemLab.textContent = lab;
      bItem.classList.toggle('ready', !!me.item);
      bTrick.classList.toggle('ready', me.air > 0 && !me.trickDone && me.trick <= 0);
    }
    const rankNow = () => rankOf(R, me);
    let qShown = -2, uTick = 0;
    function updateQ() {
      const gi = firstAt(C.quiz, me.s - 20), g = C.quiz[gi];
      const want = g && R.quizzes[g.qi] && R.phase !== 'count' && !st.over && g.s - me.s < 1250 && !st.quizDone[gi] ? gi : -1;
      if (want === qShown) return; qShown = want;
      if (want < 0) qEl.hidden = true; else { qEl.firstChild.textContent = R.quizzes[C.quiz[want].qi].q; qEl.hidden = false; st.qStart = performance.now(); setU(); }
    }

    function drawHud(now) {
      const c = ctx, k = st.zoom;
      // place
      const rk = rankNow();
      A.rr(c, 12, 12, 156, 66, 16); c.fillStyle = 'rgba(255,255,255,.92)'; c.fill(); c.lineWidth = 3.5; c.strokeStyle = COL_INK; c.stroke();
      c.fillStyle = rk === 1 ? '#c98a00' : COL_INK; c.font = '900 44px system-ui, -apple-system, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(t('slPlace')[rk - 1], 26, 46);
      c.fillStyle = '#5a7088'; c.font = '800 18px system-ui, -apple-system, sans-serif'; c.fillText(t('slOf'), 108, 50);
      // time
      const tt = R.phase === 'count' ? 0 : me.finished ? me.finishT : R.tRace;
      A.rr(c, W - 168, 12, 156, 44, 14); c.fillStyle = 'rgba(255,255,255,.92)'; c.fill(); c.stroke();
      c.fillStyle = COL_INK; c.textAlign = 'center'; c.font = '900 28px ui-monospace, Menlo, monospace'; c.fillText(fmt(tt), W - 90, 35);
      // minimap
      const mx = W - 24, my0 = 74, mh = 380;
      A.rr(c, mx - 8, my0 - 8, 16, mh + 16, 8); c.fillStyle = 'rgba(255,255,255,.8)'; c.fill(); c.lineWidth = 2.5; c.stroke();
      for (const r of R.racers.slice().sort((a, b) => a.me - b.me)) { const y = my0 + clamp(r.s / C.finish, 0, 1) * mh; c.fillStyle = r.me ? '#ffd24a' : SLED_COL[r.crew % 6]; c.beginPath(); c.arc(mx, y, r.me ? 8 : 5.5, 0, 6.2832); c.fill(); c.lineWidth = 2; c.stroke(); }
      c.fillStyle = '#12351f'; c.fillRect(mx - 7, my0 + mh + 4, 14, 3);
      // incoming snowball warning
      if (st.alert > 0 && (now * 6 | 0) % 2 === 0) { const px = W / 2 + (C.cx(me.s) + me.x - st.camX) * k; c.fillStyle = '#e0463a'; c.strokeStyle = '#fff'; c.lineWidth = 3; c.beginPath(); c.moveTo(px, H - 74); c.lineTo(px - 24, H - 28); c.lineTo(px + 24, H - 28); c.closePath(); c.fill(); c.stroke(); c.fillStyle = '#fff'; c.font = '900 28px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText('!', px, H - 44); }
      // countdown
      if (R.phase === 'count') {
        const n = Math.ceil(R.cd - 0.2), frac = (R.cd - 0.2) % 1, sc = 1 + (frac) * 0.5;
        c.save(); c.translate(W / 2 - 24, 345); c.scale(sc, sc); c.globalAlpha = 0.4 + 0.6 * (1 - frac); c.fillStyle = n >= 1 ? '#ffffff' : '#7ff0a8'; c.strokeStyle = COL_INK; c.lineWidth = 8; c.lineJoin = 'round'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = '900 120px system-ui, -apple-system, sans-serif';
        const txt = n >= 1 ? String(n) : t('slGo2'); c.strokeText(txt, 0, 0); c.fillText(txt, 0, 0); c.restore();
      }
      // popups
      for (const p of st.pops) { const a = clamp(p.life / 0.5, 0, 1); c.save(); c.globalAlpha = a; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = (p.big ? '900 36px' : '900 25px') + ' system-ui, -apple-system, sans-serif'; c.lineWidth = 6; c.strokeStyle = COL_INK; c.lineJoin = 'round'; c.strokeText(p.text, p.x, p.y); c.fillStyle = p.col; c.fillText(p.text, p.x, p.y); c.restore(); }
    }

    function draw(now) {
      const c = ctx; c.setTransform(dprNow, 0, 0, dprNow, 0, 0);
      c.save();
      if (st.shake > 0 && !calm) c.translate((Math.random() - 0.5) * st.shake * 24, (Math.random() - 0.5) * st.shake * 24);
      renderWorld(c, { R, camS: st.camS, camX: st.camX, k: st.zoom, t: now, tile, night: def.night, gs: st.gs, parts: st.parts, quizDone: st.quizDone, lite: st.lite });
      // speed lines when boosting
      if (st.boostMix > 0.1 && !calm) { c.strokeStyle = 'rgba(255,255,255,' + 0.5 * st.boostMix + ')'; c.lineWidth = 3; c.lineCap = 'round'; for (let i = 0; i < 9; i++) { const x = ((i * 137 + now * 700) % 1000) - 20, y = ((i * 73 + now * 900) % 600) - 30; c.beginPath(); c.moveTo(x % W, y % H); c.lineTo(x % W, (y % H) - 42); c.stroke(); } }
      c.restore();
      if (def.night) A.drawAurora(c, W, now);
      drawHud(now);
      hudItem(); updateQ(); if ((uTick++ & 31) === 0) setU();
    }

    // ----- finishing: pearls, saving, the results card
    function finishRace() {
      if (st.over) return; st.over = true;
      const place = me.place || rankNow(), S2 = R.stats, RW = REWARD.sled, lines = []; let total = 0;
      const add = (label, n) => { if (!n) return; const g = addPearls(n).got; if (g) { total += g; lines.push([label, g]); } };
      const medal = place <= 3 ? 4 - place : 0, prevCup = sled.cups[def.id] || 0, wasOpen = courseIdx + 1 < COURSE_DEFS.length && open(courseIdx + 1);
      add(t('slBPlace'), RW.place[Math.min(5, place - 1)]);
      add(t('slBGates', { n: S2.quizRight }), S2.quizRight * RW.gate);
      add(t('slBTricks', { n: Math.min(S2.tricks, RW.trickCap) }), Math.min(S2.tricks, RW.trickCap) * RW.trick);
      add(t('slBSlalom', { n: Math.min(S2.slalom, RW.slalomCap) }), Math.min(S2.slalom, RW.slalomCap) * RW.slalom);
      if (sled.lastDay !== today()) { sled.lastDay = today(); add(t('slBFirst'), RW.firstToday); }
      if (medal > prevCup) { sled.cups[def.id] = medal; if (prevCup === 0) add(t('slBMedal'), RW.medal); }
      sled.races++; if (place === 1) sled.wins++; if (place <= 3) sled.podiums++; sled.tricks += S2.tricks; sled.hits += S2.hits; sled.qSeen = (sled.qSeen || 0) + S2.quizSeen; sled.qRight = (sled.qRight || 0) + S2.quizRight;
      const hadBest = !!sled.best[def.id], newBest = me.finishT > 0 && (!hadBest || me.finishT < sled.best[def.id]); if (newBest) sled.best[def.id] = Math.round(me.finishT * 10) / 10;
      const newCourse = courseIdx + 1 < COURSE_DEFS.length && !wasOpen && open(courseIdx + 1);
      markPlayed('sled'); save(); awardBadges();
      const show = () => {
        st.paused = true;           // the picture stays as the player last saw it; meanwhile the others cross the line (out of sight), so every row shows a real time
        for (let i = 0, n = Math.round(40 / SK.DT); i < n && R.racers.some((r) => !r.finished); i++) step(R, SK.DT, { steer: 0 });
        R.events.length = 0;
        const rows = standings(R).map((s) => h('li', { class: s.r.me ? 'me' : '' }, h('span', { class: 'slPl' }, s.place <= 3 ? MEDAL[s.place - 1] : String(s.place)), h('span', { class: 'slNm' }, s.r.me ? t('slYou') : crewName(s.r.crew)), h('span', { class: 'slTm' }, s.time ? fmt(s.time) : '…')));
        const box = h('div', { class: 'sfEnd slEnd' },
          h('h2', {}, t('slFin')[Math.min(5, place - 1)]),
          h('p', { class: 'big' }, t('slTime', { t: fmt(me.finishT) }) + ' · ' + t('slPearlsN', { n: total }) + (newBest && hadBest ? ' · ' + t('slCourseBest') : '')),
          h('div', { class: 'slCols' }, h('ol', { class: 'slStand', 'aria-label': t('slStand') }, rows), lines.length ? h('ul', { class: 'sfBonus' }, lines.map(([l, g]) => h('li', {}, h('span', {}, l), h('b', {}, '+' + g)))) : null),
          newCourse ? h('p', { class: 'sfUp' }, '🏔️ ' + t('slOpen', { c: cname(COURSE_DEFS[courseIdx + 1]) })) : null,
          h('div', { class: 'sfEndBtns' }, h('button', { class: 'btn big', 'data-act': 'again', onclick: () => { sfx.pop(); cancel(); start(newCourse ? courseIdx + 1 : courseIdx); } }, t('slAgain')), h('button', { class: 'btn ghost', 'data-act': 'home', onclick: () => go('/home') }, t('slHome'))));
        card.replaceChildren(box); card.classList.add('end'); card.hidden = false; if (place <= 3) confetti(); else sfx.soft(); if (total) flyPoints(card, total);
      };
      setTimeout(() => { if (root.isConnected) show(); }, place <= 3 ? 700 : 400);
    }

    // ----- leaving
    function askLeave() {
      if (st.over) return go('/home');
      st.paused = true;
      const back = h('div', { class: 'overlay' }, h('div', { class: 'dialog', role: 'dialog' }, h('h2', {}, t('slLeaveAsk')),
        h('div', { style: { display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' } }, h('button', { class: 'btn', onclick: () => { back.remove(); st.paused = false; } }, t('slStay')), h('button', { class: 'btn ghost', 'data-act': 'leave-yes', onclick: () => { back.remove(); save(); go('/home'); } }, t('slLeaveYes')))));
      document.body.append(back);
    }

    // ----- the loop
    let running = true, raf = 0, last = performance.now(), acc = 0, seen = 0; const slow = [];
    // a slow old iPad: first a sharper-than-needed picture is traded for speed (1x instead of up to 1.5x), then spectators, spray and shadows are left out
    function setQuality(q) { st.q = q; if (q >= 1 && dprNow !== 1) { dprNow = 1; cv.width = W; cv.height = H; } st.lite = q >= 2; }
    const onVis = () => { last = performance.now(); };
    document.addEventListener('visibilitychange', onVis);
    function frame(now) {
      if (!running) return; raf = requestAnimationFrame(frame);
      const dt = Math.min(0.1, (now - last) / 1000); last = now;
      if (document.hidden || st.paused) return;
      if (dt < 0.25 && ++seen > 12) { slow.push(dt); if (slow.length >= 40) { const m = slow.sort((a, b) => a - b)[20]; slow.length = 0; if (m > 0.029 && st.q < 2) setQuality(st.q + 1); } }
      acc += dt; let n = 0;
      while (acc >= SK.DT && n < 6) { stepOnce(); acc -= SK.DT; n++; if (R.over && !st.over) finishRace(); }
      if (n === 6) acc = 0;
      updateFx(dt); st.t += dt; draw(st.t);
    }
    function cancel() { running = false; cancelAnimationFrame(raf); removeEventListener('keydown', onKey); removeEventListener('keyup', onKey); document.removeEventListener('visibilitychange', onVis); stopSpeaking(true); }
    cleanups.push(cancel); cleanups.push(() => removeEventListener('resize', setU));
    // for the tests: run the race without waiting, press the buttons, look inside
    window.__sled = { R, st, C, def, held, edge, qs, setQuality, stepOnce, updateFx, draw: () => draw(st.t), finishRace, sim: (sec) => { for (let i = 0, n = Math.round(sec / SK.DT); i < n; i++) { stepOnce(); if (R.over && !st.over) finishRace(); } updateFx(0.016); } };
    raf = requestAnimationFrame(frame);
  }

  start();
  return () => { if (document.documentElement.dataset.game === 'sled') delete document.documentElement.dataset.game; cleanups.forEach((f) => { try { f(); } catch { /* ok */ } }); try { delete window.__sled; } catch { window.__sled = null; } };
}
