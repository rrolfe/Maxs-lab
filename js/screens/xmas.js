// Christmas Fact Calendar (added Nov 30 2026): 24 doors. Each door has a picture, 3-4 short facts, a "read to me" button and one question.
// The first right answer pays pearls (once per door). Every door can be opened any day; today's door just wears a ribbon.
// The facts live in data/xmas.js (English and Spanish). Max's progress is in S.xmas.
import { S, save, addPearls, today } from '../core/store.js';
import { REWARD, payFor } from '../core/economy.js';
import { h, shuffle, confetti, flyPoints } from '../core/dom.js';
import { icons } from '../core/icons.js';
import { t, addStrings } from '../core/i18n.js';
import { sfx, speak, canSpeak, stopSpeaking } from '../core/audio.js';
import { awardBadges } from '../core/badges.js';
import { markPlayed } from '../progress/newgames.js';
import { banner } from '../xmas/art.js';
import { doorDay } from '../xmas/time.js';
import { xmasActive } from '../xmas/theme.js';
import { targetMark, snowThrow, throwReady, warmThrow } from '../xmas/throw.js';
import { go } from '../core/router.js';
import { DOORS, CATS, SCHEDULE, DOOR_BY_ID } from '../../data/xmas.js';

addStrings({
  en: {
    xfTitle: 'Christmas Fact Calendar', xfSub: 'Open a door. Read the facts. Answer one question and win pearls!', xfAll: 'All doors', xfOf: '{n} of {m} doors opened',
    xfRank0: 'Ready to open doors', xfRank1: 'Christmas Detective', xfRank2: 'Christmas Explorer', xfRank3: 'Christmas Expert',
    xfOpenToday: 'Open today’s door', xfPick: 'Today’s door', xfDoor: 'Door {n}', xfQuiz: 'Quick question', xfWin: 'Answer right to open this door (+{n} pearls).',
    xfFly: 'See Santa’s Workshop on the World Map', xfDone: 'You opened this door!', xfGot: '+{n} pearls.', xfAgain: 'You already opened this door. Answer again for fun.', xfWrong: 'Not quite. Look at the facts above and try another answer.', xfRight: 'Yes!',
    xfNext: 'Next door', xfBack: 'All doors', xfClose: 'Close', xfHear: 'Read to me', xfFirstToday: 'That includes +{n} for your first door today!',
    xfCatDone: 'Topic complete: {c}! You opened every door. +{n} pearls', xfAllDone: 'You opened all 24 doors! You are a Christmas Expert! +{n} pearls',
  },
  es: {
    xfTitle: 'Calendario de datos de Navidad', xfSub: '¡Abre una puerta. Lee los datos. Responde una pregunta y gana perlas!', xfAll: 'Todas las puertas', xfOf: '{n} de {m} puertas abiertas',
    xfRank0: 'Listo para abrir puertas', xfRank1: 'Detective de la Navidad', xfRank2: 'Explorador de la Navidad', xfRank3: 'Experto en Navidad',
    xfOpenToday: 'Abrir la puerta de hoy', xfPick: 'Puerta de hoy', xfDoor: 'Puerta {n}', xfQuiz: 'Pregunta rápida', xfWin: 'Responde bien para abrir esta puerta (+{n} perlas).',
    xfFly: 'Ver el taller de Santa en el Mapa del mundo', xfDone: '¡Abriste esta puerta!', xfGot: '+{n} perlas.', xfAgain: 'Ya abriste esta puerta. Responde otra vez por diversión.', xfWrong: 'Casi. Mira los datos de arriba y prueba otra respuesta.', xfRight: '¡Sí!',
    xfNext: 'Siguiente puerta', xfBack: 'Todas las puertas', xfClose: 'Cerrar', xfHear: 'Léemelo', xfFirstToday: 'Eso incluye +{n} por tu primera puerta de hoy.',
    xfCatDone: '¡Tema completo: {c}! Abriste todas las puertas. +{n} perlas', xfAllDone: '¡Abriste las 24 puertas! ¡Eres Experto en Navidad! +{n} perlas',
  },
});

const tx = (o) => o[S.lang] || o.en;
const isDone = (id) => !!S.xmas.done[id];
const NUM = new Map(SCHEDULE.map((id, i) => [id, i + 1]));      // door id -> the number on its door (its day in December)
const IN_ORDER = SCHEDULE.map((id) => DOOR_BY_ID.get(id));

export function mount(el, { parts }) {
  let filter = 'all';
  const pick = DOOR_BY_ID.get(SCHEDULE[doorDay() - 1]);
  const root = h('div', { class: 'xfacts' }); el.append(root);
  const head = h('div'), tabs = h('div', { class: 'tabs', role: 'tablist' }), grid = h('div', { class: 'xf-grid' });
  root.append(head, tabs, grid);

  const doneCount = () => DOORS.filter((d) => isDone(d.id)).length;
  const rankKey = () => { const n = doneCount(); return n >= DOORS.length ? 'xfRank3' : n >= 12 ? 'xfRank2' : n >= 1 ? 'xfRank1' : 'xfRank0'; };

  function drawHead() {
    const n = doneCount(), m = DOORS.length;
    head.replaceChildren(
      h('div', { class: 'screen-head' }, h('h1', {}, t('xfTitle')), h('span', { class: 'chip' }, h('span', { html: icons.pearl(26) }), ' ' + S.pearls.balance)),
      h('div', { class: 'xf-hero' }, h('div', { class: 'xfban', html: banner() }),
        h('div', { class: 'xf-herotxt' }, h('p', { class: 'xf-sub' }, t('xfSub')),
          h('div', { class: 'xf-prog' }, h('span', { class: 'chip' }, h('span', { html: icons.tree(26) }), t(rankKey())), h('b', {}, t('xfOf', { n, m }))),
          h('div', { class: 'xf-bar', role: 'img', 'aria-label': t('xfOf', { n, m }) }, h('i', { style: { width: Math.round((100 * n) / m) + '%' } })),
          h('div', { class: 'row', style: { justifyContent: 'flex-start' } }, h('button', { class: 'btn gold', 'data-act': 'today', onclick: () => open(pick) }, t('xfOpenToday'))))));
  }
  function drawTabs() {
    const all = [['all', t('xfAll')], ...CATS.map((c) => [c.id, c.e + ' ' + tx(c.n)])];
    tabs.replaceChildren(...all.map(([k, label]) => h('button', { role: 'tab', class: 'tab', 'aria-selected': String(filter === k), onclick: () => { filter = k; sfx.tap(); drawTabs(); drawGrid(); } }, label)));
  }
  function drawGrid() {
    const list = IN_ORDER.filter((d) => filter === 'all' || d.cat === filter);
    grid.replaceChildren(...list.map((d) => {
      const done = isDone(d.id), n = NUM.get(d.id);
      return h('button', { class: 'xf-card' + (done ? ' done' : '') + (d === pick ? ' pick' : ''), 'data-id': d.id, 'data-cat': d.cat, 'aria-label': t('xfDoor', { n }) + ': ' + tx(d.s) + (done ? ' ✓' : '') + (d === pick ? ', ' + t('xfPick') : ''), onclick: () => open(d) },
        h('span', { class: 'xf-pic' }, h('span', { class: 'xf-num', 'aria-hidden': 'true' }, String(n)), h('span', { class: 'xf-emo', 'aria-hidden': 'true' }, d.e),
          done ? h('span', { class: 'xf-ok', 'aria-hidden': 'true' }, '✓') : null, d === pick ? h('span', { class: 'xf-ribbon' }, t('xfPick')) : null),
        h('span', { class: 'xf-t' }, tx(d.s)));
    }));
  }

  function open(d) {
    sfx.pop(); stopSpeaking(true);
    const facts = tx(d.f), q = tx(d.q), title = tx(d.t), was = isDone(d.id), cat = CATS.find((c) => c.id === d.cat);
    const msg = h('p', { class: 'qmsg', role: 'status' });
    const opts = h('div', { class: 'opts' });
    const after = h('div', { class: 'row', style: { justifyContent: 'center', marginTop: '8px', gap: '12px' } });
    let wrongN = 0, solved = false;
    const mark = throwReady() ? targetMark() : null; if (mark) warmThrow();     // a snowball flies to this little target on a right answer (smooth devices only)
    const close = () => { stopSpeaking(true); ov.remove(); drawHead(); drawGrid(); };
    const nextBtn = () => {
      const here = IN_ORDER.indexOf(d);
      const later = [...IN_ORDER.slice(here + 1), ...IN_ORDER.slice(0, here)].filter((x) => !isDone(x.id));
      const nxt = later.find((x) => filter === 'all' || x.cat === filter) || later[0];
      after.replaceChildren(...[nxt ? h('button', { class: 'btn gold', 'data-act': 'next', onclick: () => { ov.remove(); open(nxt); } }, t('xfNext')) : null, h('button', { class: 'btn ghost', onclick: close }, t('xfBack'))].filter(Boolean));
    };
    after.append(h('button', { class: 'btn ghost', onclick: close }, t('xfClose')));
    // the right answer is written first in the data; the three answers are shuffled every time
    for (const { o, i } of shuffle(q.a.map((o, i) => ({ o, i })))) {
      opts.append(h('button', { class: 'ans', onclick: (e) => {
        if (solved) return;
        const b = e.currentTarget;
        if (i !== 0) { sfx.wrong(); b.classList.add('try'); b.disabled = true; wrongN++; msg.textContent = t('xfWrong'); return; }
        solved = true; sfx.hardCorrect(); b.classList.add('right'); if (mark) snowThrow(mark); opts.querySelectorAll('button').forEach((x) => { x.disabled = true; });
        let text = t('xfRight') + ' ' + q.why;
        if (!S.xmas.done[d.id]) {
          S.xmas.done[d.id] = { t: Date.now(), w: wrongN };
          let pay = REWARD.xmas.door + payFor(q.a.length, REWARD.xmas.quiz, wrongN), first = 0, catBonus = 0, allBonus = 0;
          if (S.xmas.lastDay !== today()) { S.xmas.lastDay = today(); first = REWARD.xmas.firstToday; pay += first; }
          if (!S.xmas.cats[d.cat] && DOORS.filter((x) => x.cat === d.cat).every((x) => isDone(x.id))) { S.xmas.cats[d.cat] = true; catBonus = REWARD.xmas.catDone; pay += catBonus; }
          if (!S.xmas.all && DOORS.every((x) => isDone(x.id))) { S.xmas.all = true; allBonus = REWARD.xmas.all; pay += allBonus; }
          const got = addPearls(pay).got; save(); markPlayed('xmas');
          text += ' ' + t('xfDone') + (got ? ' ' + t('xfGot', { n: got }) : '');
          if (first && got) text += ' ' + t('xfFirstToday', { n: first });
          if (catBonus && cat) text += ' ' + t('xfCatDone', { c: tx(cat.n), n: catBonus });
          if (allBonus) text += ' ' + t('xfAllDone', { n: allBonus });
          confetti(); if (got) flyPoints(b, got); awardBadges();
        }
        msg.textContent = text; nextBtn();
      } }, o));
    }
    const ov = h('div', { class: 'overlay', role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, h('div', { class: 'dialog xfD' },
      h('button', { class: 'btn ghost icon pclose', 'aria-label': t('xfClose'), onclick: close, html: icons.close(30) }),
      h('span', { class: 'chip xf-cat' }, (cat ? cat.e + ' ' + tx(cat.n) : '') + ' · ' + t('xfDoor', { n: NUM.get(d.id) })),
      h('h2', {}, title),
      h('div', { class: 'xf-art', 'data-cat': d.cat, 'aria-hidden': 'true' }, h('span', { class: 'xf-big' }, d.e)),
      h('ol', { class: 'xf-facts' }, facts.map((f) => h('li', {}, f))),
      canSpeak() ? h('button', { class: 'btn ghost small', 'data-act': 'hear', onclick: () => speak([title, ...facts].join('. ')) }, h('span', { html: icons.speaker(30) }), t('xfHear')) : null,
      d.id === 'northpole' && xmasActive() ? h('button', { class: 'btn ghost small', 'data-act': 'fly', style: { marginLeft: '8px' }, onclick: () => { stopSpeaking(true); ov.remove(); go('/world/northpole'); } }, h('span', { 'aria-hidden': 'true' }, '🎅'), t('xfFly')) : null,
      h('h3', {}, t('xfQuiz')), h('p', { class: 'muted xf-reward' }, was ? t('xfAgain') : t('xfWin', { n: REWARD.xmas.door + REWARD.xmas.quiz })),
      h('div', { class: 'xf-qrow' }, h('p', { class: 'qq' }, q.q), mark), opts, msg, after));
    document.body.append(ov);
    const first = ov.querySelector('.ans'); if (first) first.focus({ preventScroll: true });
  }

  drawHead(); drawTabs(); drawGrid();
  if (parts && parts[0] && DOOR_BY_ID.has(parts[0])) open(DOOR_BY_ID.get(parts[0]));
  return () => { stopSpeaking(true); document.querySelectorAll('.overlay .xfD').forEach((x) => x.closest('.overlay')?.remove()); };
}
