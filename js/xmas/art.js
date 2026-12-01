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
<g class="fly"><path d="M30 76q14-14 40-8l-4 8q-18 2-30 6z" fill="${INK}"/><path d="M34 78q18 6 36-2" fill="none" stroke="${INK}" stroke-width="2.4" stroke-linecap="round"/><circle cx="52" cy="64" r="5" fill="#E5322D" stroke="${INK}" stroke-width="1.4"/><path d="M70 72q10-9 20-8m-8-5l3 6m-1-8l5 5" fill="none" stroke="${INK}" stroke-width="2.2" stroke-linecap="round"/><ellipse cx="96" cy="70" rx="8" ry="4.6" fill="${INK}"/><path d="M103 67l6-5m-3 7l8-2" stroke="${INK}" stroke-width="2.2" stroke-linecap="round" fill="none"/></g>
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
