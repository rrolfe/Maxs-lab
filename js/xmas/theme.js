// The Christmas look (added Nov 30 2026): festive red and green colors (css/xmas.css), twinkling string lights that hang under the top bar,
// soft snow, and a live countdown to Christmas in the top corner. A grown-up can pick Auto (Nov 27 - Jan 5), On or Off in the Grown-up corner.
// Nothing here touches Max's saved progress: it only reads the date and one setting, S.settings.xmas.
import { S } from '../core/store.js';
import { h } from '../core/dom.js';
import { icons } from '../core/icons.js';
import { t, addStrings } from '../core/i18n.js';
import { until, stamp, xmasOn } from './time.js';

addStrings({
  en: {
    xcIn: 'Christmas in', xcD: 'd', xcH: 'h', xcM: 'm', xcS: 's', xcIs: 'Today is', xcToday: 'Merry Christmas!', xc12: '12 Days of Christmas', xcDayN: 'Day {n} of 12',
    xcAria: '{d} days, {h} hours and {m} minutes until Christmas', xcAria0: '{h} hours, {m} minutes and {s} seconds until Christmas', xcAriaDay: 'Merry Christmas! Today is Christmas Day.', xcAriaTwelve: 'Day {n} of the 12 Days of Christmas',
    gXmasH: 'Christmas look', gXmasAuto: 'Auto', gXmasOn: 'On', gXmasOff: 'Off', gXmasNote: 'Auto turns on the red and green lights, the snow and the countdown from Nov 27 to Jan 5, and then everything goes back to normal by itself.',
  },
  es: {
    xcIn: 'Navidad en', xcD: 'd', xcH: 'h', xcM: 'min', xcS: 's', xcIs: 'Hoy es', xcToday: '¡Feliz Navidad!', xc12: '12 días de Navidad', xcDayN: 'Día {n} de 12',
    xcAria: '{d} días, {h} horas y {m} minutos para Navidad', xcAria0: '{h} horas, {m} minutos y {s} segundos para Navidad', xcAriaDay: '¡Feliz Navidad! Hoy es el día de Navidad.', xcAriaTwelve: 'Día {n} de los 12 días de Navidad',
    gXmasH: 'Aspecto navideño', gXmasAuto: 'Automático', gXmasOn: 'Sí', gXmasOff: 'No', gXmasNote: 'Automático enciende las luces rojas y verdes, la nieve y la cuenta regresiva del 27 de noviembre al 5 de enero, y después todo vuelve a la normalidad solo.',
  },
});

export const xmasMode = () => (S.settings && S.settings.xmas) || 'auto';
export const xmasActive = (now = new Date()) => xmasOn(xmasMode(), now);

let on = false, lastKey = '', lightsW = 0, hudRef = null, countEl = null, lightsEl = null, snowEl = null, wired = false;

// ---------------------------------------------------------------- string lights (original art, drawn here as SVG)
const BULB = { r: ['#E5322D', '#FF8F86'], g: ['#25A244', '#8BE3A0'], y: ['#FFC83D', '#FFF1B0'] };
function lightsSvg(width) {
  const step = width < 600 ? 38 : 46, n = Math.ceil(width / step) + 1, W = n * step, drop = 15;
  let wire = `M0,2`, sockets = '', groups = { a: '', b: '', c: '' };
  for (let i = 0; i < n; i++) {
    const x0 = i * step, x1 = x0 + step, cx = x0 + step / 2;
    wire += ` Q${cx},${2 + drop} ${x1},2`;
    const col = i % 6 === 5 ? 'y' : i % 2 ? 'g' : 'r', [c, hi] = BULB[col], y = 2 + drop / 2;
    sockets += `<rect x="${cx - 2.6}" y="${y - 1}" width="5.2" height="6" rx="1.4" fill="#27382F"/>`;
    groups['abc'[i % 3]] += `<circle cx="${cx}" cy="${y + 11}" r="12" fill="${c}" opacity=".28"/>` +
      `<path d="M${cx - 4.6},${y + 4} Q${cx - 6},${y + 12} ${cx},${y + 18} Q${cx + 6},${y + 12} ${cx + 4.6},${y + 4} Z" fill="${c}" stroke="#1B2B22" stroke-width="1.1" stroke-linejoin="round"/>` +
      `<ellipse cx="${cx - 1.7}" cy="${y + 9}" rx="1.2" ry="2.6" fill="${hi}" opacity=".85"/>`;
  }
  return `<svg class="xl" viewBox="0 0 ${W} 34" width="${W}" height="34" aria-hidden="true" focusable="false">` +
    `<path d="${wire}" fill="none" stroke="#1F3B2C" stroke-width="2.2" stroke-linecap="round"/>${sockets}` +
    `<g class="a">${groups.a}</g><g class="b">${groups.b}</g><g class="c">${groups.c}</g></svg>`;
}
function drawLights() {
  if (!lightsEl) return;
  const w = Math.max(320, innerWidth || 1024);
  if (Math.abs(w - lightsW) < 40 && lightsEl.firstChild) return;
  lightsW = w; lightsEl.innerHTML = lightsSvg(w);
}

// ---------------------------------------------------------------- snow
function buildSnow() {
  const flakes = innerWidth < 600 ? 9 : 15, el = h('div', { class: 'xsnow', 'aria-hidden': 'true' });
  for (let i = 0; i < flakes; i++) {
    const size = 9 + ((i * 7) % 9), dur = 11 + ((i * 5) % 9);
    el.append(h('i', { style: { left: ((i * 37 + 11) % 97) + '%', width: size + 'px', height: size + 'px', animationDuration: dur + 's', animationDelay: '-' + ((i * 3.7) % dur).toFixed(1) + 's', opacity: (0.55 + ((i * 13) % 40) / 100).toFixed(2) } }));
  }
  return el;
}

// ---------------------------------------------------------------- the countdown
function buildCount() {
  const label = h('small', { class: 'xcl' }), num = h('b', { class: 'xcn' });
  return h('div', { class: 'xcount', role: 'timer', hidden: true }, h('span', { class: 'xci', html: icons.tree(34) }), h('span', { class: 'xct' }, label, num));
}
const pad = (n) => String(n);
function tick(force) {
  if (!hudRef) return;
  const want = xmasActive();
  if (want !== on) { refreshXmas(); return; }
  if (!on || !countEl) return;
  const u = until(new Date()), key = stamp(u) + S.lang;
  if (!force && key === lastKey) return;
  lastKey = key;
  const l = countEl.querySelector('.xcl'), n = countEl.querySelector('.xcn');
  if (u.phase === 'before') {
    l.textContent = t('xcIn');
    if (u.days > 0) { n.textContent = `${pad(u.days)}${t('xcD')} ${pad(u.hours)}${t('xcH')} ${pad(u.mins)}${t('xcM')}`; countEl.setAttribute('aria-label', t('xcAria', { d: u.days, h: u.hours, m: u.mins })); }
    else { n.textContent = `${pad(u.hours)}${t('xcH')} ${pad(u.mins)}${t('xcM')} ${pad(u.secs)}${t('xcS')}`; countEl.setAttribute('aria-label', t('xcAria0', { h: u.hours, m: u.mins, s: u.secs })); }
  } else if (u.phase === 'day') {
    l.textContent = t('xcIs'); n.textContent = t('xcToday'); countEl.setAttribute('aria-label', t('xcAriaDay'));
  } else {
    l.textContent = t('xc12'); n.textContent = t('xcDayN', { n: u.n }); countEl.setAttribute('aria-label', t('xcAriaTwelve', { n: u.n }));
  }
  countEl.dataset.phase = u.phase; countEl.dataset.last = u.phase === 'before' && u.days === 0 ? '1' : '0';
}

/** Turn the look on or off to match the date and the grown-up's setting. Safe to call any time (language change, setting change, midnight). */
export function refreshXmas() {
  if (!hudRef) return;
  on = xmasActive();
  const r = document.documentElement;
  r.dataset.xmas = on ? '1' : '0';
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', on ? (S.theme === 'night' ? '#0A1B12' : '#0F3B27') : (S.theme === 'night' ? '#0F0A20' : '#10303B'));
  if (countEl) countEl.hidden = !on;
  if (lightsEl) { lightsEl.hidden = !on; if (on) drawLights(); }
  if (snowEl) snowEl.hidden = !on;
  lastKey = ''; if (on) tick(true);
}

/** Called once from boot.js after the top bar exists. */
export function initXmas(hud) {
  hudRef = hud;
  const spacer = hud.querySelector('.spacer');
  countEl = buildCount(); if (spacer) spacer.after(countEl); else hud.append(countEl);
  lightsEl = h('div', { class: 'xlights', 'aria-hidden': 'true', hidden: true }); hud.append(lightsEl);
  snowEl = buildSnow(); snowEl.hidden = true; document.body.append(snowEl);
  if (!wired) {
    wired = true;
    setInterval(() => tick(false), 1000);
    document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(true); });
    let rz = 0; addEventListener('resize', () => { clearTimeout(rz); rz = setTimeout(() => { if (on) drawLights(); }, 200); });
  }
  refreshXmas();
}

/** Colors for confetti while the Christmas look is on. */
export const XMAS_CONFETTI = ['#E5322D', '#25A244', '#FFD166', '#FFFFFF', '#FF8F86'];
