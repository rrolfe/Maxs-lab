// Christmas look and countdown (Nov 30 2026): the dates, the live ticking, the Grown-up switch, the top bar on every screen size, and Max's saved progress.
// Usage: node tools/tests/xmas-ui.mjs
import { open, BASE } from './lib.mjs';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };

// ---------------------------------------------------------------- the dates (pure functions, any time zone)
const { xmasOn, until, stamp } = await import(new URL('../../js/xmas/time.js', import.meta.url));
ok(!xmasOn('auto', new Date(2026, 10, 26, 12)) && xmasOn('auto', new Date(2026, 10, 27, 0, 0)), 'the look starts on Nov 27 (the day after Thanksgiving)');
ok(xmasOn('auto', new Date(2026, 11, 25)) && xmasOn('auto', new Date(2027, 0, 5, 23, 59)) && !xmasOn('auto', new Date(2027, 0, 6, 0, 0)), 'the look lasts through Jan 5 and stops on Jan 6');
ok(xmasOn('on', new Date(2026, 6, 4)) && !xmasOn('off', new Date(2026, 11, 20)), 'a grown-up can force it On in July or Off in December');
const u1 = until(new Date(2026, 10, 30, 19, 2, 0));
ok(u1.phase === 'before' && u1.days === 24 && u1.hours === 4 && u1.mins === 58, `Nov 30 7:02 pm is 24 days 4 hours 58 minutes (got ${u1.days}d ${u1.hours}h ${u1.mins}m)`);
const u2 = until(new Date(2026, 11, 24, 23, 59, 30));
ok(u2.days === 0 && u2.hours === 0 && u2.mins === 0 && u2.secs === 30, 'Dec 24 at 11:59:30 pm is 30 seconds');
ok(until(new Date(2026, 11, 25, 0, 0, 0)).phase === 'day' && until(new Date(2026, 11, 25, 23, 59, 59)).phase === 'day', 'all of Dec 25 is Christmas Day');
ok(until(new Date(2026, 11, 26, 8)).n === 2 && until(new Date(2027, 0, 1, 8)).n === 8 && until(new Date(2027, 0, 5, 23, 59, 59)).n === 12, 'Dec 26 is day 2, Jan 1 is day 8, Jan 5 is day 12');
ok(stamp(until(new Date(2026, 10, 30, 19, 2, 0))) !== stamp(until(new Date(2026, 10, 30, 19, 3, 0))), 'the stamp changes every minute (that is what makes the display redraw)');
ok(stamp(until(new Date(2026, 10, 30, 19, 2, 10))) === stamp(until(new Date(2026, 10, 30, 19, 2, 40))), '...and not every second until the last day (no needless redraws)');

// ---------------------------------------------------------------- the screen, with a pretend clock
const txt = (page) => page.evaluate(() => { const c = document.querySelector('.xcount'); return { shown: !!c && !c.hidden && getComputedStyle(c).display !== 'none', label: c?.querySelector('.xcl')?.textContent, num: c?.querySelector('.xcn')?.textContent, aria: c?.getAttribute('aria-label'), xmas: document.documentElement.dataset.xmas }; });
async function at(page, d) { await page.clock.install({ time: d }); await page.reload(); await page.waitForSelector('.hud'); await page.waitForTimeout(150); }

{
  const { browser, page, errors } = await open({ device: 'ipad-old', state: {} });
  await at(page, new Date(2026, 10, 30, 19, 2, 30));      // 4 h 57 m 30 s before Christmas (the pretend clock keeps running a little while the page loads)
  let r = await txt(page);
  ok(r.shown && r.xmas === '1' && r.label === 'Christmas in' && r.num === '24d 4h 57m', `Nov 30 7:02 pm shows "${r.label} ${r.num}"`);
  ok(/24 days, 4 hours and 57 minutes until Christmas/.test(r.aria), 'a screen reader hears the whole sentence: ' + r.aria);
  await page.clock.runFor(60 * 1000); r = await txt(page);
  ok(r.num === '24d 4h 56m', `one minute later it says ${r.num}`);
  await page.clock.runFor(60 * 60 * 1000 * 6); r = await txt(page);
  ok(r.num === '23d 22h 56m', `six hours later it says ${r.num}`);
  await at(page, new Date(2026, 11, 24, 23, 59, 40));      // 20 seconds to go
  r = await txt(page); const sec0 = +(/(\d+)s$/.exec(r.num) || [])[1];
  ok(/^0h 0m \d+s$/.test(r.num) && sec0 >= 15 && sec0 <= 20, `on Dec 24 it counts the seconds: ${r.num}`);
  await page.clock.runFor(6000); r = await txt(page); const sec1 = +(/(\d+)s$/.exec(r.num) || [])[1];
  ok(sec0 - sec1 === 6, `...and ticks down every second: ${sec0}s then ${sec1}s`);
  await page.clock.runFor(25000); r = await txt(page);
  ok(r.label === 'Today is' && r.num === 'Merry Christmas!', `at midnight it flips to "${r.label} ${r.num}" without a reload`);
  await at(page, new Date(2026, 11, 26, 9, 0, 0)); r = await txt(page); ok(r.num === 'Day 2 of 12' && r.label === '12 Days of Christmas', `Dec 26: ${r.label} / ${r.num}`);
  await at(page, new Date(2027, 0, 5, 23, 59, 58)); r = await txt(page); ok(r.num === 'Day 12 of 12', 'Jan 5: Day 12 of 12');
  await page.clock.runFor(4000); r = await txt(page); ok(!r.shown && r.xmas === '0', 'at midnight on Jan 6 the lights, snow and countdown switch themselves off');
  await at(page, new Date(2026, 10, 26, 23, 59, 58)); r = await txt(page); ok(!r.shown && r.xmas === '0', 'Nov 26 before midnight: normal lab');
  await page.clock.runFor(4000); r = await txt(page); ok(r.shown && r.xmas === '1', 'at midnight on Nov 27 it switches itself on');
  ok(errors.length === 0, 'console clean ' + errors.join('|'));
  await browser.close();
}

// ---------------------------------------------------------------- Grown-up switch, and saved progress stays put
{
  const old = { pearls: { balance: 777, earned: 1500, spent: 723 }, stands: { pizza: { bank: 412, days: 9, best: 55, bestRound: 31, total: 1200, level: 3, up: { a: 1 } } }, boise: { done: { 'b1': { t: 1700000000000, w: 0 } }, cats: { a: true } }, passport: { badges: { bz1: 1700000000000 }, people: {}, places: {} }, settings: {} };
  const { browser, page, errors } = await open({ device: 'ipad-old', state: old });
  await page.clock.install({ time: new Date(2026, 11, 10, 10, 0, 0) }); await page.reload(); await page.waitForSelector('.hud');
  const snap = () => page.evaluate(() => { const S = window.__lab.S; return { p: S.pearls.balance, e: S.pearls.earned, pz: JSON.stringify(S.stands.pizza), bz: JSON.stringify(S.boise), badge: S.passport.badges.bz1, x: S.settings.xmas }; });
  const s0 = await snap();    // (the lab's own one-time 500-pearl gift for old saves has been added on top of the 777 by now)
  ok(s0.p >= 777 && s0.e >= 1500 && JSON.parse(s0.pz).bank === 412 && JSON.parse(s0.pz).days === 9 && JSON.parse(s0.pz).level === 3 && s0.x === 'auto', `an old save keeps its pearls (${s0.p}), pizza days and money, and gets the Christmas setting on Auto`);
  ok(JSON.parse(s0.bz).done.b1 && s0.badge === 1700000000000, 'the old Boise answers and the Boise badge are still in the save');
  await page.goto(BASE + '#/passport'); await page.waitForTimeout(600);
  await page.getByRole('tab', { name: /badges/i }).first().click().catch(() => {});
  await page.waitForTimeout(300);
  const shelf = await page.evaluate(() => document.body.innerText);
  ok(/Boise Visitor/.test(shelf) && !/Boise Explorer/.test(shelf), 'the earned Boise badge stays on the shelf and the unearned ones are gone');
  await page.goto(BASE + '#/home'); await page.waitForTimeout(300);
  ok((await page.locator('.tile:not(.wide)').count()) === 12 && (await page.locator('.tile.wide').count()) === 1 && (await page.locator('.newshelf .newcard').count()) === 3 && (await page.locator('[data-k="boise"]').count()) === 0, 'Home has 12 tiles (Sled Race and Snowball Fight joined), the wide Christmas Fact Calendar card and 3 NEW cards, no Boise card');
  ok(!/Boise/.test(await page.evaluate(() => document.body.innerText)), 'the word Boise is gone from Home');
  // the Grown-up switch
  await page.goto(BASE + '#/grownup'); await page.waitForTimeout(600);
  await page.locator('summary', { hasText: 'Time and comfort' }).click();
  const seg = page.locator('.seg2', { has: page.locator('button', { hasText: /^Auto$/ }) });
  await seg.locator('button', { hasText: /^Off$/ }).click(); await page.waitForTimeout(200);
  let r = await txt(page); ok(!r.shown && r.xmas === '0', 'Off: the look is gone and the normal lab is back');
  const bg = await page.evaluate(() => getComputedStyle(document.querySelector('header.hud')).backgroundColor);
  ok(bg === 'rgb(16, 48, 59)', 'Off: the top bar is the normal deep blue (' + bg + ')');
  await seg.locator('button', { hasText: /^On$/ }).click(); await page.waitForTimeout(200);
  r = await txt(page); ok(r.shown && r.xmas === '1', 'On: the look is back');
  await page.goto(BASE + '#/home'); await page.reload(); await page.waitForSelector('.hud');
  ok((await snap()).x === 'on', 'the choice is remembered after a reload');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const still = await page.evaluate(() => ({ snow: getComputedStyle(document.querySelector('.xsnow')).display, anim: getComputedStyle(document.querySelector('.xl .a')).animationName }));
  ok(still.snow === 'none' && still.anim === 'none', 'reduced motion: no snow and the lights hold still');
  const after = await snap(); ok(after.p === s0.p && after.e === s0.e && after.pz === s0.pz, 'pearls and pizza money untouched by all of that');
  ok(errors.length === 0, 'console clean ' + errors.join('|'));
  await browser.close();
}

// ---------------------------------------------------------------- the top bar fits every screen, both languages, day and night
for (const device of ['ipad-old', 'ipad-land', 'ipad-port', 'phone']) {
  for (const [theme, lang] of [['day', 'en'], ['night', 'es']]) {
    const { browser, page, errors } = await open({ device, theme, lang, state: {} });
    await at(page, new Date(2026, 11, 3, 15, 30, 0));
    const r = await page.evaluate(() => {
      const vw = innerWidth, hud = document.querySelector('header.hud'), vis = (e) => e && getComputedStyle(e).display !== 'none' && !e.hidden && e.getBoundingClientRect().width > 0;
      const kids = [...hud.children].filter(vis).map((e) => ({ k: e.className.split(' ')[0], l: e.getBoundingClientRect().left, r: e.getBoundingClientRect().right, t: e.getBoundingClientRect().top, b: e.getBoundingClientRect().bottom }));
      const seg = hud.querySelector('.seg').getBoundingClientRect(), pill = hud.querySelector('.pill').getBoundingClientRect(), c = document.querySelector('.xcount').getBoundingClientRect();
      const cantBeSeen = kids.filter((k) => k.k !== 'xlights' && (k.r > vw + 0.5 || k.l < -0.5));
      const overlap = (a, b) => !(a.right <= b.left + 0.5 || b.right <= a.left + 0.5 || a.bottom <= b.top + 0.5 || b.bottom <= a.top + 0.5);
      return { vw, doc: document.documentElement.scrollWidth, segW: Math.round(seg.width), cantBeSeen: cantBeSeen.map((k) => k.k), hitsPill: overlap(c, pill), hitsSeg: overlap(c, seg), countW: Math.round(c.width), hudH: Math.round(hud.getBoundingClientRect().height), tall: innerHeight, num: document.querySelector('.xcn').textContent };
    });
    const tag = `${device} ${theme}/${lang}`;
    ok(r.doc <= r.vw, `${tag}: the page is not wider than the screen (${r.doc} <= ${r.vw})`);
    ok(r.segW >= (r.vw < 560 ? 80 : 110) && r.cantBeSeen.length === 0, `${tag}: every button is on screen and the EN/ES switch keeps its size (${r.segW}px)`);
    ok(!r.hitsPill && !r.hitsSeg, `${tag}: the countdown does not sit on top of the pearls or the language switch (${r.countW}px wide, "${r.num}")`);
    if (device === 'phone') ok(r.vw <= 392 && r.doc <= 392, `phone: ${r.vw}px wide, page ${r.doc}px`);
    ok(r.hudH <= (r.vw < 900 ? 160 : 100), `${tag}: the top bar is ${r.hudH}px tall`);
    ok(errors.length === 0, `${tag}: console clean ` + errors.join('|'));
    await browser.close();
  }
}
console.log(fails ? `${fails} problem(s)` : 'ALL OK');
process.exit(fails ? 1 : 0);
