// Snowball Fight (Nov 30 2026): start screen, a real drag throw, right / wrong / time-out answers, hearts, game over, a whole winning game with the boss,
// pearls added once, the next snow yard opening, every yard, Spanish, phone and iPad fit, Leave, the Home tile.
// Usage: node tools/tests/snowfight.mjs
import { open, BASE, pearls } from './lib.mjs';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };

const ready = (page) => page.waitForFunction(() => { const s = window.__snow && window.__snow.st; return s && s.phase === 'aim' && !s.ball && (s.qi >= 6 || (s.targets.length && s.targets.every((t) => t.pop > 0.995 || t.gone))); }, null, { timeout: 15000 });
const throwRight = async (page) => { await ready(page); return page.evaluate(() => { const i = window.__snow.st.targets.findIndex((t) => t.right); return window.__snow.throwAt(i); }); };
const throwWrong = async (page) => { await ready(page); return page.evaluate(() => { const i = window.__snow.st.targets.findIndex((t) => !t.right && !t.gone); return window.__snow.throwAt(i); }); };
const waitCard = (page) => page.waitForSelector('.sfCard:not([hidden]) [data-act="next"], .sfCard:not([hidden]) .sfEnd', { timeout: 15000 });
const st = (page, f) => page.evaluate(f);
const toSnow = async (page) => { await page.goto(BASE + '#/home'); await page.waitForTimeout(250); await page.goto(BASE + '#/snow'); await page.waitForSelector('.sfArenas'); };

// ---------------------------------------------------------------- start screen and the first game (iPad, English)
{
  const { browser, page, errors } = await open({ device: 'ipad-land', state: {} });
  await page.goto(BASE + '#/home'); await page.waitForTimeout(500);
  ok((await page.locator('.tile[data-k="snow"]').count()) === 1, 'Home: a Snowball Fight tile');
  ok((await page.locator('.newcard[data-k="snow"]').count()) === 1, 'Home: a NEW card for it');
  await page.click('.tile[data-k="snow"]'); await page.waitForSelector('.sfArenas');
  ok((await page.locator('.sfArena').count()) === 5 && (await page.locator('.sfArena:not([disabled])').count()) === 1, 'start screen: five snow yards, only the first is open');
  ok((await page.locator('.sfChips .chip[data-topic]').count()) === 7 && (await page.locator('.sfSkins .chip:not([disabled])').count()) === 1, 'start screen: 7 subjects and only the Classic snowball to begin with');
  ok(/Snow Rookie/.test(await page.locator('.sfRank').textContent()), 'start screen: rank Snow Rookie');
  ok((await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1)), 'start screen: nothing wider than the screen');
  const before = await pearls(page);
  await page.click('[data-act="play"]'); await page.waitForFunction(() => window.__snow, null, { timeout: 15000 });
  await ready(page);
  const g = await page.evaluate(() => { const r = document.querySelector('.sfCan').getBoundingClientRect(); const s = window.__snow.st; return { w: r.width, h: r.height, hearts: document.querySelectorAll('.sfHearts .hrt:not(.off)').length, round: document.querySelector('.sfRound').textContent, n: s.targets.length, rights: s.targets.filter((t) => t.right).length, q: document.querySelector('.sfQtext').textContent.length }; });
  ok(Math.abs(g.w / g.h - 16 / 9) < 0.05 && g.w > 500, `game: the picture is 16:9 and big enough (${Math.round(g.w)}x${Math.round(g.h)})`);
  ok(g.hearts === 3 && /Question 1 of 6/.test(g.round) && g.n >= 2 && g.rights === 1 && g.q > 4, `game: 3 hearts, "${g.round}", ${g.n} signs with exactly one right, a question`);
  // a real pull-back drag
  const box = await page.locator('.sfCan').boundingBox();
  await page.mouse.move(box.x + box.width * 0.45, box.y + box.height * 0.5); await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.45 - 40, box.y + box.height * 0.5 + 25, { steps: 4 }); await page.mouse.move(box.x + box.width * 0.45 - 100, box.y + box.height * 0.5 + 70, { steps: 4 });
  const aiming = await st(page, () => ({ aim: !!window.__snow.st.aim, phase: window.__snow.st.phase }));
  await page.mouse.up(); await page.waitForTimeout(120);
  const flying = await st(page, () => ({ ball: !!window.__snow.st.ball, phase: window.__snow.st.phase }));
  ok(aiming.aim && (flying.phase === 'flying' || flying.phase === 'result' || flying.phase === 'aim'), `a pull-back drag aims and then throws (phase ${flying.phase})`);
  await page.waitForFunction(() => !window.__snow.st.ball || window.__snow.st.phase !== 'flying', null, { timeout: 8000 });
  // the answer: wrong first (a heart goes, no pearls), then right
  await ready(page).catch(() => {});
  const s0 = await st(page, () => ({ phase: window.__snow.st.phase, hearts: window.__snow.st.hearts, pearls: window.__snow.st.pearls }));
  if (s0.phase === 'aim') {
    const h0 = s0.hearts, n0 = await st(page, () => window.__snow.st.targets.length), okW = await throwWrong(page);
    await page.waitForFunction((h) => window.__snow.st.hearts < h || window.__snow.st.phase === 'result', h0, { timeout: 8000 });
    const s1 = await st(page, () => ({ hearts: window.__snow.st.hearts, gone: window.__snow.st.targets.filter((t) => t.gone).length, pearls: window.__snow.st.pearls, balance: window.__lab.S.pearls.balance }));
    ok(okW && s1.hearts === h0 - 1 && s1.gone >= 1 && s1.pearls === 0 && s1.balance === before, `a wrong sign costs a heart, not pearls (${h0} -> ${s1.hearts} hearts, pearls ${s1.balance - before}, ${n0} signs)`);
  }
  const mid = await st(page, () => window.__snow.st.phase);
  if (mid === 'result') { await page.click('.sfCard [data-act="next"]'); }          // a true/false question ends at the first wrong sign: carry on to the next question
  await ready(page).catch(() => {});
  const solveMs = await page.evaluate(() => { const s = window.__snow; const t0 = performance.now(); const tg = s.st.targets.find((t) => t.right); const r = s.solve(tg); return { ms: performance.now() - t0, found: !!r }; });
  ok(solveMs.found && solveMs.ms < 250, `tap-to-throw finds a shot quickly (${Math.round(solveMs.ms)} ms)`);
  const phase = await st(page, () => window.__snow.st.phase);
  if (phase === 'aim') await throwRight(page);
  await waitCard(page);
  const c1 = await page.evaluate(() => ({ card: document.querySelector('.sfCard').textContent, pearls: window.__snow.st.pearls, balance: window.__lab.S.pearls.balance, right: window.__snow.st.right, log: window.__lab.S.log.length }));
  ok(c1.right >= 1 && c1.balance - before === c1.pearls && /Because/i.test(c1.card), `the right sign pays once and shows why (+${c1.pearls} pearls)`);
  ok(c1.log >= 1, 'the answer was recorded for the quiz level (S.log)');
  await page.click('.sfCard [data-act="next"]'); await ready(page);
  ok(/Question [23] of 6/.test(await page.locator('.sfRound').textContent()), 'Next goes to the next question');

  // time runs out: a heart goes, the answer shows
  const h1 = await st(page, () => window.__snow.st.hearts);
  await page.evaluate(() => { window.__snow.st.t = 0.05; }); await waitCard(page);
  const to = await page.evaluate(() => ({ hearts: window.__snow.st.hearts, card: document.querySelector('.sfCard').textContent }));
  ok(to.hearts === h1 - 1 && /answer was/i.test(to.card), `time-out: the snow crew throws back, a heart goes and the answer is shown (${h1} -> ${to.hearts})`);
  ok(errors.length === 0, 'no console errors' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  await page.click('.sfCard [data-act="next"]');

  // Leave: the dialog, Keep playing, then leave for real
  await page.click('[data-act="leave"]'); await page.waitForSelector('.dialog');
  await page.click('.dialog .btn:not(.ghost)'); await page.waitForTimeout(200);
  ok((await page.locator('.dialog').count()) === 0 && /sf/.test(await page.evaluate(() => document.querySelector('.sf') ? 'sf' : '')), 'Leave > Keep playing closes the question and stays');
  await page.click('[data-act="leave"]'); await page.click('[data-act="leave-yes"]'); await page.waitForTimeout(400);
  ok((await page.evaluate(() => location.hash)) === '#/home', 'Leave > Leave goes Home');
  await browser.close();
}

// ---------------------------------------------------------------- a whole winning game (boss included), then the next yard opens
{
  const { browser, page, errors } = await open({ device: 'ipad-land', state: {} });
  await page.goto(BASE + '#/snow'); await page.waitForSelector('.sfArenas');
  const before = await pearls(page);
  const snap = await page.evaluate(() => JSON.stringify({ days: window.__lab.S.stands, balance: window.__lab.S.pearls.balance }));
  await page.click('[data-act="play"]'); await page.waitForFunction(() => window.__snow, null, { timeout: 15000 });
  let sawBoss = false, bossChecked = false;
  for (let i = 0; i < 14; i++) {
    await ready(page);
    const qi = await st(page, () => window.__snow.st.qi);
    if (qi >= 6) {
      sawBoss = true;
      if (!bossChecked) { bossChecked = true; const reach = await page.evaluate(() => window.__snow.st.targets.map((t) => !!window.__snow.solve(t))); ok(reach.length >= 2 && reach.every(Boolean), `boss fight: every sign can be reached by a throw (${reach.join(',')})`); }
    }
    await throwRight(page);
    await page.waitForSelector('.sfCard:not([hidden])', { timeout: 15000 });
    if (await page.locator('.sfCard .sfEnd').count()) break;
    await page.waitForSelector('.sfCard [data-act="next"]', { timeout: 8000 });
    const done = await st(page, () => window.__snow.st.over);
    if (done) break;
    await page.click('.sfCard [data-act="next"]');
    await page.waitForTimeout(80);
    if (await st(page, () => window.__snow.st.over)) break;
  }
  await page.waitForSelector('.sfCard .sfEnd', { timeout: 15000 });
  const e = await page.evaluate(() => { const S = window.__lab.S, s = window.__snow.st; return { title: document.querySelector('.sfEnd h2').textContent, text: document.querySelector('.sfEnd').textContent, pearls: S.pearls.balance, rounds: s.answered, right: s.right, snow: JSON.parse(JSON.stringify(S.snow)), lost: s.lost, boss: s.boss && s.boss.hp }; });
  ok(sawBoss && e.boss === 0, `the boss fight came after the questions and Sir Snowdrift was beaten (${e.right} right)`);
  ok(/You beat Sir Snowdrift/.test(e.title), 'the end card says "You beat Sir Snowdrift!"');
  const totalShown = Number((e.text.match(/\+(\d+) pearls/) || [])[1]);
  ok(e.pearls - before === totalShown && totalShown > 20, `pearls: the card says +${totalShown} and the balance went up by exactly that (${e.pearls - before})`);
  ok(e.snow.games === 1 && e.snow.bosses === 1 && e.snow.arenas.yard === 1 && e.snow.right === e.right && e.snow.lastDay, `saved: games 1, boss 1, yard beaten, ${e.snow.right} right, first-game-today set`);
  ok(/Boss bonus/.test(e.text) && /Finish bonus/.test(e.text) && /First game today/.test(e.text), 'bonuses listed: boss, finish, first game today');
  ok(/Pine Forest/.test(e.text), 'the next snow yard (Pine Forest) opened and the card says so');
  const other = await page.evaluate(() => JSON.stringify({ days: window.__lab.S.stands, balance: window.__lab.S.pearls.balance }));
  ok(JSON.parse(other).days && JSON.stringify(JSON.parse(other).days) === JSON.stringify(JSON.parse(snap).days), 'stands, days and money were not touched');
  await page.click('.sfEnd [data-act="again"]'); await page.waitForSelector('.sfArenas');
  ok((await page.locator('.sfArena:not([disabled])').count()) === 2 && (await page.locator('.sfArena.on').getAttribute('data-i')) === '1', 'start screen: two yards open and Pine Forest is picked');
  await page.click('[data-act="play"]'); await page.waitForFunction(() => window.__snow && window.__snow.arena.id === 'pines', null, { timeout: 15000 }); await ready(page);
  const p = await page.evaluate(() => { const a = window.__snow.arena; return { wall: a.wall, wind: window.__snow.st.wind, hearts: window.__snow.st.hearts, bonk: window.__snow.probe(400, 330) && window.__snow.probe(400, 330).type, text: document.querySelector('.sfRound').textContent }; });
  ok(p.wall && Math.abs(p.wind) >= 1 && p.hearts === 4 && p.bonk === 'bonk', `Pine Forest: wind ${p.wind}, a snow wall that blocks flat throws, 4 hearts`);
  ok(errors.length === 0, 'no console errors in a whole game' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  await browser.close();
}

// ---------------------------------------------------------------- game over, and every snow yard runs
{
  const { browser, page, errors } = await open({ device: 'ipad-land', state: { snow: { arenas: { yard: 1, pines: 1, lake: 1, aurora: 1 }, right: 40, games: 4 } } });
  await page.goto(BASE + '#/snow'); await page.waitForSelector('.sfArenas');
  ok((await page.locator('.sfArena:not([disabled])').count()) === 5, 'with four bosses beaten all five yards are open');
  ok(/Snowball Ace|Snowball Slinger/.test(await page.locator('.sfRank').textContent()) && (await page.locator('.sfSkins .chip:not([disabled])').count()) >= 3, 'rank and snowballs follow the right answers (40 right = Snowball Ace, 3 snowballs)');
  for (const [i, id] of [[0, 'yard'], [1, 'pines'], [2, 'lake'], [3, 'aurora'], [4, 'pole']]) {
    await toSnow(page); await page.click(`.sfArena[data-i="${i}"]`); await page.click('[data-act="play"]');
    await page.waitForFunction((a) => window.__snow && window.__snow.arena.id === a, id, { timeout: 15000 }); await page.waitForTimeout(900);
    const box = await page.locator('.sfCan').boundingBox();
    for (let k = 0; k < 3; k++) {   // a few real throws in each yard
      await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5); await page.mouse.down(); await page.mouse.move(box.x + box.width * 0.5 - 90, box.y + box.height * 0.5 + 40 + k * 20, { steps: 5 }); await page.mouse.up();
      await page.waitForFunction(() => !window.__snow.st.ball, null, { timeout: 8000 }).catch(() => {});
      if (await page.locator('.sfCard:not([hidden]) [data-act="next"]').count()) break;
    }
    const a = await page.evaluate(() => ({ id: window.__snow.arena.id, hearts: window.__snow.st.hearts, over: window.__snow.st.over }));
    ok(a.id === id && a.hearts >= 0, `yard ${id} runs (${a.hearts} hearts left)`);
  }
  // game over: lose the last heart
  await toSnow(page); await page.click('.sfArena[data-i="0"]'); await page.click('[data-act="play"]'); await page.waitForFunction(() => window.__snow, null, { timeout: 15000 });
  const b0 = await pearls(page);
  await page.evaluate(() => { window.__snow.st.hearts = 1; }); await throwWrong(page);
  await waitCard(page);
  ok(/answer/i.test(await page.locator('.sfCard').textContent()), 'out of hearts: the right answer is shown');
  await page.click('.sfCard [data-act="next"]'); await page.waitForSelector('.sfCard .sfEnd', { timeout: 10000 });
  const o = await page.evaluate(() => ({ h2: document.querySelector('.sfEnd h2').textContent, games: window.__lab.S.snow.games, boss: window.__lab.S.snow.bosses, bal: window.__lab.S.pearls.balance }));
  ok(/Brrr/.test(o.h2) && o.games === 5 && o.boss === 0 && o.bal === b0, 'game over: "Brrr!" card, the game counts, no boss win and no pearls taken away');
  ok(errors.length === 0, 'no console errors in the yards' + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  await browser.close();
}

// ---------------------------------------------------------------- Spanish, reduced motion, phone and old iPad
for (const [device, lang, rm] of [['ipad-land', 'es', false], ['phone', 'es', false], ['ipad-old', 'en', true], ['phone', 'en', true]]) {
  const { browser, page, errors } = await open({ device, lang, state: {} });
  if (rm) await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto(BASE + '#/snow'); await page.waitForSelector('.sfArenas');
  const s = await page.evaluate(() => ({ h1: document.querySelector('.sf h1').textContent, sw: document.documentElement.scrollWidth, iw: innerWidth }));
  ok((lang === 'es' ? /Guerra de bolas de nieve/.test(s.h1) : /Snowball Fight/.test(s.h1)) && s.sw <= s.iw + 1, `${device}/${lang}: start screen title and no sideways scroll (${s.sw} of ${s.iw})`);
  await page.click('[data-act="play"]'); await page.waitForFunction(() => window.__snow, null, { timeout: 15000 }); await ready(page);
  const g = await page.evaluate(() => { const r = document.querySelector('.sfCan').getBoundingClientRect(); const q = document.querySelector('.sfQ').getBoundingClientRect(); return { l: r.left, r: r.right, w: r.width, h: r.height, round: document.querySelector('.sfRound').textContent, sw: document.documentElement.scrollWidth, iw: innerWidth, rot: getComputedStyle(document.querySelector('.sfRotate')).display, ql: q.left, qr: q.right, calm: matchMedia('(prefers-reduced-motion: reduce)').matches }; });
  ok(g.l >= -1 && g.r <= g.iw + 1 && g.sw <= g.iw + 1 && g.ql >= -1 && g.qr <= g.iw + 1, `${device}/${lang}: the game fits the screen (${Math.round(g.w)}x${Math.round(g.h)} in ${g.iw})`);
  if (lang === 'es') ok(/Pregunta 1 de 6/.test(g.round), `${device}/es: "${g.round}"`);
  if (device === 'phone') ok(g.rot === 'block', 'phone upright: the "turn sideways" hint shows');
  // one full question
  await throwRight(page); await waitCard(page);
  ok((await page.evaluate(() => window.__snow.st.right)) === 1, `${device}/${lang}${rm ? '/reduced motion' : ''}: a hit works`);
  ok(errors.length === 0, `${device}/${lang}: no console errors` + (errors.length ? ': ' + errors.slice(0, 3).join(' | ') : ''));
  await browser.close();
}

console.log(fails ? `\n${fails} FAILED` : '\nALL OK');
process.exit(fails ? 1 : 0);
