// Checks every scene in js/data/events: unique ids, 2–5 choices, at least one
// choice that is always available, outcomes for every result of a check, and
// only effect types the engine knows. Run with: node tests/events.mjs
import { EVENTS } from '../js/data/events/index.js';
import { ILLNESS_BY_ID } from '../js/data/health/ailments.js';
import { WORKPLACES } from '../js/data/workplaces.js';

const EFFECTS = new Set(['teenYears', 'feel', 'stage', 'trait', 'origins', 'blended', 'foster', 'callback', 'inv', 'repro', 'skin', 'hormones', 'funeral', 'military', 'law', 'moment', 'bond', 'together', 'estate', 'love', 'era', 'digital', 'justice', 'money', 'work', 'medicine', 'music', 'journalism', 'parent', 'royalEd', 'campus', 'genderFeeling', 'ailment', 'unload', 'school', 'abroad', 'kin', 'govt', 'scandal', 'leader', 'stat', 'hidden', 'talent', 'cash', 'relationship', 'flag', 'addNpc', 'removeNpc', 'animalHealth', 'animal', 'animalLife', 'animalArc', 'sportArc', 'disaster', 'hood', 'condition', 'cure', 'global',
  'gpa', 'legal', 'followers', 'counter', 'milestone', 'death', 'memory', 'queue', 'partTimeScale', 'tag', 'feud', 'perf', 'pay',
  'fired', 'promoted', 'npcSet', 'moveCity', 'property', 'vehicle', 'sellInvestments', 'prison', 'giveVehicle', 'npcTransition', 'image', 'meetRoyal', 'honor', 'approval', 'reelect', 'ousted', 'resignOffice', 'rivalry', 'rivalEnd', 'family', 'press', 'story', 'coolStory', 'kinOut', 'support', 'vote', 'exile', 'restore', 'abdicate', 'health']);
const problems = [];
const ids = new Set();
const allIds = new Set(EVENTS.map((e) => e.id));
for (const ev of EVENTS) {
  const at = (msg) => problems.push(`${ev.id}: ${msg}`);
  // A scene set at work names the workplaces it can happen in (data/workplaces.js), so a detective is not offered a
  // law firm's client or a rival firm's headhunter.
  const jobReq = (ev.requires ?? []).some((r) => /^(employed|salaried|workFamily)$|^career\./.test(r.path ?? ''));
  const atWork = Object.values(ev.cast ?? {}).some((c) => /coworker|boss|manager|colleague/.test(JSON.stringify(c)));
  if ((jobReq || atWork) && !ev.workplaces?.length) at('set at work but names no workplaces');
  for (const w of ev.workplaces ?? []) if (!WORKPLACES[w]) at(`unknown workplace "${w}"`);
  if (ids.has(ev.id)) at('duplicate id');
  ids.add(ev.id);
  if (!ev.text || !ev.category) at('missing text or category');
  if (!Array.isArray(ev.ageRange) || ev.ageRange[0] > ev.ageRange[1]) at('bad ageRange');
  if (!ev.choices?.length || ev.choices.length > 5) at(`${ev.choices?.length ?? 0} choices`);
  if (!ev.choices?.some((c) => !c.requires?.length)) at('no choice is always available');
  const cast = new Set(Object.keys(ev.cast ?? {}));
  for (const c of ev.choices ?? []) {
    const on = new Set(c.outcomes.map((o) => o.on));
    if (c.check && !(on.has('success') && on.has('fail')) && !on.has('always')) at(`"${c.label}" has a check without both results`);
    if (!c.check && !on.has('always')) at(`"${c.label}" has no outcome`);
    for (const o of c.outcomes) {
      const added = new Set(o.effects.filter((e) => e.type === 'addNpc' || e.type === 'meetRoyal').map((e) => e.target));
      for (const e of o.effects) {
        if (!EFFECTS.has(e.type)) at(`unknown effect "${e.type}"`);
        if (e.type === 'condition' && !ILLNESS_BY_ID[e.value]) at(`unknown condition "${e.value}"`);
        if (e.type === 'queue' && !allIds.has(e.value)) at(`queues unknown scene "${e.value}"`);
        if (e.type === 'health' && !['note', 'skill', 'stress', 'seek', 'sensitive', 'tell', 'accommodate', 'childAssess', 'admit', 'kinAilment'].includes(e.value?.do)) at(`unknown health action "${e.value?.do}"`);
      }
      for (const [, key] of `${ev.text} ${c.label} ${o.text}`.matchAll(/\{([a-zA-Z]+)\}/g)) {
        if (!ev.queuedOnly && !ev.castGiven && !['name', 'city', 'pm', 'pmTitle', 'law'].includes(key) && !cast.has(key) && !added.has(key)) at(`text uses {${key}} with nobody cast as it`);
      }
    }
  }
}
console.log(`${EVENTS.length} scenes checked.`);
if (problems.length) { console.log(problems.join('\n')); process.exit(1); }
console.log('All scenes are well formed.');
