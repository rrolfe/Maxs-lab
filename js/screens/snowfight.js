// Snowball Fight (Nov 30 2026): pull back like a slingshot, let go, and hit the sign with the right answer. Five snow yards (more wind, moving kids,
// kids who duck, a snow wall to lob over), a boss fight with Sir Snowdrift, and snowballs that unlock as Max's rank grows. The questions are the quiz's own
// (adaptive, never repeated) plus fresh math, so he learns while he plays. Plain canvas, one background drawn once, built to stay smooth on an old iPad.
import { S, save, addPearls, today, levelOf } from '../core/store.js';
import { REWARD, payFor } from '../core/economy.js';
import { h, shuffle, confetti, flyPoints, clamp, reduceMotion } from '../core/dom.js';
import { icons } from '../core/icons.js';
import { t, addStrings } from '../core/i18n.js';
import { go } from '../core/router.js';
import { sfx, speak, canSpeak, stopSpeaking } from '../core/audio.js';
import { buildRound, prepare, recordAnswer } from '../quiz/engine.js';
import { makeMath } from '../quiz/math.js';
import { TOPIC_META } from '../quiz/missions.js';
import { awardBadges } from '../core/badges.js';
import { markPlayed } from '../progress/newgames.js';
import { COL, CREW, ARENAS, TRAIL, signSize, makeArenaBg, drawKid, kidBox, drawBoss, drawThrower, drawBall, drawWall, drawSign, roundRect, disc } from '../xmas/snowart.js';

addStrings({
  en: {
    sfTitle: 'Snowball Fight', sfSub: 'Pull back, aim and let go! Hit the sign with the right answer.', sfPick: 'Pick a snow yard', sfLocked: 'Beat the boss in {name} to open this one.', sfSubject: 'Questions about', sfMix: 'A bit of everything',
    sfGear: 'Your snowball', sfRank: 'Rank', sfNextRank: '{n} more right answers to rank up', sfTopRank: 'Top rank!', sfPlay: 'Throw!', sfWon: 'Boss beaten {n}×', sfBest: 'Best game: {n} pearls',
    sfRanks: ['Snow Rookie', 'Snowball Slinger', 'Snowball Ace', 'Snow Captain', 'Snow Legend', 'Snow Master'], sfSkins: ['Classic', 'Candy cane', 'Star', 'Rainbow', 'Comet', 'Golden'], sfSkinLock: 'Reach rank {n} to unlock',
    sfQ: 'Question {i} of {n}', sfBossQ: 'Boss fight: {n} more hits!', sfBossName: 'Sir Snowdrift', sfBossIntro: 'Sir Snowdrift blocks the way! Hit the right answers to knock off his armor.', sfWind: 'Wind', sfNoWind: 'No wind',
    sfHintPull: 'Pull back, then let go!', sfHintTap: 'Or tap a sign to throw at it.', sfRight: ['Bullseye!', 'Splat! Right!', 'Nice throw!', 'You got it!'], sfWrongHit: 'Not that one! Try another sign.',
    sfTimeUp: 'Time’s up! The snow crew threw back!', sfNext: 'Next', sfBecause: 'Because…', sfAnswerIs: 'The answer was', sfHear: 'Read to me', sfGolden: 'Golden snowball! Double pearls.', sfFreeze: 'Time freeze! Take your time.', sfStreak: '{n} in a row!',
    sfWin: 'You beat Sir Snowdrift!', sfLose: 'Brrr! Your hands are cold. Warm up and try again!', sfRound: 'Game over', sfRightN: '{a} right ({b} on the first try)', sfPearlsN: '+{n} pearls', sfRankUp: 'New rank: {r}!', sfSkinUnlocked: 'New snowball: {s}',
    sfArenaOpen: 'New snow yard open: {name}!', sfAgain: 'Play again', sfHome: 'Home', sfLeave: 'Leave', sfLeaveAsk: 'Leave the game?', sfStay: 'Keep playing', sfBonusWin: 'Boss bonus', sfBonusFinish: 'Finish bonus', sfBonusPerfect: 'Perfect bonus',
    sfBonusFirst: 'First game today', sfBonusRank: 'Rank-up bonus', sfQuestions: 'Questions', sfLoading: 'Packing snowballs…', sfRotate: 'This game is bigger on a wide screen. Turn your device sideways!', sfAimLocked: 'Pull back to the left, then let go.',
  },
  es: {
    sfTitle: 'Guerra de bolas de nieve', sfSub: '¡Jala hacia atrás, apunta y suelta! Pega al letrero con la respuesta correcta.', sfPick: 'Elige un campo de nieve', sfLocked: 'Vence al jefe en {name} para abrir este.', sfSubject: 'Preguntas de', sfMix: 'Un poco de todo',
    sfGear: 'Tu bola de nieve', sfRank: 'Rango', sfNextRank: '{n} respuestas correctas más para subir de rango', sfTopRank: '¡Rango máximo!', sfPlay: '¡Lanzar!', sfWon: 'Jefe vencido {n} veces', sfBest: 'Mejor juego: {n} perlas',
    sfRanks: ['Novato de la nieve', 'Lanzabolas', 'As de la nieve', 'Capitán de la nieve', 'Leyenda de la nieve', 'Maestro de la nieve'], sfSkins: ['Clásica', 'Bastón de dulce', 'Estrella', 'Arcoíris', 'Cometa', 'Dorada'], sfSkinLock: 'Llega al rango {n} para abrirla',
    sfQ: 'Pregunta {i} de {n}', sfBossQ: 'Pelea con el jefe: ¡{n} golpes más!', sfBossName: 'Sir Ventisca', sfBossIntro: '¡Sir Ventisca bloquea el camino! Elige las respuestas correctas para quitarle la armadura.', sfWind: 'Viento', sfNoWind: 'Sin viento',
    sfHintPull: '¡Jala hacia atrás y suelta!', sfHintTap: 'O toca un letrero para lanzarle.', sfRight: ['¡En el blanco!', '¡Splat! ¡Correcto!', '¡Buen tiro!', '¡Lo lograste!'], sfWrongHit: '¡Ese no! Prueba otro letrero.',
    sfTimeUp: '¡Se acabó el tiempo! ¡El equipo de la nieve lanzó de vuelta!', sfNext: 'Siguiente', sfBecause: 'Porque…', sfAnswerIs: 'La respuesta era', sfHear: 'Léemelo', sfGolden: '¡Bola dorada! Perlas dobles.', sfFreeze: '¡Tiempo congelado! Sin prisa.', sfStreak: '¡{n} seguidas!',
    sfWin: '¡Venciste a Sir Ventisca!', sfLose: '¡Brrr! Tienes las manos frías. ¡Caliéntate e inténtalo otra vez!', sfRound: 'Fin del juego', sfRightN: '{a} correctas ({b} al primer intento)', sfPearlsN: '+{n} perlas', sfRankUp: '¡Nuevo rango: {r}!', sfSkinUnlocked: 'Nueva bola: {s}',
    sfArenaOpen: '¡Nuevo campo de nieve: {name}!', sfAgain: 'Jugar otra vez', sfHome: 'Inicio', sfLeave: 'Salir', sfLeaveAsk: '¿Salir del juego?', sfStay: 'Seguir jugando', sfBonusWin: 'Bono por vencer al jefe', sfBonusFinish: 'Bono por terminar', sfBonusPerfect: 'Bono perfecto',
    sfBonusFirst: 'Primer juego de hoy', sfBonusRank: 'Bono por subir de rango', sfQuestions: 'Preguntas', sfLoading: 'Preparando bolas de nieve…', sfRotate: 'Este juego se ve mejor en pantalla ancha. ¡Gira tu aparato!', sfAimLocked: 'Jala hacia la izquierda y suelta.',
  },
});

// ---------------------------------------------------------------------------------------------- numbers that shape the game
const W = 960, H = 540, G = 1100, WIND_ACC = 70, V0 = 380, V1 = 1000, DT = 1 / 120;
const LX = 190, LY = 332, TH = { x: 112, y: 438 }, GROUND = 494, WALL = { x: 372, y: 292, w: 66, h: 190 };
const SLOTS = [{ x: 512, y: 462, s: 1 }, { x: 692, y: 432, s: 0.9 }, { x: 866, y: 474, s: 1.04 }];
const BOSS = { x: 770, y: 488, s: 0.92 }, PLAQUE = [{ x: -8, y: -350 }, { x: -160, y: -200 }, { x: -48, y: -62 }];   // all three hang in front of him, so a lob from the left can reach each one
const PREVIEW_T = [3, 3, 1.15, 0.9, 0.7];
const RANK_AT = [0, 12, 36, 72, 120, 200], SKINS = ['classic', 'candy', 'star', 'rainbow', 'comet', 'gold'];
const rankOf = (right) => { let r = 0; RANK_AT.forEach((n, i) => { if (right >= n) r = i; }); return r; };
const praise = () => { const a = t('sfRight'); return a[Math.floor(Math.random() * a.length)]; };

/** A quiz question as 2 or 3 signs: choice questions keep the right answer and up to two wrong ones; number questions get made-up neighbours. */
function toSigns(q) {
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

async function pickQuestions(topic, need) {
  const out = [], ids = new Set();
  for (let k = 0; k < 3 && out.length < need; k++) {
    let round = []; try { round = await buildRound({ topic: topic === 'mix' ? null : topic, size: 8 }); } catch { round = []; }
    for (const q of round) { if (out.length >= need) break; if (ids.has(q.id)) continue; const c = toSigns(q); if (c) { ids.add(q.id); out.push(c); } }
  }
  let guard = 0;
  while (out.length < need && guard++ < 60) { const m = makeMath(levelOf('math'), Math.random, S.lang), c = toSigns({ ...m, slot: 'at' }); if (c && !ids.has(m.q)) { ids.add(m.q); out.push(c); } }
  return out;
}

// ---------------------------------------------------------------------------------------------- the screen
export function mount(el) {
  const snow = S.snow;
  let stop = null;
  const cleanups = [];
  el.replaceChildren();
  const root = h('div', { class: 'sf' });
  el.append(root);
  document.documentElement.dataset.game = 'snow';     // lets the CSS drop the string lights on a phone held sideways, to give the picture the room
  const arenaOpen = (i) => i === 0 || (snow.arenas[ARENAS[i - 1].id] || 0) >= 1;
  const aname = (a) => (S.lang === 'es' ? a.es : a.en);
  const pickTopic = () => (['mix', ...Object.keys(TOPIC_META)].includes(snow.topic) ? snow.topic : 'mix');

  // ---------- start screen
  function start(arenaIdx) {
    root.className = 'sf';
    let pickedArena = arenaIdx == null ? ARENAS.reduce((m, a, i) => (arenaOpen(i) ? i : m), 0) : arenaIdx;
    const right = snow.right || 0, rk = rankOf(right), rkNext = RANK_AT[rk + 1];
    const skinOK = (i) => i <= rk;
    if (!skinOK(SKINS.indexOf(snow.skin))) snow.skin = 'classic';
    const hero = h('canvas', { class: 'sfHero', width: 480, height: 270, 'aria-hidden': 'true' });
    const drawHero = () => {
      const c = hero.getContext('2d'), a = ARENAS[pickedArena]; c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, 480, 270);
      c.drawImage(makeArenaBg(a, W, H, 0.5), 0, 0, 480, 270);
      c.save(); c.scale(0.5, 0.5);
      [[0, 0], [1, 1], [2, 2]].forEach(([i, ci]) => { const sl = SLOTS[i]; drawKid(c, { x: sl.x, y: sl.y, s: sl.s, crew: CREW[(ci + pickedArena) % 6], pop: 1, face: i === 1 ? 'smug' : 'idle' }); });
      drawThrower(c, TH.x, TH.y, 0, 0); c.restore();
    };
    const arenaRow = h('div', { class: 'sfArenas' }, ARENAS.map((a, i) => {
      const open = arenaOpen(i), won = snow.arenas[a.id] || 0;
      return h('button', { class: 'sfArena' + (i === pickedArena ? ' on' : '') + (open ? '' : ' locked'), 'data-i': i, 'aria-pressed': String(i === pickedArena), disabled: !open,
        title: open ? '' : t('sfLocked', { name: aname(ARENAS[i - 1]) }), onclick: () => { sfx.pop(); pickedArena = i; arenaRow.querySelectorAll('.sfArena').forEach((b, j) => { b.classList.toggle('on', j === i); b.setAttribute('aria-pressed', String(j === i)); }); drawHero(); } },
      h('span', { class: 'ai', 'aria-hidden': 'true' }, open ? a.icon : '🔒'), h('strong', {}, aname(a)), won ? h('small', {}, '★'.repeat(Math.min(3, won))) : h('small', {}, open ? ' ' : t('sfLocked', { name: aname(ARENAS[i - 1]) })));
    }));
    const note = h('div', { class: 'sfNote' });
    const topics = ['mix', ...Object.keys(TOPIC_META)];
    const topicRow = h('div', { class: 'sfChips' }, topics.map((k) => h('button', { class: 'chip' + (pickTopic() === k ? ' on' : ''), 'data-topic': k, 'aria-pressed': String(pickTopic() === k), onclick: () => { sfx.pop(); snow.topic = k; save(); topicRow.querySelectorAll('.chip').forEach((b) => { b.classList.toggle('on', b.dataset.topic === k); b.setAttribute('aria-pressed', String(b.dataset.topic === k)); }); } },
      k === 'mix' ? '✨ ' + t('sfMix') : [h('span', { html: icons[TOPIC_META[k].icon](22) }), ' ', t(TOPIC_META[k].key)])));
    const skinRow = h('div', { class: 'sfChips sfSkins' }, SKINS.map((k, i) => {
      const ok = skinOK(i);
      return h('button', { class: 'chip' + (snow.skin === k ? ' on' : '') + (ok ? '' : ' locked'), 'data-skin': k, disabled: !ok, 'aria-pressed': String(snow.skin === k), title: ok ? '' : t('sfSkinLock', { n: i + 1 }),
        onclick: () => { sfx.pop(); snow.skin = k; save(); skinRow.querySelectorAll('.chip').forEach((b) => { b.classList.toggle('on', b.dataset.skin === k); b.setAttribute('aria-pressed', String(b.dataset.skin === k)); }); } },
      h('canvas', { width: 36, height: 36, class: 'sfSkinDot', 'aria-hidden': 'true' }), ' ', t('sfSkins')[i]);
    }));
    root.replaceChildren(
      h('div', { class: 'sfTop' }, h('button', { class: 'btn ghost icon', 'aria-label': t('back'), onclick: () => go('/home'), html: icons.back(34) }), h('h1', {}, '❄️ ' + t('sfTitle'))),
      h('div', { class: 'sfHeroBox' }, hero, h('div', { class: 'sfHeroText' }, h('p', {}, t('sfSub')))),
      h('h2', {}, t('sfPick')), arenaRow, note,
      h('div', { class: 'sfCols' },
        h('div', {}, h('h3', {}, t('sfSubject')), topicRow),
        h('div', {}, h('h3', {}, t('sfGear')), skinRow)),
      h('div', { class: 'sfRank' }, h('span', { class: 'rk' }, '🎖️ ' + t('sfRank') + ': ' + t('sfRanks')[rk]), h('small', {}, rkNext ? t('sfNextRank', { n: rkNext - right }) : t('sfTopRank')),
        h('div', { class: 'bar' }, h('i', { style: { width: (rkNext ? Math.round(((right - RANK_AT[rk]) / (rkNext - RANK_AT[rk])) * 100) : 100) + '%' } }))),
      h('button', { class: 'btn big', 'data-act': 'play', onclick: () => { sfx.pop(); begin(pickedArena); } }, h('span', { 'aria-hidden': 'true' }, '❄️'), ' ', t('sfPlay')),
      snow.best ? h('div', { class: 'sfBestLine' }, t('sfBest', { n: snow.best }) + (snow.bosses ? ' · ' + t('sfWon', { n: snow.bosses }) : '')) : null);
    drawHero();
    skinRow.querySelectorAll('canvas.sfSkinDot').forEach((cv, i) => { const c = cv.getContext('2d'); c.translate(18, 18); drawBall(c, 0, 0, 13, SKINS[i], 0.4, false); });
  }

  // ---------- the game
  async function begin(arenaIdx) {
    root.replaceChildren(h('div', { class: 'sfLoading' }, t('sfLoading')));
    const arena = ARENAS[arenaIdx], topic = pickTopic();
    const qs = await pickQuestions(topic, 9);
    if (!root.isConnected) return;
    play(arenaIdx, arena, qs);
  }

  function play(arenaIdx, arena, qs) {
    root.className = 'sf sfPlaying';
    const N_NORMAL = 6, N_BOSS = 3, TOTAL = N_NORMAL + N_BOSS;
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5), calm = reduceMotion();
    const st = { qi: 0, hearts: arena.hp, pearls: 0, right: 0, first: 0, streak: 0, best: 0, wrongN: 0, lost: 0, golden: false, frozen: 0, t: arena.time, phase: 'intro', targets: [], ball: null, aim: null, wind: 0, bossHp: 3, boss: null, over: false,
      hinted: false, throwAnim: 0, time: 0, shake: 0, answered: 0, balloon: null, balloonAt: 6, qStart: 0, sawWind: false };
    const cv = h('canvas', { class: 'sfCan', width: Math.round(W * dpr), height: Math.round(H * dpr), 'aria-label': t('sfTitle') });
    const ctx = cv.getContext('2d');
    const bg = makeArenaBg(arena, W, H, dpr);
    const parts = [], fx = [], enemy = [], flakes = Array.from({ length: calm ? 16 : 56 }, (_, i) => ({ x: (i * 97) % W, y: (i * 53) % H, r: 1 + (i % 3), sp: 24 + (i % 5) * 12, ph: i }));
    const skin = SKINS.includes(snow.skin) ? snow.skin : 'classic';

    // ----- HUD (plain DOM above the canvas)
    const heartsEl = h('div', { class: 'sfHearts', 'aria-label': t('sfLeave') });
    const pearlEl = h('span', { class: 'sfPearls' }, '+0');
    const roundEl = h('strong', { class: 'sfRound' });
    const qText = h('div', { class: 'sfQtext' });
    const hearBtn = canSpeak() ? h('button', { class: 'btn ghost small', 'data-act': 'hear', 'aria-label': t('sfHear'), onclick: () => { const q = cur(); if (q) speak(q.q); }, html: icons.speaker(28) }) : null;
    const timerFill = h('i');
    const timerEl = h('div', { class: 'sfTimer' }, timerFill);
    const card = h('div', { class: 'sfCard', hidden: true });
    const banner = h('div', { class: 'sfBanner', hidden: true });
    const stage = h('div', { class: 'sfStage' }, cv, card, banner);
    const leave = h('button', { class: 'btn ghost small', 'data-act': 'leave', onclick: () => askLeave() }, '✕ ', t('sfLeave'));
    const turn = h('div', { class: 'sfRotate' }, t('sfRotate'));
    root.replaceChildren(h('div', { class: 'sfBar' }, leave, roundEl, heartsEl, pearlEl), h('div', { class: 'sfQ' }, qText, hearBtn), timerEl, h('div', { class: 'sfWrap' }, stage), turn);
    const drawHearts = () => { heartsEl.replaceChildren(...Array.from({ length: arena.hp }, (_, i) => h('span', { class: 'hrt' + (i < st.hearts ? '' : ' off') }, '❤'))); };
    const showPearls = () => { pearlEl.textContent = '+' + st.pearls; };
    drawHearts(); showPearls();

    const isBossRound = () => st.qi >= N_NORMAL;
    const cur = () => qs[st.qi];
    const arenaWind = () => (arena.wind ? (Math.random() < 0.5 ? -1 : 1) * Math.max(1, arena.wind - (Math.random() < 0.4 ? 1 : 0)) : 0);

    // ----- sizes and places
    const toLogical = (e) => { const r = cv.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * W, y: ((e.clientY - r.top) / r.height) * H }; };
    const bossPlaque = (i) => { const b = st.boss, p = PLAQUE[i], z = signSize(st.targets[i]?.text); return { x: b.x + p.x * b.s, y: b.y + p.y * b.s, w: z.w * b.s, h: z.h * b.s }; };
    const plaqueBox = (i) => { const p = bossPlaque(i), pad = 12; return { x: p.x - p.w / 2 - pad, y: p.y - p.h / 2 - pad, w: p.w + pad * 2, h: p.h + pad * 2 }; };

    // ----- one ball's path: the same rules for a real throw, for the dotted preview and for tap-to-throw
    function probe(x, y, r = 13) {
      const near = (b) => x > b.x - r && x < b.x + b.w + r && y > b.y - r && y < b.y + b.h + r;
      const bal = st.balloon; if (bal && Math.hypot(x - bal.x, y - bal.y) < 34 + r) return { type: 'balloon' };
      if (isBossRound() && st.boss) {
        for (let i = 0; i < st.targets.length; i++) { const tg = st.targets[i]; if (tg.gone) continue; if (near(plaqueBox(i))) return { type: 'target', ref: tg }; }
        const b = st.boss; if (x > b.x - 60 * b.s - r && x < b.x + 62 * b.s + r && y > b.y - 292 * b.s - r) return { type: 'bonk' };
      } else {
        for (const tg of st.targets) { const bx = kidBox(tg); if (bx && !tg.gone && near(bx)) return { type: 'target', ref: tg }; }
        for (const tg of st.targets) { const w = { x: tg.x - 84 * tg.s, y: tg.y - 70 * tg.s, w: 168 * tg.s, h: 74 * tg.s }; if (near(w)) return { type: 'bonk' }; }
      }
      if (arena.wall && near(WALL)) return { type: 'bonk' };
      if (y >= GROUND) return { type: 'ground' };
      return null;
    }
    function simulate(a, p, wind, { dt = DT, maxT = 3.2, every = 0 } = {}) {
      let x = LX, y = LY; const v = V0 + (V1 - V0) * p; let vx = Math.cos(a) * v, vy = -Math.sin(a) * v; const pts = []; let n = 0, hit = null;
      for (let tt = 0; tt < maxT; tt += dt) {
        vx += wind * WIND_ACC * dt; vy += G * dt; x += vx * dt; y += vy * dt;
        if (every && n++ % every === 0) pts.push({ x, y, t: tt });
        hit = probe(x, y); if (hit || x > W + 50 || x < -50 || y > H + 20) break;
      }
      return { pts, hit, x, y };
    }
    function solve(tg) {
      const box = isBossRound() ? plaqueBox(tg.i) : kidBox(tg); if (!box) return null;
      const cx = box.x + box.w / 2, cy = box.y + box.h / 2; let best = null;
      for (const deg of [40, 48, 34, 56, 28, 64, 22, 72]) {
        const a = (deg * Math.PI) / 180;
        for (let p = 0.28; p <= 1.0001; p += 0.012) {
          const r = simulate(a, p, st.wind, { dt: DT });          // the very same steps the real ball takes, so a found shot is the shot you get
          if (r.hit && r.hit.ref === tg) { const d = Math.hypot(r.x - cx, r.y - cy); if (!best || d < best.d) best = { a, p, d }; if (d < 46) return best; }
        }
        if (best) return best;
      }
      return best;
    }

    // ----- rounds
    function startRound() {
      const q = cur(); if (!q) return finish(true);
      st.wrongN = 0; st.hinted = st.hinted || false; st.qStart = performance.now(); st.wind = arenaWind(); card.hidden = true; st.phase = 'aim'; st.ball = null;
      st.t = arena.time + (isBossRound() ? 6 : 0);
      const boss = isBossRound();
      if (boss && !st.boss) st.boss = { x: BOSS.x, y: BOSS.y, s: BOSS.s, hp: 3, face: 'idle', sway: 0, fall: 0 };
      const crewOff = Math.floor(Math.random() * 6);
      const slots = shuffle(SLOTS.slice());
      st.targets = q.shown.map((text, i) => ({ i, text, right: i === q.correctShown, bx: slots[i % 3].x, x: slots[i % 3].x, y: slots[i % 3].y, s: slots[i % 3].s, crew: CREW[(crewOff + i) % 6], pop: 0, face: 'idle', state: '', gone: false, splat: 0,
        ph: Math.random() * 6.28, sp: 0.55 + Math.random() * 0.5, delay: 0.15 * i + 0.1, sink: 0, leave: 0, tilt: 0 }));
      st.balloon = null; if (arenaIdx >= 1 && !boss && st.qi >= 1 && Math.random() < 0.5) st.balloonAt = st.time + 3 + Math.random() * 4; else st.balloonAt = 1e9;
      roundEl.textContent = boss ? t('sfBossQ', { n: st.boss.hp }) : t('sfQ', { i: st.qi + 1, n: N_NORMAL });
      qText.textContent = q.q; timerEl.classList.remove('low');
      if (st.qi === 0 && !snow.games && !st.hinted) st.coach = true;
      if (st.qi === N_NORMAL && !st.bossShown) { st.bossShown = true; showBanner(t('sfBossName'), t('sfBossIntro')); }
      sfx.pop();
    }
    function showBanner(title, text) { banner.replaceChildren(h('strong', {}, '⚔️ ' + title), h('span', {}, text)); banner.hidden = false; banner.classList.remove('in'); void banner.offsetWidth; banner.classList.add('in'); setTimeout(() => { banner.hidden = true; }, 2800); }
    function say(text, x, y, col = COL.ink, big = false) { fx.push({ text, x, y, t: 0, col, big }); }
    function burst(x, y, n, cols, spd = 260) { const m = calm ? Math.ceil(n / 3) : n; for (let i = 0; i < m; i++) { const a = Math.random() * 6.283, v = spd * (0.3 + Math.random() * 0.8); parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 120, life: 0.5 + Math.random() * 0.5, max: 1, r: 2.5 + Math.random() * 4.5, col: cols[i % cols.length] }); } if (parts.length > 260) parts.splice(0, parts.length - 260); }

    // a throw
    function launch(a, p) {
      if (st.phase !== 'aim' || st.ball) return;
      const v = V0 + (V1 - V0) * p; st.coach = false; st.hinted = true;
      st.ball = { x: LX, y: LY, vx: Math.cos(a) * v, vy: -Math.sin(a) * v, t: 0, trail: [], golden: st.golden }; st.golden = false; st.throwAnim = 0.28; st.phase = 'flying'; sfx.thwip();
    }
    function tapThrow(pt) {
      if (!arena.assist && arenaIdx !== 0) return false;
      const hitT = st.targets.find((tg) => { if (tg.gone) return false; const b = isBossRound() ? plaqueBox(tg.i) : kidBox(tg); return b && pt.x > b.x && pt.x < b.x + b.w && pt.y > b.y - 20 && pt.y < b.y + b.h + 60; });
      if (!hitT) return false;
      const s = solve(hitT); if (!s) return false; launch(s.a, s.p); return true;
    }

    // ----- answering
    function onHit(tg, ball) {
      const q = cur(), x = ball.x, y = ball.y, boss = isBossRound();
      st.ball = null; st.phase = 'flying';
      if (tg.right) {
        const wrong = st.wrongN, base = boss ? REWARD.snow.boss : (q.slot === 'easy' ? REWARD.quiz.easy : q.slot === 'boss' ? REWARD.quiz.at : REWARD.quiz.at);
        const seen = !q.gen && (S.seen[q.id]?.ok || 0) >= 1;
        let pts = seen ? 0 : payFor(q.opts.length, base, wrong); if (ball.golden && pts) pts *= 2;
        const got = pts ? addPearls(pts).got : 0; st.pearls += got; st.right++; st.answered++; if (!wrong) st.first++; st.streak++; st.best = Math.max(st.best, st.streak);
        recordAnswer(q, wrong === 0 ? 1 : wrong === 1 ? 0.6 : 0, { ms: performance.now() - st.qStart });
        tg.state = 'right'; tg.face = 'cheer'; tg.splat = 1; st.targets.forEach((o) => { if (o !== tg && !o.gone) o.state = 'dim'; });
        burst(x, y, 26, ['#fff', '#d9ecff', COL.gold, COL.red, COL.green], 340); sfx.splat(); setTimeout(() => sfx.correct(), 120); st.shake = calm ? 0 : 7;
        say(praise(), tg.x, tg.y - (206 + signSize(tg.text).h) * tg.s, COL.green, true); if (got) say('+' + got, x, y - 20, COL.red, true);
        showPearls(); if (got) flyPoints(cv, got);
        if (boss) { st.boss.hp--; st.boss.face = 'oops'; st.bossHit = 1; sfx.bonk(); if (st.boss.hp <= 0) { st.boss.fall = 0.01; sfx.cheer(); } }
        if (st.streak > 0 && st.streak % 3 === 0 && !boss) { st.golden = true; say(t('sfGolden'), W / 2, 90, '#b07a00', true); setTimeout(() => sfx.trick(), 400); }
        else if (st.streak >= 2) say(t('sfStreak', { n: st.streak }), W / 2, 120, COL.red);
        endQuestion(true, got);
      } else {
        st.wrongN++; st.hearts--; st.streak = 0; st.lost++; tg.state = 'wrong'; tg.face = 'oops'; tg.gone = true; tg.leave = 0.9; tg.splat = 1; drawHearts();
        burst(x, y, 14, ['#fff', '#d9ecff'], 240); sfx.splat(); setTimeout(() => sfx.wrong(), 80); say(t('sfWrongHit'), tg.x, tg.y - (206 + signSize(tg.text).h) * tg.s, COL.red);
        if (boss) { st.boss.face = 'laugh'; setTimeout(() => { if (st.boss) st.boss.face = 'idle'; }, 900); }
        const left = st.targets.filter((o) => !o.gone).length;
        if (st.hearts <= 0) { st.answered++; recordAnswer(q, 0, { ms: performance.now() - st.qStart }); reveal(); endQuestion(false, 0, true); }
        else if (st.wrongN >= 2 || left <= 1) { st.answered++; recordAnswer(q, 0, { ms: performance.now() - st.qStart }); reveal(); endQuestion(false, 0); }
        else { st.phase = 'aim'; st.ball = null; }
      }
    }
    function reveal() { const r = st.targets.find((o) => o.right); if (r) { r.state = 'right'; r.face = 'cheer'; r.gone = false; r.pop = 1; r.leave = 0; } st.targets.forEach((o) => { if (!o.right && o.state !== 'wrong') o.state = 'dim'; }); }
    function timeUp() {
      st.hearts--; st.streak = 0; st.lost++; st.answered++; drawHearts(); recordAnswer(cur(), 0, { ms: 30000 }); reveal(); st.phase = 'fire'; sfx.pop();
      say(t('sfTimeUp'), W / 2, 150, COL.red, true);
      st.targets.forEach((tg, i) => { if (tg.gone) return; enemy.push({ x: tg.x, y: tg.y - 150 * tg.s, sx: tg.x, sy: tg.y - 150 * tg.s, tx: TH.x + 10, ty: TH.y - 70, t: -i * 0.18, dur: 0.95, done: false }); tg.face = 'throw'; });
      st.fireLeft = Math.max(1, st.targets.filter((o) => !o.gone).length);
      setTimeout(() => { if (st.phase === 'fire') endQuestion(false, 0, st.hearts <= 0); }, 1500);
    }
    function endQuestion(ok, got, lost = false) {
      st.phase = 'result'; st.ball = null; const q = cur();
      const right = q.shown[q.correctShown];
      const head = ok ? h('strong', { class: 'ok' }, '✔ ' + (got ? t('sfPearlsN', { n: got }) : '')) : h('strong', { class: 'no' }, t('sfAnswerIs') + ': ' + right);
      const next = h('button', { class: 'btn', 'data-act': 'next', onclick: () => { sfx.pop(); stopSpeaking(true); advance(); } }, lost ? t('sfNext') : t('sfNext'), ' ▶');
      setTimeout(() => {
        if (!root.isConnected) return;
        card.replaceChildren(h('div', { class: 'sfCardTop' }, head, h('div', { class: 'sfCardBtns' }, canSpeak() ? h('button', { class: 'btn ghost small', onclick: () => speak(q.why || ''), html: icons.speaker(26), 'aria-label': t('sfHear') }) : null, next)),
          q.why ? h('p', {}, h('b', {}, t('sfBecause') + ' '), q.why) : null);
        card.hidden = false; next.focus?.({ preventScroll: true });
      }, ok ? 650 : 450);
    }
    function advance() {
      card.hidden = true;
      if (st.hearts <= 0) return finish(false);
      if (isBossRound() && st.boss && st.boss.hp <= 0) return finish(true);
      st.qi++;
      if (st.qi >= qs.length) {                                // the boss is still standing: more questions until he falls or the hearts run out
        if (!(isBossRound() && st.boss && st.boss.hp > 0)) return finish(false);
        const m = makeMath(levelOf('math'), Math.random, S.lang), c = toSigns({ ...m, slot: 'at' }); if (!c) return finish(false); qs.push(c);
      }
      startRound();
    }

    // ----- the end of a game
    function finish(won) {
      if (st.over) return; st.over = true; st.phase = 'done';
      const lines = []; let extra = 0; const q0 = snow.right || 0;
      const add = (label, n) => { if (!n) return; const g = addPearls(n).got; if (g) { extra += g; lines.push([label, g]); } };
      const rk0 = rankOf(q0);
      snow.games++; snow.rounds += st.answered; snow.right += st.right; snow.first += st.first; snow.best = Math.max(snow.best || 0, st.pearls + extra);
      if (won) { snow.bosses++; snow.arenas[arena.id] = (snow.arenas[arena.id] || 0) + 1; add(t('sfBonusWin'), REWARD.snow.win); add(t('sfBonusFinish'), REWARD.snow.finish); if (!st.lost && st.right >= TOTAL) add(t('sfBonusPerfect'), REWARD.snow.perfect); }
      if (st.right >= 3 && snow.lastDay !== today()) { snow.lastDay = today(); add(t('sfBonusFirst'), REWARD.snow.firstToday); }
      const rk1 = rankOf(snow.right); const rankUp = rk1 > rk0; if (rankUp) { add(t('sfBonusRank'), REWARD.snow.rankUp); snow.rank = rk1; }
      snow.best = Math.max(snow.best || 0, st.pearls + extra);
      const newArena = won && arenaIdx + 1 < ARENAS.length && !(snow.arenas[ARENAS[arenaIdx + 1].id]) && (snow.arenas[arena.id] === 1);
      markPlayed('snow'); save(); awardBadges();
      const total = st.pearls + extra;
      const box = h('div', { class: 'sfEnd' },
        h('h2', {}, won ? '🏆 ' + t('sfWin') : '🥶 ' + t('sfLose')),
        h('p', { class: 'big' }, t('sfRightN', { a: st.right, b: st.first }) + ' · ' + t('sfPearlsN', { n: total })),
        lines.length ? h('ul', { class: 'sfBonus' }, lines.map(([l, g]) => h('li', {}, h('span', {}, l), h('b', {}, '+' + g)))) : null,
        rankUp ? h('p', { class: 'sfUp' }, '🎖️ ' + t('sfRankUp', { r: t('sfRanks')[rk1] }) + (SKINS[rk1] ? ' ' + t('sfSkinUnlocked', { s: t('sfSkins')[rk1] }) : '')) : null,
        newArena ? h('p', { class: 'sfUp' }, '🗺️ ' + t('sfArenaOpen', { name: aname(ARENAS[arenaIdx + 1]) })) : null,
        h('div', { class: 'sfEndBtns' }, h('button', { class: 'btn big', 'data-act': 'again', onclick: () => { sfx.pop(); cancel(); start(newArena ? arenaIdx + 1 : arenaIdx); } }, t('sfAgain')), h('button', { class: 'btn ghost', 'data-act': 'home', onclick: () => go('/home') }, t('sfHome'))));
      setTimeout(() => { if (!root.isConnected) return; card.replaceChildren(box); card.classList.add('end'); card.hidden = false; if (won) { confetti(); sfx.fanfare(); } else sfx.soft(); if (total) flyPoints(card, total); }, won ? 900 : 500);
    }

    // ----- leaving
    function askLeave() {
      st.paused = true;
      const back = h('div', { class: 'overlay' }, h('div', { class: 'dialog', role: 'dialog' }, h('h2', {}, t('sfLeaveAsk')),
        h('div', { style: { display: 'flex', gap: '12px', justifyContent: 'center', flexWrap: 'wrap' } }, h('button', { class: 'btn', onclick: () => { back.remove(); st.paused = false; } }, t('sfStay')), h('button', { class: 'btn ghost', 'data-act': 'leave-yes', onclick: () => { back.remove(); markPlayed('snow'); save(); go('/home'); } }, t('sfLeave')))));
      document.body.append(back);
    }

    // ----- input: pull back and let go (or tap a sign in the first yard)
    const MAXPULL = 190;
    const aimOf = () => { const A = st.aim; if (!A) return null; const ux = A.sx - A.x, uy = A.y - A.sy, len = Math.hypot(ux, uy); if (ux < 8) return { ok: false, len }; const a = clamp(Math.atan2(uy, ux), 0.1, 1.45), p = clamp((len - 14) / (MAXPULL - 14), 0.05, 1); return { ok: len >= 30, a, p, len }; };
    cv.addEventListener('pointerdown', (e) => { if (st.phase !== 'aim' || st.ball) return; e.preventDefault(); const p = toLogical(e); st.aim = { sx: p.x, sy: p.y, x: p.x, y: p.y, moved: 0, t0: performance.now() }; st.coach = false; try { cv.setPointerCapture(e.pointerId); } catch { /* ok */ } });
    cv.addEventListener('pointermove', (e) => { if (!st.aim) return; const p = toLogical(e); st.aim.x = p.x; st.aim.y = p.y; st.aim.moved = Math.max(st.aim.moved, Math.hypot(p.x - st.aim.sx, p.y - st.aim.sy)); });
    const release = (e) => {
      const A = st.aim; if (!A) return; const am = aimOf(); st.aim = null;
      if (e.type === 'pointercancel' || st.phase !== 'aim' || st.ball) return;
      if (A.moved < 14) { const p = toLogical(e); if (!tapThrow(p)) { if (arenaIdx !== 0) say(t('sfHintPull'), 300, 250, COL.ink); } return; }
      if (am && am.ok) launch(am.a, am.p); else say(t('sfAimLocked'), 300, 250, COL.ink);
    };
    cv.addEventListener('pointerup', release); cv.addEventListener('pointercancel', release);
    const onKey = (e) => { if (e.key === 'Escape') askLeave(); };
    addEventListener('keydown', onKey);
    const onVis = () => { if (document.hidden) st.paused = true; };
    document.addEventListener('visibilitychange', onVis);

    // ----- the loop
    let raf = 0, last = performance.now(), acc = 0, running = true;
    function update(dt) {
      if (st.paused) return;
      st.time += dt; st.shake = Math.max(0, st.shake - dt * 22); st.throwAnim = Math.max(0, st.throwAnim - dt);
      if (st.boss) { st.boss.sway += dt * 1.2; if (st.boss.fall > 0) st.boss.fall = Math.min(1, st.boss.fall + dt * 1.2); if (st.bossHit > 0) { st.bossHit = Math.max(0, st.bossHit - dt * 2); } }
      // kids pop up, sway, duck, and sink away
      const rising = st.phase !== 'done';
      for (const tg of st.targets) {
        if (tg.delay > 0) { tg.delay -= dt; continue; }
        if (arena.move && !tg.gone) tg.x = tg.bx + Math.sin(st.time * tg.sp + tg.ph) * arena.move;
        const ducking = arena.hide && !tg.gone && st.phase === 'aim' && ((st.time * 0.9 + tg.ph * 3) % 6) > 4.7;
        let want = tg.gone ? (tg.leave > 0 ? 1 : 0) : ducking ? 0 : 1; if (tg.leave > 0) tg.leave -= dt;
        if (isBossRound()) want = 0;
        tg.pop += clamp(want - tg.pop, -dt * 3.2, dt * 3.2); tg.splat = Math.max(0, tg.splat - dt * 0.45);
        tg.tilt = tg.state === 'wrong' ? Math.sin(st.time * 20) * 6 * Math.max(0, tg.leave) : 0;
      }
      // the clock
      if ((st.phase === 'aim' || st.phase === 'flying') && !st.over) {
        if (st.frozen > 0) st.frozen -= dt; else st.t -= dt;
        const frac = clamp(st.t / (arena.time + (isBossRound() ? 6 : 0)), 0, 1); timerFill.style.transform = `scaleX(${frac})`; timerEl.classList.toggle('low', frac < 0.25); timerEl.classList.toggle('frozen', st.frozen > 0);
        if (st.t <= 0 && st.phase === 'aim') timeUp();
      }
      // balloon
      if (!st.balloon && st.phase === 'aim' && st.time > st.balloonAt) { st.balloon = { x: -40, y: 90 + Math.random() * 40, ph: Math.random() * 6, kind: Math.random() < 0.5 ? 'gold' : 'ice' }; st.balloonAt = 1e9; }
      if (st.balloon) { st.balloon.x += dt * 120; if (st.balloon.x > W + 60) st.balloon = null; else st.balloon.yy = st.balloon.y + Math.sin(st.time * 2 + st.balloon.ph) * 14; }
      // the ball: fixed small steps so fast throws never skip through a sign
      if (st.ball) {
        const b = st.ball; acc += dt; let guard = 0;
        while (acc >= DT && st.ball && guard++ < 40) {
          acc -= DT; b.vx += st.wind * WIND_ACC * DT; b.vy += G * DT; b.x += b.vx * DT; b.y += b.vy * DT; b.t += DT;
          const bl = st.balloon; if (bl) { const by = bl.yy ?? bl.y; if (Math.hypot(b.x - bl.x, b.y - by) < 47) { st.balloon = null; burst(bl.x, by, 20, bl.kind === 'gold' ? [COL.gold, '#fff4b8'] : ['#9fd6ff', '#fff'], 280); sfx.trick(); if (bl.kind === 'gold') { st.golden = true; say(t('sfGolden'), W / 2, 90, '#b07a00', true); } else { st.frozen = 8; say(t('sfFreeze'), W / 2, 90, '#2b6cb0', true); } }
          }
          const c = probe(b.x, b.y);
          if (c) {
            if (c.type === 'target') { onHit(c.ref, b); break; }
            burst(b.x, b.y, c.type === 'ground' ? 8 : 12, ['#fff', '#d9ecff'], c.type === 'ground' ? 140 : 200); if (c.type === 'ground') sfx.thump(); else sfx.bonk();
            st.ball = null; st.phase = 'aim'; break;
          }
          if (b.x > W + 60 || b.x < -60 || b.y > H + 40) { st.ball = null; st.phase = 'aim'; break; }
        }
        if (st.ball) { const tr = TRAIL[skin === 'gold' || b.golden ? 'gold' : skin]; if (!calm || Math.random() < 0.4) parts.push({ x: b.x, y: b.y, vx: (Math.random() - 0.5) * 40, vy: (Math.random() - 0.5) * 40, life: 0.45, max: 1, r: 3 + Math.random() * 3, col: tr[parts.length % tr.length] }); }
      }
      // fireback balls when time runs out
      for (const e of enemy) { e.t += dt; if (e.t > 0 && !e.done) { const k = Math.min(1, e.t / e.dur); e.x = e.sx + (e.tx - e.sx) * k; e.y = e.sy + (e.ty - e.sy) * k - Math.sin(k * Math.PI) * 120; if (k >= 1) { e.done = true; burst(e.x, e.y, 14, ['#fff', '#d9ecff'], 220); sfx.splat(); st.shake = calm ? 0 : 8; } } }
      for (let i = enemy.length - 1; i >= 0; i--) if (enemy[i].done && enemy[i].t > enemy[i].dur + 0.2) enemy.splice(i, 1);
      for (const p of parts) { p.life -= dt; p.vy += 700 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.99; }
      for (let i = parts.length - 1; i >= 0; i--) if (parts[i].life <= 0) parts.splice(i, 1);
      for (const f of fx) f.t += dt; for (let i = fx.length - 1; i >= 0; i--) if (fx[i].t > 1.9) fx.splice(i, 1);
      if (!calm) for (const f of flakes) { f.y += f.sp * dt; f.x += Math.sin(st.time + f.ph) * 10 * dt + st.wind * 6 * dt; if (f.y > H) { f.y = -4; f.x = Math.random() * W; } if (f.x > W + 6) f.x = -6; if (f.x < -6) f.x = W + 6; }
    }
    function draw() {
      const c = ctx; c.setTransform(dpr, 0, 0, dpr, 0, 0);
      c.drawImage(bg, 0, 0, W, H);
      c.save(); if (st.shake > 0) c.translate((Math.random() - 0.5) * st.shake, (Math.random() - 0.5) * st.shake);
      if (arena.wall) drawWall(c, WALL.x, WALL.y, WALL.w, WALL.h);
      // wind sock
      c.save(); c.font = '800 22px system-ui, sans-serif'; c.textAlign = 'center'; c.fillStyle = arena.night ? '#fff' : COL.ink;
      const wtxt = st.wind ? t('sfWind') + ' ' + (st.wind > 0 ? '→'.repeat(Math.abs(st.wind)) : '←'.repeat(Math.abs(st.wind))) : t('sfNoWind');
      c.globalAlpha = 0.9; c.fillText('🎏 ' + wtxt, W / 2, 34); c.restore();
      // kids or the boss, far ones first
      if (isBossRound() && st.boss) {
        drawBoss(c, { ...st.boss, plaques: null });
        st.targets.forEach((tg, i) => { if (tg.gone && tg.leave <= 0) return; const p = bossPlaque(i); c.save(); c.translate(p.x, p.y); c.scale(st.boss.s, st.boss.s); c.globalAlpha = st.boss.fall > 0 ? Math.max(0, 1 - st.boss.fall * 1.6) : 1; const z = signSize(tg.text); drawSign(c, 0, 0, z.w, z.h, tg.text, tg.state, false); c.restore(); });
        const b = st.boss; const hpw = 150; c.save(); c.translate(b.x - hpw / 2 + 20, b.y - 440 * b.s); roundRect(c, 0, 0, hpw, 14, 7); c.fillStyle = 'rgba(0,0,0,.25)'; c.fill(); roundRect(c, 2, 2, (hpw - 4) * Math.max(0, b.hp) / 3, 10, 5); c.fillStyle = COL.red; c.fill(); c.restore();
      } else {
        st.targets.slice().sort((a, b) => a.y - b.y).forEach((tg) => drawKid(c, { ...tg, text: tg.pop > 0.2 ? tg.text : null }));
      }
      // thrower
      const A = st.aim, am = aimOf(), pull = A && am ? clamp(am.len / MAXPULL, 0, 1) : 0;
      drawThrower(c, TH.x, TH.y, pull, st.throwAnim > 0 ? 1 - st.throwAnim / 0.28 + 0.01 : 0, skin);
      // dotted preview
      if (A && am && am.ok && st.phase === 'aim') {
        const sim = simulate(am.a, am.p, st.wind, { dt: 1 / 60, maxT: PREVIEW_T[arenaIdx] || 1, every: 3 });
        sim.pts.forEach((p, i) => { c.globalAlpha = Math.max(0.15, 1 - i / Math.max(8, sim.pts.length)); disc(c, p.x, p.y, 5.2 - Math.min(2.5, i * 0.07), '#fff', COL.ink); });
        c.globalAlpha = 1;
        c.strokeStyle = 'rgba(18,53,31,.5)'; c.lineWidth = 3; c.setLineDash([6, 8]); c.beginPath(); c.moveTo(A.sx, A.sy); c.lineTo(A.x, A.y); c.stroke(); c.setLineDash([]); disc(c, A.sx, A.sy, 7, 'rgba(255,255,255,.9)', COL.ink);
      }
      // balloon
      if (st.balloon) { const b = st.balloon, y = b.yy ?? b.y; c.save(); c.translate(b.x, y); disc(c, 0, 0, 30, b.kind === 'gold' ? '#ffd24a' : '#9fd6ff', COL.ink); c.fillStyle = 'rgba(255,255,255,.55)'; c.beginPath(); c.ellipse(-10, -12, 7, 11, -0.5, 0, 6.3); c.fill(); c.strokeStyle = COL.ink; c.lineWidth = 2; c.beginPath(); c.moveTo(0, 30); c.lineTo(0, 52); c.stroke(); c.fillStyle = COL.red; c.fillRect(-9, 52, 18, 16); c.fillStyle = COL.green; c.fillRect(-9, 58, 18, 3); c.restore(); }
      // snowball and fireback balls
      if (st.ball) drawBall(c, st.ball.x, st.ball.y, 14, skin, st.time, st.ball.golden);
      for (const e of enemy) if (e.t > 0 && !e.done) drawBall(c, e.x, e.y, 13, 'classic', st.time, false);
      for (const p of parts) { c.globalAlpha = clamp(p.life / 0.5, 0, 1); c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, p.r, 0, 6.2832); c.fill(); } c.globalAlpha = 1;
      c.restore();
      if (!calm) { c.fillStyle = 'rgba(255,255,255,.85)'; for (const f of flakes) { c.beginPath(); c.arc(f.x, f.y, f.r, 0, 6.2832); c.fill(); } }
      // words that float up
      for (const f of fx) { const k = f.t / 1.9; c.save(); c.globalAlpha = k < 0.7 ? 1 : 1 - (k - 0.7) / 0.3; c.font = `800 ${f.big ? 38 : 28}px system-ui, sans-serif`; c.textAlign = 'center'; c.lineWidth = 6; c.strokeStyle = 'rgba(255,255,255,.95)'; c.fillStyle = f.col; const y = f.y - f.t * 34; c.strokeText(f.text, clamp(f.x, 150, W - 150), y); c.fillText(f.text, clamp(f.x, 150, W - 150), y); c.restore(); }
      // the first-game coach
      if (st.coach && st.phase === 'aim') { c.save(); const k = (Math.sin(st.time * 3) + 1) / 2; c.globalAlpha = 0.95; roundRect(c, 230, 128, 330, arenaIdx === 0 ? 92 : 56, 18); c.fillStyle = '#fffbe9'; c.fill(); c.lineWidth = 4; c.strokeStyle = COL.ink; c.stroke(); c.fillStyle = COL.ink; c.font = '800 28px system-ui, sans-serif'; c.textAlign = 'center'; c.fillText(t('sfHintPull'), 395, 168); if (arenaIdx === 0) { c.font = '700 22px system-ui, sans-serif'; c.fillText(t('sfHintTap'), 395, 202); } disc(c, 196 - k * 26, 316 + k * 18, 9, COL.red); c.restore(); }
    }
    function frame(now) {
      if (!running) return; raf = requestAnimationFrame(frame);
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      if (document.hidden) return; update(dt); draw();
    }
    function cancel() { running = false; cancelAnimationFrame(raf); removeEventListener('keydown', onKey); document.removeEventListener('visibilitychange', onVis); stopSpeaking(true); }
    stop = cancel; cleanups.push(cancel);
    window.__snow = { st, arena, solve, simulate, throwAt: (i) => { const tg = st.targets[i]; const s = tg && solve(tg); if (s) launch(s.a, s.p); return !!s; }, launch, probe, qs, finish, startRound };
    startRound(); raf = requestAnimationFrame(frame);
  }

  start();
  return () => { if (document.documentElement.dataset.game === 'snow') delete document.documentElement.dataset.game; cleanups.forEach((f) => { try { f(); } catch { /* ok */ } }); try { delete window.__snow; } catch { window.__snow = null; } };
}
