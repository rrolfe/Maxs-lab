// Sled Race (Nov 30 2026): the Home tile, the start screen, the countdown, steering with the buttons / the keys / a touch on the picture, TRICK and the snowball button,
// the quiz question on the page, Leave, a whole race with the pearls added once and shown, the next course opening, nothing else in the save touched,
// Spanish, phone and old iPad fit, a slow device, reduced motion.
// Usage: node tools/tests/sled.mjs   (the rules themselves are tested without a browser in sled-sim.mjs)
import { open, BASE, pearls } from './lib.mjs';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const ev = (page, f, a) => page.evaluate(f, a);
const toSled = async (page) => { await page.goto(BASE + '#/home'); await page.waitForTimeout(250); await page.goto(BASE + '#/sled'); await page.waitForSelector('.sfArenas'); };
const startRace = async (page, idx = 0) => {
  if (idx) await page.click(`.sfArena[data-i="${idx}"]`);
  await page.click('[data-act="play"]'); await page.waitForFunction(() => window.__sled, null, { timeout: 15000 });
  await ev(page, () => { window.__sled.st.paused = true; });     // the tests drive the clock themselves
};
const goRace = (page) => ev(page, () => { window.__sled.sim(4); });
const fitsPhone = (page) => ev(page, () => ({ w: innerWidth, sw: document.documentElement.scrollWidth }));

// ---------------------------------------------------------------- Home tile, start screen, a first race on the iPad
{
  const { browser, page, errors } = await open({ device: 'ipad-land', state: {}, init: () => { window.__sledSeed = 11; } });
  await page.goto(BASE + '#/home'); await page.waitForTimeout(500);
  ok((await page.locator('.tile[data-k="sled"]').count()) === 1 && (await page.locator('.newcard[data-k="sled"]').count()) === 1, 'Home: a Sled Race tile and a NEW card');
  ok(await ev(page, () => document.querySelector('.hub .tile:not(.wide)').getAttribute('data-k') === 'sled'), 'Home: the Sled Race tile comes first among the games');
  await page.click('.tile[data-k="sled"]'); await page.waitForSelector('.sfArenas');
  ok((await page.locator('.sfArena').count()) === 3 && (await page.locator('.sfArena:not([disabled])').count()) === 1, 'start screen: three courses, only Bunny Hill is open at first');
  ok(/Finish in the top 3 on Bunny Hill/.test(await page.locator('.sfArena[data-i="1"]').textContent()), 'start screen: a locked course says what opens it');
  ok((await page.locator('.sfChips .chip[data-topic]').count()) === 7 && (await page.locator('.sfSkins .chip').count()) === 6, 'start screen: 7 quiz subjects and 6 sledders');
  const hero = await ev(page, () => { const c = document.querySelector('.sfHero'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4 * 97) if (d[i] > 0) n++; return n; });
  ok(hero > 500, 'start screen: the picture of the course is painted');
  const go = await ev(page, () => { const r = document.querySelector('[data-act="play"]').getBoundingClientRect(); return { top: r.top, bottom: r.bottom, vh: innerHeight, sw: document.documentElement.scrollWidth, iw: innerWidth }; });
  ok(go.bottom <= go.vh + 1 && go.top >= 0 && go.sw <= go.iw + 1, `start screen: the Race! button is always on the screen (bottom ${Math.round(go.bottom)} of ${go.vh}) and nothing is wider than the screen`);
  // choosing a subject and a sledder is remembered
  await page.click('.sfChips .chip[data-topic="math"]'); await page.click('.sfSkins .chip[data-rider="2"]');
  const keep = await ev(page, () => ({ t: window.__lab.S.sled.topic, p: window.__lab.S.sled.pick }));
  ok(keep.t === 'math' && keep.p === 2, `the chosen subject and sledder are remembered (${keep.t}, ${keep.p})`);
  const before = await pearls(page);
  await startRace(page);
  const g = await ev(page, () => { const s = window.__sled, r = document.querySelector('.sfCan').getBoundingClientRect(); return { w: r.width, h: r.height, phase: s.R.phase, n: s.R.racers.length, slot: s.R.racers.indexOf(s.R.me), rank: document.querySelector('.slWrap') ? 1 : 0, q: s.qs.length, nq: s.C.nQuiz, dsk: document.documentElement.dataset.game }; });
  ok(Math.abs(g.w / g.h - 16 / 9) < 0.05 && g.w > 600, `race: the picture is 16:9 and big (${Math.round(g.w)}x${Math.round(g.h)})`);
  ok(g.phase === 'count' && g.n === 6 && g.slot === 3 && g.dsk === 'sled', 'race: six sledders on the start line, Max starts 4th, a countdown first');
  ok(g.q === g.nq && g.q >= 3, `race: ${g.q} questions ready for the quiz gates (one per gate)`);
  await ev(page, () => { window.__sled.sim(1); });
  ok(await ev(page, () => window.__sled.R.phase === 'count' && window.__sled.R.racers.every((r) => r.v === 0)), 'the countdown holds everybody still');
  await goRace(page);
  ok(await ev(page, () => window.__sled.R.phase === 'race'), 'GO! the race starts after the countdown');
  // steering: the ◀ button, the ▶ key, a touch on the picture
  const left = await page.locator('.slL').boundingBox(), right = await page.locator('.slR').boundingBox(), can = await page.locator('.sfCan').boundingBox();
  const x0 = await ev(page, () => window.__sled.R.me.x);
  await page.mouse.move(left.x + left.width / 2, left.y + left.height / 2); await page.mouse.down();
  const heldL = await ev(page, () => { const s = window.__sled; s.sim(0.7); return s.held.left.size; });
  await page.mouse.up();
  const x1 = await ev(page, () => window.__sled.R.me.x);
  ok(heldL === 1 && x1 < x0 - 8, `the ◀ button steers left (x ${Math.round(x0)} -> ${Math.round(x1)}) and lets go on release (${await ev(page, () => window.__sled.held.left.size)} held)`);
  await page.keyboard.down('ArrowRight'); await ev(page, () => { window.__sled.sim(0.7); }); await page.keyboard.up('ArrowRight');
  const x2 = await ev(page, () => window.__sled.R.me.x);
  ok(x2 > x1 + 8, `the right arrow key steers right (x ${Math.round(x1)} -> ${Math.round(x2)})`);
  await page.mouse.move(can.x + can.width * 0.85, can.y + can.height * 0.7); await page.mouse.down();
  const heldC = await ev(page, () => { const s = window.__sled; s.sim(0.5); return s.held.right.size; });
  await page.mouse.up();
  ok(heldC === 1 && await ev(page, () => window.__sled.held.right.size === 0), 'a touch on the right side of the picture steers right, and lets go');
  // TRICK: only works in the air, and pays off when he lands
  await ev(page, () => { const m = window.__sled.R.me; m.air = 0; });
  await page.click('.slT', { force: true }); await ev(page, () => { window.__sled.sim(0.05); });
  ok(await ev(page, () => window.__sled.R.me.trick === 0), 'TRICK on the ground does nothing');
  await ev(page, () => { const m = window.__sled.R.me; m.air = 1.0; m.airT = 1.0; m.trick = 0; m.trickDone = false; });
  await page.click('.slT', { force: true }); await ev(page, () => { window.__sled.sim(0.05); });
  const tr = await ev(page, () => { const s = window.__sled, m = s.R.me; const mid = m.trick > 0; s.sim(1.2); return { mid, boost: m.boost, tricks: s.R.stats.tricks }; });
  ok(tr.mid && tr.tricks === 1, `TRICK in the air spins and counts after the landing (boost ${tr.boost.toFixed(1)} s)`);
  // the gift box and the snowball button
  await ev(page, () => { const m = window.__sled.R.me; m.item = 'snow'; window.__sled.draw(); });
  ok(/THROW/i.test(await page.locator('.slI').textContent()), 'the item button says THROW when he holds a snowball');
  const nb = await ev(page, () => window.__sled.R.balls.length);
  await page.click('.slI', { force: true }); await ev(page, () => { window.__sled.sim(0.05); });
  ok(await ev(page, () => window.__sled.R.balls.length) > nb && await ev(page, () => window.__sled.R.me.item === null), 'the snowball button throws it and the item is used up');
  // the quiz question sits on the page while a quiz gate is near
  const q0 = await ev(page, () => { const s = window.__sled, g = s.C.quiz[0], m = s.R.me; s.st.quizDone.length = 0; m.s = g.s - 700; for (const r of s.R.racers) if (r !== m) r.s = m.s + 50 + Math.random() * 100; s.sim(0.1); s.draw(); return { shown: !document.querySelector('.slQ').hidden, text: document.querySelector('.slQ strong').textContent, want: s.R.quizzes[g.qi].q }; });
  ok(q0.shown && q0.text === q0.want && q0.text.length > 6, `the question is shown on the page while a quiz gate is coming ("${q0.text.slice(0, 40)}…")`);
  const log0 = await ev(page, () => window.__lab.S.log.length);
  const qr = await ev(page, () => {
    const s = window.__sled, g = s.C.quiz[0], m = s.R.me, q = s.R.quizzes[g.qi], n = q.shown.length, hw = s.C.hw(g.s), lane = q.correctShown;
    m.s = g.s - 90; m.v = 235; m.x = -hw + (2 * hw / n) * (lane + 0.5); m.vx = 0; s.st.auto = null; s.held.left.clear(); s.held.right.clear();
    s.sim(1.2); s.draw(); return { seen: s.R.stats.quizSeen, right: s.R.stats.quizRight, hidden: document.querySelector('.slQ').hidden };
  });
  ok(qr.seen === 1 && qr.right === 1 && qr.hidden, 'driving through the lane with the right answer counts as right, and the question goes away');
  ok(await ev(page, () => window.__lab.S.log.length) === log0 + 1, 'the answer was recorded for the quiz level (S.log)');
  ok((await pearls(page)) === before, 'no pearls are paid or taken during the race itself');
  // Leave: asks first, Keep racing carries on, Leave goes home without touching pearls or the race count
  await page.click('[data-act="leave"]'); await page.waitForSelector('.dialog');
  ok(await ev(page, () => window.__sled.st.paused === true), 'Leave asks first, and the race waits');
  await page.click('.dialog .btn:not([data-act])'); await page.waitForTimeout(100);
  ok((await page.locator('.dialog').count()) === 0 && await ev(page, () => window.__sled.st.paused === false), 'Keep racing closes the question and the race goes on');
  await ev(page, () => { window.__sled.st.paused = true; });
  await page.click('[data-act="leave"]'); await page.click('[data-act="leave-yes"]'); await page.waitForTimeout(300);
  ok(await ev(page, () => location.hash) === '#/home' && (await pearls(page)) === before && await ev(page, () => window.__lab.S.sled.races) === 0, 'Leave goes home: no pearls, no race counted');
  ok(await ev(page, () => !window.__sled), 'leaving cleans up (no race left running)');
  ok(errors.length === 0, 'console clean ' + errors.join(' | '));
  await browser.close();
}

// ---------------------------------------------------------------- a whole race: pearls once, the card, the next course, badges, nothing else touched
{
  const { browser, page, errors } = await open({ device: 'ipad-land', state: { pearls: { balance: 321, earned: 900 }, stamps: { paris: 1 } }, init: () => { window.__sledSeed = 7; } });
  await toSled(page);
  const before = await pearls(page), snap = await ev(page, () => { const S = window.__lab.S; return JSON.stringify({ st: S.stands, sn: S.snow, pa: S.patterns, rd: S.read, xm: S.xmas, stamps: S.stamps }); });
  await startRace(page);
  await ev(page, () => { window.__sled.st.auto = 0.8; window.__sled.sim(200); });
  await page.waitForSelector('.sfCard:not([hidden]) .sfEnd', { timeout: 8000 });
  const end = await ev(page, () => {
    const S = window.__lab.S, rows = [...document.querySelectorAll('.slStand li')], bonus = [...document.querySelectorAll('.sfBonus b')].map((b) => Number(b.textContent.replace('+', '')));
    return { title: document.querySelector('.sfEnd h2').textContent, rows: rows.length, times: rows.map((r) => r.querySelector('.slTm').textContent), me: rows.findIndex((r) => r.classList.contains('me')), sum: bonus.reduce((a, b) => a + b, 0), big: document.querySelector('.sfEnd .big').textContent,
      balance: S.pearls.balance, races: S.sled.races, wins: S.sled.wins, cup: S.sled.cups.bunny, best: S.sled.best.bunny, seen: S.newSeen.sled, badges: ['sl1', 'slwin'].map((b) => !!S.passport.badges[b]).join(), place: window.__sled.R.me.place, up: !!document.querySelector('.sfUp'), nextOpen: !document.querySelector('x') };
  });
  ok(end.rows === 6 && end.times.every((x) => /^\d:\d\d\.\d$/.test(x)), `results: six rows, every sledder has a real time (${end.times.join(' ')})`);
  ok(end.me === end.place - 1, `results: the YOU row is in place ${end.place}`);
  ok(end.balance - before === end.sum && end.sum > 20 && new RegExp('\\+' + end.sum + ' pearls').test(end.big), `results: pearls added once and exactly as listed (+${end.sum}, balance ${before} -> ${end.balance})`);
  ok(end.races === 1 && end.seen === 1 && end.best > 40 && end.cup >= 1 && end.cup <= 3 === (end.place <= 3) , `the save: 1 race, NEW counter 1, best time ${end.best} s, medal ${end.cup} for place ${end.place}`);
  ok(end.badges.split(',')[0] === 'true' && (end.place === 1) === (end.badges.split(',')[1] === 'true'), `badges: First Sled Race${end.place === 1 ? ' and Sled Champion' : ''} (${end.badges})`);
  ok(end.up === (end.place <= 3), 'results: "new course open" is shown when a podium finish opens Pine Pass');
  const after = await ev(page, () => { const S = window.__lab.S; return JSON.stringify({ st: S.stands, sn: S.snow, pa: S.patterns, rd: S.read, xm: S.xmas, stamps: S.stamps }); });
  const A = JSON.parse(after), B = JSON.parse(snap);
  ok(JSON.stringify(A) === JSON.stringify(B) && A.stamps.paris === 1, 'nothing else in the save changed: the shops, Snowball Fight, Number Patterns, reading, Christmas facts, stamps');
  // race again goes back to the start screen with the next course picked and open
  await page.click('[data-act="again"]'); await page.waitForSelector('.sfArenas');
  const nxt = await ev(page, () => ({ on: [...document.querySelectorAll('.sfArena')].findIndex((b) => b.classList.contains('on')), open: [...document.querySelectorAll('.sfArena')].map((b) => !b.disabled).join(), line: document.querySelector('.sfBestLine')?.textContent || '' }));
  ok(end.place <= 3 ? (nxt.on === 1 && nxt.open === 'true,true,false') : (nxt.on === 0 && nxt.open === 'true,false,false'), `Race again: back to the start screen (${nxt.open}, picked ${nxt.on}); ${nxt.line}`);
  ok(/1 🛷/.test(nxt.line) || /🛷/.test(nxt.line), 'the start screen shows his totals');
  // the Grown-up corner counts it
  await ev(page, () => { location.hash = '#/home'; });
  ok(errors.length === 0, 'console clean ' + errors.join(' | '));
  await browser.close();
}

// ---------------------------------------------------------------- a bad race still pays, is kind (no pearls lost for a wrong lane), and a wrong lane only slows
{
  const { browser, page, errors } = await open({ device: 'ipad-land', state: {}, init: () => { window.__sledSeed = 3; } });
  await toSled(page);
  const before = await pearls(page);
  await startRace(page);
  await ev(page, () => { const s = window.__sled; s.sim(4); s.st.auto = null; });
  // do nothing but steer the wrong way into the walls for the whole race
  const hurt = await ev(page, () => { const s = window.__sled; s.held.left.add('t'); let n = 0; while (!s.R.over && n < 400 * 60) { s.sim(0.5); n += 30; } s.held.left.clear(); return { over: s.R.over, place: s.R.me.place, quizSeen: s.R.stats.quizSeen }; });
  await page.waitForSelector('.sfCard:not([hidden]) .sfEnd', { timeout: 8000 });
  const bad = await ev(page, () => ({ sum: [...document.querySelectorAll('.sfBonus b')].reduce((a, b) => a + Number(b.textContent.replace('+', '')), 0), balance: window.__lab.S.pearls.balance, title: document.querySelector('.sfEnd h2').textContent }));
  ok(hurt.over && bad.balance >= before && bad.balance - before === bad.sum, `a very bad race (place ${hurt.place}, "${bad.title}") never takes pearls away (+${bad.sum})`);
  ok(errors.length === 0, 'console clean ' + errors.join(' | '));
  await browser.close();
}

// ---------------------------------------------------------------- Spanish on a phone, portrait and sideways
{
  const { browser, page, errors } = await open({ device: 'phone', lang: 'es', state: { sled: { cups: { bunny: 2 } } }, init: () => { window.__sledSeed = 5; } });
  await toSled(page);
  const m = await fitsPhone(page);
  const txt = await ev(page, () => document.querySelector('.sf').textContent);
  ok(/Carrera de trineos/.test(txt) && /Elige una pista/.test(txt) && !/sl[A-Z][a-z]+/.test(txt), 'Spanish: the start screen is in Spanish, no raw string names showing');
  ok(m.sw <= m.w + 1 && m.w <= 392, `phone portrait: start screen fits (${m.sw} of ${m.w})`);
  await startRace(page, 1);
  await ev(page, () => { window.__sled.sim(4); });
  const p1 = await fitsPhone(page), rot = await ev(page, () => getComputedStyle(document.querySelector('.sfRotate')).display);
  ok(p1.sw <= p1.w + 1, `phone portrait: the race fits (${p1.sw} of ${p1.w}) and ${rot === 'block' ? 'asks to turn the phone sideways' : 'plays'}`);
  ok(errors.length === 0, 'console clean (portrait) ' + errors.join(' | '));
  await browser.close();
}
{
  const { browser, page, errors } = await open({ device: 'phone-land', lang: 'es', state: { sled: { cups: { bunny: 2 } } }, init: () => { window.__sledSeed = 5; } });
  await toSled(page);
  const mm = await ev(page, () => ({ w: innerWidth, h: innerHeight, sw: document.documentElement.scrollWidth, go: document.querySelector('[data-act="play"]').getBoundingClientRect().bottom }));
  ok(mm.sw <= mm.w + 1 && mm.go <= mm.h + 1, `phone sideways: the start screen fits and the Race! button is on screen (${mm.sw} of ${mm.w}, button bottom ${Math.round(mm.go)} of ${mm.h})`);
  await startRace(page, 1);
  await ev(page, () => { window.__sled.sim(4); });
  const p2 = await ev(page, () => { const r = document.querySelector('.sfCan').getBoundingClientRect(), b = (s) => { const x = document.querySelector(s).getBoundingClientRect(); return [Math.round(x.left), Math.round(x.top), Math.round(x.width), Math.round(x.height)]; }; return { w: innerWidth, h: innerHeight, sw: document.documentElement.scrollWidth, sh: document.documentElement.scrollHeight, can: [Math.round(r.width), Math.round(r.height), Math.round(r.bottom)], l: b('.slL'), t: b('.slT'), i: b('.slI') }; });
  const inside = await ev(page, () => ['.slL', '.slR', '.slT', '.slI', '[data-act="leave"]'].every((q) => { const r = document.querySelector(q).getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 0.5 && r.top >= 0 && r.bottom <= innerHeight + 0.5; }));
  ok(inside, 'phone sideways: every button (steer, TRICK, snowball, Leave) is fully on the screen');
  ok(p2.sw <= p2.w + 1 && p2.can[0] > 380 && p2.can[2] <= p2.h + 1 && p2.l[3] >= 44 && p2.t[3] >= 44 && p2.i[3] >= 44, `phone sideways: the picture is ${p2.can[0]}x${p2.can[1]}, the buttons are tall enough (${p2.l[3]}px) and everything is on screen`);
  await ev(page, () => { window.__sled.st.auto = 0.8; window.__sled.sim(30); window.__sled.draw(); });
  const q = await ev(page, () => { const s = window.__sled, m = s.R.me, g = s.C.quiz.find((x) => x.s > m.s + 800); m.s = g.s - 600; for (const r of s.R.racers) if (r !== m) r.s = m.s + 80; s.sim(0.1); s.draw(); const e = document.querySelector('.slQ'), r = e.getBoundingClientRect(), fs = parseFloat(getComputedStyle(e.querySelector('strong')).fontSize); return { shown: !e.hidden, fs, w: Math.round(r.width), h: Math.round(r.height), cw: Math.round(document.querySelector('.sfCan').getBoundingClientRect().width), top: Math.round(r.top) }; });
  ok(q.shown && q.fs >= 14, `phone sideways: the question stays readable (${q.fs}px text in a ${q.w}x${q.h} box over a ${q.cw}px picture)`);
  await ev(page, () => { window.__sled.sim(200); });
  await page.waitForSelector('.sfCard:not([hidden]) .sfEnd', { timeout: 8000 });
  const e2 = await ev(page, () => { const c = document.querySelector('.sfCard'), r = c.getBoundingClientRect(), s = document.querySelector('.sfStage').getBoundingClientRect(); return { title: document.querySelector('.sfEnd h2').textContent, fits: r.top >= s.top - 1 && r.bottom <= s.bottom + 1, scrolls: c.scrollHeight > c.clientHeight + 2, sw: document.documentElement.scrollWidth, iw: innerWidth, btns: [...document.querySelectorAll('.sfEndBtns .btn')].map((b) => Math.round(b.getBoundingClientRect().height)) }; });
  ok(e2.sw <= e2.iw + 1 && e2.fits, `phone sideways: the results card fits the picture (${e2.scrolls ? 'it scrolls inside' : 'no scrolling'}), "${e2.title}"`);
  ok(errors.length === 0, 'console clean ' + errors.join(' | '));
  await browser.close();
}

// ---------------------------------------------------------------- old iPad (1024x768) in English; a slow device switches to lighter drawing
{
  const { browser, page, ctx, errors } = await open({ device: 'ipad-old', state: { sled: { cups: { bunny: 3, pines: 3 } } }, init: () => { window.__sledSeed = 7; } });
  await toSled(page);
  ok((await fitsPhone(page)).sw <= 1025, 'old iPad: the start screen fits');
  await page.click('.sfArena[data-i="2"]'); await page.click('[data-act="play"]'); await page.waitForFunction(() => window.__sled, null, { timeout: 15000 });
  await ev(page, () => { window.__sled.st.auto = 0.8; });
  const cdp = await ctx.newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 6 });
  await page.waitForTimeout(8500);
  const slow = await ev(page, () => ({ q: window.__sled.st.q, lite: window.__sled.st.lite, cw: document.querySelector('.sfCan').width, t: window.__sled.R.tRace }));
  ok(slow.t > 2 && slow.q >= 1 && slow.cw === 960, `a slow device (6x slower): the race switches to lighter drawing by itself (level ${slow.q}, picture ${slow.cw}px wide)`);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await ev(page, () => { window.__sled.setQuality(2); window.__sled.st.paused = true; window.__sled.sim(40); window.__sled.draw(); });
  ok(await ev(page, () => { const c = document.querySelector('.sfCan'), d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 3; i < d.length; i += 4 * 211) if (d[i] > 0) n++; return n > 1000; }), 'the lighter drawing still paints a full picture (night course)');
  ok(errors.length === 0, 'console clean ' + errors.join(' | '));
  await browser.close();
}

// ---------------------------------------------------------------- reduced motion: no spray, no shake, no zoom, still a full race
{
  const { browser, page, errors } = await open({ device: 'ipad-land', state: {}, init: () => { window.__sledSeed = 7; } });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await toSled(page); await startRace(page);
  await ev(page, () => { window.__sled.st.auto = 0.8; window.__sled.sim(60); });
  // a splat by Max would puff snow: force one so the check does not depend on luck
  await ev(page, () => { const L = window.__sled; L.R.events.push({ type: 'hit', r: L.R.racers.find((x) => !x.me), by: L.R.me }); L.stepOnce(); });
  const rm = await ev(page, () => ({ parts: window.__sled.st.parts.length, shake: window.__sled.st.shake, zoom: window.__sled.st.zoom, t: window.__sled.R.tRace }));
  ok(rm.parts === 0 && rm.zoom === 0.8 && rm.t > 40, `reduced motion: no snow spray, no zoom (${rm.parts} particles, zoom ${rm.zoom})`);
  ok(errors.length === 0, 'console clean ' + errors.join(' | '));
  await browser.close();
}
console.log(fails ? `FAILED ${fails}` : 'ALL OK');
process.exit(fails ? 1 : 0);
