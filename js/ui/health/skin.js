// My Health → Skin & Dermatology: the portrait as it looks now, what is going on with the skin (named only once a
// clinician has named it), the treatment plan and how it is going, visits, marks and scars, the next sensible
// follow-up, and a timeline of what actually happened. Everything is drawn from the saved record
// (engine/health/skin.js). A game, not medical advice.
import { store, country } from '../../state.js';
import { esc, fmtMoney } from '../../util.js';
import { pickModal, confirmModal } from '../modals.js';
import { avatarSvg, dressOfPlayer } from '../avatar.js';
import { clinicianName } from '../../engine/health/care.js';
import { dateOf } from '../../engine/health/contraception.js';
import * as K from '../../engine/health/skin.js';
import { SKIN_TREATMENT_BY_ID } from '../../data/health/skin.js';

const card = (title, body, extra = '') => `<div class="card hl-card"${extra}>${title ? `<h3>${title}</h3>` : ''}${body}</div>`;
const kv = (a, b) => `<div class="kv"><span>${esc(a)}</span><span>${b}</span></div>`;
const muted = (t) => `<p class="muted">${t}</p>`;
const pill = (text, tone = '') => `<span class="hl-pill ${tone}">${esc(text)}</span>`;
const btn = (label, act, o = {}) => `<button class="btn ${o.primary ? 'primary' : ''} hl-small" data-act="${act}" ${o.arg != null ? `data-arg="${esc(o.arg)}"` : ''} ${o.disabled ? 'disabled' : ''}>${esc(label)}</button>`;
const money = (v) => (v ? fmtMoney(v, country()) : 'No cost to you');
const who = (id) => (store.state.npcs[id] ? clinicianName(store.state.npcs[id]) : 'a clinician');
/** A close-up of the face (the template face, x 137–375, y 154–424, with a little room), so the skin can be seen. */
const FACE_BOX = '126 146 260 260';
const DISCLAIMER = muted('A simulation, not medical advice. Real decisions about skin treatment belong with a qualified clinician.');

/** The Skin & Dermatology section of My Health. */
export function skinSection(p) {
  const s = K.skinOf(p);
  const recs = s.conds;
  const present = recs.filter((r) => r.status !== 'resolved' || r.scars);
  const preview = `<div class="hl-skin-face" data-skin-face style="display:flex;gap:12px;align-items:center;flex-wrap:wrap">
      <div style="width:128px;height:128px;flex:none;border-radius:16px;overflow:hidden;background:var(--card-2, rgba(0,0,0,.04))">${avatarSvg({ age: p.age, gender: p.gender, appearance: p.appearance, seed: p.id, mood: p.stats.mood, label: `${p.firstName}, close up`, ...dressOfPlayer(p), viewBox: FACE_BOX })}</div>
      <div style="flex:1;min-width:160px">${present.length ? present.map((r) => `<div><strong>${esc(K.labelOf(r))}</strong>: ${esc(K.statusWords(r))}</div>`).join('')
        : esc('Nothing that needs care. Pores, texture and freckles are just skin.')}</div></div>`;
  const conditions = recs.map((r) => conditionCard(r, p, s)).join('');
  const tx = s.treatments.filter((t) => t.status === 'active');
  const plan = tx.length ? tx.map((t) => treatmentRow(t, p)).join('') : muted(recs.some((r) => r.status === 'active') ? 'Nothing at the moment. Leaving it is a choice too.' : 'Nothing at the moment.');
  const visits = (p.health.appointments ?? []).filter((a) => a.kind === 'skin' && a.status === 'attended').slice(-6).reverse();
  const visitList = visits.length ? visits.map((a) => kv(dateOf(Math.floor((a.wk ?? 0) / 52) * 12 + Math.min(11, Math.floor(((a.wk ?? 0) % 52) / 4.34)), p), `${esc(a.what ?? 'Skin visit')}${a.paid ? ` · ${money(a.paid)}` : ''}`)).join('') : muted('No skin visits yet.');
  const provs = K.skinProviders(p);
  const primary = provs.find((o) => o.kind === 'primary');
  const derm = provs.find((o) => o.kind === 'derm');
  const actions = `<div class="btn-row" style="flex-wrap:wrap">
      ${btn(`Discuss a skin concern${primary ? ` (${money(primary.cost)})` : ''}`, 'skinConsult', { arg: 'primary', primary: true, disabled: !primary })}
      ${derm ? btn(`See a dermatologist (${money(derm.cost)})`, 'skinConsult', { arg: 'derm' }) : ''}
      ${recs.some((r) => r.status !== 'resolved' || r.scars) ? btn('Ask about treatment', 'skinTreat') : ''}
      ${recs.some((r) => r.lastVisit) ? btn('Review progress', 'skinReview') : ''}
    </div>${!derm ? muted(store.state.year < 1900 ? 'There are no dermatologists here yet: a family doctor sees skin.' : 'No dermatology clinic nearby: a family doctor sees skin.') : ''}`;
  const timeline = recs.flatMap((r) => r.events.map((e) => ({ ...e, label: K.labelOf(r) }))).sort((a, b) => a.abs - b.abs).slice(-14);
  return `${card('Your skin now', `${preview}${actions}`)}
    ${conditions}
    ${card('Treatment plan', plan)}
    ${card('Skin visits', visitList)}
    ${timeline.length ? card('Timeline', timeline.map((e) => kv(dateOf(e.abs, p), `${esc(e.label)}: ${esc(e.text)}`)).join('')) : ''}
    ${DISCLAIMER}`;
}

function conditionCard(r, p, s) {
  const since = `since ${r.onsetAge}`;
  const rows = [kv('Now', `${esc(cap(K.statusWords(r)))} ${r.status === 'active' && r.flareUntil != null ? pill('flare', '') : ''}`), kv('Began', esc(since))];
  rows.push(kv('Diagnosis', r.dx ? `${esc(cap(r.dx.name))}, ${esc(who(r.dx.providerId))}` : 'Not looked at by a clinician yet'));
  if (r.kind === 'acne') {
    const marks = r.marks.pih + r.marks.pie;
    if (marks >= 0.5) rows.push(kv('Marks', `${r.marks.pih >= r.marks.pie ? 'Flat brown marks' : 'Flat pink-red marks'} left by spots. Not scars: they fade over months.`));
    if (r.scars) rows.push(kv('Scars', `${r.scars === 1 ? 'A few small scars' : 'Some scarring'}${r.scarsSoftened ? ', softened by treatment' : ''}. They stay when the acne itself settles.`));
  }
  if (r.kind === 'rosacea' && r.vessels) rows.push(kv('Small vessels', 'Visible on the cheeks'));
  const next = nextStep(r, p, s);
  if (next) rows.push(kv('Next', esc(next)));
  return card(esc(K.labelOf(r)), rows.join(''), ` data-skin-rec="${esc(r.id)}"`);
}
const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);

/** The next sensible step, from what is going on: never a nag, and nothing when nothing is needed. */
function nextStep(r, p, s) {
  if (r.status === 'resolved') return r.scars ? 'Nothing needed. A dermatologist can talk about the scars if you want to.' : '';
  const tx = s.treatments.filter((t) => t.recId === r.id && t.status === 'active' && !SKIN_TREATMENT_BY_ID[t.treatmentId].otc);
  const t = tx.find((x) => !x.response);
  if (t) return `See how ${SKIN_TREATMENT_BY_ID[t.treatmentId].name.toLowerCase()} is going around ${dateOf(t.startAbs + 3, p)}.`;
  if (tx.some((x) => x.response === 'none')) return 'A follow-up to look at other options.';
  if (!r.dx && r.severity >= 1) return 'A doctor can take a look if you would like.';
  if (r.kind === 'acne' && r.severity >= 2 && !tx.length) return 'Moderate acne usually does better with treatment: worth asking about.';
  if (r.referred && r.lastVisit?.profession !== 'dermatologist') return 'Referred to a dermatologist.';
  return '';
}

function treatmentRow(t, p) {
  const def = SKIN_TREATMENT_BY_ID[t.treatmentId];
  const months = K.absNow() - t.startAbs;
  const how = t.response ? { good: 'Working well', partial: 'Helping a little', none: 'Not much change' }[t.response] : `Early days (${months} month${months === 1 ? '' : 's'})`;
  return `<div class="hl-row" data-skin-tx="${esc(t.id)}" style="margin-bottom:10px">${kv(def.name, `${pill(how, t.response === 'good' ? 'good' : '')}`)}
    ${def.course ? muted(`A ${def.course}-month course, ${Math.min(months, def.course)} done.`) : ''}
    ${t.providerId ? muted(`Prescribed by ${esc(who(t.providerId))}.`) : ''}
    ${t.side ? muted(`Side effect: ${esc(t.side)}.`) : ''}
    <div class="btn-row">${btn('Stop', 'skinStop', { arg: t.id })}</div></div>`;
}

/** What the section's buttons do, for openHealth's flows. */
export function skinFlows({ p, after, draw }) {
  return {
    skinConsult: (kind) => after(K.consult(kind || 'primary', p)),
    skinReview: () => after(K.followUp(p)),
    skinStop: async (id) => ((await confirmModal({ title: 'Stop this treatment?', body: 'The record stays. You can talk about other options whenever you like.', yes: 'Stop it' })) ? after(K.stopTreatment(id, p)) : draw(true)),
    skinTreat: async () => {
      const recs = K.skinOf(p).conds.filter((r) => r.status !== 'resolved' || r.scars);
      if (!recs.length) return draw(true);
      const recId = recs.length === 1 ? recs[0].id : await pickModal({ title: 'For what?', options: recs.map((r) => ({ value: r.id, label: K.labelOf(r), sub: cap(K.statusWords(r)) })) });
      if (!recId) return draw(true);
      const opts = K.treatmentOptions(recId, p);
      const pick = await pickModal({ title: 'Treatment options', body: 'What is available here and now. Treatments take weeks or months, and none works for everyone.',
        options: opts.map((o) => ({ value: o.id, disabled: !o.ok, label: `${o.name}${o.ok && o.cost ? ` · ${money(o.cost)}${o.otc ? ' a month' : ''}` : ''}`, sub: o.ok ? `${o.about}${o.why ? ` ${o.why}` : ''}` : o.why })) });
      return pick ? after(K.startTreatment(recId, pick, p)) : draw(true);
    },
  };
}
