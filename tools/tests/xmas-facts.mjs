// Christmas Fact Calendar (Nov 30 2026): the facts and questions, today's door, the pearls (once per door, bonuses once), English and Spanish, the Home card, phone fit.
// Usage: node tools/tests/xmas-facts.mjs
import { open, BASE, pearls } from './lib.mjs';
let fails = 0; const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fails++; };
const X = await import(new URL('../../data/xmas.js', import.meta.url));
const T = await import(new URL('../../js/xmas/time.js', import.meta.url));
const { DOORS, CATS, SCHEDULE, DOOR_BY_ID } = X;
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// ---------------------------------------------------------------- the facts themselves
ok(DOORS.length === 24 && new Set(DOORS.map((d) => d.id)).size === 24, '24 doors with different ids');
ok(CATS.length === 4 && CATS.every((c) => DOORS.filter((d) => d.cat === c.id).length === 6), '4 topics with 6 doors each');
ok(SCHEDULE.length === 24 && new Set(SCHEDULE).size === 24 && SCHEDULE.every((id) => DOOR_BY_ID.has(id)), 'the calendar order uses every door once');
let bad = [];
for (const d of DOORS) for (const l of ['en', 'es']) {
  const f = d.f[l], q = d.q[l];
  if (f.length < 3 || f.length > 4 || f.some((s) => s.length < 20 || s.length > 400)) bad.push(`${d.id}/${l}: facts`);
  if (q.a.length !== 3 || new Set(q.a).size !== 3 || !q.q || !q.why || q.a.some((x) => !x || x.length > 90)) bad.push(`${d.id}/${l}: question`);
  if (!d.t[l] || !d.s[l]) bad.push(`${d.id}/${l}: title`);
}
ok(bad.length === 0, 'every door has 3-4 facts and a 3-answer question in both languages' + (bad.length ? ' (' + bad.join('; ') + ')' : ''));
ok(DOORS.every((d) => d.f.en.length === d.f.es.length), 'English and Spanish have the same number of facts');
// the right answer is first in both languages; if it is a number it is the same number
ok(DOORS.every((d) => !/^\d+$/.test(d.q.en.a[0]) || d.q.en.a[0] === d.q.es.a[0]), 'a number answer is the same in English and Spanish');
const words = DOORS.map((d) => [...d.f.en, ...d.f.es, d.q.en.q, ...d.q.en.a, d.q.en.why, d.q.es.q, ...d.q.es.a, d.q.es.why, d.t.en, d.t.es].join(' ')).join(' ');
ok(!/Rudolph|Frosty|Grinch|Elf on the Shelf|Coca|KFC|Sears|Mario|MrBeast|Nintendo/i.test(words), 'no characters or brands we do not use');
ok(DOORS.every((d) => [...d.e].every((c) => { const n = c.codePointAt(0); return !(n >= 0x1FA70 && n <= 0x1FAFF) && n !== 0x1F6FC; })), 'every picture is an emoji an old iPad can draw');

// ---------------------------------------------------------------- which door is today's door
const dd = (m, d) => SCHEDULE[T.doorDay(new Date(2026, m, d, 12)) - 1];
ok(dd(10, 30) === 'star' && dd(11, 1) === 'star' && dd(11, 2) === 'angel', 'Nov 30 and Dec 1 show the star door, Dec 2 the angel');
ok(dd(11, 4) === 'hanukkah' && dd(11, 6) === 'stnick' && dd(11, 13) === 'lucia' && dd(11, 16) === 'space' && dd(11, 22) === 'lights' && dd(11, 24) === 'norad', 'Hanukkah on Dec 4, Saint Nicholas on Dec 6, Lucia on Dec 13, Jingle Bells in space on Dec 16, the first lights on Dec 22, Santa tracking on Dec 24');
ok(dd(11, 25) === 'dec25' && dd(11, 26) === 'kwanzaa' && SCHEDULE[T.doorDay(new Date(2027, 0, 6, 9)) - 1] === 'kings', 'Christmas Day: why Dec 25; Dec 26: Kwanzaa; Jan 6: Three Kings Day');
let range = true; for (let t = Date.UTC(2027, 0, 1); t < Date.UTC(2028, 0, 1); t += 864e5) { const n = T.doorDay(new Date(new Date(t).getUTCFullYear(), new Date(t).getUTCMonth(), new Date(t).getUTCDate(), 12)); if (!(n >= 1 && n <= 24)) range = false; }
ok(range, 'every day of the year has a door from 1 to 24');

// ---------------------------------------------------------------- Home and the screen (iPad)
const resetCap = (page) => page.evaluate(() => { for (const d of Object.values(window.__lab.S.days)) d.pearls = 0; });
const openDoor = async (page, id) => { await page.click(`.xf-card[data-id="${id}"]`); await page.waitForSelector('.xfD'); await page.waitForTimeout(60); };
const clickAns = (page, text) => page.locator('.xfD .ans').filter({ hasText: new RegExp('^\\s*' + esc(text) + '\\s*$') }).first().click();
/** open a door, miss `wrong` times, then answer right. Returns the pearls gained and the message shown. */
async function answer(page, id, { wrong = 0, lang = 'en', keepOpen = false } = {}) {
  await resetCap(page);
  const before = await pearls(page);
  await openDoor(page, id);
  const q = DOOR_BY_ID.get(id).q[lang];
  for (let i = 0; i < wrong; i++) await clickAns(page, q.a[1 + i]);
  await clickAns(page, q.a[0]); await page.waitForTimeout(120);
  const msg = await page.locator('.xfD .qmsg').textContent();
  const gain = (await pearls(page)) - before;
  if (!keepOpen) { await page.click('.xfD .pclose'); await page.waitForTimeout(60); }
  return { gain, msg };
}

{
  const { browser, page, errors } = await open({ device: 'ipad-land', state: {} });
  const home = await page.evaluate(() => { const hub = document.querySelector('.hub'); const w = hub?.firstElementChild; return { first: w?.getAttribute('data-k'), wide: w?.classList.contains('wide'), art: !!w?.querySelector('svg'), title: w?.querySelector('strong')?.textContent, badge: w?.querySelector('.badge')?.textContent, shelf: [...document.querySelectorAll('.newshelf .newcard')].map((c) => c.getAttribute('data-k')) }; });
  ok(home.first === 'xmas' && home.wide && home.art && home.title === 'Christmas Fact Calendar', 'Home: the wide Christmas Fact Calendar card is the first thing in the hub, with its picture');
  ok(home.badge === 'NEW', 'Home: it says NEW');
  ok(home.shelf.join() === 'sled,snow,xmas', 'Home: the NEW shelf shows the three newest: Sled Race, Snowball Fight, then the calendar (' + home.shelf.join() + ')');
  await page.click('.hub .tile.wide'); await page.waitForSelector('.xf-grid');
  ok((await page.evaluate(() => location.hash)) === '#/xmas', 'tapping the card opens the calendar');
  ok((await page.locator('.xf-card').count()) === 24, 'the calendar shows 24 doors');
  const nums = await page.$$eval('.xf-card .xf-num', (els) => els.map((e) => +e.textContent));
  ok(nums.join() === Array.from({ length: 24 }, (_, i) => i + 1).join(), 'the doors are numbered 1 to 24 in order');
  ok((await page.locator('.xf-card.pick').getAttribute('data-id')) === 'star' && (await page.locator('.xf-ribbon').count()) === 1, 'on Nov 30 today\'s door is the star door, with a ribbon');
  await page.click('.xfacts .tab:has-text("Around the world")'); await page.waitForTimeout(60);
  const wcats = await page.$$eval('.xf-card', (els) => els.map((e) => e.getAttribute('data-cat')));
  ok(wcats.length === 6 && wcats.every((c) => c === 'world'), 'the "Around the world" tab shows its 6 doors');
  await page.click('.xfacts .tab:has-text("All doors")'); await page.waitForTimeout(60);
  ok((await page.locator('.xf-card').count()) === 24, '"All doors" shows all 24 again');

  // the door itself
  await openDoor(page, 'star');
  const door = await page.evaluate(() => ({ h2: document.querySelector('.xfD h2')?.textContent, facts: document.querySelectorAll('.xf-facts li').length, ans: [...document.querySelectorAll('.xfD .ans')].map((b) => b.textContent), emo: document.querySelector('.xf-big')?.textContent, reward: document.querySelector('.xf-reward')?.textContent }));
  ok(door.h2 === 'Why is there a star on top of the tree?' && door.facts === 3 && door.ans.length === 3 && door.emo === '⭐', 'the star door: Rob\'s question, 3 facts, 3 answers, a star');
  ok(/\+14 pearls/.test(door.reward), 'it says what it pays: ' + door.reward);
  await page.click('.xfD .pclose');

  // pay: one miss, then right (door 8 + half of the quiz 3 + first door today 5)
  const a1 = await answer(page, 'star', { wrong: 1, keepOpen: true });
  ok(a1.gain === 16, `star door with one miss pays 8 + 3 + 5 for the first door today = 16 (got ${a1.gain})`);
  ok(/You opened this door!/.test(a1.msg) && /\+16 pearls\./.test(a1.msg) && /first door today/.test(a1.msg), 'the message says so: ' + a1.msg);
  const next = await page.locator('.xfD [data-act="next"]').count();
  ok(next === 1, 'a "Next door" button appears');
  await page.click('.xfD [data-act="next"]'); await page.waitForSelector('.xfD h2'); await page.waitForTimeout(80);
  ok((await page.locator('.xfD h2').textContent()) === DOOR_BY_ID.get('angel').t.en, '"Next door" goes to door 2 (the angel)');
  await page.click('.xfD .pclose');
  const a2 = await answer(page, 'angel');
  ok(a2.gain === 14, `angel door, right the first time: 8 + 6 = 14, no second first-door-today bonus (got ${a2.gain})`);
  const a3 = await answer(page, 'star');
  ok(a3.gain === 0, 'opening a door again pays nothing');
  await openDoor(page, 'star'); ok(/already opened/.test(await page.locator('.xf-reward').textContent()), 'it says you already opened it'); await page.click('.xfD .pclose');
  const a4 = await answer(page, 'tree', { wrong: 2 });
  ok(a4.gain === 8, `two misses: only the 8 for the door, no quiz pearls (got ${a4.gain})`);
  const st = await page.evaluate(() => { const x = window.__lab.S.xmas; return { star: x.done.star, angel: x.done.angel, tree: x.done.tree, n: Object.keys(x.done).length, last: x.lastDay }; });
  ok(st.star?.w === 1 && st.angel?.w === 0 && st.tree?.w === 2 && st.n === 3 && /^\d{4}-\d{2}-\d{2}$/.test(st.last), 'the save remembers each door and its wrong tries: ' + JSON.stringify(st));
  ok((await page.locator('.xf-card.done').count()) === 3 && (await page.locator('.xf-ok').count()) === 3, 'three doors show a check mark');
  ok(/3 of 24 doors opened/.test(await page.locator('.xf-prog').textContent()) && /Christmas Detective/.test(await page.locator('.xf-prog').textContent()), 'the top shows 3 of 24 and the rank Christmas Detective');

  // topic bonus: story has star, angel, gifts3, dec25, twelve, kings
  for (const id of ['gifts3', 'dec25', 'twelve']) await answer(page, id);
  const sb = await answer(page, 'kings', { keepOpen: true });
  ok(sb.gain === 8 + 6 + 15 && /Topic complete: Christmas story!/.test(sb.msg), `finishing the Christmas story topic pays 15 extra (got ${sb.gain}): ` + sb.msg);
  await page.click('.xfD .pclose');
  ok(await page.evaluate(() => window.__lab.S.xmas.cats.story === true), 'the topic is saved as finished');
  // the rest: trad (tree done), world, sci
  let allGain = 0, allMsg = '';
  const rest = DOORS.filter((d) => !['star', 'angel', 'tree', 'gifts3', 'dec25', 'twelve', 'kings'].includes(d.id));
  for (let i = 0; i < rest.length; i++) { const last = i === rest.length - 1; const r = await answer(page, rest[i].id, { keepOpen: last }); if (last) { allGain = r.gain; allMsg = r.msg; } }
  ok(allGain === 8 + 6 + 15 + 40 && /You opened all 24 doors!/.test(allMsg), `the 24th door also pays the 40 pearl bonus (got ${allGain}): ` + allMsg);
  await page.click('.xfD .pclose');
  const fin = await page.evaluate(() => { const S = window.__lab.S; return { n: Object.keys(S.xmas.done).length, all: S.xmas.all, cats: Object.keys(S.xmas.cats).sort().join(), badges: ['xm1', 'xm12', 'xmall'].map((b) => !!S.passport.badges[b]).join(), seen: S.newSeen.xmas }; });
  ok(fin.n === 24 && fin.all === true && fin.cats === 'sci,story,trad,world' && fin.badges === 'true,true,true', 'all 24 doors, all four topics and the three badges are saved: ' + JSON.stringify(fin));
  const again = await answer(page, 'lights');
  ok(again.gain === 0, 'after everything, answering again pays nothing (no bonus twice)');
  ok(/24 of 24 doors opened/.test(await page.locator('.xf-prog').textContent()) && /Christmas Expert/.test(await page.locator('.xf-prog').textContent()), 'the top says 24 of 24 and Christmas Expert');
  await page.goto(BASE + '#/home'); await page.waitForSelector('.hub'); await page.waitForTimeout(200);
  const h2 = await page.evaluate(() => ({ shelf: [...document.querySelectorAll('.newshelf .newcard')].map((c) => c.getAttribute('data-k')).join(), badge: document.querySelector('.hub .tile.wide .badge')?.textContent }));
  ok(h2.shelf === 'sled,snow,patterns' && h2.badge === '24/24', 'Home: after six doors the NEW card steps aside and the wide card shows 24/24 (' + JSON.stringify(h2) + ')');

  // the answers are shuffled
  await page.goto(BASE + '#/xmas'); await page.waitForSelector('.xf-grid');
  const pos = new Set();
  for (let i = 0; i < 14; i++) { await openDoor(page, 'snowflake'); const t = await page.$$eval('.xfD .ans', (bs) => bs.map((b) => b.textContent)); pos.add(t.indexOf('6')); await page.click('.xfD .pclose'); }
  ok(pos.size >= 2, 'the right answer moves around (it was in positions ' + [...pos].join(',') + ')');
  const grown = await page.evaluate(async () => { const m = await import('/js/screens/grownup-new.js'); const nodes = m.newGameNodes(); return nodes.filter(Boolean).map((n) => n.textContent || '').join(' | '); });
  ok(/Christmas Fact Calendar/.test(grown) && /24 of 24 doors opened/.test(grown) && /4 of 4 topics finished/.test(grown), 'the Grown-up corner reports it: ' + grown.slice(0, 140));
  ok(errors.length === 0, 'no console errors on iPad' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close();
}

// ---------------------------------------------------------------- a pretend date: today's door moves
{
  const { browser, page } = await open({ device: 'ipad-land', state: {} });
  await page.clock.install({ time: new Date(2026, 11, 4, 9, 0, 0) }); await page.goto(BASE + '#/xmas'); await page.reload(); await page.waitForSelector('.xf-grid');
  ok((await page.locator('.xf-card.pick').getAttribute('data-id')) === 'hanukkah', 'on Dec 4 today\'s door is Hanukkah');
  await page.click('.xf-hero [data-act="today"]'); await page.waitForSelector('.xfD');
  ok((await page.locator('.xfD h2').textContent()) === 'Why does Hanukkah last 8 days?', '"Open today\'s door" opens it: Rob\'s Hanukkah question');
  const hq = await page.evaluate(() => document.querySelector('.xf-reward')?.textContent);
  ok(/pearls/.test(hq), 'it pays pearls');
  await browser.close();
}

// ---------------------------------------------------------------- Spanish
{
  const { browser, page, errors } = await open({ device: 'ipad-land', lang: 'es', state: {} });
  await page.goto(BASE + '#/xmas'); await page.waitForSelector('.xf-grid');
  ok((await page.locator('.xfacts h1').textContent()) === 'Calendario de datos de Navidad', 'Spanish title');
  ok((await page.locator('.xf-card[data-id="star"] .xf-t').textContent()) === 'La estrella', 'Spanish door label');
  const a = await answer(page, 'posadas', { lang: 'es', keepOpen: true });
  ok(a.gain === 8 + 6 + 5 && /¡Abriste esta puerta!/.test(a.msg) && /\+19 perlas\./.test(a.msg), `Spanish: pays 19 and says it in Spanish: ${a.msg}`);
  const sp = await page.evaluate(() => ({ h2: document.querySelector('.xfD h2')?.textContent, f: document.querySelector('.xf-facts li')?.textContent }));
  ok(sp.h2 === '¿Qué son las Posadas?' && /^Las Posadas son una tradición/.test(sp.f), 'Spanish facts are shown: ' + sp.h2);
  ok(errors.length === 0, 'no console errors in Spanish' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close();
}

// ---------------------------------------------------------------- phone and old iPad: nothing spills over the edge
for (const device of ['phone', 'ipad-old', 'ipad-port']) {
  const { browser, page } = await open({ device, state: {} });
  await page.goto(BASE + '#/xmas'); await page.waitForSelector('.xf-grid'); await page.waitForTimeout(250);
  const m = await page.evaluate(() => { const c = [...document.querySelectorAll('.xf-card')]; const top = c[0].getBoundingClientRect().top; return { iw: innerWidth, sw: document.documentElement.scrollWidth, cols: c.filter((x) => Math.abs(x.getBoundingClientRect().top - top) < 3).length, clip: c.filter((x) => x.getBoundingClientRect().right > innerWidth + 1).length }; });
  ok(m.sw <= m.iw + 1 && m.clip === 0, `${device}: the calendar fits (${m.sw}px page in a ${m.iw}px window, ${m.cols} doors per row)`);
  if (device === 'phone') ok(m.cols === 3, 'phone: three doors per row');
  await openDoor(page, 'hanukkah');
  const d = await page.evaluate(() => { const r = document.querySelector('.xfD').getBoundingClientRect(); const d = document.querySelector('.xfD'); return { l: r.left, r: r.right, iw: innerWidth, sw: document.documentElement.scrollWidth, dsw: d.scrollWidth, dcw: d.clientWidth }; });
  ok(d.l >= 0 && d.r <= d.iw + 1 && d.sw <= d.iw + 1 && d.dsw <= d.dcw + 1, `${device}: the opened door fits (${Math.round(d.l)}-${Math.round(d.r)} of ${d.iw})`);
  await clickAns(page, DOOR_BY_ID.get('hanukkah').q.en.a[0]); await page.waitForTimeout(150);
  const e = await page.evaluate(() => { const d = document.querySelector('.xfD'); return { sw: document.documentElement.scrollWidth, iw: innerWidth, dsw: d.scrollWidth, dcw: d.clientWidth, btns: [...d.querySelectorAll('.row .btn')].map((b) => { const r = b.getBoundingClientRect(); return r.left >= 0 && r.right <= innerWidth + 1; }).every(Boolean) }; });
  ok(e.sw <= e.iw + 1 && e.dsw <= e.dcw + 1 && e.btns, `${device}: still fits after answering`);
  await browser.close();
}

console.log(fails ? `\n${fails} FAILED` : '\nALL OK');
process.exit(fails ? 1 : 0);
