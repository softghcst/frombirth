// Create Your Life: the character creator. Two tabs over one unsaved draft: Appearance (an Adult look and a Baby look,
// js/ui/screens/creatorLook.js) and Life Info (identity, where the story begins, and how it begins). Every field can be
// left on Random; switching tabs keeps everything; nothing is saved until Begin My Life hands the choices to the
// character generator (hooks.onCreate, which calls createLife), once.
import { TALENTS as TALENT_LIST } from '../../data/talents.js';
import { getEra } from '../../engine/history.js';
import { technologies } from '../../engine/digital/tech.js';
import { cityLine } from '../../engine/cities.js';
import { esc } from '../../util.js';
import { COUNTRIES, COUNTRY_LIST, surnameFor } from '../../data/countries.js';
import { BACKGROUNDS } from '../../data/traits.js';
import { openWorld } from '../world.js';
import { browse } from '../../engine/world.js';
import { randomAppearance } from '../../avatar/inherit.js';
import { heritageFor } from '../../avatar/heritage.js';
import { ORIENTATIONS } from '../../engine/identity.js';
import { MONARCHIES } from '../../data/royalty.js';
import { BIRTH_CHOICES } from '../../engine/health/index.js';
import { CONDITION_BY_ID } from '../../data/health/conditions.js';
import { ORIGINS } from '../../data/origins.js';
import { CITY_ROWS, REGION_WORD } from '../../data/cities.js';
import { mountCreatorLook, ICONS } from './creatorLook.js';
import { icon } from '../kit.js';

const TALENTS = Object.fromEntries(TALENT_LIST.map((t) => [t.id, t.name]));

/** A dropdown whose first option means "let the game decide". */
const optionsHtml = (autoLabel, options) => `<option value="">${esc(autoLabel)}</option>${options.map((o) => `<option value="${esc(o.value)}">${esc(o.label)}</option>`).join('')}`;
function picker(key, label, autoLabel, options) {
  return `
    <div class="field"><label for="f-${key}">${esc(label)}</label>
      <select id="f-${key}" data-pick="${key}">${optionsHtml(autoLabel, options)}</select>
    </div>`;
}

/** The births a monarchy offers, with the titles they come with there, for the sex chosen (or both). */
function rankOptions(countryId, gender) {
  const crown = MONARCHIES[countryId];
  if (!crown) return [];
  const row = (rank) => crown.ranks.find((r) => r[0] === rank);
  const title = (r) => (!r ? '' : gender === 'male' ? r[1] : gender === 'female' ? r[2] : r[1] === r[2] ? r[1] : `${r[1]} or ${r[2]}`);
  const nobles = crown.ranks.filter((r) => !['monarch', 'heir', 'royal', 'knight'].includes(r[0]));
  const out = [{ value: 'commoner', label: 'Commoner' }];
  if (nobles.length) out.push({ value: 'noble', label: `Nobility: a future ${nobles.slice(0, 2).map(title).join(', ')}${nobles.length > 2 ? '…' : ''}` });
  out.push({ value: 'royal', label: `Royal family: ${title(row('royal')) || 'a royal'}` });
  if (!(crown.law?.order === 'maleOnly' && gender === 'female')) out.push({ value: 'heir', label: `Heir to the throne: ${title(row('heir')) || 'the heir'}` });
  return out;
}

/** A small die: the button beside each name box that picks a name at random. */
const DIE = `<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="3.5" width="17" height="17" rx="4" fill="none" stroke="currentColor" stroke-width="1.8"/>
  <circle cx="8.5" cy="8.5" r="1.5" fill="currentColor"/><circle cx="15.5" cy="8.5" r="1.5" fill="currentColor"/><circle cx="12" cy="12" r="1.5" fill="currentColor"/>
  <circle cx="8.5" cy="15.5" r="1.5" fill="currentColor"/><circle cx="15.5" cy="15.5" r="1.5" fill="currentColor"/></svg>`;
const LEAF = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M5 19C5 10 10 5 20 4c0 9-5 15-13 15z"/><path d="M5 19 14 10"/></svg>';
const CARD_ICON = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="5" width="17" height="14" rx="2.5"/><path d="M7.5 10h9M7.5 14h6"/></svg>';
const PIN = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/></svg>';
const BOOK = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 6.5C10 5 7 4.5 3.5 5v13c3.5-.5 6.5 0 8.5 1.5 2-1.5 5-2 8.5-1.5V5C17 4.5 14 5 12 6.5zM12 6.5v13"/></svg>';

const pickFrom = (list) => list[Math.floor(Math.random() * list.length)];
/** Picks a key of `weights` in proportion to its weight. */
function weightedKey(weights) {
  const entries = Object.entries(weights).filter(([, w]) => w > 0);
  let r = Math.random() * entries.reduce((s, [, w]) => s + w, 0);
  for (const [k, w] of entries) { r -= w; if (r <= 0) return k; }
  return entries[entries.length - 1][0];
}
/** Restarts a die's shake. */
function shake(btn) {
  if (!btn) return;
  btn.classList.remove('rolling');
  void btn.offsetWidth;
  btn.classList.add('rolling');
}

const named = (map) => Object.entries(map).map(([value, label]) => ({ value, label: label.label ?? label }));

/** One of the three paper cards of Life Info. */
const paperCard = (tone, id, title, iconName, body) => `
  <section class="cy-card ${tone}" aria-labelledby="cy-h-${id}">
    <div class="cy-card-paper">
      <h2 class="cy-card-head" id="cy-h-${id}"><span class="cy-card-ico">${icon(iconName)}</span>${esc(title)}<span class="cy-card-doodle ${id}" aria-hidden="true">${icon(iconName)}</span></h2>
      ${body}
    </div>
  </section>`;

/**
 * @param {HTMLElement} app
 * @param {{onCreate:(opts:object)=>void, onCancel:Function}} hooks
 */
export function renderCreator(app, hooks) {
  const choice = { talent: '', background: '', sex: '', trans: '', orientation: '', birthRank: '', health: '', origin: '' };
  const now = new Date().getFullYear();

  app.innerHTML = `
    <main class="cyl creator">
      <form class="cyl-form" novalidate>
        <header class="cyl-head">
          <button type="button" class="cyl-round" data-cancel aria-label="Back">${icon('back')}</button>
          <div class="cyl-titles">
            <p class="cyl-brand">${LEAF}From Birth</p>
            <h1>Create Your Life</h1>
            <p class="cyl-sub" data-head-note>Every life begins with a story.</p>
          </div>
          <button type="button" class="cyl-round" data-help aria-label="How this works" aria-expanded="false" aria-controls="cyl-help">?</button>
        </header>
        <div class="cyl-help" id="cyl-help" data-help-text hidden>
          <p><strong>Appearance</strong> is how you look: as an adult, and as the baby you start as. Your family takes after the look you design; leave it alone and you take after them.</p>
          <p><strong>Life Info</strong> is who you are and where your story begins. Anything left on Random is decided when you are born.</p>
          <p>Switch between the two as often as you like: nothing is lost, and nothing is saved until you press Begin My Life.</p>
        </div>
        <div class="cyl-tabs" role="tablist" aria-label="Create Your Life">
          <button type="button" role="tab" id="cyl-tab-look" aria-controls="cyl-look" aria-selected="true" tabindex="0" class="on" data-cyl-tab="look">${ICONS.person}<span>Appearance</span></button>
          <button type="button" role="tab" id="cyl-tab-life" aria-controls="cyl-life" aria-selected="false" tabindex="-1" data-cyl-tab="life">${CARD_ICON}<span>Life Info</span></button>
        </div>

        <section class="cyl-panel" id="cyl-look" role="tabpanel" aria-labelledby="cyl-tab-look" data-cyl-panel="look">
          <div class="cy-look" data-look></div>
        </section>

        <section class="cyl-panel" id="cyl-life" role="tabpanel" aria-labelledby="cyl-tab-life" data-cyl-panel="life" hidden>
          <div class="cy-intro">
            <div class="cy-mini-pol"><span class="cy-clip" aria-hidden="true"></span><span class="cy-photo avatar preview" data-preview></span></div>
            <div class="cy-note">
              <h2>Your Life Details</h2>
              <p>Set the foundation for your story: your identity, origins, and beginning.</p>
              <button type="button" class="cy-tool randomize-all" data-randomize>${DIE}<span>Randomize everything</span></button>
            </div>
          </div>

          ${paperCard('lav', 'identity', 'Identity', 'id', `
            <div class="cy-grid two">
              <div class="field"><label for="f-first">First name</label>
                <div class="with-dice"><input id="f-first" maxlength="20" autocomplete="off" placeholder="Random">
                  <button type="button" class="dice-btn" data-dice="first" aria-label="Pick a random first name">${DIE}</button></div></div>
              <div class="field"><label for="f-last">Last name</label>
                <div class="with-dice"><input id="f-last" maxlength="24" autocomplete="off" placeholder="Random">
                  <button type="button" class="dice-btn" data-dice="last" aria-label="Pick a random last name">${DIE}</button></div></div>
            </div>
            <div class="cy-grid three">
              ${picker('sex', 'Sex', 'Random', named({ female: 'Female', male: 'Male' }))}
              ${picker('trans', 'Gender identity', 'Random', named({ no: 'Cisgender', yes: 'Transgender', nonbinary: 'Non-binary' }))}
              ${picker('orientation', 'Sexuality', 'Random', ORIENTATIONS.map((o) => ({ value: o.id, label: o.name })))}
            </div>`)}

          ${paperCard('blue', 'place', 'Where Your Story Begins', 'globe', `
            <div class="cy-grid two">
              <div class="field"><label for="f-country">Country</label>
                <select id="f-country"><option value="">Random</option>
                  <optgroup label="👑 Monarchies: you can be born royal">${Object.keys(MONARCHIES).filter((id) => COUNTRIES[id]).map((id) => COUNTRIES[id]).sort((a, b) => a.name.localeCompare(b.name)).map((c) => `<option value="${c.id}">${c.flag} ${esc(c.name)}</option>`).join('')}</optgroup>
                  ${browse().map((g) => `<optgroup label="${esc(g.group)}">${[...g.places].sort((a, b) => a.name.localeCompare(b.name)).map((c) => `<option value="${c.id}">${c.flag} ${esc(c.name)}</option>`).join('')}</optgroup>`).join('')}
                </select></div>
              <div class="field"><label for="f-roots">Family roots</label>
                <select id="f-roots"><option value="">Decided by look</option><option value="here">Only where I'm born</option>
                  <optgroup label="Where I'm born, and…">${COUNTRY_LIST.slice().sort((a, b) => a.name.localeCompare(b.name)).map((c) => `<option value="${c.id}">${c.flag} ${esc(c.name)}</option>`).join('')}</optgroup>
                </select></div>
            </div>
            <div data-rank-field hidden>
              ${picker('birthRank', 'Born into', 'Random', [])}
              <p class="cy-hint" data-rank-note></p>
            </div>
            <div class="cy-grid two">
              <div class="field" data-region-field hidden><label for="f-region" data-region-label>State</label>
                <select id="f-region"><option value="">Random</option></select></div>
              <div class="field" data-city-field hidden><label for="f-city" data-city-label>City</label>
                <select id="f-city"><option value="">Random</option></select></div>
            </div>
            <p class="cy-hint" data-city-note></p>
            <div class="cy-grid two cy-year-row">
              <div class="field"><label for="f-year">Year of birth</label>
                <input id="f-year" type="number" inputmode="numeric" min="1800" max="${now}" placeholder="${now} (now)"></div>
              <button type="button" class="cy-explore" data-browse-world>${PIN}<span>Explore the World</span></button>
            </div>
            <div class="era-note" data-era-note aria-live="polite"></div>
            <p class="cy-hint" data-country-info>Each country has its own currency and taxes.</p>
            <p class="cy-hint" data-roots-note>Family roots: where your family comes from. Your family looks the part, and so do you, unless you design your look.</p>`)}

          ${paperCard('peach', 'start', 'Your Beginning', 'home', `
            <div class="cy-grid two">
              ${picker('talent', 'Natural gift', 'Random', named(TALENTS))}
              ${picker('background', 'Family background', 'Random', named(BACKGROUNDS))}
            </div>
            <p class="cy-hint gift-note" data-gift-note aria-live="polite"></p>
            <div class="cy-grid two">
              ${picker('origin', 'Family origin', ORIGINS.standard.label, Object.entries(ORIGINS).filter(([k]) => k !== 'standard').map(([value, o]) => ({ value, label: o.label })))}
              ${picker('health', 'Born with', 'Random', [{ value: 'none', label: 'Nothing in particular' }, ...BIRTH_CHOICES.map((id) => ({ value: id, label: CONDITION_BY_ID[id].name }))])}
            </div>
            <p class="cy-hint" data-origin-note>Born into the family that raises you.</p>`)}
        </section>

        <div class="cyl-foot">
          <button type="submit" class="cyl-begin">${BOOK}<span>Begin My Life</span></button>
        </div>
      </form>
    </main>`;

  const q = (sel) => app.querySelector(sel);

  /** Who the person grows up to be, as far as the choices say: the other sex if transgender. */
  const grownGender = () => (choice.sex && choice.trans === 'yes' ? (choice.sex === 'male' ? 'female' : 'male') : choice.sex || undefined);

  const look = mountCreatorLook(q('[data-look]'), {
    gender: grownGender,
    face: () => choice.sex || undefined,
    heritage: () => (q('#f-country')?.value ? heritageFor(q('#f-country').value) : undefined),
    onChange: () => preview(),
  });
  function preview() {
    q('[data-preview]').innerHTML = look.adultSvg('Your portrait');
  }

  // The two tabs: switching only shows the other one; both stay filled in.
  const tabs = [...app.querySelectorAll('[data-cyl-tab]')];
  const showTab = (id, focus = false) => {
    for (const t of tabs) {
      const on = t.dataset.cylTab === id;
      t.classList.toggle('on', on); t.setAttribute('aria-selected', String(on)); t.tabIndex = on ? 0 : -1;
      if (on && focus) t.focus();
    }
    for (const p of app.querySelectorAll('[data-cyl-panel]')) p.hidden = p.dataset.cylPanel !== id;
    if (id === 'life') preview();
    else look.refresh();
    q('.cyl')?.scrollTo?.({ top: 0 });
    window.scrollTo({ top: 0 });
  };
  for (const t of tabs) {
    t.addEventListener('click', () => showTab(t.dataset.cylTab));
    t.addEventListener('keydown', (e) => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
      e.preventDefault();
      showTab(e.key === 'Home' ? 'look' : e.key === 'End' ? 'life' : t.dataset.cylTab === 'look' ? 'life' : 'look', true);
    });
  }
  q('[data-help]').addEventListener('click', (e) => {
    const box = q('[data-help-text]');
    box.hidden = !box.hidden;
    e.currentTarget.setAttribute('aria-expanded', String(!box.hidden));
  });

  // What a gift leads to, beyond the obvious (data/talents.js, leadsTo): Writing helps in law, Math and Science in medicine.
  const giftNote = () => {
    const t = TALENT_LIST.find((x) => x.id === choice.talent);
    q('[data-gift-note]').textContent = t?.leadsTo ?? '';
    q('[data-gift-note]').hidden = !t?.leadsTo;
  };
  giftNote();
  app.querySelectorAll('select[data-pick]').forEach((sel) => {
    sel.addEventListener('change', () => {
      choice[sel.dataset.pick] = sel.value;
      if (sel.dataset.pick === 'talent') giftNote();
      if (sel.dataset.pick === 'origin') q('[data-origin-note]').textContent = (ORIGINS[sel.value] ?? ORIGINS.standard).desc;
      if (sel.dataset.pick === 'sex' || sel.dataset.pick === 'trans') { ranks(); look.resketch(); }
      preview();
    });
  });

  /** The "Born into" dropdown, for the country chosen: shown only for a monarchy, with its own titles. */
  function ranks() {
    const c = COUNTRIES[q('#f-country').value];
    const crown = c ? MONARCHIES[c.id] : null;
    q('[data-rank-field]').hidden = !crown;
    const sel = q('#f-birthRank');
    const opts = crown ? rankOptions(c.id, grownGender()) : [];
    const keep = opts.some((o) => o.value === choice.birthRank) ? choice.birthRank : '';
    sel.innerHTML = optionsHtml('Random (a royal birth is very rare)', opts);
    sel.value = keep;
    choice.birthRank = keep;
    if (crown) {
      q('[data-rank-note]').textContent = `${c.name} is a monarchy.${crown.law?.order === 'maleOnly' ? ' Only men inherit the throne.' : ''} Nobody is born a king or queen: the heir is crowned when the monarch dies.`;
    }
  }

  q('[data-browse-world]').addEventListener('click', () => openWorld({ start: q('#f-country').value || undefined, choose: 'Be born here',
    onChoose: (id) => { q('#f-country').value = id; q('#f-country').dispatchEvent(new Event('change')); } }));
  const cityNote = () => { const id = q('#f-country').value; const n = q('#f-city').value; q('[data-city-note]').textContent = id && n ? cityLine(id, n).replace(/^./, (x) => x.toUpperCase()) + '.' : ''; q('[data-city-note]').hidden = !q('[data-city-note]').textContent; };
  q('#f-city').addEventListener('change', cityNote);
  // Where in the country: shown once a country is chosen. A country with many cities (the United States, with one in
  // every state) asks for the state first, then the cities in it. Everywhere else it is one list of cities.
  const twoStep = (c) => !!c && !!CITY_ROWS[c.id] && c.cities.length > 12;
  const regionOfCity = (c, city) => CITY_ROWS[c.id]?.[city]?.region ?? null;
  const fillCities = (c, list, label) => {
    q('[data-city-label]').textContent = label;
    q('#f-city').innerHTML = '<option value="">Random</option>' + list.map((city) => `<option value="${esc(city)}">${esc(city)}</option>`).join('');
    q('[data-city-field]').hidden = false;
    cityNote();
  };
  const regionChanged = () => {
    const c = COUNTRIES[q('#f-country').value];
    const region = q('#f-region').value;
    if (!c || !region) { q('[data-city-field]').hidden = true; q('#f-city').value = ''; cityNote(); return; }
    const list = c.cities.filter((city) => regionOfCity(c, city) === region);
    fillCities(c, list, 'City');
    if (list.length === 1) { q('#f-city').value = list[0]; cityNote(); }
  };
  q('#f-region').addEventListener('change', regionChanged);
  // Family roots read as both places: "Japan and Ghana", or "Where I'm born and Ghana" while the country is on Random.
  const rootsLabels = () => {
    const here = COUNTRIES[q('#f-country').value];
    for (const o of q('#f-roots').querySelectorAll('optgroup option')) {
      const c = COUNTRIES[o.value];
      o.textContent = `${c.flag} ${here ? here.name : 'Where I\'m born'} and ${c.name}`;
      o.disabled = !!here && here.id === c.id;
    }
    q('#f-roots').querySelector('option[value="here"]').textContent = here ? `Only ${here.name}` : 'Only where I\'m born';
    if (q('#f-roots').selectedOptions[0]?.disabled) q('#f-roots').value = 'here';
  };
  rootsLabels();
  q('#f-country').addEventListener('change', rootsLabels);
  q('#f-country').addEventListener('change', (e) => {
    const c = COUNTRIES[e.target.value];
    q('[data-region-field]').hidden = !twoStep(c);
    q('[data-city-field]').hidden = true;
    q('#f-city').innerHTML = '<option value="">Random</option>';
    if (twoStep(c)) {
      const regions = [...new Set(c.cities.map((city) => regionOfCity(c, city)).filter(Boolean))].sort((a, b) => a.localeCompare(b));
      q('[data-region-label]').textContent = REGION_WORD[c.id] ?? 'Region';
      q('#f-region').innerHTML = '<option value="">Random</option>' + regions.map((r) => `<option value="${esc(r)}">${esc(r)}</option>`).join('');
    } else if (c) fillCities(c, c.cities, 'City');
    cityNote();
    ranks();
    look.resketch(); // a look still left to the parents is redrawn to suit the place
    preview();
    q('[data-country-info]').textContent = c
      ? `${c.currency.code} (${c.currency.symbol}) · income tax ${Math.round(c.incomeTax * 100)}% · ${c.freeHealthcare ? 'public' : 'private'} health care`
      : 'Each country has its own currency and taxes.';
  });
  cityNote();

  // The dice: a name from the chosen country (or any country, if that is left on Random),
  // a first name to suit the sex chosen (the name a baby is given). Each box rolls on its own.
  function rollName(which) {
    const c = COUNTRIES[q('#f-country').value] ?? pickFrom(COUNTRY_LIST);
    const gender = choice.sex || pickFrom(['male', 'female']);
    const box = q(which === 'first' ? '#f-first' : '#f-last');
    let name;
    for (let tries = 0; tries < 6 && (!name || name === box.value); tries++) {
      name = which === 'first' ? pickFrom(c.names[gender]) : surnameFor(c.id, pickFrom(c.names.last), gender);
    }
    box.value = name;
    shake(q(`[data-dice="${which}"]`));
  }
  app.querySelectorAll('[data-dice]').forEach((btn) => btn.addEventListener('click', () => rollName(btn.dataset.dice)));
  app.querySelectorAll('[data-dice], [data-randomize]').forEach((btn) => btn.addEventListener('animationend', () => btn.classList.remove('rolling')));

  /** Sets a row of options as if the player had tapped one. */
  const setPick = (key, value) => { const sel = q(`select[data-pick="${key}"]`); if (!sel) return; sel.value = value; sel.dispatchEvent(new Event('change')); };

  // Everything at once: a whole random person, every choice filled in and
  // showing, so the player can keep what they like and change the rest.
  // Odds follow the ones the game uses for lives left to chance.
  q('[data-randomize]').addEventListener('click', () => {
    const c = pickFrom(COUNTRY_LIST);
    q('#f-country').value = c.id;
    q('#f-country').dispatchEvent(new Event('change'));
    const city = pickFrom(c.cities);
    if (twoStep(c)) { q('#f-region').value = regionOfCity(c, city); regionChanged(); }
    q('#f-city').value = city;
    cityNote();
    setPick('sex', Math.random() < 0.5 ? 'female' : 'male');
    setPick('trans', weightedKey({ no: 95, yes: 3, nonbinary: 2 }));
    setPick('orientation', weightedKey(Object.fromEntries(ORIENTATIONS.map((o) => [o.id, o.weight]))));
    rollName('first');
    rollName('last');
    look.set(randomAppearance(undefined, choice.sex || grownGender(), heritageFor(c.id))); // the face they are born with: a trans boy's changes with hormones, later
    setPick('talent', pickFrom(Object.keys(TALENTS)));
    setPick('background', pickFrom(Object.keys(BACKGROUNDS)));
    setPick('origin', weightedKey({ none: 94, birth: 3, childhood: 1.5, kinship: 1.5 }).replace('none', ''));
    const crown = MONARCHIES[c.id];
    if (crown) {
      const nobles = crown.ranks.some((r) => !['monarch', 'heir', 'royal', 'knight'].includes(r[0]));
      setPick('birthRank', weightedKey({ commoner: 96, noble: nobles ? 3 : 0, royal: 1 }));
    }
    preview();
    q('[data-head-note]').textContent = 'Here is someone at random. Change anything you like.';
    shake(q('[data-randomize]'));
  });

  q('[data-cancel]').addEventListener('click', () => hooks.onCancel());
  // Begin My Life: once. A second press (or Enter in a box) while the life is being made does nothing.
  let begun = false;
  q('form').addEventListener('submit', (e) => {
    e.preventDefault();
    if (begun) return;
    begun = true;
    q('.cyl-begin').disabled = true;
    hooks.onCreate({
      firstName: q('#f-first').value, lastName: q('#f-last').value,
      sex: choice.sex || undefined,
      gender: choice.trans === 'nonbinary' ? 'nonbinary' : undefined,
      trans: choice.trans === '' ? undefined : choice.trans !== 'no',
      orientation: choice.orientation || undefined,
      countryId: q('#f-country').value || undefined,
      // A state chosen with its city left on Random: a city in that state.
      city: q('#f-city').value || (q('#f-region').value ? pickFrom(COUNTRIES[q('#f-country').value].cities.filter((city) => regionOfCity(COUNTRIES[q('#f-country').value], city) === q('#f-region').value)) : undefined),
      appearance: look.get() ?? undefined,
      roots: q('#f-roots').value || undefined,
      talent: choice.talent || undefined,
      background: choice.background || undefined,
      birthRank: choice.birthRank || undefined,
      origin: choice.origin || undefined,
      health: choice.health === '' ? undefined : { conditions: choice.health === 'none' ? [] : [choice.health] },
      year: (() => { const y = Math.round(Number(q('#f-year').value)); return y >= 1800 && y <= now ? y : undefined; })(),
    });
  });

  // What the chosen year means: its era, and what life is like then (Historical Eras).
  const eraNote = () => {
    const y = Math.round(Number(q('#f-year').value));
    const year = y >= 1800 && y <= now ? y : now;
    const era = getEra(year);
    const countryId = q('#f-country').value || null;
    const tech = countryId ? technologies(year, countryId).filter((t) => t.status === 'common' || t.status === 'spreading').map((t) => t.tech.name.toLowerCase()) : [];
    q('[data-era-note]').innerHTML = `<p><strong>Born in ${year}: ${esc(era.name)}</strong> <span class="muted">(${esc(era.short)})</span></p>
      <p class="muted">${esc(era.description)}${era.id === 'now' ? '' : ' Careers, money, schools, laws and medicine follow the times, and new opportunities come as you grow older.'}</p>
      ${era.id === 'now' ? '' : `<details><summary>More about the times</summary><ul class="era-list">
        <li><strong>Work:</strong> ${esc(era.careers)}</li><li><strong>Money:</strong> ${esc(era.economy)}</li>
        <li><strong>School:</strong> ${esc(era.schooling)}</li><li><strong>The law:</strong> ${esc(era.law)}</li>
        ${tech.length ? `<li><strong>To keep in touch:</strong> ${esc(tech.slice(-4).join(', '))}.</li>` : ''}</ul></details>`}`;
  };
  q('#f-year').addEventListener('input', eraNote);
  q('#f-country').addEventListener('change', eraNote);
  eraNote();

  preview();
}
