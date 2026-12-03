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
