// Santa's Workshop on the World Map (Nov 30 2026): the button and pin, the sheet, the present once a day, Spanish, phone fit, and nothing changes for the 116 places.
// Usage: node tools/tests/xmas-pole.mjs
import { open, BASE, pearls } from './lib.mjs';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const N = await import(new URL('../../js/xmas/northpole.js', import.meta.url).href).catch(() => null);
// (the module imports browser-only files, so the pure rule is checked in the page below; here only the data in the file)
const src = await (await import('node:fs/promises')).readFile(new URL('../../js/xmas/northpole.js', import.meta.url), 'utf8');
ok(/\[6, 8, 10, 12, 14\]/.test(src) && /return 30/.test(src) && /return 20/.test(src), 'the present rule is in the file (6 to 14; 20 on Dec 24; 30 on Dec 25)');
void N;

const at = async (page, d) => { await page.clock.install({ time: d }); await page.reload(); await page.waitForSelector('.hud'); await page.waitForTimeout(200); };
const gotoWorld = async (page) => { await page.goto(BASE + '#/world'); await page.waitForSelector('.tm-m', { state: 'attached' }); await page.waitForTimeout(500); };

{
  const { browser, page, errors } = await open({ device: 'ipad-land', state: {} });
  await at(page, new Date(2026, 10, 30, 19, 30, 0));
  await gotoWorld(page);
  ok((await page.locator('.xnp-chip').count()) === 1 && /North Pole/.test(await page.locator('.xnp-chip').textContent()), 'World Map: a "North Pole" button sits at the top of the map');
  ok((await page.locator('.tm-m.k-xmas').count()) === 1, 'World Map: Santa\'s pin is on the map');
  ok(/0 of 116 stamps/.test(await page.locator('.wh .chip').first().textContent()), 'the stamp count is still out of 116 places');
  // the pure rule, in the page
  const rule = await page.evaluate(async () => { const m = await import('/js/xmas/northpole.js'); const f = (y, mo, d) => m.presentFor(new Date(y, mo, d)); return { nov30: f(2026, 10, 30), dec1: f(2026, 11, 1), dec24: f(2026, 11, 24), dec25: f(2026, 11, 25), all: Array.from({ length: 40 }, (_, i) => f(2026, 10, 27 + i)) }; });
  ok(rule.dec24 === 20 && rule.dec25 === 30 && rule.nov30 === 10 && rule.dec1 === 14, `Nov 30 = 10, Dec 1 = 14, Dec 24 = 20, Dec 25 = 30 (got ${rule.nov30}, ${rule.dec1}, ${rule.dec24}, ${rule.dec25})`);
  ok(rule.all.every((n, i) => (i + 27 - 27 === 0 || true) && n >= 6 && n <= 30), 'every day of the season is between 6 and 30 pearls');
  await page.click('.xnp-chip'); await page.waitForSelector('.psheet.xnp'); await page.waitForTimeout(900);
  const s = await page.evaluate(() => ({ h2: document.querySelector('.xnp h2')?.textContent, facts: [...document.querySelectorAll('.xnp .facts2 li')].map((l) => l.textContent), art: !!document.querySelector('.xnp .xnp-art svg'), pin: getComputedStyle(document.querySelector('.tm-m.k-xmas')).display, lab: document.querySelector('.tm-m.k-xmas b')?.textContent, gift: document.querySelector('.xnp-gift')?.disabled }));
  ok(/Santa’s Workshop/.test(s.h2) && s.facts.length === 4 && s.art, 'the sheet: title, four facts and the picture');
  ok(s.facts[0].startsWith('Every direction from the North Pole is south!'), 'fact one: every direction is south');
  ok(s.pin === 'block' && s.lab === 'Santa’s Workshop', 'the map flew up and Santa\'s pin is on screen with its name');
  ok(s.gift === false, 'today\'s present can be opened');
  const p0 = await pearls(page);
  await page.click('.xnp-gift'); await page.waitForTimeout(400);
  const p1 = await pearls(page);
  const st = await page.evaluate(() => ({ g: window.__lab.S.xmas.gifts, msg: document.querySelector('.xnp .qmsg')?.textContent, dis: document.querySelector('.xnp-gift').disabled }));
  ok(p1 - p0 === 10 && st.g['2026-11-30'] === 10 && /\+10 pearls/.test(st.msg) && st.dis, `the present paid 10 and is saved (+${p1 - p0}): ${st.msg}`);
  await page.evaluate(() => document.querySelector('.xnp-gift').removeAttribute('disabled')); await page.click('.xnp-gift').catch(() => {}); await page.waitForTimeout(200);
  ok((await pearls(page)) === p1, 'tapping again the same day pays nothing');
  ok((await page.evaluate(() => Object.keys(window.__lab.S.passport.stamps).length)) === 0, 'no passport stamp was added');
  // close, tap the pin itself
  await page.click('.psheet .pclose'); await page.waitForTimeout(300);
  ok((await page.locator('.psheet').count()) === 0, 'the close button closes the sheet');
  const pin = await page.locator('.tm-m.k-xmas i').boundingBox(); await page.mouse.click(pin.x + pin.width / 2, pin.y + pin.height / 2); await page.waitForTimeout(600);
  ok((await page.locator('.psheet.xnp').count()) === 1, 'tapping the pin opens the sheet too');
  ok(/Come back tomorrow/.test(await page.locator('.xnp .qmsg').textContent()) && (await page.locator('.xnp-gift').isDisabled()), 'reopened the same day: the present is already opened and it says to come back tomorrow');
  // the next day
  await at(page, new Date(2026, 11, 1, 8, 0, 0)); await gotoWorld(page); await page.click('.xnp-chip'); await page.waitForSelector('.psheet.xnp');
  ok(!(await page.locator('.xnp-gift').isDisabled()), 'on Dec 1 there is a new present');
  const q0 = await pearls(page); await page.click('.xnp-gift'); await page.waitForTimeout(300);
  ok((await pearls(page)) - q0 === 14, 'Dec 1 pays 14');
  await at(page, new Date(2026, 11, 24, 9, 0, 0)); await gotoWorld(page); await page.click('.xnp-chip'); await page.waitForSelector('.psheet.xnp');
  const r0 = await pearls(page); await page.click('.xnp-gift'); await page.waitForTimeout(300);
  ok((await pearls(page)) - r0 === 20 && /big Christmas present/.test(await page.locator('.xnp .qmsg').textContent()), 'Christmas Eve pays 20 with a "big Christmas present" message');
  await at(page, new Date(2026, 11, 25, 9, 0, 0)); await gotoWorld(page); await page.click('.xnp-chip'); await page.waitForSelector('.psheet.xnp');
  const u0 = await pearls(page); await page.click('.xnp-gift'); await page.waitForTimeout(300);
  ok((await pearls(page)) - u0 === 30, 'Christmas Day pays 30');
  const keep = await page.evaluate(() => Object.keys(window.__lab.S.xmas.gifts).sort().join());
  ok(keep === '2026-11-30,2026-12-01,2026-12-24,2026-12-25', 'the save keeps each day\'s present: ' + keep);

  // list view and Find it!
  await page.goto(BASE + '#/home'); await page.waitForTimeout(300); await gotoWorld(page);
  if (await page.locator('.psheet').count()) { await page.click('.psheet .pclose'); await page.waitForTimeout(300); }
  await page.click('.seg2 button:has-text("List")'); await page.waitForTimeout(300);
  ok((await page.locator('.pcard.xnp-card').count()) === 1 && (await page.locator('.pcard').first().getAttribute('data-id')) === 'northpole', 'List view: Santa\'s Workshop is the first card');
  await page.click('.pcard.xnp-card'); await page.waitForSelector('.psheet.xnp'); await page.click('.psheet .pclose');
  await page.click('.seg2 button:has-text("Map")'); await page.waitForTimeout(300);
  await page.click('.wh .btn.gold'); await page.waitForSelector('.findbar'); await page.waitForTimeout(300);
  ok((await page.locator('.tm-m.k-xmas').evaluate((e) => getComputedStyle(e).display)) === 'none', 'Find it!: the pin is hidden during the game');
  await page.click('.findbar .btn.ghost'); await page.waitForTimeout(300);
  ok(errors.length === 0, 'no console errors on iPad' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close();
}

// ---------------------------------------------------------------- from the Fact Calendar, and when the Christmas look is off
{
  const { browser, page } = await open({ device: 'ipad-land', state: {} });
  await at(page, new Date(2026, 11, 3, 10, 0, 0));
  await page.goto(BASE + '#/xmas'); await page.waitForSelector('.xf-grid'); await page.click('.xf-card[data-id="northpole"]'); await page.waitForSelector('.xfD');
  ok((await page.locator('.xfD [data-act="fly"]').count()) === 1, 'the "Why does Santa live at the North Pole?" door has a button to the map');
  await page.click('.xfD [data-act="fly"]'); await page.waitForSelector('.psheet.xnp', { timeout: 8000 });
  ok((await page.evaluate(() => location.hash)) === '#/world/northpole', 'it opens the World Map with Santa\'s Workshop already open');
  await page.evaluate(() => { window.__lab.S.settings.xmas = 'off'; window.__lab.S.settings.__x = 1; });
  await page.goto(BASE + '#/home'); await page.goto(BASE + '#/world'); await page.waitForSelector('.tm-m', { state: 'attached' }); await page.waitForTimeout(400);
  ok((await page.locator('.xnp-chip').count()) === 0 && (await page.locator('.tm-m.k-xmas').count()) === 0, 'with the Christmas look turned Off there is no button and no pin');
  await page.goto(BASE + '#/xmas'); await page.waitForSelector('.xf-grid'); await page.click('.xf-card[data-id="northpole"]'); await page.waitForSelector('.xfD');
  ok((await page.locator('.xfD [data-act="fly"]').count()) === 0, '...and no button in the Fact Calendar door either');
  await browser.close();
}

// ---------------------------------------------------------------- Spanish and the small screens
for (const [device, lang] of [['phone', 'es'], ['ipad-port', 'en'], ['ipad-old', 'es']]) {
  const { browser, page, errors } = await open({ device, lang, state: {} });
  await at(page, new Date(2026, 11, 5, 10, 0, 0)); await gotoWorld(page);
  const chip = await page.evaluate(() => { const c = document.querySelector('.xnp-chip').getBoundingClientRect(); const m = document.querySelector('.mapbox').getBoundingClientRect(); return { l: c.left, r: c.right, t: c.top, mt: m.top, mw: m.width, iw: innerWidth, label: document.querySelector('.xnp-chip').textContent }; });
  ok(chip.l >= 0 && chip.r <= chip.iw && chip.t >= chip.mt, `${device}/${lang}: the button fits on the map ("${chip.label}")`);
  await page.click('.xnp-chip'); await page.waitForSelector('.psheet.xnp'); await page.waitForTimeout(700);
  const sh = await page.evaluate(() => { const s = document.querySelector('.psheet'); const r = s.getBoundingClientRect(); return { l: r.left, r: r.right, b: r.bottom, ih: innerHeight, iw: innerWidth, sw: document.documentElement.scrollWidth, ssw: s.scrollWidth, scw: s.clientWidth, h2: s.querySelector('h2').textContent }; });
  ok(sh.l >= -1 && sh.r <= sh.iw + 1 && sh.b <= sh.ih + 1 && sh.sw <= sh.iw + 1 && sh.ssw <= sh.scw + 1, `${device}/${lang}: the sheet fits the screen (${Math.round(sh.l)}-${Math.round(sh.r)} of ${sh.iw}): ${sh.h2}`);
  if (lang === 'es') ok(/taller de Santa/.test(sh.h2), `${device}: Spanish title`);
  await page.evaluate(() => { const s = document.querySelector('.psheet'); s.scrollTop = s.scrollHeight; }); await page.waitForTimeout(150);
  const g = await page.evaluate(() => { const b = document.querySelector('.xnp-gift').getBoundingClientRect(); return { l: b.left, r: b.right, iw: innerWidth }; });
  ok(g.l >= 0 && g.r <= g.iw, `${device}/${lang}: the present button fits`);
  ok(errors.length === 0, `${device}/${lang}: no console errors` + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close();
}

console.log(fails ? `\n${fails} FAILED` : '\nALL OK');
process.exit(fails ? 1 : 0);
