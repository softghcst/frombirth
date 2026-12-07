// The Scrapbook landing page's stickers: the five supplied ones (assets/scrapbook/sticker-*.webp, cut from the supplied
// sticker sheet by scripts/build-scrapbook-assets.py). Each saved life is given one from its own save id, so the same
// life always wears the same sticker.

export const STICKER_IDS = ['star', 'rainbow', 'ball', 'flower', 'heart'];

/** A small, stable hash of a string (FNV-1a). */
export function hashOf(str) {
  let h = 2166136261;
  for (const ch of String(str)) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); }
  return h >>> 0;
}

/** The sticker for a saved life: the same one every time for the same save. */
export function stickerFor(slotId) {
  const id = STICKER_IDS[hashOf(slotId) % STICKER_IDS.length];
  return { id, src: `./assets/scrapbook/sticker-${id}.webp` };
}

// The little drawn icons on a life card's lines (a calendar for the age, a money bag for the money), in the card's ink.
const icon = (body) => `<svg class="sb-ico" viewBox="0 0 20 20" aria-hidden="true" focusable="false">${body}</svg>`;
export const CALENDAR = icon('<rect x="2.5" y="4" width="15" height="13.5" rx="2.5" fill="#FBE6D2" stroke="#8A5A6E" stroke-width="1.5"/>'
  + '<path d="M2.5 8.2h15" stroke="#8A5A6E" stroke-width="1.5"/><path d="M6.5 2.5v3M13.5 2.5v3" stroke="#8A5A6E" stroke-width="1.6" stroke-linecap="round"/>'
  + '<g fill="#C77B8E"><circle cx="6.5" cy="11.5" r="1"/><circle cx="10" cy="11.5" r="1"/><circle cx="13.5" cy="11.5" r="1"/><circle cx="6.5" cy="14.6" r="1"/><circle cx="10" cy="14.6" r="1"/></g>');
export const MONEY_BAG = icon('<path d="M7.2 5.6C4 8 2.6 11.4 3.2 14.3 3.8 17 6.4 18 10 18s6.2-1 6.8-3.7c.6-2.9-.8-6.3-4-8.7z" fill="#E9B04E" stroke="#8A5A22" stroke-width="1.4" stroke-linejoin="round"/>'
  + '<path d="M7.2 5.6 6 2.6c1.3.5 2.6.5 4 0 1.4.5 2.7.5 4 0l-1.2 3z" fill="#E9B04E" stroke="#8A5A22" stroke-width="1.4" stroke-linejoin="round"/>'
  + '<text x="10" y="15" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="7.5" fill="#7A4A16">$</text>');
