// People tab: everyone in your life, what they remember, and everything you
// can do with them, from a conversation to a wedding.
import { skinLookOf } from '../../engine/health/skinLook.js';
import { openBirthTag, openAdoptionCard } from '../birthTag.js';
import { canTagOlder, olderBirthInfo } from '../../engine/birthTag.js';
import * as hoodUi from '../neighborhood.js';
import * as hoods from '../../engine/neighborhood.js';
import * as kinCase from '../../engine/kinCases.js';
import { familyStatus } from '../../engine/immigration.js';
import { store, player, country, livingNpcs } from '../../state.js';
import { esc, fmtMoney, localMoney } from '../../util.js';
import * as rel from '../../engine/relationships.js';
import * as love from '../../engine/romance.js';
import * as bonds from '../../engine/bonds.js';
import * as kids from '../../engine/children.js';
import * as lives from '../../engine/npcLives.js';
import * as kid from '../../engine/kidschool.js';
import { openAppearanceEditor } from '../../avatar/editor.js';
import { openFamilyTree } from '../familyTree.js';
import { openWedding, planHoneymoon } from '../weddingPlanner.js';
import { openExplore } from '../globalLife.js';
import { archiveIdOf } from '../../engine/chronicle.js';
import { placeName } from '../../engine/geo.js';
import { avatarSvg, petGlyph, royalDress } from '../avatar.js';
import { animalById, reconcile as reconcileAnimals } from '../../engine/animals.js';
import * as zooUi from '../animals.js';
import * as sportsUi from '../sports.js';
import { openAnimalHub } from '../animalHub.js';
import { meterHtml, band } from '../meter.js';
import { openModal, messageModal, pickModal, confirmModal, inputModal, selectModal } from '../modals.js';
import { TRAIT_BY_ID } from '../../data/traits.js';
import { COUNTRIES } from '../../data/countries.js';
import * as who from '../../engine/identity.js';
import { openDynasty } from '../dynasty.js';
import * as court from '../../engine/court.js';
import { MONARCHIES } from '../../data/royalty.js';
import { careRelationship, openFamilyHistory } from '../health/hub.js';
import { npcHealthLines, npcCareActions, npcCareHistory, encourageCare, goWithCare, askCare, helpCare, visitCare } from '../../engine/health/story.js';
import { eventsOf } from '../../engine/digital/core.js';
import { accountsOf } from '../../engine/digital/accounts.js';
import { PLATFORM_BY_ID } from '../../data/digital.js';
import { openMoments } from '../moments.js';
import { navRow, navGroup, icon, lockedRow, fromAge } from '../kit.js';
import * as together from '../../engine/together.js';
import * as fostering from '../../engine/fostering.js';
import { friendGroups as friendGroupsOf } from '../../engine/friendGroups.js';
import { openFostering } from '../fostering.js';
import { originsRow, openOrigins } from '../origins.js';
import * as feelings from '../../engine/sentiments.js';
import { rootsText } from '../roots.js';

const ORDER = ['spouse', 'partner', 'child', 'stepchild', 'fosterchild', 'ward', 'grandchild', 'greatgrandchild', 'parent', 'stepparent', 'sibling', 'stepsibling', 'grandparent', 'inlaw', 'niece', 'relative',
  'guardian', 'pet', 'friend', 'classmate', 'roommate', 'neighbor', 'mentor', 'coworker', 'boss', 'coach', 'teammate', 'agent', 'clinician', 'ex', 'enemy', 'cellmate', 'groupmate'];
/** Roles always shown at the top of People. */
const CLOSE_ROLES = ['spouse', 'partner', 'child', 'stepchild', 'fosterchild', 'ward', 'grandchild', 'greatgrandchild', 'parent', 'stepparent', 'guardian', 'sibling', 'stepsibling', 'grandparent', 'pet'];
const GROUPS = [
  ['Partner', ['spouse', 'partner']],
  ['Children and grandchildren', ['child', 'stepchild', 'fosterchild', 'ward', 'grandchild', 'greatgrandchild']],
  ['Family', ['parent', 'stepparent', 'guardian', 'sibling', 'stepsibling', 'grandparent', 'inlaw', 'niece', 'relative', 'pet']],
  ['Friends', ['friend', 'classmate']],
  // Neighbors you have only met live on the My Neighborhood screen, not here: they join this list once they are friends.
  // Someone met as a neighbor whom you no longer live near, but kept up with, still shows here.
  ['Old neighbors', ['neighbor']],
  ['Your household', ['roommate', 'staff']],
  ['Work and mentors', ['mentor', 'coworker', 'boss']],
  ['Sport', ['coach', 'teammate', 'agent']],
  ['Your care team', ['clinician']],
  ['Others', ['ex', 'fosterfamily', 'enemy', 'cellmate', 'groupmate']],
];

export const portrait = (npc) => (npc.role === 'pet'
  ? (animalById(npc.id) ? zooUi.animalFace(animalById(npc.id)) : `<div class="avatar glyph">${petGlyph(npc.species)}</div>`)
  : `<div class="avatar">${avatarSvg({ age: npc.age, gender: npc.gender, appearance: npc.appearance, seed: npc.id, mood: npc.meters.relationship, royal: royalDress(npc.flags.royal?.rank, npc.flags.royal?.consort, player().royal?.countryId), label: npc.firstName, skin: skinLookOf(npc) })}</div>`);

/** The people a child was adopted by, as they were on the day. */
const adoptiveParents = (child) => (child.adoptionInfo?.by ?? []).map((id) => (id === player().id ? player() : store.state.npcs[id])).filter(Boolean);
/** Adopts a child and, when it goes through, shows the day they came home. */
async function adoptAndWelcome(api) {
  const r = kids.adopt();
  await report(api, r);
  const child = r.childId ? store.state.npcs[r.childId] : null;
  if (child?.adoptionInfo) { child.flags.adoptionCard = 'seen'; api.changed(); await openAdoptionCard(child, { title: `Welcome Home, ${child.firstName}!`, parents: adoptiveParents(child), button: `Hello, ${child.firstName}` }); }
}

async function report(api, r) {
  api.changed();
  await messageModal({ body: r.text, tone: r.tone });
}

// ---------- Flows that need more than one step ----------

async function giveGift(api, npc) {
  const c = country();
  const cash = player().finance.cash;
  const tier = await pickModal({
    title: `A gift for ${npc.firstName}`,
    options: rel.GIFTS.map((g) => {
      const cost = localMoney(g.cost, c);
      return { value: g.id, label: g.name, sub: fmtMoney(cost, c), disabled: cash < cost };
    }),
  });
  if (tier) await report(api, rel.interact(npc.id, 'gift', tier));
}

/** Something bought for a partner (engine/bonds.js): what there is to buy now, and what it costs. */
async function romanticGift(api, npc) {
  const c = country();
  const cash = player().finance.cash;
  const id = await pickModal({
    title: `Something for ${npc.firstName}`,
    body: 'A gift is theirs to keep, or to hand back. What it means to them depends on them.',
    options: bonds.giftsFor().map((g) => ({ value: g.id, label: `${g.name[0].toUpperCase()}${g.name.slice(1)}`, sub: fmtMoney(g.price, c), disabled: cash < g.price })),
  });
  if (id) await report(api, bonds.give(npc.id, id));
}

async function tripWith(api, npc) {
  const c = country();
  const id = await pickModal({ title: `Away with ${npc.firstName}`, body: 'For two. A trip promises nothing but the trip.',
    options: bonds.tripsFor().map((t) => ({ value: t.id, label: t.name, sub: fmtMoney(t.cost, c), disabled: !t.affordable })) });
  if (id) await report(api, bonds.trip(npc.id, id));
}
async function makeOver(api, npc) {
  const c = country();
  const id = await pickModal({ title: `Make over to ${npc.firstName}`, body: 'It becomes theirs, in their name, for good. Only what you own outright can be given.',
    options: bonds.givable().map((a) => ({ value: a.id, label: a.name, sub: `Worth ${fmtMoney(a.value, c)} · fees ${fmtMoney(Math.round(a.value * bonds.TRANSFER_FEE), c)}` })) });
  if (id && await confirmModal({ title: 'Give it away?', body: 'This cannot be undone. It will be theirs whatever happens between you.', yes: 'Make it over', danger: true })) await report(api, bonds.transfer(npc.id, id));
}
async function offerHome(api, npc) {
  const c = country();
  const id = await pickModal({ title: `A home for ${npc.firstName}`, body: 'They live there; you still own it, and pay its taxes and repairs.',
    options: bonds.spareHomes().map((a) => ({ value: a.id, label: a.name, sub: `Worth ${fmtMoney(a.value, c)}` })) });
  if (id) await report(api, bonds.house(npc.id, id));
}

async function proposeTo(api, npc) {
  const c = country();
  const cash = player().finance.cash;
  const ring = await pickModal({
    title: `Propose to ${npc.firstName}`,
    body: 'How close you are matters most. A better ring helps a little.',
    options: love.RINGS.map((r) => {
      const cost = localMoney(r.cost, c);
      return { value: r.id, label: r.name, sub: fmtMoney(cost, c), disabled: cash < cost };
    }),
  });
  if (ring) await report(api, love.propose(npc.id, ring));
}

async function planWedding(api, npc) {
  if (npc.flags.royal) {
    // A royal match is not planned by the couple: the palace decides whether it happens at all.
    const ask = await confirmModal({ title: 'Ask the palace for consent?',
      body: `No one marries ${npc.flags.royal.title} ${npc.firstName} without it. The palace will weigh your good name, your past and how the public sees you. If it says yes, the crown arranges and pays for the wedding, and its lawyers write the marriage contract.`,
      yes: 'Ask for consent', no: 'Not yet' });
    if (!ask) return;
    const wasRoyal = !!player().royal;
    const res = love.marry(npc.id, love.WEDDINGS[0].id, false);
    await report(api, res);
    // The palace said yes, and you are joining the family: the wedding is yours to shape.
    if (res.ok && !wasRoyal && player().royal?.by === 'marriage') {
      const picks = {};
      for (const [key, title, body] of [['scale', 'The wedding', 'The crown pays. What kind of day will it be?'], ['media', 'The cameras', 'The whole country wants to watch.'], ['honeymoon', 'Afterward', 'Where will the two of you go?']]) {
        picks[key] = await pickModal({ title, body, cancel: 'Let the palace decide', options: court.WEDDING[key].map((o) => ({ value: o.id, label: o.name, sub: o.sub })) }) ?? court.WEDDING[key][0].id;
      }
      await report(api, court.royalWedding(npc.id, picks));
    }
    return;
  }
  const mine = player().royal;
  if (mine?.by === 'birth' && !mine.reigning && ['heir', 'royal'].includes(mine.rank) && MONARCHIES[mine.countryId]?.leavesOnMarriage && player().gender === 'female') {
    const go = await confirmModal({ title: 'Leave the royal family?', body: `By the law of your house, a princess who marries outside it gives up her title and her place in the family. If you marry ${npc.firstName}, you will be a private citizen.`, yes: 'I understand', no: 'Not yet' });
    if (!go) return;
  }
  // The wedding is planned with a wedding planner, piece by piece, and then it happens; or, with those scenes turned off
  // in Settings, on one page with a "Just married!" card (js/ui/weddingPlanner.js).
  const r = await openWedding(api, npc);
  api.changed();
  // Off on the honeymoon booked with the wedding: the journey, the trip, the postcard (js/ui/globalLife.js goOnTrip).
  if (r?.honeymoonTrip) { const { goOnTrip } = await import('../globalLife.js'); await goOnTrip(api, r.honeymoonTrip); api.changed(); }
  // With the scenes turned off, the honeymoon is planned after, in the trip planner.
  else if (r?.married && r.honeymoon) await planHoneymoon(api, npc, { cruise: r.honeymoon === 'cruise' });
}

async function fileForDivorce(api, npc) {
  const c = country();
  const owed = love.settlement(npc.id);
  const money = npc.prenup ? 'Your prenup means you each keep what is yours.'
    : owed > 0 ? `With no prenup, you would pay ${npc.firstName} about ${fmtMoney(owed, c)}.`
      : owed < 0 ? `With no prenup, you would receive about ${fmtMoney(-owed, c)}.` : 'There is nothing to split.';
  const yes = await confirmModal({
    title: `Divorce ${npc.firstName}?`,
    body: `${money} Lawyers cost ${fmtMoney(localMoney(love.DIVORCE_FEE, c), c)}. This cannot be undone.`,
    yes: 'File for divorce', danger: true,
  });
  if (yes) await report(api, love.divorce(npc.id));
}

async function rename(api, npc) {
  const name = await inputModal({ title: `Rename ${npc.firstName}`, label: 'New first name', value: npc.firstName, maxLength: 20 });
  if (name) await report(api, kids.renameChild(npc.id, name));
}

async function lookForLove(api) {
  if (!love.interest()) {
    const want = await pickModal({
      title: 'Who are you interested in?',
      options: [{ value: 'women', label: 'Women' }, { value: 'men', label: 'Men' }, { value: 'everyone', label: 'Everyone' }],
    });
    if (!want) return;
    love.setInterest(want);
    api.changed();
  }
  const place = await pickModal({
    title: 'Look for love',
    body: 'You can meet up to three new people a year.',
    options: love.meetingPlaces().map((m) => ({ value: m.id, label: m.name, sub: m.desc })),
  });
  if (!place) return;
  const met = love.meetSomeone(place);
  api.changed();
  if (!met.ok) { await messageModal({ body: met.text }); return; }
  const n = met.npc;
  const ask = await confirmModal({
    title: `${n.firstName} ${n.lastName}, ${n.age}`,
    body: `${n.firstName} is ${met.blurb}.`,
    yes: 'Ask them out', no: 'Not for you',
  });
  if (ask) await report(api, love.askOutStranger(n));
}

// ---------- One person ----------

/** Sliders for someone's stats and talents. Nothing changes until Save. */
function editPerson(api, npc, done = () => openNpc(npc, api)) {
  const pet = npc.role === 'pet';
  const meters = rel.EDITABLE_METERS.filter(([k]) => !pet || k === 'relationship' || k === 'health');
  const talents = pet ? [] : rel.EDITABLE_TALENTS;
  const slider = (group, key, label, value) => `<label class="slider"><span>${esc(label)}</span>
    <input type="range" min="0" max="100" step="1" value="${Math.round(value)}" data-group="${group}" data-key="${key}">
    <output>${Math.round(value)}</output></label>`;
  const modal = openModal(`
    <h2>${esc(npc.firstName)} ${pet ? '' : esc(npc.lastName)}</h2>
    <p class="body muted">Set anything you like. This changes them, not how the story has gone so far.</p>
    <div class="slider-group">${pet ? 'Stats' : 'Stats'}</div>
    ${meters.map(([k, label]) => slider('meters', k, pet && k === 'relationship' ? 'Bond' : label, npc.meters[k])).join('')}
    ${talents.length ? `<div class="slider-group">Talents</div>${talents.map(([k, label]) => slider('talents', k, label, npc.talents?.[k] ?? 0)).join('')}` : ''}
    ${pet ? '' : '<div class="btn-stack" style="margin-top:8px"><button class="btn" data-look>Edit their look</button></div>'}
    <div class="btn-row" style="margin-top:8px">
      <button class="btn" data-cancel>Cancel</button>
      <button class="btn primary" data-save>Save</button>
    </div>`, { dismissable: true });
  modal.el.addEventListener('input', (e) => { if (e.target.matches('input[type=range]')) e.target.nextElementSibling.textContent = e.target.value; });
  modal.el.querySelector('[data-look]')?.addEventListener('click', async () => {
    modal.close();
    // Everything about their face, including eye spacing and the sizes of their features.
    const next = await openAppearanceEditor({ title: `${npc.firstName}'s look`, appearance: npc.appearance, age: npc.age, gender: npc.gender, seed: npc.id, confirm: 'Save their look' });
    if (next) { npc.appearance = next; api.changed(); }
    done();
  });
  modal.el.querySelector('[data-cancel]').addEventListener('click', () => { modal.close(); done(); });
  modal.el.querySelector('[data-save]').addEventListener('click', () => {
    const values = { meters: {}, talents: {} };
    for (const input of modal.el.querySelectorAll('input[type=range]')) values[input.dataset.group][input.dataset.key] = Number(input.value);
    rel.editNpc(npc.id, values);
    modal.close();
    api.changed();
    done();
  });
}

/** Where someone was born, lives, and has lived: from the same records as Places I've Lived. */
function geoLine(npc) {
  if (npc.role === 'pet') return '';
  const born = npc.bornIn && COUNTRIES[npc.bornIn] ? placeName(npc.bornIn, npc.birthCity ?? null, store.state.year - npc.age) : null;
  const now = typeof npc.flags.abroad === 'string' && COUNTRIES[npc.flags.abroad] ? COUNTRIES[npc.flags.abroad].name : COUNTRIES[player().countryId].name;
  const lived = new Set((npc.places ?? []).map((l) => l.countryId)).size;
  const home = npc.flags.homeLanguage?.pace ? ` Growing up with ${npc.flags.homeLanguage.lang.replace(/^./, (c) => c.toUpperCase()).replace('_', ' ')} at home.` : '';
  // Family roots, when they are somewhere other than where they were born.
  const roots = rootsText(npc.appearance, npc.bornIn);
  return `<p class="muted" style="margin-top:8px">${born ? `Born in ${esc(born)}. ` : ''}${npc.alive ? `Lives in ${esc(now)}.` : ''}${lived > 1 ? ` Has lived in ${lived} countries.` : ''}${esc(home)}${roots ? ` ${esc(roots)}` : ''}</p>`;
}

/** What the courts recorded about someone, as far as it is public. */
function courtRecord(npc) {
  const rows = (npc.flags.legalHistory ?? []).filter((h) => h.kind !== 'sealed');
  const j = npc.flags.justice;
  const role = j && !['civilian', 'inmate', 'released'].includes(j.kind) ? `<div class="kv"><span>Work</span><span>${esc(npc.occupation ?? '')}${j.retired ? `, retired ${j.retired}` : ''}${j.caseIds?.length ? ` · ${j.caseIds.length} case${j.caseIds.length === 1 ? '' : 's'}` : ''}</span></div>` : '';
  const inside = npc.flags.inmate && !npc.flags.inmate.released
    ? `<div class="kv"><span>Inside</span><span>${esc(npc.flags.inmate.yearsLeft)} year${npc.flags.inmate.yearsLeft === 1 ? '' : 's'} left · loves ${esc(npc.flags.inmate.interest)} · wants to ${esc(npc.flags.inmate.goal)}</span></div>` : '';
  if (!rows.length && !role && !inside) return '';
  return `<div class="section-label" style="margin-top:0">Court and custody</div>${role}${inside}
    ${rows.slice(-8).reverse().map((h) => `<div class="kv"><span>${h.year ?? ''}${h.age != null ? ` · age ${h.age}` : ''}</span><span>${esc(h.text)}</span></div>`).join('')}
    <div style="height:14px"></div>`;
}

/** A profile's actions in labeled groups (Together, Talk, Romance, Between you, Gifts and trips, Ask, Help, Hard moments), each
 *  folded under its name with a count: the first one with anything in it is open, so a long list stays easy to scan. */
function grouped(actions) {
  const groupOf = (a) => a.group ?? together.GROUP_OF[a.id] ?? (a.danger ? 'conflict' : 'more');
  let shown = 0;
  return together.GROUPS.map(([g, name]) => {
    const here = actions.filter((a) => groupOf(a) === g);
    if (!here.length) return '';
    shown++;
    // Each group is a plain heading with its buttons under it: nothing to unfold on a page of its own.
    return `<section class="action-group"><div class="section-label">${esc(name)}</div><div class="btn-stack">${here.map((a) => `<button class="btn ${a.danger ? 'danger' : ''}${a.why ? ' has-why' : ''}" data-act="${a.id}" ${a.done || a.why ? 'disabled' : ''}>${esc(a.label)}${a.done ? ' · done this year' : ''}${a.why ? `<small>${esc(a.why)}</small>` : ''}</button>`).join('')}</div></section>`;
  }).join('');
}

/**
 * The profile of anyone in the world: the same person on every screen (Digital Life opens it too), never a copy. People who are not part of the player's
 * life (a judge, a witness, an inmate on another landing) are shown without
 * the actions that need a relationship.
 *
 * @param {Function} [back]  where this was opened from, when not from the list: called when the profile is left,
 *                           so that screen can come back as it was
 * @param {{readOnly?:boolean}} [o]
 */
export function openNpc(npc, api, back, o = {}) {
  const inLife = player().npcIds.includes(npc.id) && !o.readOnly;
  // An animal has a profile of its own, kept for good in the family's record.
  if (npc.role === 'pet' && animalById(npc.id)) return zooUi.openAnimalProfile(api, npc.id);
  lives.ensureLife(npc);
  const m = npc.meters;
  const isPet = npc.role === 'pet';
  const meters = isPet
    ? meterHtml('Bond', m.relationship, true) + meterHtml('Health', m.health, true)
    : [['Relationship', m.relationship], ['Money', m.money], ['Intellect', m.intellect],
      ['Charm', m.charm], ['Health', m.health], ['Generosity', m.generosity], ['Crazy', m.crazy], ...(together.keepsTrust(npc) ? [['Trust in you', together.trustOf(npc)]] : [])]
      .map(([n, v]) => meterHtml(n, v, true)).join('');
  const detail = npc.flags.clinician ? '' : [npc.flags.royal ? `${npc.flags.royal.title}${npc.flags.royal.line ? `, ${npc.flags.royal.line === 1 ? 'next' : `number ${npc.flags.royal.line}`} in line to the throne` : ''}` : '', npc.occupation, npc.age >= 16 && npc.orientation && npc.orientation !== 'straight' && (npc.flags.cameOut || npc.role !== 'child') ? who.orientationName(npc.orientation).toLowerCase() : '', who.stanceLabel(npc).toLowerCase(), typeof npc.flags.abroad === 'string' && COUNTRIES[npc.flags.abroad] ? `lives in ${COUNTRIES[npc.flags.abroad].name}` : familyStatus(npc).toLowerCase(), npc.marriedAtAge != null && npc.role === 'spouse' ? `${player().age === npc.marriedAtAge ? 'newly married' : `married ${player().age - npc.marriedAtAge} yr`}${npc.prenup ? ', prenup' : ''}` : '']
    .filter(Boolean).map((x) => ` · ${esc(x)}`).join('');
  const owns = (npc.holdings ?? []).length ? `<p class="muted" style="margin-top:8px">Owns: ${esc(npc.holdings.join(', '))}.</p>` : '';
  const known = (npc.traits ?? []).map((id) => TRAIT_BY_ID[id]).filter(Boolean);
  const traitChips = known.length
    ? `<div class="chips" style="margin-top:10px">${known.map((t) => `<span class="chip">${esc(t.name)}</span>`).join('')}</div>` : '';
  const rival = store.state.npcs[npc.flags.feudWith];
  const feudNote = rival?.alive ? `<p class="muted" style="margin-top:8px">Not speaking to ${esc(rival.firstName)} at the moment.</p>` : '';
  // How you feel about them, and why: the strongest feeling only, on one line (engine/sentiments.js).
  const feeling = feelings.strongest(npc);
  const feelNote = feeling ? `<p class="muted" style="margin-top:6px"><span aria-hidden="true">${feelings.toneOf(feeling) === 'good' ? '💛' : '💢'}</span> ${esc(feelings.profileLine(npc))}</p>` : '';
  const expecting = player().flags.pregnancy?.otherId === npc.id
    ? '<p class="muted" style="margin-top:8px">You are expecting a baby together.</p>' : '';
  // What is between the two of you, as the player knows it (engine/bonds.js): never shown as anybody else's knowledge.
  const tie = bonds.summary(npc);
  const between = tie ? `<div class="section-label" style="margin-top:0">Between you</div>
       <div class="kv"><span>${esc(tie.label)}</span><span>since ${tie.since}</span></div>
       ${tie.terms ? `<div class="kv"><span>Terms</span><span>${esc(tie.terms)}</span></div>` : ''}
       ${tie.trust != null ? `<div class="kv"><span>Trust</span><span>${tie.trust < 35 ? 'Badly damaged' : 'Being rebuilt'}</span></div>` : ''}
       ${tie.bond.type !== 'primary' ? `<div class="kv"><span>Who knows</span><span>${tie.knownBy.length ? esc(tie.knownBy.map((k) => `${k.name} ${k.level === 'knows' ? 'knows' : 'suspects'} (${k.how})`).join('; ')) : 'Only the two of you'}</span></div>` : ''}
       ${tie.gifts.length ? `<div class="kv"><span>Gifts</span><span>${esc(tie.gifts.map((g) => `${g.name}, ${g.year}`).join('; '))}</span></div>` : ''}
       ${tie.history.map((h) => `<div class="kv"><span>${h.year}</span><span>${esc(h.text)}</span></div>`).join('')}
       <div style="height:14px"></div>` : '';
  const history = npc.memories?.length
    ? `${between}<div class="section-label" style="margin-top:0">What they remember</div>
       ${npc.memories.map((x) => `<div class="kv"><span>When you were ${x.age}</span><span>${esc(x.text)}</span></div>`).join('')}
       <div style="height:14px"></div>` : between;

  const life = lives.lifeSummary(npc);
  const at = npc.role === 'child' && npc.alive ? kid.schoolLine(npc) : null;
  if (at) life.unshift(at);
  const lifeCard = life.length ? `<div class="section-label" style="margin-top:0">Their life</div>
    ${life.map(([a, b]) => `<div class="kv"><span>${esc(a)}</span><span>${esc(b)}</span></div>`).join('')}
    <div style="height:14px"></div>` : '';
  const timeline = npc.life?.history.length
    ? `<div class="section-label" style="margin-top:0">What has happened to them</div>
       ${npc.life.history.slice(-14).reverse().map((h) => `<div class="kv"><span>Age ${h.age}</span><span>${esc(h.text.charAt(0).toUpperCase() + h.text.slice(1))}.</span></div>`).join('')}
       <div style="height:14px"></div>` : '';
  const sharedHealth = npc.flags.clinician ? [] : npcHealthLines(npc);
  const healthCard = sharedHealth.length ? `<div class="section-label" style="margin-top:0">What they have shared about their health</div>
    ${sharedHealth.map(([a, b]) => `<div class="kv"><span>${esc(a)}</span><span>${esc(b)}</span></div>`).join('')}
    ${npcCareHistory(npc).slice(0, 6).map(([y, t]) => `<div class="kv"><span>${y}</span><span>${esc(t.charAt(0).toUpperCase() + t.slice(1))}</span></div>`).join('')}
    <div style="height:14px"></div>` : '';
  // Their digital life, as far as the player can see it: accounts by name, and the moments the two of you share.
  const online = store.state.digital ? accountsOf(npc.id).filter((a) => a.status !== 'deleted') : [];
  const shared = store.state.digital ? eventsOf(npc.id).filter((e) => e.charIds.includes(player().id) && e.visibility !== 'private').slice(0, 8) : [];
  const digitalCard = online.length || shared.length ? `<div class="section-label" style="margin-top:0">Online</div>
    ${online.map((a) => `<div class="kv"><span>${esc(PLATFORM_BY_ID[a.platformId].name)}</span><span>@${esc(a.handle)}${a.status === 'active' ? '' : ` · ${esc(a.status)}`}</span></div>`).join('')}
    ${shared.map((e) => `<div class="kv"><span>${e.year}</span><span>${esc(e.summary)}</span></div>`).join('')}
    <div style="height:14px"></div>` : '';
  const canEncourage = npc.alive && npc.life?.aspiration && !npc.life.aspiration.achieved && npc.age >= 16;

  const actions = !inLife ? [] : [
    ...(npc.alive ? love.romanceActions(npc) : []),
    ...(npc.alive ? bonds.bondActions(npc) : []),
    ...((npc.role === 'child' || kid.homeKid(npc)) && npc.alive ? kid.actionsFor(npc) : []), // your own, a stepchild at home, a child in your care
    ...(canEncourage ? [{ id: 'encourage', label: 'Encourage their ambition' }] : []),
    ...npcCareActions(npc),
    // A method in place (an implant, an IUD, a pill, a permanent method) greys it out, with why underneath.
    ...(kids.canTryForBaby(npc) ? [{ id: 'baby', label: 'Try for a baby', why: kids.tryBlockedBy() }] : []),
    ...(kids.ivfOpen(npc) ? [{ id: 'ivf', label: `Try IVF (${fmtMoney(kids.ivfPrice(), country())})`, group: 'love', why: kids.tryBlockedBy({ ivf: true }) }] : []),
    ...(npc.birthInfo || canTagOlder(npc) ? [{ id: 'birthTag', label: 'Their birth tag' }] : []),
    ...(npc.adoptionInfo ? [{ id: 'adoptionCard', label: 'Their adoption day card' }] : []),
    ...(kids.canRename(npc) ? [{ id: 'rename', label: 'Change their name' }] : []),
    ...(npc.alive && who.canTalk(npc) ? [{ id: 'talkIdentity', label: 'Talk to them about who you are' }] : []),
    ...(npc.alive && kinCase.inside(npc) ? [{ id: 'visitInside', label: 'Visit them in prison' }, { id: 'writeInside', label: 'Write to them' }] : []),
    ...(npc.alive ? rel.basicActions(npc) : []),
    ...(npc.alive && npc.role !== 'pet' ? together.bondActions(npc) : []),
    ...(npc.flags.houseId ? [{ id: 'dynasty', label: 'See them in the dynasty journal' }] : []),
    ...(npc.role !== 'pet' ? [{ id: 'places', label: 'Places they have lived' }] : []),
  ];
  // Editing stats and talents is a small gear beside the name, not a button in the list.
  const editLabel = npc.role === 'pet' ? 'Edit stats' : 'Edit stats and talents';
  const gear = inLife && npc.alive && !npc.flags.clinician
    ? `<button class="icon-btn edit-gear" data-act="edit" aria-label="${esc(editLabel)}" title="${esc(editLabel)}">${icon('gear')}</button>` : '';
  // Friendly things first, destructive things last.
  actions.sort((a, b) => Number(!!a.danger) - Number(!!b.danger));

  // A clinician's profile is a professional one: their work and your care with them, no personal meters.
  const clinic = npc.flags.clinician ? careRelationship(npc) : '';
  const modal = openModal(`
    <div class="row" style="border:0;padding:0;background:none">
      ${portrait(npc)}
      <div class="main"><strong>${esc(npc.firstName)} ${isPet ? '' : esc(npc.lastName)}</strong>
        <small>${esc(rel.roleLabel(npc))} · ${npc.alive ? `age ${npc.age}` : `died at ${npc.age}`}${detail}</small></div>
      ${gear}
    </div>
    ${clinic || `${traitChips}${owns}${feelNote}${feudNote}${expecting}${geoLine(npc)}
    <div style="margin:12px 0 16px">${meters}</div>`}
    ${grouped(actions)}
    ${(() => { const about = `${lifeCard}${healthCard}${history}${timeline}${courtRecord(npc)}${digitalCard}`; return about.trim() ? `<details class="more about-them"><summary>About ${isPet ? 'them' : esc(npc.firstName)}: life, history, memories</summary>${about}</details>` : ''; })()}
    <div class="btn-stack" style="margin-top:12px">
      <button class="btn" data-close>${back ? 'Back' : 'Close'}</button>
    </div>`, { dismissable: true, full: true, title: `${npc.firstName}${isPet ? '' : ` ${npc.lastName}`}`, onDismiss: () => back?.() });

  modal.el.addEventListener('click', async (e) => {
    if (e.target.closest('[data-close]')) { modal.close(); return back?.(); }
    const id = e.target.closest('[data-act]')?.dataset.act;
    if (!id) return undefined;
    modal.close();
    const flows = {
      gift: () => giveGift(api, npc),
      propose: () => proposeTo(api, npc),
      wedding: () => planWedding(api, npc),
      divorce: () => fileForDivorce(api, npc),
      rename: () => rename(api, npc),
      birthTag: () => olderBirthInfo(npc) && openBirthTag(npc, { title: `${npc.firstName}'s Birth Tag`, parents: [...(npc.role === 'child' ? [player()] : []), ...(npc.parentIds ?? []).map((id) => store.state.npcs[id])].filter(Boolean).slice(0, 2) }),
      adoptionCard: () => openAdoptionCard(npc, { title: `${npc.firstName}'s Adoption Day`, parents: adoptiveParents(npc) }),
      askOut: () => report(api, love.askOut(npc.id)),
      date: () => report(api, love.goOnDate(npc.id)),
      hookUp: async () => { await report(api, love.hookUp(npc.id)); if (store.state.pendingEvents.length) await api.pending?.(); },
      askCasual: () => report(api, bonds.propose(npc.id, 'casual')),
      askFwb: () => report(api, bonds.propose(npc.id, 'fwb')),
      askSecret: () => report(api, bonds.propose(npc.id, 'secret')),
      askOneNight: () => report(api, bonds.propose(npc.id, 'onenight')),
      bondTime: () => report(api, bonds.spendTime(npc.id)),
      // A decision the night brought (emergency contraception after a broken condom) is asked now, while it can help.
      bondIntimate: async () => { await report(api, bonds.intimate(npc.id)); if (store.state.pendingEvents.length) await api.pending?.(); },
      bondGift: () => romanticGift(api, npc),
      bondTrip: () => tripWith(api, npc),
      bondTransfer: () => makeOver(api, npc),
      bondHouse: () => offerHome(api, npc),
      bondUnhouse: () => report(api, bonds.unhouse(npc.flags.housedIn)),
      bondExclusive: () => report(api, bonds.discussExclusive(npc.id)),
      bondOpen: () => report(api, bonds.discussOpen(npc.id)),
      bondOfficial: () => report(api, bonds.makeOfficial(npc.id)),
      bondEnd: () => report(api, bonds.end(npc.id)),
      bondConfess: () => report(api, bonds.confess(npc.id)),
      bondControl: async () => { const { openHealth } = await import('../health/hub.js'); openHealth(api, { section: 'repro', page: 'bc' }); },
      baby: () => report(api, kids.tryForBaby(npc.id)),
      ivf: () => report(api, kids.tryIvf(npc.id)),
      encourage: () => report(api, lives.encourage(npc.id)),
      encourageCare: () => report(api, encourageCare(npc.id)),
      goWithCare: () => report(api, goWithCare(npc.id)),
      askCare: () => report(api, askCare(npc.id)),
      helpCare: () => report(api, helpCare(npc.id)),
      visitCare: () => report(api, visitCare(npc.id)),
      homework: async () => {
        const how = await pickModal({ title: `${npc.firstName}'s homework`, body: 'How you help matters, and what works depends on the child.', options: kid.HOMEWORK.map((h) => ({ value: h.id, label: h.label, sub: h.sub })) });
        if (how) await report(api, kid.homework(npc.id, how));
      },
      schoolEvent: () => report(api, kid.attend(npc.id)),
      carePlan: () => report(api, kid.carePlanMeeting(npc.id)),
      kidTutor: async () => {
        const c = country();
        const yes = await confirmModal({ title: 'Pay for a tutor?', body: `Two evenings a week for a year: ${fmtMoney(localMoney(kid.TUTOR_COST, c), c)}.`, yes: 'Pay for it' });
        if (yes) await report(api, kid.tutor(npc.id));
      },
      kidSchool: async () => {
        const c = country();
        const pick = await pickModal({ title: `A school for ${npc.firstName}`, body: 'Moving a child takes them away from their friends. A school that suits them can be worth it.',
          options: kid.schoolOptions(npc.id).map((o) => ({ value: o.id, label: `${o.name}${o.now ? ' (now)' : ''}`, sub: o.why || `${o.blurb}${o.fee ? ` ${fmtMoney(o.fee, c)} a year.` : ''}`, disabled: !!o.why || o.now })) });
        if (pick) await report(api, kid.moveSchool(npc.id, pick));
      },
      uniPlans: async () => {
        const mine = kid.myUniversity();
        const how = await pickModal({ title: `${npc.firstName}'s plans`, body: `${npc.firstName} is ${npc.age}. The decision is theirs to make; you can help them make it.`,
          options: kid.UNI_TALKS.map((t) => ({ value: t.id, label: t.id === 'mine' && mine ? `Suggest ${mine.name}` : t.label, sub: t.sub, disabled: t.id === 'mine' && !mine })) });
        if (how) await report(api, kid.uniTalk(npc.id, how));
      },
      talkIdentity: () => report(api, who.talkItThrough(npc.id)),
      edit: () => editPerson(api, npc, () => openNpc(npc, api, back)),
      visitInside: () => report(api, kinCase.visitKin(npc.id)),
      writeInside: () => report(api, kinCase.writeToKin(npc.id)),
      dynasty: () => openDynasty(npc.flags.houseId),
      places: () => openExplore(api, { view: 'person', params: { id: archiveIdOf(npc) } }),
      breakUp: async () => {
        const yes = await confirmModal({ title: `End things with ${npc.firstName}?`, body: 'They will become an ex.', yes: 'End it', danger: true });
        if (yes) await report(api, love.breakUp(npc.id));
      },
    };
    if (id.startsWith('with:')) {
      const opts = together.bondOptions(npc.id, id);
      const label = actions.find((x) => x.id === id)?.label ?? '';
      // Some actions ask with a dropdown dialog (a sleepover: what to do); the rest with a list.
      const how = together.bondSelect(npc.id, id);
      const pick = !opts ? undefined : how ? await selectModal({ ...how, options: opts }) : await pickModal({ title: label, options: opts });
      if (!opts || pick) {
        await report(api, together.doBond(npc.id, id, pick));
        // Something that happened because of it (a scene during the night) plays now, not next year.
        if (store.state.pendingEvents.length) await api.pending?.();
      }
    } else await (flows[id] ?? (() => report(api, rel.interact(npc.id, id))))();
    // Opened from somewhere else: go back there once the thing is done (the stat editor returns here by itself).
    if (id !== 'edit' && id !== 'dynasty') back?.();
    return undefined;
  });
}
zooUi.connect({ openPerson: openNpc, editStats: editPerson });
sportsUi.connect({ openPerson: openNpc });
hoodUi.connect({ openPerson: openNpc });

/** Your groups of friends: who is in each, since when, and what has happened to them (engine/friendGroups.js). */
function openFriendGroups(api) {
  const gs = friendGroupsOf().sort((a, b) => (a.status === b.status ? b.formed - a.formed : a.status === 'together' ? -1 : 1));
  const body = gs.map((g) => `<div class="card" style="margin-top:10px"><h3>${esc(g.name)}</h3>
    <p class="muted">${g.status === 'together' ? `Together since ${g.formed}` : `${g.formed}, drifted apart`}${g.school ? ` · from ${esc(g.school)}` : ''}${g.at === 'after school' ? ' · still going after school' : ''}</p>
    ${g.members.map((id) => store.state.npcs[id]).filter(Boolean).map((n) => `<button class="row" data-gnpc="${n.id}"><div class="main"><strong>${esc(n.firstName)} ${esc(n.lastName)}</strong><small>${esc(rel.roleLabel(n))} · age ${n.age}</small></div></button>`).join('')}
    ${g.history.length ? `<details class="more"><summary>What happened</summary>${g.history.slice(-8).reverse().map((h) => `<div class="kv"><span>${h.year}</span><span>${esc(h.text)}</span></div>`).join('')}</details>` : ''}</div>`).join('');
  const m = openModal(`<h2>Friend groups</h2>${body}<button class="btn" data-close style="margin-top:14px;width:100%">Close</button>`, { dismissable: true });
  m.el.addEventListener('click', (e) => {
    if (e.target.closest('[data-close]')) return m.close();
    const id = e.target.closest('[data-gnpc]')?.dataset.gnpc;
    if (id) { m.close(); return openNpc(store.state.npcs[id], api); }
    return undefined;
  });
}

/** Look for Love and Adopt a Child, for the Self tab: what you can start yourself. Greyed, with why, until open. */
export function loveFamilyGroup() {
  const c = country();
  const pp = player();
  const rows = [];
  if (love.canLookForLove()) rows.push(navRow({ attrs: 'data-lovefam="love"', label: 'Look for Love', ico: 'heart' }));
  else if (!love.partner()) rows.push(lockedRow('Look for Love', pp.legal.incarceration ? 'Not from where you are' : fromAge(pp.age, love.DATING_AGE) || 'Not open to you now', 'heart'));
  if (kids.canAdopt()) rows.push(navRow({ attrs: 'data-lovefam="adopt"', label: 'Adopt a Child', sub: fmtMoney(localMoney(kids.ADOPTION_FEE, c), c), ico: 'child' }));
  else rows.push(lockedRow('Adopt a Child', pp.legal.incarceration ? 'Not from where you are' : fromAge(pp.age, 21) || 'Your family is already large', 'child'));
  // Foster and kinship care (engine/fostering.js): open to look at from 21; applying needs a home of your own.
  if (pp.age >= 21) rows.push(navRow({ attrs: 'data-lovefam="foster"', label: 'Fostering', sub: fostering.activePlacements().length ? `${fostering.activePlacements().length} living with you` : fostering.fostering().status === 'approved' ? 'Approved carer' : 'Give a child a home for a while', ico: 'child' }));
  else rows.push(lockedRow('Fostering', fromAge(pp.age, 21), 'child'));
  return navGroup(rows, 'Love and Family');
}

/** Opens what a Love and Family row starts. */
export async function openLoveFamily(id, api) {
  if (id === 'love') return lookForLove(api);
  if (id === 'foster') return openFostering(api);
  if (id === 'adopt') {
    const yes = await confirmModal({ title: 'Adopt a child?', body: 'It takes a year of forms and visits, and a child joins your family for good.', yes: 'Start the adoption' });
    if (yes) return adoptAndWelcome(api);
  }
  return undefined;
}

export default {
  id: 'people', title: 'People', short: 'People',
  icon: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.5 2.7-6 6-6s6 2.5 6 6"/><circle cx="17.5" cy="9" r="2.4"/><path d="M16.5 14.2c2.6.3 4.5 2.4 4.5 5.3"/>',
  render(el, api) {
    const c = country();
    const here = hoods.currentHood(store.state);
    const nearby = new Set(here ? hoods.knownIn(store.state, here.id).filter((n) => n.role === 'neighbor').map((n) => n.id) : []);
    const list = livingNpcs().filter((n) => !nearby.has(n.id)).sort((a, b) =>
      ORDER.indexOf(a.role) - ORDER.indexOf(b.role) || b.age - a.age);

    reconcileAnimals();
    const top = [['moments', 'My Moments', '', 'calendar'], ['animals', 'Pets & Animals', '', 'paw']];
    const keep = [['tree', 'Family tree', '', 'tree'], ['archive', 'Family archive', '', 'archive'], ['digitalArchive', 'Letters and photos', '', 'letter']];
    const more = [];
    // What is not open yet is shown greyed, with why (the fifth item), so the player can see it is there.
    // Look for Love and Adopt a Child are on the Self tab (loveFamilyGroup), with your own plans, not here among your people.
    const owed = rel.timeStillOwed().length;
    if (nearby.size) more.unshift(['neighbors', 'Neighbors you know', `${nearby.size} on My Neighborhood`, 'home']);
    { const gs = friendGroupsOf(); if (gs.length) more.unshift(['groups', 'Friend groups', gs.filter((g) => g.status === 'together').map((g) => g.name).join(', ') || 'Groups you were part of', 'people']); }

    const row = (n) => `
      <button class="row rel-card" data-npc="${n.id}">
        ${portrait(n)}
        <div class="main"><strong>${n.flags.royal?.title ? `${esc(n.flags.royal.title)} ` : ''}${esc(n.firstName)} ${n.role === 'pet' ? '' : esc(n.lastName)}</strong>
          <small><span class="rel-role">${esc(rel.roleLabel(n))}</span> Age ${n.age}${kinCase.inside(n) ? ' · in prison' : n.occupation && n.occupation !== rel.roleLabel(n) ? ` · ${esc(n.occupation)}` : ''}</small></div>
        <div class="side"><span class="pct">${Math.round(n.meters.relationship)}%</span>
          <div class="mini" role="meter" aria-label="Relationship" aria-valuemin="0" aria-valuemax="100" aria-valuenow="${Math.round(n.meters.relationship)}"><i class="fill ${band(n.meters.relationship)}" style="width:${n.meters.relationship}%"></i></div></div>
      </button>`;
    const nav = (list) => list.map(([id, label, sub, ico, why]) => (why ? lockedRow(label, why, ico) : navRow({ attrs: `data-top="${id}"`, label, sub, ico })));

    el.innerHTML = `
      ${owed > 1 ? navGroup(nav([['spendAll', 'Spend time with everyone', `${owed} people you have not seen this year`, 'heart']])) : ''}
      ${list.length ? (() => {
        // The people who matter most first: partner, children, family and close friends. Everyone else (classmates,
        // coworkers, neighbors, acquaintances) is folded under one line, so the list stays a list.
        // Birth family the player is in touch with are family too: shown with the family, not folded away with classmates.
        const close = (n) => CLOSE_ROLES.includes(n.role) || !!n.flags.birthKin || (n.role === 'friend' && (n.meters.relationship >= 40 || n.flags.title === 'Best friend' || n.flags.tag));
        const groups = (people, roles = GROUPS) => roles.map(([title, rs]) => {
          const group = people.filter((n) => rs.includes(n.role));
          return group.length ? `<div class="section-label">${esc(title)}</div><div class="rel-grid">${group.map(row).join('')}</div>` : '';
        }).join('');
        const near = list.filter(close);
        const rest = list.filter((n) => !close(n));
        if (rest.length <= 4) return groups(list);
        return `${groups(near)}<details class="more people-more"><summary>Others you know <small class="muted">(${rest.length})</small></summary>${groups(rest, [['Friends', ['friend']], ...GROUPS.filter(([t]) => t !== 'Friends'), ['School', ['classmate']]])}</details>`;
      })() : '<p class="empty">There is nobody in your life right now.</p>'}
      ${navGroup([...nav([...more, ...top, ...keep]), ...[originsRow()].filter(Boolean)], 'More')}`;

    el.onclick = async (e) => {
      const row = e.target.closest('[data-npc]');
      if (row) return openNpc(store.state.npcs[row.dataset.npc], api);
      const id = e.target.closest('[data-top]')?.dataset.top;
      if (id === 'moments') return openMoments(api);
      if (id === 'origins') return openOrigins(api, (npc) => openNpc(npc, api));
      if (id === 'animals') return openAnimalHub(api);
      if (id === 'archive') return zooUi.openFamilyArchive(api);
      if (id === 'groups') return openFriendGroups(api);
      if (id === 'tree') return openFamilyTree((npc) => openNpc(npc, api), () => openFamilyHistory(api));
      if (id === 'digitalArchive') return import('../digital.js').then((m) => m.openDigitalLife(api, { section: 'archive' }));
      if (id === 'love') return lookForLove(api);
      if (id === 'spendAll') return report(api, rel.spendTimeWithAll());
      if (id === 'neighbors') return hoodUi.openNeighborhood(api, 'neighbors', null, { show: 'known' });
      if (id === 'pet') return report(api, kids.getPet());
      if (id === 'adopt') {
        const yes = await confirmModal({ title: 'Adopt a child?', body: 'It takes a year of forms and visits, and a child joins your family for good.', yes: 'Start the adoption' });
        if (yes) return adoptAndWelcome(api);
      }
      return undefined;
    };
  },
};
