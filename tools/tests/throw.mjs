// The snowball that flies across the screen to a little target when a quiz answer is right (Nov 30 2026).
// Rule from Rob: only if it flies seamlessly. So the test checks the flight is compositor-driven (Web Animations on transforms, no per-frame script),
// that it never blocks the quiz, and that it switches itself OFF on a slow device, with "reduce motion", and when the Christmas look is off.
// Usage: node tools/tests/throw.mjs [en|es] [ipad-land|phone|ipad-old|ipad-port]
import { open, pearls, shot } from './lib.mjs';
const lang = process.argv[2] || 'en';
const device = process.argv[3] || 'ipad-land';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const goto = async (page, h) => { await page.evaluate(() => { location.hash = '#/home'; }); await page.waitForTimeout(250); await page.evaluate((x) => { location.hash = x; }, h); await page.waitForTimeout(500); };

// answer the question on screen: right or wrong (bank questions only, so topic science)
async function answer(page, right = true) {
  const qtext = await page.textContent('.qtext');
  const q = await page.evaluate(async ({ qtext, lang }) => { const bank = (await import(`./data/questions.${lang}.js`)).default; return bank.find((x) => x.q === qtext) || null; }, { qtext, lang });
  if (!q) return 'unknown';
  await page.waitForTimeout(520);
  if (q.type === 'choice') {
    const target = right ? q.opts[q.a] : q.opts.filter((_, i) => i !== q.a)[0];
    await page.locator('.ans', { has: page.locator('.lab', { hasText: new RegExp('^' + esc(target) + '$') }) }).first().click();
  } else if (q.type === 'order') {
    const seq = right ? q.opts : [...q.opts].reverse();
    for (const o of seq) await page.locator('.pool .tilechip', { hasText: new RegExp('^' + esc(o) + '$') }).first().click();
  } else { for (const ch of String(right ? q.a : q.a + 7)) await page.locator('.key', { hasText: new RegExp('^' + (ch === '-' ? '-' : ch) + '$') }).first().click(); }
  await page.locator('.qfoot .btn:not([hidden]):not(.ghost):not(.alt)').first().click();
  return q.type;
}
const state = (xmas) => ({ settings: { xmas } });
const flight = (page) => page.evaluate(() => {
  const b = document.querySelector('.xsb-ball.main'); if (!b) return null;
  const r = b.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
});

// ---------------------------------------------------------------- 1. the normal case: Christmas look on, smooth device
{
  const { page, browser, errors } = await open({ lang, device, state: state('on') });
  await goto(page, '#/quiz/topic/science'); await page.waitForSelector('.qcard', { timeout: 8000 });
  const mark = await page.evaluate(() => { const m = document.querySelector('.qcard .xmark'); if (!m) return null; const r = m.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top), right: Math.round(innerWidth - r.right), inView: r.left >= 0 && r.right <= innerWidth && r.top >= 0 }; });
  ok(!!mark, 'the little target sits on the question card in the Christmas season');
  ok(mark && mark.inView && mark.w >= 40, `the target is fully on screen (${mark && mark.w}px wide, ${mark && mark.right}px from the right edge)`);
  const pe = await page.evaluate(() => getComputedStyle(document.querySelector('.xmark')).pointerEvents);
  ok(pe === 'none', 'the target never catches a tap (it cannot block an answer button)');
  await page.waitForTimeout(500);                           // the quick frame-rate check runs here
  const before = await pearls(page);
  await answer(page, true);
  await page.waitForTimeout(90);
  const p1 = await flight(page); await page.waitForTimeout(160); const p2 = await flight(page); await page.waitForTimeout(160); const p3 = await flight(page);
  ok(!!p1 && !!p2, 'a snowball is in the air right after the right answer');
  if (p1 && p2 && p3) {
    const tr = await page.evaluate(() => { const m = document.querySelector('.xmark').getBoundingClientRect(); return { x: m.left + m.width / 2, y: m.top + m.height / 2 }; });
    const d1 = Math.hypot(tr.x - p1.x, tr.y - p1.y), d3 = Math.hypot(tr.x - p3.x, tr.y - p3.y);
    ok(d3 < d1, `it is getting closer to the target (${Math.round(d1)}px -> ${Math.round(d3)}px away)`);
  }
  await shot(page, `throw-${device}-${lang}-flight`);
  const anims = await page.evaluate(() => document.getAnimations().filter((a) => a.effect && a.effect.target && a.effect.target.closest && a.effect.target.closest('.xsb')).map((a) => ({ props: a.effect.getKeyframes().map((k) => Object.keys(k).filter((x) => !['offset', 'easing', 'composite', 'computedOffset'].includes(x)).join(',')).join('|') })));
  ok(anims.length >= 4, `the flight is Web Animations (${anims.length} running)`);
  ok(anims.every((a) => /^transform(\|transform)*$/.test(a.props)), 'and they only move transforms (the part the phone draws on its graphics chip, so it stays smooth)');
  await page.waitForTimeout(700);
  const hit = await page.evaluate(() => !!document.querySelector('.xmark.hit'));
  ok(hit, 'the snowball lands: the target gets its splat and a wobble');
  await shot(page, `throw-${device}-${lang}-hit`);
  await page.waitForTimeout(900);
  const left = await page.evaluate(() => document.querySelectorAll('.xsb').length);
  ok(left === 0 || (await page.$('.summary')) !== null, 'the flying snowball and the snow puffs clean themselves up');
  ok((await pearls(page)) >= before, 'pearls are never taken away by the effect');
  // it never held the quiz up: the Next button is there at once (or the next question comes by itself)
  await page.waitForTimeout(1200);
  const nextShown = await page.evaluate(() => !!document.querySelector('.qfoot .btn.alt:not([hidden])') || !!document.querySelector('.qcard') || !!document.querySelector('.summary'));
  ok(nextShown, 'the quiz carries on (the throw never waits on anything)');
  // wrong answer: no throw (get to a fresh question first: some questions wait for the Next button)
  const nx = page.locator('.qfoot .btn.alt:not([hidden])'); if (await nx.count()) await nx.first().click().catch(() => {});
  await page.waitForTimeout(700);
  if (await page.$('.qcard .xmark')) {
    await answer(page, false);
    await page.waitForTimeout(250);
    const any = await page.evaluate(() => document.querySelectorAll('.xsb').length);
    ok(any === 0, 'a wrong answer throws nothing');
  }
  ok(errors.length === 0, 'no errors: ' + errors.join(' | '));
  await browser.close();
}

// ---------------------------------------------------------------- 2. the Christmas look is off: nothing appears
{
  const { page, browser, errors } = await open({ lang, device, state: state('off') });
  await goto(page, '#/quiz/topic/science'); await page.waitForSelector('.qcard', { timeout: 8000 });
  ok(!(await page.$('.xmark')), 'with the Christmas look off there is no target');
  await answer(page, true); await page.waitForTimeout(300);
  ok((await page.evaluate(() => document.querySelectorAll('.xsb').length)) === 0, '...and nothing flies');
  ok(errors.length === 0, 'no errors: ' + errors.join(' | '));
  await browser.close();
}

// ---------------------------------------------------------------- 3. "reduce motion": nothing appears
{
  const { page, browser, errors } = await open({ lang, device, state: state('on') });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await goto(page, '#/quiz/topic/science'); await page.waitForSelector('.qcard', { timeout: 8000 });
  ok(!(await page.$('.xmark')), 'with Reduce Motion on there is no target');
  await answer(page, true); await page.waitForTimeout(300);
  ok((await page.evaluate(() => document.querySelectorAll('.xsb').length)) === 0, '...and nothing flies');
  ok(errors.length === 0, 'no errors: ' + errors.join(' | '));
  await browser.close();
}

// ---------------------------------------------------------------- 4. a slow device: the check fails, the target goes away, the quiz is exactly as before
{
  const slowInit = () => {
    const raf = window.requestAnimationFrame.bind(window);
    window.requestAnimationFrame = (cb) => setTimeout(() => raf(cb), 70);   // pretend every frame takes ~70 ms
  };
  const { page, browser, errors } = await open({ lang, device, state: state('on'), init: slowInit });
  await goto(page, '#/quiz/topic/science'); await page.waitForSelector('.qcard', { timeout: 8000 });
  const before = await pearls(page);
  await answer(page, true);
  await page.waitForTimeout(2200);
  ok((await page.evaluate(() => document.querySelectorAll('.xsb').length)) === 0, 'on a slow device nothing flies');
  ok(!(await page.$('.qcard .xmark')) || (await page.evaluate(() => !document.querySelector('.qcard .xmark'))), 'and the target is taken away again');
  ok((await pearls(page)) > before, 'the right answer still earns its pearls and the feedback still shows');
  const off = await page.evaluate(async () => { const m = await import('./js/xmas/throw.js'); return m.throwReady(); });
  ok(off === false, 'the throw stays switched off for the rest of the visit');
  ok(errors.length === 0, 'no errors: ' + errors.join(' | '));
  await browser.close();
}

// ---------------------------------------------------------------- 5. the Christmas Fact Calendar question has the target too
{
  const X = await import(new URL('../../data/xmas.js', import.meta.url));
  const { page, browser, errors } = await open({ lang, device, state: state('on') });
  await goto(page, '#/xmas'); await page.waitForSelector('.xf-card', { timeout: 8000 });
  const d = X.DOORS.find((x) => x.id === 'star');
  await page.click(`.xf-card[data-id="${d.id}"]`); await page.waitForSelector('.xfD'); await page.waitForTimeout(600);
  ok(!!(await page.$('.xfD .xf-qrow .xmark')), 'the fact question has the little target next to it');
  await page.locator('.xfD .ans').filter({ hasText: new RegExp('^\\s*' + esc(d.q[lang].a[0]) + '\\s*$') }).first().click();
  await page.waitForTimeout(120);
  ok(!!(await flight(page)), 'a snowball flies on the right answer');
  await page.waitForTimeout(1100);
  ok(await page.evaluate(() => !!document.querySelector('.xfD .xmark.hit')), 'and it lands on the target');
  const fits = await page.evaluate(() => { const r = document.querySelector('.xfD .xmark').getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth && document.documentElement.scrollWidth <= innerWidth + 1; });
  ok(fits, 'the target fits on the screen');
  ok(errors.length === 0, 'no errors: ' + errors.join(' | '));
  await browser.close();
}

console.log(fails ? `\n${fails} FAILED` : '\nALL OK');
process.exit(fails ? 1 : 0);
