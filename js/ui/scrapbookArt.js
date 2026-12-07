// The Scrapbook landing page's artwork (assets/scrapbook/, prepared from the supplied pictures by
// scripts/build-scrapbook-assets.py, which also writes where each piece sits: css/scrapbook-art.css).

export const ART = './assets/scrapbook/';

/** A decorative picture: no text, no part in the reading order, never in the way of a tap. */
export const deco = (file, cls, w, h) => `<img class="sb-deco ${cls}" src="${ART}${file}" width="${w}" height="${h}" alt="" aria-hidden="true" decoding="async" draggable="false">`;

/** A piece's own picture (its words and drawings are part of it), behind whatever the game draws on it. */
export const art = (file, w, h, alt = '') => `<img class="sb-art" src="${ART}${file}" width="${w}" height="${h}" alt="${alt}"${alt ? '' : ' aria-hidden="true"'} decoding="async" draggable="false">`;

/** How many saved lives the page itself shows; the rest are in the More Lives album. */
export const LIVES_ON_PAGE = 3;

/**
 * The three places for a life on the page, top to bottom: each has its own paper (they are cut to sit one above the
 * other, the last one above the page's own bottom layers) and its own stickers and doodles.
 */
export const PLACES = [
  { paper: 'top', file: 'card-top.webp', w: 1200, h: 343,
    deco: [['sticker-flower.webp', 'sb-st-flower', 220, 298], ['sticker-star.webp', 'sb-st-star', 220, 213], ['doodle-heart-1.webp', 'sb-doodle', 160, 111]] },
  { paper: 'middle', file: 'card-middle.webp', w: 1200, h: 258,
    deco: [['sticker-rainbow.webp', 'sb-st-rainbow', 320, 217], ['doodle-heart-2.webp', 'sb-doodle', 160, 102]] },
  { paper: 'bottom', file: 'card-bottom.webp', w: 1200, h: 273,
    deco: [['sticker-ball.webp', 'sb-st-ball', 240, 238], ['doodle-heart-3.webp', 'sb-doodle sb-doodle-3', 160, 127]] },
];

/** The papers of the album's cards (More Lives, Past Lives), in turn. */
export const ALBUM_PAPERS = [
  { paper: 'rose', file: 'card-rose.webp', w: 1200, h: 336, deco: [] },
  { paper: 'blue', file: 'card-blue.webp', w: 1200, h: 345, deco: [] },
];

/** The little pictures beside a life's age and its money. */
export const CALENDAR = `<img class="sb-ico" src="${ART}icon-calendar.webp" width="96" height="89" alt="" aria-hidden="true" draggable="false">`;
export const MONEY_BAG = `<img class="sb-ico" src="${ART}icon-money.webp" width="96" height="95" alt="" aria-hidden="true" draggable="false">`;
