// The in-game screen: identity header, stat meters, journal, year button,
// five-tab dock, and the loop that walks the player through queued scenarios.
import { openBirthTag, nameBabyModal, announceMultiples } from './birthTag.js';
import { graduationNotice } from './graduation.js';
import { birthdayOf, isoDate, longDate, dateNow } from '../engine/birthday.js';
import { watchTitles } from './titles.js';
import { forkGame } from '../save.js';
import { turningPoint, turningNote } from '../engine/turning.js';
import { store, player, country, prunePending, log } from '../state.js';
import { esc, fmtMoney } from '../util.js';
import { saveGame, pushUndo, popUndo, undoDepth, peekUndo } from '../save.js';
import { advanceTurn, ageText, nextTurnText, stepOf, monthOf } from '../engine/turns.js';
import { getEvent, resolveChoice, stillFits, renderText } from '../engine/eventEngine.js';
import { die } from '../engine/death.js';
import { educationLine } from '../engine/education.js';
import { styledName, standing } from '../engine/royalty.js';
import { ROYAL_RANKS } from '../data/royalty.js';
import { avatarSvg, dressOfPlayer } from './avatar.js';
import { syncMeters } from './meter.js';
import { eventModal, outcomeModal, confirmModal, openModal, pickModal } from './modals.js';
import { summarize } from '../engine/yearSummary.js';
import { idolWork } from '../engine/kpop.js';
import { portrait } from './tabs/people.js';
import { roleLabel } from '../engine/relationships.js';
import { TABS } from './tabs/index.js';
import { careerWaiting } from './tabs/work.js';
import { runJustice } from './justice.js';
import { openHealth } from './health/hub.js';
import { careWaiting, checkupDue, answerCheckup } from '../engine/health/index.js';
import { openMoney, drivingTest } from './tabs/holdings.js';
import * as vehicles from '../engine/vehicles.js';
import { bookAction } from '../engine/ledger.js';
import { openAnimalProfile } from './animals.js';
import { openAthleticsAt } from './sports.js';
import { icon } from './kit.js';
import { sectionize, show as showSection, SEP } from './sections.js';
import { lineMemory, lineMemoryHtml, milestonesAt, milestoneHtml, turningPointHtml } from './memories.js';
import { openSettings } from './settings.js';

/** Small line drawings for the header and the Life Snapshot. */
const PURSE = '<svg viewBox="0 0 32 32"><rect x="4" y="10" width="24" height="17" rx="4" fill="#C9725A" stroke="#7A3528" stroke-width="1.4"/><path d="M12 10V8a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" fill="none" stroke="#7A3528" stroke-width="1.6"/><path d="M4 16h24" stroke="#7A3528" stroke-width="1.2"/><rect x="14" y="14" width="4" height="5" rx="1" fill="#F2C38B" stroke="#7A3528" stroke-width="1"/></svg>';
const CAMERA = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M4 8h3l1.5-2h7L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><circle cx="12" cy="13" r="3.6"/><circle cx="18" cy="10.5" r=".5" fill="currentColor"/></svg>';
/** A line that is about winter (the season, snow) gets a small snowflake doodle beside it, and nothing else. */
/** Section headings on the tab screens, as paper strips in turn: peach, lavender, sage, gold (css/tabs.css). */
const LABEL_TONES = ['peach', 'lavender', 'sage', 'gold'];
const WINTER = /\b(winter|snow|snowed|snowy|snowfall|snowstorm|blizzard|frost)\b/i;

function occupationLine(p) {
  if (p.legal.incarceration) return 'Incarcerated';
  if (p.politics) return `${p.politics.title}${p.career.title && p.politics.tier < 2 ? ` · ${p.career.title}` : ''}`;
  const idol = idolWork(p);
  if (idol?.current) return idol.title;
  if (p.career.title) return p.career.title;
  if (p.royal && ROYAL_RANKS.includes(p.royal.rank) && (p.age >= 18 || !p.education.enrolled)) return standing(p);
  if (p.education.enrolled) return educationLine(p);
  if (p.career.retired) return 'Retired';
  if (p.age < 5) return p.age < 2 ? 'Infant' : 'Toddler';
  return p.age < 18 ? 'Not in school' : 'Unemployed';
}

/**
 * @param {HTMLElement} app
 * @param {{onExit:Function, onDeath:Function, onRestore:(state:object)=>void}} hooks
 */
/** The date `months` after a birthday: the age's own birthday, or a few months on ("March 14, 2026", "September 14"). */
function dayOfLife(p, age, months, withYear = true) {
  const b = birthdayOf(p);
  const m = b.m + months;
  return longDate(isoDate(p.birthYear + age + Math.floor(m / 12), m % 12, b.d), withYear);
}

export function mountGame(app, hooks) {
  watchTitles();
  let activeTab = null;
  /** The section open inside the tab (its title), or null for the tab's list. */
  let openSection = null;
  let busy = false;
  /** Set while the player is reading a line of the life story they came to from somewhere else. */
  let storyReturn = null;

  app.innerHTML = `
    <div class="game">
      <main class="stage" aria-label="Your life">
      <div class="idcard">
        <div class="avatar-frame"><div class="avatar" data-avatar></div></div>
        <div class="who"><h1 data-name></h1><p class="who-line" data-line1></p><p class="who-job"><span class="who-tag" data-line2></span></p></div>
        <button class="purse" data-purse aria-label="Open My Money"><span class="purse-ico" aria-hidden="true">${PURSE}</span><span class="purse-text"><span class="amount num" data-cash></span><span class="label">Money</span></span></button>
        <button class="icon-btn menu-btn" data-menu aria-label="Menu" aria-haspopup="dialog">${icon('menu')}</button>
      </div>
      <div class="sheet-area">
      <div class="journal" data-journal role="log" aria-live="polite" aria-label="Your life so far" tabindex="0"></div>
      <button class="story-back" data-story-back hidden></button>
      <section class="panel" data-panel aria-labelledby="panel-title" hidden>
        <div class="panel-head"><button class="icon-btn back-btn" data-panel-close aria-label="Back to your life">${icon('back')}</button>
          <h2 data-panel-title id="panel-title"></h2></div>
        <div class="panel-body" data-panel-body></div>
      </section>
      </div>
      </main>
      <footer class="dock">
        <div class="dock-info">
          <span class="snap-title"><span class="snap-cam" aria-hidden="true">${CAMERA}</span>Life Snapshot</span>
          <span class="dock-age num" data-dock-age></span>
          <button class="undo-btn" data-undo aria-label="Age down: take back the last year"><span class="undo-pill">${icon('undo')}<small>Age down</small></span></button>
        </div>
        <div class="dock-main">
          <div class="meters" data-meters></div>
          <button class="year-btn" data-year></button>
        </div>
        <nav aria-label="Sections">
          ${TABS.map((t) => `
            <button class="tab-btn" data-tab="${t.id}" aria-label="${esc(t.title)}">
              <svg viewBox="0 0 24 24" aria-hidden="true">${t.icon}</svg><span>${esc(t.short)}</span>
            </button>`).join('')}
        </nav>
      </footer>
    </div>`;

  const $ = (sel) => app.querySelector(sel);
  const journalEl = $('[data-journal]');
  const panelEl = $('[data-panel]');
  const panelBody = $('[data-panel-body]');
  const yearBtn = $('[data-year]');

  // Whatever the last action did to the player's money is written in the ledger before the life is saved.
  const persist = () => { if (player().alive) { bookAction(); saveGame(store.state); } };

  const tabApi = {
    /** Call after a tab action changes state. */
    changed() {
      // An action in a tab can be fatal; the obituary follows straight away.
      if (!player().alive && store.lastObituary) { closePanel(); return finish(store.lastObituary); }
      persist(); render();
      return undefined;
    },
    exitToTitle() { persist(); hooks.onExit(); },
    endLife() { closePanel(); finish(die('sudden unexplained causes')); },
    /**
     * Shows the line of the life story that tells one moment in an animal's life, with a way back to
     * wherever the player came from: the panel that was open is put back, then `onBack` restores the rest.
     */
    showStory(eventId, { label, onBack }) {
      storyReturn = { tab: activeTab, section: openSection, onBack };
      closePanel();
      const line = journalEl.querySelector(`[data-ev="${eventId}"]`);
      journalEl.querySelectorAll('.lit').forEach((x) => x.classList.remove('lit'));
      if (line) { line.classList.add('lit'); line.scrollIntoView({ block: 'center' }); }
      const btn = $('[data-story-back]');
      btn.textContent = `← ${label}`;
      btn.hidden = false;
    },
    /** Plays any scenes an action has queued (a sleepover's night), now rather than at the next turn. */
    async pending() { if (store.state.pendingEvents.length) await runPending(); render(); },
    /** Takes any open court case through to its verdict. */
    async justice() { busy = true; renderHeader(); await runJustice(tabApi); busy = false; render(); },
  };

  function renderHeader() {
    const p = player();
    const c = country();
    $('[data-avatar]').innerHTML = avatarSvg({
      age: p.age, gender: p.gender, appearance: p.appearance, seed: p.id, mood: p.stats.mood, label: `${p.firstName} ${p.lastName}`, ...dressOfPlayer(p),
    });
    $('[data-name]').textContent = p.flags.stageName && !p.royal ? p.flags.stageName : styledName(p); // a stage name is what the world calls you
    const line1 = $('[data-line1]');
    const ageNow = `Age ${ageText(p)}`;
    // A new age gets a brief glow, so the year turning over is felt without slowing anything down.
    if (line1.dataset.age && line1.dataset.age !== ageNow) { line1.classList.remove('aged'); void line1.offsetWidth; line1.classList.add('aged'); }
    line1.dataset.age = ageNow;
    line1.innerHTML = `<span class="age-pill">${esc(ageNow)}</span><span class="place">${esc(p.city)}, ${esc(c.name)} ${c.flag}</span>`;
    $('[data-line2]').textContent = occupationLine(p);
    const cashEl = $('[data-cash]');
    cashEl.textContent = fmtMoney(p.finance.cash, c);
    cashEl.classList.toggle('neg', p.finance.cash < 0);
    syncMeters($('[data-meters]'), [['Mood', p.stats.mood], ['Health', p.stats.health], ['Intellect', p.stats.intellect], ['Charm', p.stats.charm]]);
    $('[data-dock-age]').textContent = `${ageNow} · ${dateNow().slice(0, 4)}`;
    // Age up: an arrow, the words, and a badge with what comes next (the next age, or the season for shorter turns).
    const turn = nextTurnText();
    const next = turn.sub.replace(/^→\s*/, '');
    const toAge = /^\d+$/.test(next);
    const badgeWas = yearBtn.querySelector('.yb-badge')?.textContent;
    yearBtn.innerHTML = `${icon('up', 'yb-arrow')}<span class="yb-label">${esc(turn.label)}</span><small class="yb-badge${badgeWas && badgeWas !== next ? ' changed' : ''}">${esc(next)}</small>`;
    yearBtn.setAttribute('aria-label', `${turn.label}, to ${toAge ? `age ${next}` : next}`);
    yearBtn.disabled = busy || !p.alive;
    const undo = $('[data-undo]');
    undo.disabled = busy || !undoDepth(store.state.slotId);
    undo.hidden = p.age === 0 && !undoDepth(store.state.slotId);
    // With turns shorter than a year, undo takes back a turn, not a year.
    const byTurn = stepOf() !== 12 || monthOf() !== 0;
    undo.querySelector('small').textContent = byTurn ? 'Go back' : 'Age down';
    undo.setAttribute('aria-label', byTurn ? 'Go back: take back the last turn' : 'Age down: take back the last year');
  }

  let shownEntries = -1; // entries on screen at the last draw; newer ones fade in
  function renderJournal() {
    const p = player();
    const journal = store.state.journal;
    const fresh = shownEntries >= 0 && journal.length > shownEntries ? shownEntries : journal.length;
    let html = '';
    let age = -1;
    let month = 0;
    let memories = 0; // a few per age at most: memories stay special
    let usedArt = new Set();
    const closeAge = () => {
      if (age < 0) return;
      // The milestones of the year, as scrapbook cards, unless a line of the year already told it.
      for (const m of milestonesAt(p, age)) {
        // A turning point the life recorded (a 'life' milestone): its postcard, every one of them.
        if (m.kind === 'life') { html += turningPointHtml(m); continue; }
        if (memories >= 2) continue;
        const card = milestoneHtml(m);
        const art = card.match(/data-memory="([a-z]+)"/)[1];
        if (usedArt.has(art)) continue;
        usedArt.add(art);
        memories += 1;
        html += card;
      }
      html += '</section>';
    };
    journal.forEach((entry, i) => {
      if (entry.age !== age) {
        closeAge();
        age = entry.age;
        month = 0;
        memories = 0;
        usedArt = new Set();
        html += `<section class="age-block${i >= fresh ? ' fresh' : ''}"><h2 class="age-head"><span class="age-tag">Age ${age}</span> <small>${esc(dayOfLife(p, age, 0))}</small></h2>`;
      }
      // Turns shorter than a year: each part of the year under its own heading.
      if ((entry.month ?? 0) !== month) {
        month = entry.month ?? 0;
        if (month) html += `<h3 class="season-head">${month} months <small>${esc(dayOfLife(p, age, month, false))}${entry.kind === 'season' ? ` · ${esc(entry.text.replace(/\.$/, ''))}` : ''}</small></h3>`;
      }
      if (entry.kind === 'season') return; // the heading says it
      const enter = i >= fresh ? ` fresh" style="--i:${Math.min(i - fresh, 8)}` : '';
      // A line that tells a moment in an animal's life opens that animal's profile, at that memory.
      const link = entry.animal ? ` linked" data-animal="${esc(entry.animal.id)}" data-ev="${esc(entry.animal.ev)}" role="button" tabindex="0`
        // A line about sport opens the page of My Athletics it is about: the season, the event, the team, the coach.
        : entry.sport ? ` linked" data-sport-screen="${esc(entry.sport.screen)}" data-sport-id="${esc(entry.sport.id ?? '')}" role="button" tabindex="0` : '';
      const mem = !link && memories < 2 && lineMemory(entry);
      if (mem && !usedArt.has(mem.art)) {
        usedArt.add(mem.art);
        memories += 1;
        html += lineMemoryHtml(entry, mem, enter ? ` fresh" style="--i:${Math.min(i - fresh, 8)}` : '');
        return;
      }
      // An everyday moment: tap to answer it while its year lasts; after that it is just part of the story.
      const asideOpen = entry.aside?.open && entry.age === p.age;
      if (asideOpen) { html += `<p class="entry aside linked${enter}" data-aside="${i}" role="button" tabindex="0">${esc(entry.text)} <span class="aside-go">Answer ›</span></p>`; return; }
      // What the player chose, under its small "You chose" tag; a bit of winter in the line gets a snowflake in the margin.
      const tag = entry.kind === 'choice' ? '<span class="chose-tag">You chose:</span> ' : '';
      const motif = entry.kind !== 'choice' && WINTER.test(entry.text) ? ' winter' : '';
      html += `<p class="entry ${entry.kind} ${entry.tone}${motif}${link}${enter}">${tag}${esc(entry.text)}</p>`;
    });
    closeAge();
    journalEl.innerHTML = html;
    shownEntries = journal.length;
    journalEl.scrollTop = journalEl.scrollHeight;
  }

  function renderPanel() {
    app.querySelectorAll('.tab-btn').forEach((b) =>
      b.classList.toggle('active', b.dataset.tab === activeTab));
    // A dot on Self when care needs the player: a decision to make, or an appointment this week.
    const waiting = player().alive ? careWaiting() : null;
    const self = app.querySelector('.tab-btn[data-tab="self"]');
    if (self) { self.classList.toggle('badge', !!waiting); self.setAttribute('aria-label', waiting ? `Self (${waiting.short})` : 'Self'); }
    // And on Work when the player's own career needs them: patients waiting, a day in court (ui/tabs/work.js).
    const workBtn = app.querySelector('.tab-btn[data-tab="work"]');
    const busyWork = player().alive && careerWaiting();
    if (workBtn) { workBtn.classList.toggle('badge', busyWork); workBtn.setAttribute('aria-label', busyWork ? 'Work & School (your career needs you)' : 'Work & School'); }
    const tab = TABS.find((t) => t.id === activeTab);
    panelEl.hidden = !tab;
    // A section takes the whole screen below the header: the dock steps aside until the player goes back.
    const wasOpen = app.querySelector('.game').classList.contains('in-tab');
    app.querySelector('.game').classList.toggle('in-tab', !!tab);
    if (!tab) { if (wasOpen && !busy && !document.querySelector('#modal-root .scrim')) yearBtn.focus({ preventScroll: true }); return; }
    panelBody.onclick = null;
    tab.render(panelBody, tabApi);
    openSection = sectionize(panelBody, openSection);
    // The scrapbook skin (css/tabs.css): which tab is open, and a paper color for each section heading in turn.
    panelEl.dataset.tabPage = tab.id;
    panelBody.querySelectorAll('.section-label').forEach((l, i) => { l.dataset.tone = LABEL_TONES[i % LABEL_TONES.length]; });
    titleSection(tab);
    // Keyboard focus moves into the section: the tab that opened it is out of sight now.
    if (!wasOpen && !panelEl.contains(document.activeElement)) $('[data-panel-close]').focus({ preventScroll: true });
  }

  function render() { renderHeader(); renderJournal(); renderPanel(); }

  function closePanel() { activeTab = null; openSection = null; renderPanel(); }
  /** Opens a section of the tab, or goes back to the tab's list (null). Focus follows: into the section, or back to its row. */
  function goSection(title) {
    const tab = TABS.find((t) => t.id === activeTab);
    if (!tab) return; // (the tab was closed under it: nothing to open a section of)
    const was = openSection;
    openSection = showSection(panelBody, title);
    titleSection(tab);
    panelBody.scrollTop = 0;
    const target = openSection && (!was || openSection.length > was.length) ? [...panelBody.querySelectorAll('.sec-body.shown')].pop().querySelector('button:not([disabled])')
      : was && panelBody.querySelector(`.sec-row[data-sec="${CSS.escape(was)}"]`);
    (target ?? $('[data-panel-close]')).focus({ preventScroll: true });
  }
  /** The header names the section open (its last part), and the back button says where it goes. */
  function titleSection(tab) {
    const parts = openSection ? openSection.split(SEP) : [];
    $('[data-panel-title]').textContent = parts.at(-1) ?? tab.title;
    panelEl.classList.toggle('tab-root', !parts.length); // the tab's own list (its doodle shows), not a section in it
    $('[data-panel-close]').setAttribute('aria-label', parts.length ? `Back to ${parts.at(-2) ?? tab.title}` : 'Back to your life');
  }
  // Back: out of a section to the one around it, then to the tab's list, then out of the tab.
  const goBack = () => (openSection ? goSection(openSection.split(SEP).slice(0, -1).join(SEP) || null) : closePanel());
  panelBody.addEventListener('click', (e) => { const row = e.target.closest('.sec-row[data-sec]'); if (row) goSection(row.dataset.sec); });
  function leaveStory() { storyReturn = null; $('[data-story-back]').hidden = true; journalEl.querySelectorAll('.lit').forEach((x) => x.classList.remove('lit')); }

  function finish(entry) {
    render();
    hooks.onDeath(entry);
  }

  /** An everyday moment as a line in the life story: the opening of its scene, which can be answered this year. */
  function tellAside(state, ev, pending) {
    const whole = renderText(ev.text, pending.cast).replace(/\s+/g, ' ').trim();
    const cut = whole.length > 170 ? `${whole.slice(0, whole.lastIndexOf(' ', 167))}…` : whole;
    log(cut, 'aside', 'neutral');
    state.journal[state.journal.length - 1].aside = { id: pending.id, cast: pending.cast ?? {}, open: true };
  }

  /** Answers an everyday moment from its line in the life story, while its year lasts. */
  async function answerAside(i) {
    const state = store.state;
    const entry = state.journal[i];
    if (!entry?.aside?.open || busy) return;
    const ev = getEvent(entry.aside.id);
    const gone = Object.values(entry.aside.cast ?? {}).some((v) => typeof v === 'string' && state.npcs[v] && !state.npcs[v].alive);
    if (!ev || entry.age !== player().age || gone || !stillFits(entry.aside, state)) {
      entry.aside.open = false;
      persist(); render();
      return;
    }
    busy = true;
    renderHeader();
    const index = await eventModal(ev, entry.aside.cast, {});
    const before = state.journal.length;
    const result = resolveChoice(ev, index, entry.aside.cast);
    // The scene is already in the story (this line): only the choice and what came of it are added.
    const again = state.journal.findIndex((x, j) => j >= before && x.kind === 'event');
    if (again >= 0) state.journal.splice(again, 1);
    entry.aside.open = false;
    persist();
    render();
    busy = false;
    if (result.death) { await outcomeModal(result); return finish(die(result.death)); }
    if (player().stats.health <= 0) { await outcomeModal(result); return finish(die('failing health')); }
    await outcomeModal(result);
    if (state.pendingEvents.length) await runPending();
    render();
  }

  /** Walks through every queued scenario; safe to call after a reload. */
  async function runPending() {
    const state = store.state;
    busy = true;
    renderHeader();
    // Each result is shown at the top of the next scene's card, and only the last one gets a card of its own.
    let previous = null;
    while (state.pendingEvents.length && player().alive) {
      // An earlier scene may have taken someone away (a pet that died, a person who left): scenes about them go too.
      prunePending(state);
      if (!state.pendingEvents.length) break;
      const pending = state.pendingEvents[0];
      const ev = getEvent(pending.id);
      if (!ev || !stillFits(pending, state)) { state.pendingEvents.shift(); continue; } // gone, or no longer fits the life
      // An everyday moment drawn by chance is a line in the life story, to answer if the player wants to (asideOf in
      // engine/eventEngine.js). Settings › Everyday moments can put them back in front of the player as they happen.
      if (pending.aside && state.settings?.everydayScenes !== 'popup') { state.pendingEvents.shift(); tellAside(state, ev, pending); continue; }
      const index = await eventModal(ev, pending.cast, { ...(turningPoint(ev) ? { onFork: () => forkGame(state, turningNote(ev, pending.cast)) } : {}), previous });
      const result = resolveChoice(ev, index, pending.cast);
      state.pendingEvents.shift();
      persist();
      render();
      previous = result;
      if (result.death) { await outcomeModal(result); busy = false; return finish(die(result.death)); }
      if (player().stats.health <= 0) { await outcomeModal(result); busy = false; return finish(die('failing health')); }
    }
    if (previous && player().alive) await outcomeModal(previous);
    busy = false;
    // The whole screen: an everyday moment told as the last thing of the turn is a new line in the story too.
    render();
    // The button was disabled while the year ran, which drops keyboard focus; give it back.
    if (keepFocus && !document.querySelector('#modal-root .scrim')) yearBtn.focus({ preventScroll: true });
    keepFocus = false;
  }

  let keepFocus = false;
  // One press, one turn: the whole turn holds the button, and a second tap a moment later is a double tap, not a turn.
  let advancing = false;
  let lastPress = -Infinity;
  async function nextYear() {
    if (busy || advancing || performance.now() - lastPress < 400) return;
    advancing = true;
    lastPress = performance.now();
    try { await liveTurn(); } finally { advancing = false; }
  }

  async function liveTurn() {
    leaveStory();
    keepFocus = document.activeElement === yearBtn;
    closePanel();
    pushUndo(store.state); // so this turn can be taken back
    const aliveBefore = player().npcIds.filter((id) => store.state.npcs[id]?.alive);
    const knownBefore = new Set(player().npcIds);
    advanceTurn(); // a year, or six or three months of one (engine/turns.js)
    if (!player().alive) return finish(store.lastObituary);
    persist();
    render();
    await runPending();
    if (player().alive) await deathNotice(aliveBefore);
    if (player().alive) await birthNotice(knownBefore);
    if (player().alive && player().legal.pending) await tabApi.justice();
    if (player().alive) await graduationNotice(tabApi);
    await yearUpdate();
    await healthNotice();
    if (player().alive) await drivingNotice();
  }

  /** Old enough to drive: the test is offered once, so nobody has to go looking for it (Holdings has it after that). */
  async function drivingNotice() {
    const p = player();
    if (p.flags.drivingOffered || !vehicles.canTakeDrivingTest() || p.legal.incarceration) return;
    p.flags.drivingOffered = true;
    persist();
    const yes = await confirmModal({ title: "Time for Your Driver's License", body: `You are ${p.age}: old enough to drive here. Take driving lessons and sit the test now? You can also take it later, from Holdings.`, yes: 'Take the test', no: 'Not yet' });
    if (yes) await drivingTest(tabApi);
  }

  /** Someone in the player's life died this turn: a notice for each, before anything else about the year. */
  /**
   * Someone died this turn. The ones closest get the funeral scene ('close_death', with their face); everyone else
   * who mattered, and animals, get a notice of their own: their face, who they were, the age they died at and what of.
   */
  async function deathNotice(aliveBefore) {
    const state = store.state;
    const gone = aliveBefore.map((id) => state.npcs[id]).filter((n) => n && !n.alive && !n.flags.deathScene);
    for (const n of gone) {
      const pet = n.role === 'pet';
      const who = roleLabel(n);
      const name = `${n.firstName}${pet ? '' : ` ${n.lastName}`}`;
      const they = pet ? 'They' : n.gender === 'male' ? 'He' : n.gender === 'female' ? 'She' : 'They';
      const line = `${n.firstName}, your ${who.toLowerCase()}, has died. ${they} ${they === 'They' ? 'were' : 'was'} ${n.age}.`;
      await new Promise((resolve) => {
        const m = openModal(`
          <div class="notice-head">${portrait(n)}<div class="notice-who"><strong>${esc(name)}</strong><small>${esc(who)}</small></div></div>
          <h2 class="pick-title"><span class="pick-emoji" aria-hidden="true">🕯️</span>In memory</h2>
          <p class="body pick-body">${esc(line)}</p>
          ${n.flags.cause ? `<p class="body pick-body">It was ${esc(n.flags.cause)}.</p>` : ''}
          <button class="btn primary" data-ok style="width:100%">OK</button>`, { tone: 'neutral' });
        m.el.querySelector('[data-ok]').addEventListener('click', () => { m.close(); resolve(); });
      });
    }
  }

  /** A baby brother or sister was born this turn: a notice with their portrait. */
  async function birthNotice(knownBefore) {
    // The player's own children: their hospital tag, filled in (ui/birthTag.js).
    const mine = player().npcIds.map((id) => store.state.npcs[id]).filter((n) => n?.alive && n.role === 'child' && n.flags?.birthTag === 'new' && n.birthInfo);
    // Twins and more are announced first; then each is named, and the tags are written out with their names.
    await announceMultiples(mine);
    for (const [i, b] of mine.entries()) { await nameBabyModal(b, { twinOf: i ? mine[0] : null }); persist(); render(); }
    for (const [i, b] of mine.entries()) {
      b.flags.birthTag = 'seen';
      persist();
      const other = (b.parentIds ?? []).map((id) => store.state.npcs[id]).find(Boolean);
      const twins = mine.length > 1;
      await openBirthTag(b, { title: twins ? `${['First', 'Second', 'Third', 'Fourth'][i]}: ${b.firstName}` : `Welcome, ${b.firstName}!`,
        parents: [player(), other], button: i < mine.length - 1 ? 'Next' : `Hello, ${b.firstName}` });
    }
    const babies = player().npcIds.filter((id) => !knownBefore.has(id)).map((id) => store.state.npcs[id])
      .filter((n) => n?.alive && /sibling/.test(n.role) && n.age <= 1);
    for (const b of babies) {
      const kind = b.gender === 'male' ? 'Brother' : b.gender === 'female' ? 'Sister' : 'Sibling';
      if (b.birthInfo) {
        // A new brother or sister: their hospital tag, named by the parents.
        b.flags.birthTag = 'seen';
        persist();
        const parents = (b.parentIds ?? []).map((id) => store.state.npcs[id]).filter(Boolean);
        await openBirthTag(b, { title: `A Baby ${kind}!`, parents, button: `Hello, ${b.firstName}` });
        continue;
      }
      const mom = player().npcIds.map((id) => store.state.npcs[id]).find((n) => n?.role === 'parent' && n.gender === 'female' && n.alive);
      await new Promise((resolve) => {
        const m = openModal(`
          <div class="notice-head">${portrait(b)}<div class="notice-who"><strong>${esc(b.firstName)} ${esc(b.lastName)}</strong><small>Your ${esc(kind.toLowerCase())}</small></div></div>
          <h2 class="pick-title"><span class="pick-emoji" aria-hidden="true">👶</span>A Baby ${kind}</h2>
          <p class="body pick-body">${mom ? 'Your mother gave birth to' : 'The family welcomes'} a baby ${esc(kind.toLowerCase())}, ${esc(b.firstName)}.</p>
          <button class="btn primary" data-ok style="width:100%">Welcome, ${esc(b.firstName)}</button>`, { tone: 'good' });
        m.el.querySelector('[data-ok]').addEventListener('click', () => { m.close(); resolve(); });
      });
    }
    // A grandchild: their tag, the first time with a word about it.
    const grand = player().npcIds.map((id) => store.state.npcs[id]).filter((n) => n?.alive && n.flags?.birthTag === 'new' && n.role !== 'child' && n.role !== 'sibling' && n.birthInfo);
    for (const g of grand) {
      g.flags.birthTag = 'seen';
      const first = !player().flags.grandTagSeen;
      player().flags.grandTagSeen = true;
      persist();
      const parents = (g.parentIds ?? []).map((id) => store.state.npcs[id]).filter(Boolean);
      await openBirthTag(g, { title: first ? "You're a Grandparent!" : `A New Grandchild: ${g.firstName}`, parents, button: `Hello, ${g.firstName}` });
    }
  }

  /** The yearly life update: what this year changed, from the saved state. Shown once per year. */
  async function yearUpdate() {
    const state = store.state;
    const r = state.yearReport;
    // The yearly update is there to look at (Pursuits, Your life this year), and pops up only for players who turn it on.
    if (!r || r.shown || !player().alive || state.settings?.yearSummary !== true) return;
    r.shown = true;
    persist();
    const s = summarize(r.before, state, r.planLines);
    await new Promise((resolve) => {
      const m = openModal(`
        <div class="eyebrow">${s.year}</div>
        <h2>Age ${s.from} → ${s.to}</h2>
        ${s.quiet ? '<p class="body">A quiet year. Those count too.</p>' : s.sections.map((x) => `<div class="section-label">${esc(x.title)}</div>${x.lines.map((l) => `<p class="yu-line">${esc(l)}</p>`).join('')}`).join('')}
        <div class="btn-row" style="margin-top:14px"><button class="btn" data-off>Stop showing these after each year</button><button class="btn primary" data-ok>Continue</button></div>`, { dismissable: true, onDismiss: resolve });
      m.el.querySelector('[data-ok]').addEventListener('click', () => { m.close(); resolve(); });
      m.el.querySelector('[data-off]').addEventListener('click', () => { state.settings = { ...(state.settings ?? {}), yearSummary: false }; persist(); m.close(); resolve(); });
    });
  }

  /** After a year, a care decision that is waiting is put in front of the player, once. */
  async function healthNotice() {
    const w = player().alive ? careWaiting() : null;
    if (busy) return;
    if (w?.decision) {
      const go = await confirmModal({ title: 'Your care', body: w.text, yes: 'Open My Health', no: 'Later' });
      if (go) openHealth(tabApi, { section: 'overview' });
      return;
    }
    // Something seems off that nobody has named yet: only a doctor can say what it is.
    const due = checkupDue();
    if (!due) return;
    const yes = await confirmModal({ title: 'A check-up?', body: due.text, yes: due.child ? 'Go to the doctor' : 'Book a check-up', no: 'Not now' });
    const r = answerCheckup(due.recId, yes);
    persist();
    renderPanel();
    if (r?.text) await outcomeModal(r);
  }

  yearBtn.addEventListener('click', nextYear);
  $('[data-undo]').addEventListener('click', async () => {
    if (busy) return;
    const to = peekUndo(store.state.slotId);
    if (!to) return;
    const where = to.month ? `${to.age === 0 ? '' : `${to.age} ${to.age === 1 ? 'year' : 'years'}, `}${to.month} months` : `age ${to.age}`;
    const turnWord = to.month || store.state.month ? 'turn' : 'year';
    const sure = await confirmModal({ title: `Go back to ${where}?`, body: `Everything that happened since then is undone. You can go back a few ${turnWord}s, one at a time, as far as there is room on this device to keep them.`, yes: turnWord === 'year' ? 'Age down' : 'Go back' });
    if (!sure) return;
    const earlier = popUndo(store.state.slotId);
    if (earlier) { saveGame(earlier); hooks.onRestore(earlier); }
  });
  $('[data-panel-close]').addEventListener('click', goBack);
  // Escape goes back from a section, unless a dialog is open.
  panelEl.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !document.querySelector('#modal-root .scrim')) { e.preventDefault(); goBack(); } });
  // The menu: the things a player reaches for from anywhere in a life.
  $('[data-menu]').addEventListener('click', async () => {
    if (busy) return;
    const pick = await pickModal({ title: 'Menu', cancel: 'Close', options: [
      { value: 'money', label: 'My Money' },
      { value: 'settings', label: 'Settings' },
      { value: 'exit', label: 'Save and quit' },
    ] });
    if (pick === 'money' && player().alive) openMoney(tabApi);
    if (pick === 'settings') { await openSettings(); tabApi.changed(); }
    if (pick === 'exit') tabApi.exitToTitle();
  });
  $('[data-purse]').addEventListener('click', () => { if (!busy && player().alive) openMoney(tabApi); });
  $('[data-story-back]').addEventListener('click', () => {
    const back = storyReturn;
    leaveStory();
    if (!back) return;
    activeTab = back.tab;
    openSection = back.section ?? null;
    renderPanel();
    back.onBack();
  });
  const openFromStory = (e) => {
    const aside = e.target.closest('.entry[data-aside]');
    if (aside && !busy && (e.type !== 'keydown' || e.key === 'Enter')) { leaveStory(); return answerAside(Number(aside.dataset.aside)); }
    const sportLine = e.target.closest('.entry[data-sport-screen]');
    if (sportLine && !busy && (e.type !== 'keydown' || e.key === 'Enter')) { leaveStory(); return openAthleticsAt(tabApi, { screen: sportLine.dataset.sportScreen, id: sportLine.dataset.sportId || null }); }
    const line = e.target.closest('.entry[data-animal]');
    if (!line || busy || (e.type === 'keydown' && e.key !== 'Enter')) return;
    leaveStory();
    openAnimalProfile(tabApi, line.dataset.animal, { tab: 'memories', open: line.dataset.ev });
  };
  journalEl.addEventListener('click', openFromStory);
  journalEl.addEventListener('keydown', openFromStory);
  app.querySelector('.dock nav').addEventListener('click', (e) => {
    const btn = e.target.closest('.tab-btn');
    if (!btn || busy) return;
    leaveStory();
    activeTab = activeTab === btn.dataset.tab ? null : btn.dataset.tab;
    openSection = null;
    renderPanel();
  });

  render();
  persist();
  (async () => {
    if (store.state.pendingEvents.length) await runPending();
    if (player().alive && player().legal.pending) await tabApi.justice();
    if (player().alive) await graduationNotice(tabApi);
  })();
}
