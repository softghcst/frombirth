// Special memories: the occasional journal moment that deserves a scrapbook card.
// Drawn from what the life already records: milestones (state.player.milestones, with their kind) and a few
// journal lines that are firsts in anyone's life. Routine lines stay plain text; this only dresses the big ones.
import { esc } from '../util.js';

/** Small scrapbook pieces. Their own warm paper palette, so they read the same on light and dark pages. */
const ART = {
  // A notebook page with a doodled star: school.
  notebook: `<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="12" y="8" width="40" height="50" rx="4" fill="#FFF9F1" stroke="#C9B3DD" stroke-width="1.6" transform="rotate(-4 32 33)"/>
    <g transform="rotate(-4 32 33)" stroke="#D8C7E8" stroke-width="1.2"><path d="M18 22h28M18 30h28M18 38h28M18 46h20"/></g>
    <path d="M20 8v50" stroke="#F2A28A" stroke-width="1.4" transform="rotate(-4 32 33)"/>
    <path d="m40 14 2.4 5 5.4.6-4 3.7 1.1 5.3-4.9-2.7-4.8 2.7 1-5.3-4-3.7 5.4-.6z" fill="#FFB699" stroke="#B76E58" stroke-width="1"/></svg>`,
  // A certificate with a rosette: graduation, qualifications.
  certificate: `<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="6" y="12" width="52" height="38" rx="3" fill="#FFF9F1" stroke="#C9B3DD" stroke-width="1.6" transform="rotate(3 32 31)"/>
    <g transform="rotate(3 32 31)"><rect x="10" y="16" width="44" height="30" rx="2" fill="none" stroke="#E2D2EF" stroke-width="1.2"/>
    <path d="M18 24h28M20 30h24M24 36h16" stroke="#9C84B5" stroke-width="1.6" stroke-linecap="round"/></g>
    <circle cx="46" cy="44" r="7" fill="#FFB699" stroke="#B76E58" stroke-width="1.2"/><path d="m42 50-2 8 4-2 2 4 1-8M50 50l2 8-4-2-2 4" fill="#7956A0"/></svg>`,
  // A ticket stub: a first job, a debut, a big break.
  ticket: `<svg viewBox="0 0 64 64" aria-hidden="true"><g transform="rotate(-8 32 32)"><path d="M6 20h52v8a4 4 0 0 0 0 8v8H6v-8a4 4 0 0 0 0-8z" fill="#FFD9C8" stroke="#B76E58" stroke-width="1.4"/>
    <path d="M44 21v22" stroke="#B76E58" stroke-width="1.2" stroke-dasharray="2 2.5"/>
    <path d="M12 28h26M12 34h20" stroke="#7956A0" stroke-width="1.8" stroke-linecap="round"/><circle cx="51" cy="32" r="3" fill="#7956A0"/></g></svg>`,
  // A pinned photograph: people, family, friendship.
  photo: `<svg viewBox="0 0 64 64" aria-hidden="true"><g transform="rotate(5 32 32)"><rect x="12" y="8" width="40" height="48" rx="2" fill="#FFF9F1" stroke="#C9B3DD" stroke-width="1.4"/>
    <rect x="16" y="12" width="32" height="32" fill="#E7DBF5"/><circle cx="27" cy="27" r="5" fill="#FFB699"/><circle cx="38" cy="29" r="4.2" fill="#BA97DF"/>
    <path d="M18 44c2-7 6-10 9-10s6 3 8 7c1-3 3-5 5-5s5 3 6 8z" fill="#9C84B5"/></g><rect x="27" y="4" width="12" height="6" rx="1" fill="#F2C9B5" opacity=".9" transform="rotate(-6 33 7)"/></svg>`,
  // A sealed letter: love, marriage, the big promises.
  letter: `<svg viewBox="0 0 64 64" aria-hidden="true"><g transform="rotate(-5 32 32)"><rect x="8" y="16" width="48" height="34" rx="3" fill="#FFF9F1" stroke="#C9B3DD" stroke-width="1.6"/>
    <path d="m9 18 23 18 23-18" fill="none" stroke="#C9B3DD" stroke-width="1.6"/>
    <path d="M32 44c-5-3.6-8-6.2-8-9.2a4 4 0 0 1 8-1.3 4 4 0 0 1 8 1.3c0 3-3 5.6-8 9.2z" fill="#F38C93" stroke="#B4505C" stroke-width="1"/></g></svg>`,
  // A ribbon medal: awards, honors, the top of a profession.
  medal: `<svg viewBox="0 0 64 64" aria-hidden="true"><path d="m22 6 10 20 10-20h-7l-3 6-3-6z" fill="#BA97DF" stroke="#7956A0" stroke-width="1.2"/>
    <circle cx="32" cy="40" r="15" fill="#FFD27A" stroke="#B8862F" stroke-width="1.6"/><circle cx="32" cy="40" r="10" fill="none" stroke="#B8862F" stroke-width="1.2"/>
    <path d="m32 33 2 4.2 4.6.5-3.4 3.1 1 4.5-4.2-2.4-4.2 2.4 1-4.5-3.4-3.1 4.6-.5z" fill="#FFF3D6"/></svg>`,
  // A postcard with a stamp: moves, journeys, the times.
  postcard: `<svg viewBox="0 0 64 64" aria-hidden="true"><g transform="rotate(4 32 32)"><rect x="6" y="14" width="52" height="36" rx="3" fill="#FFF9F1" stroke="#C9B3DD" stroke-width="1.6"/>
    <path d="M34 20v24" stroke="#E2D2EF" stroke-width="1.2"/><path d="M38 32h14M38 38h12" stroke="#9C84B5" stroke-width="1.6" stroke-linecap="round"/>
    <rect x="44" y="18" width="10" height="10" fill="#FFB699" stroke="#B76E58" stroke-dasharray="1.5 1.2"/>
    <path d="M10 40c4-8 8-12 11-12s5 6 9 6" fill="none" stroke="#7956A0" stroke-width="1.8" stroke-linecap="round"/><circle cx="16" cy="22" r="3" fill="#FFD27A"/></g></svg>`,
  // A folded newspaper clipping: the headlines a life makes.
  clipping: `<svg viewBox="0 0 64 64" aria-hidden="true"><g transform="rotate(-3 32 32)"><path d="M10 10h44v44H10z" fill="#FFF9F1" stroke="#C9B3DD" stroke-width="1.6"/>
    <path d="M15 17h34" stroke="#5A4470" stroke-width="3.2"/><path d="M15 25h16M15 30h16M15 35h16M15 40h16M15 45h12" stroke="#B9A6CD" stroke-width="1.4"/>
    <rect x="35" y="24" width="14" height="14" fill="#E7DBF5"/></g></svg>`,
};

const KIND_ART = { education: 'certificate', career: 'ticket', fame: 'medal', family: 'letter', life: 'postcard', era: 'postcard', money: 'ticket', crime: 'clipping', digital: 'photo', personal: 'photo' };
const KIND_LABEL = { education: 'A milestone in learning', career: 'A working life', fame: 'In the spotlight', family: 'Family', life: 'A turning point', era: 'The times', money: 'A money milestone', crime: 'On the record', digital: 'Online', personal: 'Just for you' };

// Firsts and big days, recognized in a journal line. Each gives a card, its art and a small caption.
const LINES = [
  [/\b(first day (of|at) (school|kindergarten|nursery|preschool|primary|elementary)|started (school|kindergarten|primary school|elementary school))\b/i, 'notebook', 'First day of school'],
  [/\bhas become your best friend\b|\byour first (real )?friend\b|\bbecame (best )?friends\b/i, 'photo', 'A friendship'],
  [/\b(you graduated|graduated from|completed your (degree|apprenticeship|doctorate))\b/i, 'certificate', 'Graduation'],
  [/\b(fell in love|you are in love|said yes|you got engaged|you were married|you married|wedding day)\b/i, 'letter', 'Love'],
  [/\b(was born|were born)\b.*\b(your (son|daughter|child|twins|baby))|\byour (son|daughter|baby|twins)\b.*\b(was|were) born\b/i, 'photo', 'A new arrival'],
  [/\b(won|awarded|received) (the |an? )?(award|prize|medal|trophy|grand prize|title)\b/i, 'medal', 'An honor'],
];

/** The memory a journal line makes, if it is one of life's firsts or big days. */
export function lineMemory(entry) {
  if (!entry?.text || entry.tone === 'bad') return null;
  for (const [re, art, label] of LINES) if (re.test(entry.text)) return { art, label };
  return null;
}

/** The milestones of one age, in the order they happened, that are the player's to see. */
export function milestonesAt(p, age) {
  return (p.milestones ?? []).filter((m) => m.age === age && m.kind !== 'health' && (!m.private || m.shared));
}

/** A journal line, dressed as a memory card. */
export function lineMemoryHtml(entry, mem, extra = '') {
  return `<div class="memory${extra}" data-memory="${mem.art}">
    <div class="memory-art">${ART[mem.art]}</div>
    <div class="memory-body"><span class="memory-label">${esc(mem.label)}</span><p class="memory-text">${esc(entry.text)}</p></div>
  </div>`;
}

/** A milestone, as a memory card. */
export function milestoneHtml(m) {
  const art = KIND_ART[m.kind] ?? 'photo';
  return `<div class="memory milestone" data-memory="${art}">
    <div class="memory-art">${ART[art]}</div>
    <div class="memory-body"><span class="memory-label">${esc(KIND_LABEL[m.kind] ?? 'A memory')}</span><p class="memory-text">${esc(m.text)}</p></div>
  </div>`;
}

export const memoryArt = (name) => ART[name] ?? '';

// The turning-point keepsake: a vintage airmail postcard, for each milestone the life itself marks as a turning point
// (kind 'life': a birth, a move abroad, coming out, a place of one's own...). Only its words come from the save; the
// stamp, postmark, wax seal and sketch are decoration, the same for everyone, so nothing is claimed that did not happen.
const SPRIG = '<svg class="tp-sprig" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20C9 15 13 10 19 5" fill="none" stroke="#7C8C48" stroke-width="1.5" stroke-linecap="round"/><path d="M9 15.5c-2.6.2-3.8-1.4-4-3.2 2.6-.2 3.8 1.4 4 3.2zM12.2 11.6c-.4-2.6 1-4 2.8-4.4.4 2.6-1 4-2.8 4.4zM11.6 12.6c2.6-.6 4.2.6 4.8 2.4-2.6.6-4.2-.6-4.8-2.4zM15.6 8.2c-.6-2.4.6-3.8 2.2-4.4.6 2.4-.6 3.8-2.2 4.4z" fill="#8FA25A"/></svg>';
// A stamp: hills under a sun, a little house; a perforated edge from the CSS.
const STAMP = `<svg viewBox="0 0 48 56" aria-hidden="true"><rect width="48" height="56" fill="#F7E7CF"/><rect x="4" y="4" width="40" height="48" fill="#BFD3E0"/>
  <circle cx="33" cy="15" r="6" fill="#F3C25F"/><path d="M4 38c7-8 13-11 20-7s12 1 20-4v25H4z" fill="#8FA25A"/><path d="M4 45c9-6 17-6 24-2s11 2 16-1v10H4z" fill="#6E8240"/>
  <path d="M13 34v-7l6-5 6 5v7z" fill="#E8D3B5" stroke="#7A4A3A" stroke-width="1"/><path d="M11.5 27.5 19 21l7.5 6.5" fill="none" stroke="#A0453A" stroke-width="1.6" stroke-linejoin="round"/><rect x="17.5" y="29" width="3" height="5" fill="#7A4A3A"/>
  <text x="24" y="51" text-anchor="middle" font-family="Georgia, serif" font-size="5" fill="#5B3A44">POST</text></svg>`;
// The postmark: a ring and wavy cancel lines.
const POSTMARK = '<svg class="tp-postmark" viewBox="0 0 70 30" aria-hidden="true" fill="none" stroke="#8C6A72" stroke-width="1.3" stroke-linecap="round" opacity=".75"><circle cx="15" cy="15" r="11"/><circle cx="15" cy="15" r="7.5" stroke-dasharray="2 2"/><path d="M30 8c5-3 9 3 14 0s9 3 14 0 8 3 12 0M30 15c5-3 9 3 14 0s9 3 14 0 8 3 12 0M30 22c5-3 9 3 14 0s9 3 14 0 8 3 12 0"/></svg>';
// A burgundy wax seal with a heart, tied with a twine bow.
const SEAL = `<svg class="tp-seal" viewBox="0 0 96 70" aria-hidden="true">
  <g fill="none" stroke="#B88A55" stroke-width="2" stroke-linecap="round"><path d="M10 30c10-10 22-10 34 2"/><path d="M52 34c12-12 24-12 36-2"/>
  <path d="M42 36c-10 6-14 14-22 26"/><path d="M54 36c8 8 10 16 18 26"/><path d="M44 34c-14-12-24-14-28-6s10 10 28 6zM52 34c14-12 24-14 28-6s-10 10-28 6z"/></g>
  <path d="M48 10c4 0 6 3 10 3s7 2 8 6 3 6 2 10 1 7-2 10-4 6-8 6-6 3-10 3-6-3-10-3-7-2-8-6-3-6-2-10-1-7 2-10 4-6 8-6 6-3 10-3z" fill="#8E2E3C"/>
  <circle cx="48" cy="30" r="14" fill="#9E3545" stroke="#6E1F2B" stroke-width="1.2"/><circle cx="48" cy="30" r="10.5" fill="none" stroke="#C25A66" stroke-width="1" opacity=".7"/>
  <path d="M48 37c-5-3.4-7.6-6-7.6-8.8a3.8 3.8 0 0 1 7.6-1.2 3.8 3.8 0 0 1 7.6 1.2c0 2.8-2.6 5.4-7.6 8.8z" fill="none" stroke="#E7A3A9" stroke-width="1.6" stroke-linejoin="round"/>
  <path d="M40 20c3-3 7-4 10-3.5" stroke="#D97D88" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".7"/></svg>`;
// A sketch of rooftops and a steeple, in sepia ink: any town, not a particular one.
const SKETCH = `<svg class="tp-sketch" viewBox="0 0 120 80" aria-hidden="true" fill="none" stroke="#8A6E58" stroke-width="1.1" stroke-linecap="round" stroke-linejoin="round">
  <path d="M4 66c20-4 44-5 66-3s34 1 46-2" stroke-width="1.4"/><path d="M60 64V30l6-12 6 12v34M66 18V8M63 11h6M60 30h12"/><path d="M64 40h4v6h-4zM64 52h4v8h-4z"/>
  <path d="M22 64V46l10-9 10 9v18M22 46h20M28 52h3v4h-3zM34 52h3v4h-3z"/><path d="M42 64V50h18M44 54h4M50 54h4"/>
  <path d="M72 64V44l9-8 9 8v20M76 50h3v4h-3zM84 50h3v4h-3zM90 64V52h14v12M94 56h3M99 56h3"/><path d="M10 64V54l6-5 6 5"/>
  <path d="M8 70c10 1 20 2 30 1M50 72c14 1 30 1 44-1" stroke-dasharray="3 3" opacity=".7"/></svg>`;
// A few small flowers, tucked behind the card.
const POSY = `<svg class="tp-posy" viewBox="0 0 60 60" aria-hidden="true"><g stroke="#7C8C48" stroke-width="1.2" fill="none" stroke-linecap="round"><path d="M8 56c8-10 14-22 18-38M10 56c10-6 20-14 28-26M12 56c12-2 24-8 34-18"/></g>
  <g fill="#FFF8EA" stroke="#D2B48A" stroke-width=".8"><circle cx="26" cy="16" r="3.4"/><circle cx="38" cy="28" r="3.4"/><circle cx="46" cy="37" r="3"/><circle cx="20" cy="26" r="2.6"/><circle cx="32" cy="10" r="2.6"/></g>
  <g fill="#E9B949"><circle cx="26" cy="16" r="1.1"/><circle cx="38" cy="28" r="1.1"/><circle cx="46" cy="37" r="1"/><circle cx="20" cy="26" r=".9"/><circle cx="32" cy="10" r=".9"/></g></svg>`;

/** A turning-point milestone, as its airmail postcard. The text is the milestone's own words, however long. */
export function turningPointHtml(m) {
  return `<aside class="tp-card" role="note" aria-label="A turning point">
    ${SKETCH}${POSY}
    <div class="tp-post">
      <span class="tp-tape" aria-hidden="true"></span>
      <div class="tp-inner">
        <p class="tp-kicker">${SPRIG}<span>A Turning Point</span>${SPRIG}</p>
        <p class="tp-text">${esc(m.text)}</p>
        <svg class="tp-flourish" viewBox="0 0 120 12" aria-hidden="true"><path d="M2 6c18 4 34 4 48-1M70 5c14 5 30 5 48 1" fill="none" stroke="#9B6B7A" stroke-width="1.2" stroke-linecap="round"/><path d="M60 10c-3-2-5-3.6-5-5.4a2.4 2.4 0 0 1 5-.8 2.4 2.4 0 0 1 5 .8c0 1.8-2 3.4-5 5.4z" fill="none" stroke="#9B6B7A" stroke-width="1.2"/></svg>
      </div>
      <span class="tp-stamp" aria-hidden="true">${STAMP}</span>
      ${POSTMARK}
      ${SEAL}
    </div>
  </aside>`;
}
