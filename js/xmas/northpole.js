// Santa's Workshop at the North Pole (added Nov 30 2026): a glowing pin on the World Map during the Christmas season, with a sheet of four facts and a present from Santa's helpers once a day.
// It is not one of the 116 places (no passport stamp, not in the stamp count, not in "Find it!"), so nothing Max already earned on the map changes.
import { S, save, addPearls, today } from '../core/store.js';
import { h, confetti, flyPoints } from '../core/dom.js';
import { icons } from '../core/icons.js';
import { t, addStrings } from '../core/i18n.js';
import { sfx, speak, canSpeak } from '../core/audio.js';
import { workshop } from './art.js';

addStrings({
  en: {
    npName: 'Santa’s Workshop', npChip: 'North Pole', npPlace: 'The North Pole', npHook: 'Where Santa’s story lives!', npFactsH: 'Did you know?', npHear: 'Read to me', npClose: 'Close',
    npGiftH: 'A present from Santa’s helpers', npGiftNew: 'Santa’s helpers left one present here for you every day. Open today’s!', npOpen: 'Open the present',
    npGot: 'A present! +{n} pearls', npBig: 'A big Christmas present! +{n} pearls', npGiftDone: 'You opened today’s present. Come back tomorrow for another one!',
    npFacts: [
      'Every direction from the North Pole is south! There is no east, west or north to walk to.',
      'The Sun rises there just once a year, in March, and sets just once a year, in September. That makes one super long day and one super long night!',
      'Polar bears live near the North Pole, but penguins live far away at the South Pole. They never meet!',
      'A flat map stretches the top of the world, so this map cannot show the real North Pole. Santa’s pin sits as close as it can.',
    ],
  },
  es: {
    npName: 'El taller de Santa', npChip: 'Polo Norte', npPlace: 'El Polo Norte', npHook: '¡Donde vive la historia de Santa!', npFactsH: '¿Sabías que…?', npHear: 'Léemelo', npClose: 'Cerrar',
    npGiftH: 'Un regalo de los ayudantes de Santa', npGiftNew: 'Los ayudantes de Santa dejan un regalo aquí para ti todos los días. ¡Abre el de hoy!', npOpen: 'Abrir el regalo',
    npGot: '¡Un regalo! +{n} perlas', npBig: '¡Un gran regalo de Navidad! +{n} perlas', npGiftDone: 'Abriste el regalo de hoy. ¡Vuelve mañana por otro!',
    npFacts: [
      '¡Desde el Polo Norte todas las direcciones son hacia el sur! No hay este, oeste ni norte adonde caminar.',
      'Allí el Sol sale solo una vez al año, en marzo, y se pone solo una vez al año, en septiembre. ¡Es un día larguísimo y una noche larguísima!',
      'Los osos polares viven cerca del Polo Norte, pero los pingüinos viven muy lejos, en el Polo Sur. ¡Nunca se encuentran!',
      'Un mapa plano estira la parte de arriba del mundo, así que este mapa no puede mostrar el verdadero Polo Norte. El pin de Santa está lo más cerca que puede.',
    ],
  },
});

export const NP_ID = 'northpole';
/** Where the pin sits. The real pole (90 N) cannot be drawn on a flat map, so this is as near the top as the whole-world view reaches. */
export const NP_AT = { lat: 80.6, lon: 6 };
export const npMark = () => ({ id: NP_ID, lat: NP_AT.lat, lon: NP_AT.lon, label: t('npName'), fam: true, done: false, kind: 'xmas' });
export { workshop };

/** Pearls in the present for a day: 6 to 14, steady for a given date (so closing and reopening cannot change it); 20 on Christmas Eve and 30 on Christmas Day. */
export function presentFor(date = new Date()) {
  const m = date.getMonth(), d = date.getDate();
  if (m === 11 && d === 25) return 30;
  if (m === 11 && d === 24) return 20;
  return [6, 8, 10, 12, 14][(date.getFullYear() * 372 + m * 31 + d) % 5];
}

export function northSheet({ close }) {
  const key = today(), now = new Date();
  const facts = t('npFacts');
  const opened = () => S.xmas.gifts[key] != null;
  const msg = h('p', { class: 'qmsg', role: 'status' });
  const box = h('span', { class: 'xnp-box', 'aria-hidden': 'true' }, '🎁');
  const btn = h('button', { class: 'btn gold xnp-gift', 'data-act': 'gift', onclick: () => open() }, box, h('span', {}, t('npOpen')));
  const draw = () => {
    if (opened()) { btn.disabled = true; box.classList.add('open'); if (!msg.textContent) msg.textContent = t('npGiftDone'); }
  };
  function open() {
    if (opened()) return;
    const want = presentFor(now);
    S.xmas.gifts[key] = want;
    const ks = Object.keys(S.xmas.gifts).sort(); while (ks.length > 60) delete S.xmas.gifts[ks.shift()];      // only the last two months are kept
    const got = addPearls(want).got; save();
    sfx.hardCorrect(); confetti(); if (got) flyPoints(btn, got);
    msg.textContent = (want >= 20 ? t('npBig', { n: got }) : t('npGot', { n: got }));
    btn.disabled = true; box.classList.add('open');
  }
  draw();
  const text = [t('npName'), t('npHook'), ...facts].join('. ');
  return h('aside', { class: 'psheet card xnp', role: 'dialog', 'aria-label': t('npName') },
    h('button', { class: 'btn ghost icon pclose', 'aria-label': t('npClose'), onclick: close, html: icons.close(30) }),
    h('figure', {}, h('div', { class: 'xnp-art', html: workshop() })),
    h('h2', {}, '🎅 ' + t('npName')), h('p', { class: 'muted pc' }, t('npPlace')),
    h('p', { class: 'hook' }, t('npHook')),
    h('h3', {}, t('npFactsH')), h('ul', { class: 'facts2' }, facts.map((f) => h('li', {}, f))),
    canSpeak() ? h('button', { class: 'btn ghost small', onclick: () => speak(text) }, h('span', { html: icons.speaker(30) }), t('npHear')) : null,
    h('div', { class: 'xnp-present' }, h('h3', {}, t('npGiftH')), h('p', { class: 'muted' }, t('npGiftNew')), h('div', { class: 'row' }, btn), msg));
}
