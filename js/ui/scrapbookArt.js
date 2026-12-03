// The scrapbook landing page's artwork (js/ui/screens/title.js, css/scrapbook.css): a family album's keepsakes drawn
// as small inline SVGs. They are a hillside neighborhood at sunset (or under the stars, in dark mode), two snapshots,
// a child's crayon drawings, tape, flowers, leaves, crayons and the little stickers on the save cards. All of it is
// decoration (aria-hidden), apart from every button and word, and none of it is a picture of text. No imports and
// nothing random: the same page draws the same way every time, and a card's sticker comes from its save's id.

const svg = (viewBox, body, cls = '', par = '') => `<svg class="${cls}" viewBox="${viewBox}"${par ? ` preserveAspectRatio="${par}"` : ''} aria-hidden="true" focusable="false">${body}</svg>`;

/** A small string hash (FNV-1a), for choosing a card's sticker from its save's id. */
export function hashOf(str) {
  let h = 0x811c9dc5;
  for (let i = 0; i < String(str).length; i++) { h ^= String(str).charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
  return h;
}

// ---------- The neighborhood behind the logo ----------

const DAY = { sky: ['#B7A2DF', '#D8B1DB', '#F6C9B8', '#FCE3BC'], glow: '#FFF4C8', cloud: '#FFF6EA', city: '#B8A7D2', far: '#B9B6DE', mid: '#A9C795', near: '#86B474', front: '#79A867',
  path: '#EEDDB4', tree: '#5F9B5A', tree2: '#78B064', trunk: '#8A5A3B', wall: '#FFF2DE', wall2: '#F7DCC0', roof: '#D97A5F', roof2: '#B9667B', win: '#8EB4D6', door: '#A0674B' };
const NIGHT = { sky: ['#1D1640', '#33245E', '#5A3A78', '#7E4E78'], glow: '#F6E7C8', cloud: '#6A5488', city: '#3E2F63', far: '#463C73', mid: '#3D5A4E', near: '#34503F', front: '#2E4838',
  path: '#7D6E62', tree: '#2D4A36', tree2: '#3A5C40', trunk: '#4A3528', wall: '#CFC1D8', wall2: '#B7A6C4', roof: '#7A4A5C', roof2: '#674263', win: '#FFD37A', door: '#5A3D3A' };

function house(x, y, s, c, roof, wall = c.wall) {
  // A small cottage: walls, a pitched roof, a door and two windows (lit at night).
  return `<g transform="translate(${x} ${y}) scale(${s})">
    <path d="M-14 0V-16H14V0Z" fill="${wall}"/><path d="M-18 -15 0 -30 18 -15Z" fill="${roof}"/>
    <rect x="-3" y="-9" width="6" height="9" rx="1" fill="${c.door}"/><rect x="-11" y="-12" width="5" height="5" rx=".8" fill="${c.win}"/><rect x="6" y="-12" width="5" height="5" rx=".8" fill="${c.win}"/></g>`;
}
const tree = (x, y, s, c, alt) => `<g transform="translate(${x} ${y}) scale(${s})"><rect x="-1.6" y="-8" width="3.2" height="9" rx="1" fill="${c.trunk}"/>
  <circle cx="0" cy="-14" r="9" fill="${alt ? c.tree2 : c.tree}"/><circle cx="-6" cy="-10" r="6" fill="${alt ? c.tree2 : c.tree}"/><circle cx="6" cy="-10" r="6" fill="${alt ? c.tree : c.tree2}"/></g>`;
const cloud = (x, y, s, c) => `<g transform="translate(${x} ${y}) scale(${s})" fill="${c.cloud}" opacity=".9"><ellipse cx="0" cy="0" rx="24" ry="9"/><circle cx="-8" cy="-6" r="9"/><circle cx="6" cy="-9" r="11"/><circle cx="17" cy="-3" r="7"/></g>`;

/** The hillside neighborhood: a sunset by day, a starry evening in dark mode. */
export function landscape(night = false) {
  const c = night ? NIGHT : DAY;
  const id = night ? 'n' : 'd';
  const stars = night ? [[40, 30], [96, 18], [150, 44], [210, 14], [330, 26], [386, 52], [440, 20], [470, 60], [20, 80], [262, 40]]
    .map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? 1.1 : 1.7}" fill="#FFF1C9" opacity="${i % 2 ? 0.7 : 0.95}"/>`).join('') : '';
  const windows = night ? [[352, 157], [362, 166], [384, 150], [398, 160], [408, 170], [342, 172]].map(([x, y]) => `<rect x="${x}" y="${y}" width="2.4" height="3" fill="#FFD37A" opacity=".85"/>`).join('') : '';
  return svg('0 0 480 300', `
    <defs><linearGradient id="sb-sky-${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${c.sky[0]}"/><stop offset=".42" stop-color="${c.sky[1]}"/><stop offset=".72" stop-color="${c.sky[2]}"/><stop offset="1" stop-color="${c.sky[3]}"/></linearGradient>
      <radialGradient id="sb-glow-${id}" cx=".5" cy=".62" r=".42"><stop offset="0" stop-color="${c.glow}" stop-opacity="${night ? 0.35 : 0.95}"/><stop offset="1" stop-color="${c.glow}" stop-opacity="0"/></radialGradient></defs>
    <rect width="480" height="300" fill="url(#sb-sky-${id})"/><rect width="480" height="300" fill="url(#sb-glow-${id})"/>${stars}
    ${night ? '<circle cx="404" cy="62" r="13" fill="#FBEFD0"/><circle cx="398" cy="58" r="12" fill="#5A3A78" opacity=".9"/>' : ''}
    ${cloud(64, 70, 1.2, c)}${cloud(410, 92, 1, c)}${cloud(150, 118, 0.7, c)}${cloud(318, 40, 0.8, c)}
    <g fill="${c.city}"><rect x="336" y="150" width="12" height="44"/><rect x="350" y="138" width="10" height="56"/><path d="M362 194V130l6-8 6 8v64z"/><rect x="376" y="146" width="14" height="48"/><rect x="392" y="158" width="11" height="36"/><rect x="405" y="150" width="9" height="44"/><circle cx="368" cy="120" r="5"/></g>${windows}
    <path d="M0 196C60 170 120 176 170 188 230 202 290 168 360 176 410 182 450 170 480 176V300H0Z" fill="${c.far}"/>
    <path d="M0 214C50 200 110 198 160 208 220 220 270 198 330 196 390 194 440 206 480 200V300H0Z" fill="${c.mid}"/>
    ${house(334, 205, 0.9, c, c.roof)}${house(372, 200, 1.05, c, c.roof2, c.wall2)}${house(410, 204, 0.85, c, c.roof)}${house(92, 214, 0.8, c, c.roof2)}
    ${tree(300, 208, 0.9, c)}${tree(446, 206, 1, c, true)}${tree(56, 214, 0.85, c, true)}${tree(126, 212, 0.7, c)}
    <path d="M0 238C70 224 140 230 200 236 260 242 320 226 400 228 440 229 465 236 480 236V300H0Z" fill="${c.near}"/>
    <path d="M236 300C240 280 262 266 300 256 340 246 372 238 400 228" fill="none" stroke="${c.path}" stroke-width="7" stroke-linecap="round" opacity=".85"/>
    ${tree(24, 246, 1.1, c)}${tree(462, 244, 1.2, c, true)}${tree(180, 244, 0.8, c, true)}
    <path d="M0 262C80 252 160 258 240 262 320 266 400 254 480 258V300H0Z" fill="${c.front}"/>`, `sb-scene-art ${night ? 'sb-night' : 'sb-day'}`, 'xMidYMax slice');
}

// ---------- Snapshots and a child's drawings ----------

/** A photo of an old-fashioned house with a picket fence, framed as a snapshot. */
export const housePhoto = () => svg('0 0 100 100', `
  <rect width="100" height="100" fill="#FFFDF7"/><rect x="6" y="6" width="88" height="70" fill="#BFD9EE"/>
  <circle cx="78" cy="20" r="7" fill="#FFE7A6"/><ellipse cx="30" cy="18" rx="12" ry="5" fill="#fff" opacity=".85"/>
  <path d="M6 58C30 50 60 52 94 56V76H6Z" fill="#8DBB75"/>
  <circle cx="22" cy="40" r="13" fill="#6E9F58"/><circle cx="14" cy="47" r="9" fill="#5E8F4C"/><rect x="20" y="48" width="4" height="12" fill="#86593A"/>
  <path d="M38 60V40H76V60Z" fill="#F4EEE2"/><path d="M34 41 57 26 80 41Z" fill="#8A6F87"/><rect x="66" y="27" width="5" height="9" fill="#9A6E5A"/>
  <rect x="53" y="47" width="8" height="13" fill="#7F5B4A"/><rect x="42" y="45" width="7" height="7" fill="#8EB4D6"/><rect x="65" y="45" width="7" height="7" fill="#8EB4D6"/>
  <g fill="#FFFDF7" stroke="#D8CFC0" stroke-width=".6">${[8, 15, 22, 29, 82, 89].map((x) => `<path d="M${x} 74V64l2.5-3 2.5 3V74Z"/>`).join('')}<rect x="6" y="67" width="28" height="2.4"/><rect x="80" y="67" width="14" height="2.4"/></g>`);

/** A parent, a child and another parent, against a sunset, framed as a snapshot. */
export const familyPhoto = () => svg('0 0 100 100', `
  <defs><linearGradient id="sb-sun" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8E7BC0"/><stop offset=".5" stop-color="#F09A8A"/><stop offset="1" stop-color="#FFD39A"/></linearGradient></defs>
  <rect width="100" height="100" fill="#FFFDF7"/><rect x="6" y="6" width="88" height="70" fill="url(#sb-sun)"/>
  <circle cx="50" cy="56" r="11" fill="#FFE6A8"/><path d="M6 62C30 58 70 58 94 62V76H6Z" fill="#7C5A7A"/>
  <g fill="#3E2A3E"><circle cx="31" cy="44" r="6"/><path d="M23 76V58c0-6 4-9 8-9s8 3 8 9v18Z"/>
    <circle cx="50" cy="55" r="4.4"/><path d="M44 76V64c0-4 3-6 6-6s6 2 6 6v12Z"/>
    <circle cx="69" cy="45" r="5.6"/><path d="M61 76V59c0-6 4-9 8-9s8 3 8 9v17Z"/><path d="M64 41c2-6 9-6 11 0 2 5 0 10-1 12h-2c1-4 1-8-2-10s-5 0-6-2Z"/></g>
  <path d="M46 86c0-2 2-3 4-1 2-2 4-1 4 1 0 2-4 4-4 4s-4-2-4-4Z" fill="#E57C8C"/>`);

/** A child's crayon drawing on lined notebook paper: a smiling sun, a family holding hands, hearts. */
export const familyDoodle = () => svg('0 0 120 100', `
  <rect width="120" height="100" fill="#FFFEF8"/>${[22, 34, 46, 58, 70, 82, 94].map((y) => `<path d="M0 ${y}H120" stroke="#B9CDE6" stroke-width=".7"/>`).join('')}
  <path d="M14 0V100" stroke="#EFA3A8" stroke-width=".8"/>
  <path d="M0 6l4 3 4-3 4 3 4-3 4 3 4-3 4 3 4-3 4 3 4-3 4 3 4-3 4 3 4-3 4 3 4-3 4 3 4-3 4 3 4-3 4 3 4-3 4 3 4-3 4 3 4-3 4 3 4-3 4 3V0H0Z" fill="#F4E3C9" opacity=".7"/>
  <g stroke="#F2B21C" stroke-width="2" stroke-linecap="round" fill="none"><circle cx="34" cy="26" r="8" fill="#FFD95A"/>
    ${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => { const r = (a * Math.PI) / 180; return `<path d="M${(34 + 11 * Math.cos(r)).toFixed(1)} ${(26 + 11 * Math.sin(r)).toFixed(1)}L${(34 + 15 * Math.cos(r)).toFixed(1)} ${(26 + 15 * Math.sin(r)).toFixed(1)}"/>`; }).join('')}</g>
  <g stroke="#7A4A2A" stroke-width="1.1" stroke-linecap="round" fill="none"><circle cx="31.5" cy="24.5" r=".6"/><circle cx="36.5" cy="24.5" r=".6"/><path d="M30.5 28q3.5 3 7 0"/></g>
  <g stroke="#4B3A6B" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" fill="none">
    <circle cx="62" cy="50" r="5.5"/><path d="M62 55.5V72M62 72l-5 10M62 72l5 10M62 60l-8 7M62 60l9 6"/>
    <circle cx="80" cy="58" r="4.2"/><path d="M80 62V74M80 74l-4 8M80 74l4 8M80 65l-8 1M80 65l8 1"/>
    <circle cx="98" cy="50" r="5.5"/><path d="M98 55.5V72M98 72l-5 10M98 72l5 10M98 60l-10 6M98 60l8 7"/><path d="M93 72h10l-2-12h-6Z" fill="#F3A6C0" stroke="#D86E92"/></g>
  <g fill="#F06C86">${[[22, 66, 1], [108, 30, 0.8], [46, 88, 0.7]].map(([x, y, s]) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 0c0-3 3-5 6-2 3-3 6-1 6 2 0 4-6 7-6 7S0 4 0 0Z"/>`).join('')}</g>`);

/** A child's crayon drawing of a house, with grass, a tree and a heart. */
export const houseDoodle = () => svg('0 0 110 90', `
  <rect width="110" height="90" fill="#FFFDF6"/>
  <g stroke-linecap="round" stroke-linejoin="round" fill="none">
    <path d="M8 76c10-3 20 2 30-1s22 2 32-1 22 2 32 0" stroke="#5DAA4A" stroke-width="3"/>
    ${[14, 26, 44, 60, 78, 94].map((x) => `<path d="M${x} 77l-2-6M${x + 3} 77l1-6" stroke="#5DAA4A" stroke-width="1.6"/>`).join('')}
    <path d="M36 74V44h38v30" stroke="#E7A53A" stroke-width="2.4" fill="#FFE39B"/><path d="M30 46 55 24 80 46Z" stroke="#D2503F" stroke-width="2.6" fill="#F07A5F"/>
    <path d="M50 74V58h10v16" stroke="#8A5232" stroke-width="2" fill="#C9875A"/><rect x="40" y="50" width="8" height="8" stroke="#4E7FC0" stroke-width="1.8" fill="#A9D0F5"/><rect x="63" y="50" width="8" height="8" stroke="#4E7FC0" stroke-width="1.8" fill="#A9D0F5"/>
    <path d="M18 24c4-8 14-8 18 0" stroke="#7CB2E8" stroke-width="2" opacity=".8"/><path d="M14 30c6-4 16-4 24 0" stroke="#7CB2E8" stroke-width="2" opacity=".6"/>
    <path d="M90 22c0-3 3-5 6-2 3-3 6-1 6 2 0 4-6 7-6 7s-6-3-6-7Z" stroke="#E2475F" stroke-width="1.8" fill="#F7A0B0"/></g>`);

// ---------- Small decorations ----------

/** A daisy cluster with leaves (for the corners of the page). */
export const daisies = () => svg('0 0 90 90', `
  <g fill="#8DB273"><path d="M16 80C10 62 14 44 30 36 24 52 24 66 16 80Z"/><path d="M60 86C64 70 76 60 88 60 80 70 72 80 60 86Z"/><path d="M40 88C34 74 36 62 46 54 46 66 44 78 40 88Z"/></g>
  ${[[34, 40, 13], [62, 58, 10], [20, 64, 8]].map(([x, y, r]) => `<g transform="translate(${x} ${y})">${Array.from({ length: 10 }, (_, i) => `<ellipse rx="${(r * 0.34).toFixed(1)}" ry="${r}" transform="rotate(${i * 36}) translate(0 ${-r * 0.75})" fill="#FFFDF7" stroke="#E6DCCB" stroke-width=".6"/>`).join('')}<circle r="${(r * 0.38).toFixed(1)}" fill="#F5C53A"/></g>`).join('')}`);
/** A sprig of sage leaves. */
export const leaves = () => svg('0 0 80 90', `<path d="M8 88C30 66 44 42 56 6" stroke="#7E9C68" stroke-width="2" fill="none" stroke-linecap="round"/>
  ${[[22, 70, -40], [30, 58, 30], [38, 44, -36], [46, 32, 34], [52, 18, -30]].map(([x, y, a]) => `<ellipse cx="${x}" cy="${y}" rx="14" ry="6" transform="rotate(${a} ${x} ${y}) translate(${a < 0 ? -10 : 10} 0)" fill="${a < 0 ? '#9DBB84' : '#86A96E'}"/>`).join('')}`);
/** Three crayons, lying at an angle. */
export const crayons = () => svg('0 0 140 60', [['#8E5BB5', 10], ['#E2675A', 22], ['#F0A93C', 34]].map(([col, y], i) => `<g transform="translate(${8 + i * 6} ${y}) rotate(-16)">
  <rect x="10" y="0" width="96" height="12" rx="2" fill="${col}"/><rect x="24" y="0" width="6" height="12" fill="#000" opacity=".14"/><rect x="84" y="0" width="6" height="12" fill="#000" opacity=".14"/>
  <path d="M10 0 0 6 10 12Z" fill="${col}"/><path d="M3.2 4.2 0 6 3.2 7.8Z" fill="#000" opacity=".35"/><rect x="10" y="2" width="96" height="2" fill="#fff" opacity=".25"/></g>`).join(''));
/** A paper clip. */
export const paperclip = () => svg('0 0 24 56', '<path d="M17 18v24a6 6 0 0 1-12 0V12a4.5 4.5 0 0 1 9 0v28a2.5 2.5 0 0 1-5 0V18" fill="none" stroke="#B9A06A" stroke-width="2.6" stroke-linecap="round"/>');
/** A few drawn lines, as if radiating from something. */
export const sparkle = (cls = '') => svg('0 0 24 24', '<g stroke="#F2B634" stroke-width="2.6" stroke-linecap="round"><path d="M12 7l5-4M13 12h8M12 17l5 4"/></g>', cls);
/** A pencil, at an angle. */
export const pencil = () => svg('0 0 40 80', `<g transform="rotate(28 20 40)"><rect x="13" y="6" width="14" height="52" rx="2" fill="#F7C548" stroke="#3B2440" stroke-width="2"/>
  <path d="M13 58h14l-7 16Z" fill="#F4DDB4" stroke="#3B2440" stroke-width="2" stroke-linejoin="round"/><path d="M18 69h4l-2 5Z" fill="#3B2440"/>
  <rect x="13" y="2" width="14" height="8" rx="2" fill="#E9A0B4" stroke="#3B2440" stroke-width="2"/><path d="M20 12v44" stroke="#E2A730" stroke-width="2"/></g>`);
/** A friendly die, drawn in ink. */
export const die = () => svg('0 0 48 48', `<g stroke="#2A1530" stroke-width="2.6" stroke-linejoin="round">
  <path d="M24 4 42 13v21L24 44 6 34V13z" fill="#FFF7EC"/><path d="M6 13 24 22 42 13" fill="none"/><path d="M24 22v22" fill="none"/>
  <path d="M24 4 42 13 24 22 6 13z" fill="#FFFDF8"/><path d="M24 22 42 13v21L24 44z" fill="#F2E3D2"/></g>
  <g fill="#2A1530"><ellipse cx="24" cy="13" rx="2.6" ry="1.6"/><circle cx="11" cy="21" r="2"/><circle cx="18.5" cy="32" r="2"/><circle cx="14.6" cy="26.6" r="2"/>
  <circle cx="30" cy="27" r="2"/><circle cx="36" cy="22" r="2"/><circle cx="30" cy="36.5" r="2"/><circle cx="36" cy="31.5" r="2"/></g>`);
/** A colorful globe. */
export const globe = () => svg('0 0 40 40', `<circle cx="20" cy="20" r="17" fill="#5FA8E0" stroke="#2E4A73" stroke-width="2"/>
  <path d="M10 10c4 0 6 3 9 3s4 4 1 6-6 1-7 5-5 4-7 1c-2-4-1-11 4-15ZM24 6c3 2 7 3 9 7-3 1-5-1-7 1s-1 5 2 6 4 4 2 8c-2 3-5 4-6 1s-3-4-1-7-3-4-2-8 1-6 3-8Z" fill="#7CC36A"/>
  <ellipse cx="14" cy="12" rx="5" ry="2.4" fill="#fff" opacity=".35" transform="rotate(-30 14 12)"/>`);
/** A purple gear. */
export const gear = () => svg('0 0 40 40', `<g transform="translate(20 20)">${Array.from({ length: 8 }, (_, i) => `<rect x="-4" y="-18" width="8" height="9" rx="2" transform="rotate(${i * 45})" fill="#8A5FB0" stroke="#4A2A63" stroke-width="1.6"/>`).join('')}
  <circle r="12.5" fill="#8A5FB0" stroke="#4A2A63" stroke-width="2"/><circle r="5.5" fill="#F3EEDC" stroke="#4A2A63" stroke-width="2"/></g>`);
/** A cloud outline, for the sync note. */
export const cloudIcon = () => svg('0 0 32 22', '<path d="M8 19h17a5.5 5.5 0 0 0 .6-11A8 8 0 0 0 10.5 6 6.5 6.5 0 0 0 8 19Z" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>');
/** A little calendar, for a card's age line. */
export const calendar = () => svg('0 0 20 20', '<rect x="2.5" y="4" width="15" height="13" rx="2.4" fill="#FFF8EE" stroke="#8C6A86" stroke-width="1.5"/><path d="M2.5 8h15M6.5 2.5v3M13.5 2.5v3" stroke="#8C6A86" stroke-width="1.5" stroke-linecap="round"/><g fill="#C98DA0"><circle cx="7" cy="11.5" r="1"/><circle cx="10" cy="11.5" r="1"/><circle cx="13" cy="11.5" r="1"/><circle cx="7" cy="14.3" r="1"/></g>');
/** A money bag, for a card's money line. */
export const moneyBag = () => svg('0 0 20 20', '<path d="M7 3.5h6l-1.6 3h-2.8Z" fill="#D8A14A" stroke="#8A5B23" stroke-width="1.2" stroke-linejoin="round"/><path d="M8.6 6.5h2.8c4 2.2 6 5.4 5.4 8.4-.5 2.4-3 3.3-6.8 3.3s-6.3-.9-6.8-3.3c-.6-3 1.4-6.2 5.4-8.4Z" fill="#F0C060" stroke="#8A5B23" stroke-width="1.2"/><text x="10" y="15.4" text-anchor="middle" font-size="7" font-weight="800" fill="#7A4E1C" font-family="sans-serif">$</text>');
/** A wreath of a bird, for the past lives. */
export const dove = () => svg('0 0 20 20', '<path d="M3 11c3 0 5-2 6-5 1 3 3 4 6 4l2-2-1 4c-1 3-4 5-8 5-2 0-4-1-5-3l2-1Z" fill="#FFFDF7" stroke="#8C6A86" stroke-width="1.3" stroke-linejoin="round"/>');

// ---------- Stickers for the save cards ----------

const STICKERS = {
  star: '<path d="M20 4l4.6 9.6 10.4 1.4-7.6 7.2 1.9 10.4L20 27.6l-9.3 5 1.9-10.4L5 15l10.4-1.4Z" fill="#FFCF4A" stroke="#C98A12" stroke-width="2" stroke-linejoin="round"/>',
  rainbow: '<g fill="none" stroke-width="3.4" stroke-linecap="round"><path d="M6 28a14 14 0 0 1 28 0" stroke="#E8605C"/><path d="M9.5 28a10.5 10.5 0 0 1 21 0" stroke="#F4B23E"/><path d="M13 28a7 7 0 0 1 14 0" stroke="#6CB86A"/><path d="M16.5 28a3.5 3.5 0 0 1 7 0" stroke="#5E9BD8"/></g><g fill="#fff" stroke="#C9C2D6" stroke-width="1"><ellipse cx="8" cy="30" rx="6" ry="3.6"/><ellipse cx="32" cy="30" rx="6" ry="3.6"/></g>',
  ball: '<circle cx="20" cy="20" r="14" fill="#fff" stroke="#2E2A33" stroke-width="2"/><path d="M20 13.5l5.6 4-2.1 6.6h-7l-2.1-6.6Z" fill="#2E2A33"/><path d="M20 13.5V7M25.6 17.5l6-2M23.5 24.1l3.8 5.2M16.5 24.1l-3.8 5.2M14.4 17.5l-6-2" stroke="#2E2A33" stroke-width="1.6"/>',
  flower: '<g transform="translate(20 18)">' + [0, 72, 144, 216, 288].map((a) => `<ellipse rx="5.4" ry="8" transform="rotate(${a}) translate(0 -7)" fill="#F59BC0" stroke="#D8618F" stroke-width="1.2"/>`).join('') + '<circle r="4.4" fill="#FFD54F" stroke="#D49A1C" stroke-width="1.2"/></g><path d="M20 26v12" stroke="#6E9F58" stroke-width="2"/>',
  heart: '<path d="M8 15c0-6 7-9 12-3 5-6 12-3 12 3 0 8-12 15-12 15S8 23 8 15Z" fill="#F47C93" stroke="#C94D68" stroke-width="2" stroke-linejoin="round"/>',
  sun: '<circle cx="20" cy="20" r="8" fill="#FFD95A" stroke="#E3A11E" stroke-width="2"/><g stroke="#F2B21C" stroke-width="2.4" stroke-linecap="round">' + [0, 45, 90, 135, 180, 225, 270, 315].map((a) => { const r = (a * Math.PI) / 180; return `<path d="M${(20 + 11.5 * Math.cos(r)).toFixed(1)} ${(20 + 11.5 * Math.sin(r)).toFixed(1)}L${(20 + 16 * Math.cos(r)).toFixed(1)} ${(20 + 16 * Math.sin(r)).toFixed(1)}"/>`; }).join('') + '</g>',
  kite: '<path d="M20 4l10 12-10 14-10-14Z" fill="#7FB8E6" stroke="#3E6E9C" stroke-width="2" stroke-linejoin="round"/><path d="M20 4v26M10 16h20" stroke="#3E6E9C" stroke-width="1.2"/><path d="M20 30c-2 3 2 4 0 7" stroke="#E8605C" stroke-width="1.6" fill="none"/>',
  plane: '<path d="M4 20 36 6 26 34l-6-10Z" fill="#FFFDF7" stroke="#6B5A8A" stroke-width="2" stroke-linejoin="round"/><path d="M20 24 36 6" stroke="#6B5A8A" stroke-width="1.6"/>',
};
export const STICKER_IDS = Object.keys(STICKERS);
/** The sticker on a save card, from its save's id: the same card always has the same one. */
export function stickerFor(slotId) {
  const id = STICKER_IDS[hashOf(slotId) % STICKER_IDS.length];
  return { id, svg: svg('0 0 40 40', STICKERS[id], `sb-sticker-art sb-sticker-${id}`) };
}
/** Which colored slip lies behind a card, and how it leans, from the save's id. */
export function slipFor(slotId) {
  const h = hashOf(`${slotId}:slip`);
  return { tone: ['peach', 'lilac', 'sage', 'sky', 'butter'][h % 5], lean: ((h >>> 3) % 5) - 2 };
}
