// Original Christmas pictures drawn with code (no photos, no characters from anywhere else): a snowy night village with a lit tree, a cozy house, and a sleigh crossing the moon.
// banner() is the wide picture on the Home card and the Christmas Facts screen. Colors are fixed (they do not change with the day/night setting).
const INK = '#12301F';

export function banner() {
  const stars = [[30, 30], [70, 62], [112, 24], [150, 52], [196, 20], [236, 44], [268, 22], [300, 70], [352, 28], [380, 64], [20, 96], [128, 92], [226, 88], [372, 108], [-24, 58], [-8, 118], [420, 34], [436, 92], [410, 126]]
    .map(([x, y], i) => `<path class="tw" style="animation-delay:-${(i * 0.37).toFixed(2)}s" d="M${x} ${y - 4}l1.3 2.7 2.7 1.3-2.7 1.3L${x} ${y + 4}l-1.3-2.7-2.7-1.3 2.7-1.3z" fill="#FFF"/>`).join('');
  const flakes = [[40, 20], [96, 70], [150, 10], [210, 52], [262, 90], [318, 30], [360, 78], [60, 120], [186, 128], [300, 118], [394, 14], [120, 40], [-20, 50], [-6, 150], [424, 60], [432, 130]]
    .map(([x, y], i) => `<circle class="sf" style="animation-delay:-${(i * 0.9).toFixed(1)}s" cx="${x}" cy="${y}" r="${i % 3 ? 1.8 : 2.6}" fill="#FFF" opacity=".9"/>`).join('');
  const lights = [[318, 118, '#E5322D'], [338, 124, '#FFD166'], [304, 140, '#FFD166'], [330, 146, '#E5322D'], [350, 150, '#fff'], [296, 160, '#E5322D'], [322, 166, '#fff'], [344, 168, '#FFD166'], [366, 170, '#E5322D']]
    .map(([x, y, c], i) => `<circle class="tw" style="animation-delay:-${(i * 0.5).toFixed(1)}s" cx="${x}" cy="${y}" r="3.6" fill="${c}" stroke="${INK}" stroke-width="1"/>`).join('');
  return `<svg class="xscene" viewBox="-40 20 480 200" preserveAspectRatio="xMidYMax slice" role="img" aria-hidden="true" focusable="false">
<defs><linearGradient id="xsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0B2142"/><stop offset=".62" stop-color="#265A86"/><stop offset="1" stop-color="#5E93B8"/></linearGradient></defs>
<rect x="-40" y="0" width="480" height="240" fill="url(#xsky)"/>
${stars}
<circle cx="86" cy="56" r="40" fill="#FFF3C4" opacity=".16"/><circle cx="86" cy="56" r="25" fill="#FFF3C4" stroke="#F2D98D" stroke-width="2"/><circle cx="79" cy="50" r="4.5" fill="#F2D98D" opacity=".7"/><circle cx="95" cy="63" r="3.2" fill="#F2D98D" opacity=".7"/>
<g class="fly"><g transform="translate(24 56)"><path d="M42 9L62 10M62 10L92 10" fill="none" stroke="#FFD166" stroke-width="1" stroke-dasharray="2 1.6"/><g stroke="${INK}" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round"><path d="M63 12l-8 3M67 12l-4 7M77 12l7 4M80 11l4 6" fill="none" stroke-width="1.7"/><ellipse cx="72" cy="9" rx="9.5" ry="4.4" fill="#B9824F"/><path d="M78 6l4-6 3 5z" fill="#B9824F"/><circle cx="83.5" cy="2" r="3.3" fill="#B9824F"/><path d="M82 -0.5q2-6 5-7M84 -3.5l-3-2M82 -0.5q-3-5-6-5" fill="none" stroke="#F0DDB8" stroke-width="1.3"/><circle cx="62.5" cy="8" r="1.7" fill="#F0DDB8" stroke-width=".8"/></g><g stroke="${INK}" stroke-width="1.1" stroke-linejoin="round" stroke-linecap="round"><path d="M91 9l-8 3M95 9l-4 7M105 9l7 4M108 8l4 6" fill="none" stroke-width="1.7"/><ellipse cx="100" cy="6" rx="9.5" ry="4.4" fill="#B9824F"/><path d="M106 3l4-6 3 5z" fill="#B9824F"/><circle cx="111.5" cy="-1" r="3.3" fill="#B9824F"/><path d="M110 -3.5q2-6 5-7M112 -6.5l-3-2M110 -3.5q-3-5-6-5" fill="none" stroke="#F0DDB8" stroke-width="1.3"/><circle cx="90.5" cy="5" r="1.7" fill="#F0DDB8" stroke-width=".8"/></g><g stroke="${INK}" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"><path d="M-2 23Q20 26 42 23Q48 22 47 16" fill="none" stroke="#FFD166" stroke-width="2.2"/><path d="M0 6L38 6Q38 19 26 20L12 20Q2 19 0 6Z" fill="#D7312E"/><path d="M38 6Q47 4 45-2" fill="none"/><ellipse cx="29" cy="1" rx="7" ry="7" fill="#C79A5B"/><path d="M26-3l6 3" fill="none" stroke-width="1"/><ellipse cx="13" cy="3" rx="6" ry="5" fill="#D7312E"/><circle cx="13" cy="-3" r="3.8" fill="#F6C9A4"/><path d="M10-1q3 5 6 0" fill="#fff"/><path d="M9-4L13-12 18-4Z" fill="#D7312E"/><circle cx="13" cy="-12.6" r="1.7" fill="#fff" stroke-width=".8"/></g><g class="tw" fill="#FFF3C4"><circle cx="-8" cy="14" r="1.3"/><circle cx="-16" cy="8" r="1"/><circle cx="-13" cy="19" r=".9"/></g></g></g>
<path d="M-40 178Q50 150 150 162T290 154Q350 160 440 142V240H-40Z" fill="#E9F3FB"/>
<path d="M-40 198Q50 176 190 188T440 172V240H-40Z" fill="#FFFFFF"/><path d="M-40 216Q80 204 240 210T440 204V240H-40Z" fill="#DDEBF7"/>
<g stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"><rect x="56" y="150" width="104" height="56" fill="#B5483A"/><path d="M48 152l60-44 60 44z" fill="#fff"/><rect x="132" y="116" width="14" height="26" fill="#8A3A30"/><rect x="128" y="112" width="22" height="7" rx="2" fill="#fff"/>
<rect x="100" y="172" width="22" height="34" rx="3" fill="#1D7A43"/><rect x="68" y="164" width="22" height="22" fill="#FFD166"/><rect x="130" y="164" width="22" height="22" fill="#FFD166"/></g>
<path d="M79 164v22M68 175h22M141 164v22M130 175h22" stroke="${INK}" stroke-width="2"/><circle cx="116" cy="190" r="2" fill="#FFD166"/>
<g class="sm" fill="#fff" opacity=".8"><circle cx="139" cy="104" r="5"/><circle cx="146" cy="92" r="6.5"/><circle cx="156" cy="78" r="8"/></g>
<path d="M54 152q50 -8 106 0" fill="none" stroke="#E5322D" stroke-width="3" stroke-dasharray="2 9" stroke-linecap="round"/>
<g stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"><rect x="326" y="176" width="10" height="22" rx="2" fill="#8A5A3A"/><path d="M331 104l36 70h-72z" fill="#1D7A43"/><path d="M331 122l42 66h-84z" fill="#1D7A43"/><path d="M331 140l48 56h-96z" fill="#1D7A43"/><path d="M322 120l9-16 9 16-9 4z" fill="#fff"/></g>
${lights}<path d="M331 91l3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1z" fill="#FFD166" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/>
<g stroke="${INK}" stroke-width="2.2" stroke-linejoin="round"><path d="M214 196l16-36 16 36z" fill="#1D7A43"/><path d="M262 202l12-28 12 28z" fill="#1D7A43"/></g>
<g stroke="${INK}" stroke-width="2.4"><circle cx="190" cy="196" r="14" fill="#fff"/><circle cx="190" cy="174" r="10" fill="#fff"/><circle cx="190" cy="160" r="7" fill="#fff"/></g><path d="M184 154l12 0-6-12z" fill="#E5322D" stroke="${INK}" stroke-width="2" stroke-linejoin="round"/><circle cx="187.5" cy="159" r="1.1" fill="${INK}"/><circle cx="192.5" cy="159" r="1.1" fill="${INK}"/><path d="M195 162l9 1.5" stroke="#E58A2C" stroke-width="2.6" stroke-linecap="round"/>
${flakes}
</svg>`;
}

/** Santa's Workshop at the North Pole (World Map sheet and list card): a night scene with northern lights, a cozy workshop, a loaded sleigh and a waving Santa. All drawn here, nothing copied. */
export function workshop() {
  const stars = [[22, 20], [60, 48], [104, 16], [150, 40], [196, 14], [250, 36], [292, 12], [338, 44], [378, 22], [30, 84], [120, 72], [236, 70], [330, 80], [390, 66]]
    .map(([x, y], i) => `<path class="tw" style="animation-delay:-${(i * 0.41).toFixed(2)}s" d="M${x} ${y - 4}l1.3 2.7 2.7 1.3-2.7 1.3L${x} ${y + 4}l-1.3-2.7-2.7-1.3 2.7-1.3z" fill="#FFF"/>`).join('');
  const roofLights = [[84, 108, '#E5322D'], [102, 100, '#FFD166'], [120, 92, '#4DD28A'], [138, 84, '#E5322D'], [156, 76, '#FFD166'], [174, 84, '#4DD28A'], [192, 92, '#E5322D'], [210, 100, '#FFD166'], [228, 108, '#4DD28A']]
    .map(([x, y, c], i) => `<circle class="tw" style="animation-delay:-${(i * 0.45).toFixed(2)}s" cx="${x}" cy="${y + 28}" r="3.4" fill="${c}" stroke="${INK}" stroke-width="1"/>`).join('');
  return `<svg class="xscene" viewBox="0 0 400 240" preserveAspectRatio="xMidYMid slice" role="img" aria-hidden="true" focusable="false">
<defs><linearGradient id="wsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#06162F"/><stop offset=".7" stop-color="#1B4B7A"/><stop offset="1" stop-color="#4C86B3"/></linearGradient>
<linearGradient id="wau" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#55FFB5" stop-opacity=".0"/><stop offset=".35" stop-color="#55FFB5" stop-opacity=".62"/><stop offset=".7" stop-color="#9A7BFF" stop-opacity=".5"/><stop offset="1" stop-color="#9A7BFF" stop-opacity="0"/></linearGradient></defs>
<rect width="400" height="240" fill="url(#wsky)"/>${stars}
<g class="aur"><path d="M-10 70C60 20 110 90 190 40S320 10 410 50V82C330 52 250 92 180 64S50 120-10 86Z" fill="url(#wau)"/><path d="M-10 100C70 60 140 120 220 76S340 54 410 84V106C340 80 260 120 210 100S60 140-10 118Z" fill="url(#wau)" opacity=".55"/></g>
<path d="M0 176Q80 150 170 168T400 160V240H0Z" fill="#E6F1FA"/><path d="M0 198Q110 180 220 194T400 188V240H0Z" fill="#FFFFFF"/><path d="M0 220Q140 208 260 216T400 212V240H0Z" fill="#D8E8F5"/>
<g stroke="${INK}" stroke-width="2.4" stroke-linejoin="round">
<rect x="70" y="136" width="170" height="70" fill="#A5612E"/><path d="M70 150h170M70 164h170M70 178h170M70 192h170" stroke-width="1.2" opacity=".5"/>
<path d="M58 140L155 70l97 70z" fill="#fff"/><path d="M58 140L155 70l97 70" fill="none"/>
<rect x="188" y="56" width="22" height="34" fill="#8A3A30"/><rect x="184" y="52" width="30" height="9" rx="2" fill="#fff"/>
<rect x="128" y="160" width="46" height="46" rx="4" fill="#1D7A43"/><path d="M151 160v46" stroke-width="1.6"/><circle cx="142" cy="184" r="2.4" fill="#FFD166" stroke-width="1"/><circle cx="160" cy="184" r="2.4" fill="#FFD166" stroke-width="1"/>
<rect x="84" y="156" width="30" height="28" fill="#FFD166"/><rect x="190" y="156" width="30" height="28" fill="#FFD166"/><path d="M99 156v28M84 170h30M205 156v28M190 170h30" stroke-width="1.8"/>
<circle cx="151" cy="148" r="12" fill="#1D7A43"/><circle cx="151" cy="148" r="5" fill="#B8E8C8" stroke-width="1.4"/><circle cx="143" cy="144" r="2" fill="#E5322D" stroke-width="0"/><circle cx="159" cy="144" r="2" fill="#E5322D" stroke-width="0"/><circle cx="151" cy="158" r="2" fill="#E5322D" stroke-width="0"/></g>
${roofLights}
<g class="sm" fill="#fff" opacity=".85"><circle cx="198" cy="40" r="5"/><circle cx="206" cy="28" r="6.5"/><circle cx="218" cy="14" r="8"/></g>
<g stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"><rect x="288" y="196" width="76" height="8" rx="4" fill="#FFD166"/><path d="M280 150c0 28 14 44 36 46h50c8 0 14-4 14-12v-34z" fill="#D7312E"/><path d="M278 150c-12 4-12 18-2 22M370 150c8-4 14 0 14 8" fill="none" stroke-width="3" stroke-linecap="round"/>
<rect x="294" y="124" width="26" height="28" rx="3" fill="#2A8A52"/><path d="M307 124v28M294 138h26" stroke="#FFD166" stroke-width="3"/><rect x="326" y="132" width="22" height="20" rx="3" fill="#FFD166"/><path d="M337 132v20M326 142h22" stroke="#D7312E" stroke-width="3"/><rect x="352" y="120" width="26" height="32" rx="3" fill="#8E6CFF"/><path d="M365 120v32M352 136h26" stroke="#fff" stroke-width="3"/></g>
<g stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"><rect x="256" y="140" width="10" height="64" rx="3" fill="#fff"/><path d="M256 148l10-4M256 160l10-4M256 172l10-4M256 184l10-4M256 196l10-4" stroke="#D7312E" stroke-width="5" fill="none"/><circle cx="261" cy="136" r="7" fill="#fff"/></g>
<g stroke="${INK}" stroke-width="2.4" stroke-linejoin="round"><path d="M14 202l14-36 14 36z" fill="#1D7A43"/><path d="M34 208l11-28 11 28z" fill="#1D7A43"/><path d="M52 210l9-22 9 22z" fill="#2A8A52"/></g>
<g class="wave" stroke="${INK}" stroke-width="2.4" stroke-linejoin="round" stroke-linecap="round">
<path d="M32 214c-2-18 4-32 20-32s22 14 20 32z" fill="#D7312E"/><rect x="40" y="206" width="24" height="5" fill="${INK}" stroke="none"/><rect x="48" y="205" width="8" height="7" fill="#FFD166" stroke-width="1.4"/>
<ellipse cx="42" cy="218" rx="9" ry="5" fill="${INK}"/><ellipse cx="62" cy="218" rx="9" ry="5" fill="${INK}"/>
<circle cx="52" cy="170" r="11" fill="#F6C9A4"/><path d="M42 172c0 14 5 18 10 18s10-4 10-18c-6 4-14 4-20 0z" fill="#fff"/><path d="M42 166c4-14 18-14 20 0z" fill="#fff" stroke="none"/>
<path d="M41 168c0-14 8-20 14-22s9 2 8 8c-2-4-6-6-9-4-5 2-8 8-8 18z" fill="#D7312E"/><path d="M41 166h22" stroke="#fff" stroke-width="5"/><circle cx="67" cy="150" r="4.5" fill="#fff"/>
<circle cx="48" cy="168" r="1.3" fill="${INK}" stroke="none"/><circle cx="57" cy="168" r="1.3" fill="${INK}" stroke="none"/><path d="M50 172q2 2 5 0" fill="none" stroke-width="1.6"/>
<path d="M62 190l14-12" fill="none" stroke-width="5"/><circle cx="78" cy="176" r="4" fill="#fff"/></g>
</svg>`;
}
