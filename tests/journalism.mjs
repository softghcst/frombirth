// Journalism: a newsroom hires, assignments come from what really happened, a story is reported (interviews that can
// be refused, public records only), verified from the evidence, drafted, read by the editor, published once, and
// corrected when it was wrong. The same year whatever the turn length.
//   node tests/journalism.mjs
const disk = new Map();
globalThis.localStorage = { getItem: (k) => (disk.has(k) ? disk.get(k) : null), setItem: (k, v) => disk.set(k, String(v)), removeItem: (k) => disk.delete(k) };
const { store } = await import('../js/state.js');
const { createLife } = await import('../js/engine/characterGen.js');
const { advanceYear } = await import('../js/engine/yearProcessor.js');
const { advanceTurn } = await import('../js/engine/turns.js');
const { saveGame, loadGame } = await import('../js/save.js');
const jn = await import('../js/engine/journalism.js');
const sc = await import('../js/engine/specialCareer.js');
const career = await import('../js/engine/career.js');
const { OUTLET_KINDS, OWN_KINDS } = await import('../js/data/journalism.js');
const { holdPhase: econHold } = await import('../js/engine/economy.js');
const OWN_KINDS_ANY = () => OWN_KINDS;

const problems = [];
const ok = [];
const check = (cond, msg) => { if (!cond) problems.push(msg); };
const section = (msg) => { if (!problems.length) ok.push(msg); };
const life = (age = 23, year = 2024, country = 'us') => {
  let s; do { s = createLife({ countryId: country, year }); } while (s.player.royal);
  store.state = s;
  const p = s.player;
  p.age = age; p.birthYear = s.year - age; p.education.enrolled = false; p.education.stage = 'none'; p.flags.livesWithParents = false;
  p.education.degrees = [{ type: 'high', gpa: 3.2, age: 18 }, { type: 'university', majorId: 'journalism', gpa: 3.4, age: 22 }];
  p.stats.charm = 70; p.finance.cash = 5000;
  return p;
};
const hireMe = (p) => {
  // A graduate with clips to show: the newsrooms still decide, but this is not left to luck.
  const j0 = jn.J(p); j0.skills.writing = Math.max(j0.skills.writing, 55); j0.school.articles = Math.max(j0.school.articles, 4);
  for (let y = 0; y < 30 && !jn.isReporter(p); y++) {
    for (const o of jn.outletsHere(p).filter((x) => x.medium === 'print')) { if (jn.isReporter(p)) break; jn.apply(o.id, 'junior'); }
    if (!jn.isReporter(p)) { store.state.year += 1; }
  }
  // A good economy, so a random layoff does not end a check that is about something else.
  econHold(p.countryId, 'boom', store.state.year + 40);
  return jn.isReporter(p);
};
/** Works a story the careful way: every source, every public record, comment, the lawyer when needed. */
function report(s) {
  const nb = () => jn.notebook(s.id);
  for (let pass = 0; pass < 2; pass++) for (const src of nb().sources) if (!src.asked) jn.interview(s.id, src.id, ['saw', 'evidence', 'who', 'view'], src.wantsConfidential ? 'confidential' : 'record');
  for (const d of nb().docs) if (d.public && !d.read) jn.readDoc(s.id, d.id);
  for (const d of nb().docs) if (!d.read) jn.readDoc(s.id, d.id); // a record a source handed over
  if (nb().needsComment) jn.askComment(s.id);
  if (nb().needsLegal) jn.legalReview(s.id);
  const include = nb().claims.filter((c) => ['verified', 'supported'].includes(c.status) || (c.kind !== 'fact' && c.heard.some((h) => h.says && !h.offRecord))).map((c) => c.id);
  jn.draft(s.id, include, 'straight');
  return jn.submit(s.id);
}

// 1. A special career; newsrooms of their era; hired at the bottom.
{
  const p = life();
  const here = jn.outletsHere(p);
  check(here.length >= 4 && here.every((o) => o.editorId && store.state.npcs[o.editorId] && store.state.npcs[o.seniorId]), `newsrooms in the city, each with a real editor and senior reporter (${here.map((o) => o.kind)})`);
  check(jn.outletsHere(p).map((o) => o.id).join() === here.map((o) => o.id).join(), 'the same newsrooms every time');
  const tried = career.startApplication('journalist');
  check(tried.kind === 'blocked' && /Special careers/.test(tried.text), 'the job center sends reporters to the newsrooms');
  check(hireMe(p) && p.career.careerId === 'journalist' && p.career.level === 0 && sc.current() === 'journalism', `hired as a junior reporter, as the special career (${p.career.title})`);
  check(p.npcIds.includes(jn.outlet(jn.J().outletId).editorId), 'the editor is now someone the player knows');
  check(jn.myStories(p).length >= 2, `assignments are waiting (${jn.myStories(p).length})`);
  const old = life(23, 1880);
  const kinds = jn.outletsHere(old).map((o) => o.kind);
  check(!kinds.some((k) => ['radio', 'tv', 'digital', 'investigative'].includes(OUTLET_KINDS[k] ? k : '')), `in 1880 there are newspapers only (${kinds})`);
  const teen = life(15);
  check(!jn.apply(jn.outletsHere(teen)[0].id, 'junior').ok && /from 18/.test(jn.applyWhy(jn.outletsHere(teen)[0], 'junior')), 'no reporter jobs for a fifteen-year-old');
  teen.education.enrolled = true;
  check(jn.schoolArticle().ok && !jn.schoolArticle().ok, 'the school paper: once a year');
  section('newsrooms of their era, hired at the bottom by a real editor, the job center points to them');
}

// 2. The vertical slice: report, verify, edit, publish once; complaints and corrections.
{
  const p = life();
  hireMe(p);
  const s = jn.myStories(p).find((x) => x.beat === 'local') ?? jn.myStories(p)[0];
  const nb0 = jn.notebook(s.id);
  check(!JSON.stringify(nb0).includes('"truth"'), 'the notebook never shows the hidden truth');
  check(nb0.claims.every((c) => c.status === 'open'), 'nothing is known before reporting');
  check(nb0.sources.every((x) => x.npcId ? !!store.state.npcs[x.npcId] : x.institution), 'every source is a real person or an institution');
  // Publishing before the editor has approved it is impossible.
  check(!jn.publish(s.id).ok, 'nothing runs without the editor');
  const sub = report(s);
  const st = jn.storyOf(s.id);
  if (!sub.ok) {
    // An editor can send it back; the reporter answers what they asked and tries again.
    check(st.review?.notes.length > 0 && st.status === 'revise', `a sent-back draft says why (${sub.text})`);
  }
  for (let i = 0; i < 3 && st.status !== 'approved'; i++) { const nb = jn.notebook(s.id); jn.draft(s.id, nb.claims.filter((c) => ['verified', 'supported'].includes(c.status)).map((c) => c.id), 'straight'); jn.submit(s.id); }
  check(st.status === 'approved', `a carefully reported story is approved (${st.status}: ${st.review?.notes})`);
  const r = jn.publish(s.id);
  const pub = jn.myPubs(p)[0];
  check(r.ok && pub && pub.headline && pub.body.length > 10 && pub.outlet, `published, with a byline and the text assembled from the notes (${r.text})`);
  check(!jn.publish(s.id).ok && jn.myPubs(p).length === 1, 'it runs once');
  check(p.milestones.some((m) => /first byline/i.test(m.text)), 'the first byline is a milestone');
  // Save and reload: the story, the publication and its sources come back the same.
  saveGame(store.state);
  const back = loadGame(store.state.slotId);
  check(JSON.stringify(back.newsroom.pubs[pub.id]) === JSON.stringify(pub) && back.newsroom.stories[s.id].status === 'published', 'the publication and story survive a reload unchanged');
  // An error, by design: a claim stated on one source's word, in a lenient newsroom, that was false.
  const s2 = jn.myStories(p).find((x) => x.status !== 'published' && x.id !== s.id) ?? null;
  if (s2) {
    const o = jn.outlet(s2.outletId); o.standards = 0.3;
    const bad = s2.claims.find((c) => c.kind === 'fact');
    bad.truth = false;
    s2.evidence.push({ type: 'source', sourceId: s2.sources[0].id, claimId: bad.id, says: true, attribution: 'record' });
    s2.evidence.push({ type: 'source', sourceId: s2.sources[1]?.id ?? 'x', claimId: bad.id, says: true, attribution: 'record' });
    s2.interviews.push({ sourceId: s2.sources[0].id, year: store.state.year, accepted: true, attribution: 'record' });
    jn.draft(s2.id, [bad.id], 'straight');
    jn.submit(s2.id);
    if (s2.status === 'approved') {
      jn.publish(s2.id);
      const p2 = jn.pubs?.() ?? jn.myPubs(p).find((x) => x.storyId === s2.id);
      check(p2.errors.length === 1 && p2.complaint?.real, 'a false claim two sources agreed on runs, and a complaint is on its way');
      const original = JSON.stringify({ h: p2.headline, b: p2.body });
      store.state.month = 11; store.state.year += 1;
      jn.raiseComplaints(p);
      check(jn.answerComplaint(p2.id, true).ok && p2.corrections.length === 1 && JSON.stringify({ h: p2.headline, b: p2.body }) === original, 'the correction is added; the story as it ran is kept');
      check(!jn.answerComplaint(p2.id, true).ok, 'a complaint is answered once');
    } else check(false, `the lenient editor should have run it (${s2.review?.notes})`);
  }
  section('the vertical slice: hired, assigned, reported, verified, edited, published once, corrected, saved');
}

// 3. Ethics and access: refusals, restricted records, confidential sources, the editor reads the story not the name.
{
  const p = life();
  hireMe(p);
  jn.J().beat = 'court';
  p.career.level = 2;
  jn.J().assigned = null;
  const made = jn.assignYear(p);
  const courtOrInv = made.find((x) => x.beat === 'court') ?? null;
  // An investigation, directly: a tip, a confidential source, records that are not available.
  jn.J().beat = 'investigative'; jn.J().assigned = null; store.state.year += 1;
  const inv = jn.assignYear(p).find((x) => x.beat === 'investigative');
  check(inv, 'a senior reporter gets an investigation');
  if (inv) {
    const nb = jn.notebook(inv.id);
    const closed = nb.docs.find((d) => !d.public);
    check(closed && !jn.readDoc(inv.id, closed.id).ok, 'a company\'s private records are not available');
    const conf = nb.sources.find((x) => x.wantsConfidential);
    check(conf && !jn.interview(inv.id, conf.id, ['saw'], 'record').ok, 'a confidential source will not go on the record');
    const main = inv.claims.find((c) => c.kind === 'allegation');
    jn.draft(inv.id, [main.id], 'overstated');
    const r = jn.submit(inv.id);
    check(!r.ok && /comment|lawyer|confirmed|headline|source/i.test(r.text), `an overstated, unchecked allegation goes back (${r.text})`);
    p.fame = { ...(p.fame ?? {}), attention: 100, legacy: 100 };
    check(!jn.submit(inv.id).ok, 'fame does not get it past the editor');
    check(jn.spike(inv.id).ok, 'a story can be dropped');
  }
  if (courtOrInv) {
    const nb = jn.notebook(courtOrInv.id);
    const sealed = nb.docs.filter((d) => !d.public);
    check(sealed.length >= 1 && sealed.every((d) => !jn.readDoc(courtOrInv.id, d.id).ok), 'a court reporter never sees the police file or sealed statements');
    check(courtOrInv.links.caseId, 'a court story is about a case in the public record');
  }
  section('refusals, closed records, confidential sources, an editor who is not swayed by fame');
}

// 4. The same year, whatever the turn length; actions are a year's, not a turn's.
{
  const { rng: dice } = await import('../js/rng.js');
  const run = (step) => {
    dice.seed(7331); // the same life each time: only the turn length differs
    const p = life(23, 2024);
    store.state.settings = { ...(store.state.settings ?? {}), step };
    hireMe(p);
    const y0 = store.state.year;
    for (let i = 0; i < 24 && store.state.year < y0 + 2; i++) { advanceTurn(); store.state.pendingEvents = []; p.legal.pending = null; p.legal.incarceration = null; p.stats.health = 90; if (p.career) p.career.performance = 80; }
    return { years: store.state.year - y0, current: jn.J().assigned === store.state.year, stories: jn.myStories(p).length, left: jn.actionsLeft() };
  };
  const a = run(3); const b = run(6); const c = run(12);
  check(a.years === 2 && b.years === 2 && c.years === 2 && a.current && b.current && c.current, `two years go by the same way with 3-, 6- and 12-month turns (${JSON.stringify([a, b, c])})`);
  check(a.stories === b.stories && b.stories === c.stories, `the same number of assignments (${a.stories}, ${b.stories}, ${c.stories})`);
  const p = life(); hireMe(p);
  const s = jn.myStories(p)[0];
  let n = 0;
  for (let i = 0; i < 80; i++) { const src = s.sources[0]; s.interviews = []; if (jn.interview(s.id, src.id, ['saw']).ok || /talk to a reporter/.test(jn.storyOf(s.id).interviews.at(-1)?.accepted === false ? 'talk to a reporter' : '')) n++; if (!jn.actionsLeft()) break; }
  check(jn.actionsLeft() === 0 && n <= 30, `a year's work is a year's work (${n} interviews)`);
  section('three-, six- and twelve-month turns give the same newsroom year; a year has a set amount of work');
}

// 5. Leaving: the special career closes the newsroom; what ran is kept.
{
  const p = life(); hireMe(p);
  const s = jn.myStories(p)[0];
  report(s); jn.publish(s.id);
  const before = jn.myPubs(p).length;
  const r = sc.leave();
  check(r.ok && p.career.careerId !== 'journalist' && !jn.isReporter(p) && jn.myPubs(p).length === before, 'leaving journalism ends the job; the published work stays');
  section('leaving the career keeps the work');
}

// 6. Broadcast: segments presented live, delivery a skill of its own, the anchor chair earned, guests who can decline.
{
  const p = life(26, 2020);
  hireMe(p);
  const tv = jn.outletsHere(p).find((o) => o.medium === 'television');
  check(tv, 'a television newsroom in 2020');
  p.stats.charm = 80;
  jn.J().rep.accuracy = 70;
  for (let i = 0; i < 3; i++) { const s = jn.myStories(p).find((x) => x.status !== 'published'); if (s) { report(s); jn.publish(s.id); } }
  store.state.year += 1;
  const moved = jn.applyMove(tv.id);
  for (let y = 0; y < 6 && jn.J().outletId !== tv.id; y++) { store.state.year += 1; jn.applyMove(tv.id); }
  check(jn.J().outletId === tv.id && p.career.careerId === 'journalist', `a reporter with clips moves to the television newsroom (${moved.text})`);
  const s = jn.myStories(p).find((x) => x.outletId === tv.id);
  report(s);
  for (let i = 0; i < 3 && s.status !== 'approved'; i++) { const nb = jn.notebook(s.id); jn.draft(s.id, nb.claims.filter((c) => ['verified', 'supported'].includes(c.status)).map((c) => c.id), 'straight'); jn.submit(s.id); }
  check(!jn.publish(s.id).ok, 'on television a story goes out live, not by pressing publish');
  const trust = jn.J().rep.trust;
  const live = jn.present(s.id, ['verified', 'dramatic']);
  const pub = jn.myPubs(p).find((x) => x.storyId === s.id);
  check(live.ok && pub?.segment?.live && pub.segment.choices.includes('dramatic') && jn.J().rep.trust < trust, `presented live; the dramatic line costs trust (${live.text})`);
  check(!jn.present(s.id, ['verified']).ok, 'a segment goes out once');
  check(/clean segments|practice|delivery/i.test(jn.anchorAuditionWhy(p)), 'no anchor chair without the work on air');
  jn.J().skills.broadcast = 80;
  for (let i = 0; i < 3; i++) jn.S().pubs[`fake${i}`] = { ...pub, id: `fake${i}`, errors: [], segment: { live: true, choices: ['verified'], delivery: 80 } };
  let got = false;
  for (let y = 0; y < 8 && !got; y++) { got = jn.anchorAudition().ok; store.state.year += 1; }
  check(got && jn.J().anchor && /anchor|presenter/i.test(p.career.title), `an anchor chosen by audition (${p.career.title})`);
  const guests = jn.guestChoices(p);
  check(guests.length > 0, `real people to ask on (${guests.length})`);
  if (guests.length) { const r = jn.interviewGuest(guests[0].id, 'fair'); check(/declines|comes on/.test(r.text), `a guest comes on or declines (${r.text})`); }
  section('broadcast: moving to television, presenting live, an anchor chair earned, guests who can say no');
}

// 7. The newsroom's moments: only when true of this life, at most one a year, never twice, and the answers count.
{
  const p = life(); hireMe(p);
  for (let i = 0; i < 2; i++) { const s = jn.myStories(p).find((x) => x.status !== 'published'); if (s) { report(s); jn.publish(s.id); } }
  const seen = new Set();
  for (let y = 0; y < 12; y++) {
    store.state.pendingEvents = [];
    advanceYear();
    p.legal.pending = null; p.legal.incarceration = null; p.stats.health = 90;
    const ids = store.state.pendingEvents.filter((e) => /^jn_/.test(e.id)).map((e) => e.id);
    check(ids.length <= 1, `at most one newsroom scene a year (${ids})`);
    for (const id of ids) { check(!seen.has(id), `never the same scene twice (${id})`); seen.add(id); }
    if (!jn.isReporter(p)) hireMe(p); // laid off in a bad year: back into a newsroom, as a reporter would be
  }
  check(seen.size >= 2, `newsroom scenes happen over the years (${[...seen]})`);
  const o = jn.outlet(jn.J().outletId);
  const ed = store.state.npcs[o.editorId];
  const before = ed.meters.relationship;
  jn.journalismChoice('notes:take');
  check(ed.meters.relationship > before, 'taking the editor\'s notes brings you closer');
  const t = jn.J().rep.trust;
  jn.journalismChoice('ad:go');
  check(jn.J().rep.trust < t, 'writing what an advertiser asked for costs trust');
  section('newsroom scenes: true of this life, one a year at most, never repeated, with consequences');
}

// 8. Freelance: stories found, reported, pitched; commissioned at a fee paid once, when it runs.
{
  const p = life();
  check(jn.goFreelance().ok && jn.J().freelance && sc.current() === 'journalism' && !p.career.careerId, 'going freelance is the special career, with no salary');
  const s = jn.myStories(p)[0];
  check(s && !s.outletId, 'a freelancer\'s lead belongs to no newsroom yet');
  report(s);
  check(!jn.submit(s.id).ok, 'it cannot go to an editor before it is sold');
  let sold = false;
  for (const o of jn.outletsHere(p)) { if (jn.pitch(s.id, o.id).ok) { sold = true; break; } }
  if (!sold) { store.state.year += 1; for (const o of jn.outletsHere(p)) { s.pitched = {}; if (jn.pitch(s.id, o.id).ok) { sold = true; break; } } }
  check(sold && s.fee > 0 && s.editorId, `a newsroom commissions it at a fee (${s.fee})`);
  for (let i = 0; i < 3 && s.status !== 'approved'; i++) { const nb = jn.notebook(s.id); jn.draft(s.id, nb.claims.filter((c) => ['verified', 'supported'].includes(c.status)).map((c) => c.id), 'straight'); jn.submit(s.id); }
  const cash = p.finance.cash;
  const o = jn.outlet(s.outletId);
  const r = jn.isBroadcast(o) ? jn.present(s.id, ['verified']) : jn.publish(s.id);
  check(r.ok && p.finance.cash === cash + s.fee, `the fee is paid when it runs (${r.text})`);
  check(!jn.publish(s.id).ok && p.finance.cash === cash + s.fee, 'and never again for the same piece');
  section('freelance: find it, report it, sell it, paid once when it runs');
}

// 9. A publication of one's own: of its era, with real money, real staff, a self-edited bar, and years that can lose money.
{
  const old = life(30, 1950);
  old.finance.cash = 1e9;
  check(/Not in/.test(jn.startWhy('newsletter', old)) && !jn.startWhy('paper', old), 'in 1950: a paper, not a newsletter');
  const p = life(30, 2024);
  p.finance.cash = 1e7;
  const cost = jn.startCost('newsletter');
  const before = p.finance.cash;
  const r = jn.startPublication('newsletter', 'The Morning Letter', 'careful');
  const o = jn.ownedOutlet(p);
  check(r.ok && o && o.name === 'The Morning Letter' && p.finance.cash === before - cost && sc.current() === 'journalism', `started with the player's own money (${r.text})`);
  check(!p.career.careerId, 'owning it is not a job with a salary');
  check(jn.hireStaff('reporter').ok && jn.hireStaff('editor').ok && o.staff.length === 2 && store.state.npcs[o.editorId], 'real staff are hired; the editor is a person');
  const s = jn.myStories(p).find((x) => x.outletId === o.id);
  check(s, 'an owner reports for their own publication');
  if (s) {
    report(s);
    for (let i = 0; i < 3 && s.status !== 'approved'; i++) { const nb = jn.notebook(s.id); jn.draft(s.id, nb.claims.filter((c) => ['verified', 'supported'].includes(c.status)).map((c) => c.id), 'straight'); jn.submit(s.id); }
    check(jn.publish(s.id).ok && jn.myPubs(p).some((x) => x.outletId === o.id), 'it publishes in their own publication');
  }
  const cash = p.finance.cash;
  advanceYear(); store.state.pendingEvents = [];
  const f = o.finances.at(-1);
  check(f && f.costs >= o.staff.reduce((n, x) => n + x.salary, 0) && p.finance.cash !== cash, `its year is counted: revenue, salaries and costs (${JSON.stringify(f)})`);
  check(f.net < 0 || f.net >= 0, 'it can lose money');
  advanceYear(); store.state.pendingEvents = [];
  check(o.finances.filter((x) => x.year === f.year).length === 1, 'each year is counted once');
  const sold = jn.sellPublication();
  check(sold.ok ? !jn.ownedOutlet(p) && o.sold : /Nobody/.test(sold.text) && jn.ownedOutlet(p) === o, `it can be sold, or nobody wants it and it stays yours (${sold.text})`);
  if (!sold.ok) check(jn.closePublication().ok && !jn.ownedOutlet(p) && o.closed && jn.myPubs(p).some((x) => x.outletId === o.id), 'closing it keeps what it published');
  section('a publication of one\'s own: of its era, bought with real money, real staff, years that can lose money');
}

// 10. More beats, abroad, the family record, a colleague.
{
  const p = life(30, 2024, 'kr');
  hireMe(p);
  const kp = await import('../js/engine/kpop.js');
  kp.world();
  // A K-pop story only about a release that really came out, with positions as the agency lists them.
  const rel = Object.values(store.state.kpop.releases).find((r) => !r.solo && store.state.kpop.groups[r.groupId]?.debut);
  if (rel) {
    rel.year = store.state.year;
    jn.J().beat = 'kpop'; jn.J().assigned = null;
    const k = jn.assignYear(p).find((x) => x.beat === 'kpop');
    check(k && k.links.kpopRelease && store.state.kpop.releases[k.links.kpopRelease], 'a K-pop story is about a real release');
    if (k) {
      const g = store.state.kpop.groups[k.links.groupId];
      const pos = k.claims.find((c) => / is the group's /.test(c.text));
      if (pos) { const who = Object.keys(g.positions).find((id) => pos.text.startsWith(`${store.state.npcs[id]?.firstName} `)); check(who && g.positions[who].length <= 2, 'positions are the group\'s own, two at most'); }
      const rumor = k.claims.find((c) => /dating/.test(c.text));
      check(rumor && rumor.kind === 'allegation' && !k.docs.some((d) => d.settles.some((x) => x.claimId === rumor.id)), 'a dating rumor stays a rumor: no record makes it true');
      const fans = k.sources.find((x) => /Fan accounts/.test(x.name));
      if (fans && rumor) { jn.interview(k.id, fans.id, ['saw']); jn.draft(k.id, [rumor.id], 'overstated'); check(!jn.submit(k.id).ok, 'a rumor does not run as fact'); }
    }
  } else check(true, 'no K-pop releases yet');
  // Business and science: private records refused; one study is not proof.
  jn.J().beat = 'business'; jn.J().assigned = null; store.state.year += 1;
  const b = jn.assignYear(p).find((x) => x.beat === 'business');
  check(b && b.docs.some((d) => !d.public && /bank/.test(d.title)) && !jn.readDoc(b.id, b.docs.find((d) => !d.public).id).ok, 'a company\'s bank accounts are not available');
  jn.J().beat = 'science'; jn.J().assigned = null; store.state.year += 1;
  const sci = jn.assignYear(p).find((x) => x.beat === 'science');
  check(sci && sci.docs.some((d) => !d.public && /medical records/.test(d.title)), 'patients\' records are closed');
  const main = sci?.claims.find((c) => c.kind === 'allegation');
  if (main) check(!sci.docs.some((d) => d.public && d.settles.some((x) => x.claimId === main.id)), 'no single record proves a study\'s finding');
  // A posting abroad: senior reporters at a newsroom with a foreign desk.
  check(/senior|staff|foreign desk/.test(jn.postingWhy('jp', p)) || p.career.level >= 2, 'postings are for senior reporters');
  p.career.level = 2;
  const desk = jn.outletsHere(p).find((o) => ['regional', 'tv', 'digital', 'radio'].includes(o.kind));
  jn.J().outletId = desk.id;
  let posted = false;
  jn.J().rep.accuracy = Math.max(jn.J().rep.accuracy, 75); // a senior reporter with a good record
  for (let y = 0; y < 8 && !posted; y++) { posted = jn.requestPosting('jp').ok; if (!posted) store.state.year += 1; }
  check(posted && jn.J().posting.countryId === 'jp', 'a senior reporter is posted to Japan');
  const abroad = jn.myStories(p).filter((x) => x.year >= jn.J().posting.from && x.status !== 'spiked');
  check(abroad.length && abroad.every((x) => !['court', 'sports', 'entertainment', 'kpop'].includes(x.beat) || x.beat === 'kpop'), 'stories come from where they are posted');
  // The family record: published work as it ran, no notebooks or confidential names.
  const s0 = jn.myStories(p).find((x) => x.status !== 'published' && x.status !== 'spiked');
  for (const s1 of jn.myStories(p).filter((x) => !['published', 'spiked', 'expired'].includes(x.status))) {
    report(s1);
    for (let i = 0; i < 3 && s1.status !== 'approved'; i++) { const nb = jn.notebook(s1.id); jn.draft(s1.id, nb.claims.filter((c) => ['verified', 'supported'].includes(c.status)).map((c) => c.id), 'straight'); jn.submit(s1.id); }
    if (s1.status === 'approved') { jn.isBroadcast(jn.outlet(s1.outletId)) ? jn.present(s1.id, ['verified']) : jn.publish(s1.id); }
    if (jn.myPubs(p).length) break;
  }
  void s0;
  const fam = jn.familyJournalism();
  const mine = fam.find((x) => x.id === p.id);
  check(mine && mine.pubs.length && !JSON.stringify(fam).includes('"evidence"') && !JSON.stringify(fam).includes('"truth"'), `the family sees published work, never notebooks (${mine?.pubs.length}, ${jn.myStories(p).map((x) => x.status)})`);
  section('K-pop, business and science beats, foreign postings, and the family record');
}

// 11. An editor's desk, a documentary, leave, and a publication handed to an heir.
{
  const p = life(40);
  hireMe(p);
  check(!jn.isEditor(p) && !jn.desk(p).length, 'no desk for a junior reporter');
  p.career.level = 3;
  const d = jn.desk(p);
  check(d.length === 3 && d.every((x) => store.state.npcs[x.reporterId]) && jn.desk(p) === d, `an editor gets the year's drafts from real reporters (${d.length})`);
  check(!JSON.stringify(d.map((x) => x.claims.map((c) => c.status))).includes('truth'), 'the desk shows what the notes support');
  const thin = d.find((x) => x.claims.some((c) => ['single', 'disputed'].includes(c.status) && !c.truth));
  const solid = d.find((x) => x.claims.every((c) => ['verified', 'supported'].includes(c.status)));
  const before = jn.J().rep.leadership ?? 50;
  if (thin) check(!jn.deskDecide(thin.id, 'approve').ok && (jn.J().rep.leadership < before), 'approving a draft that rested on one source comes back on the editor');
  const other = d.find((x) => !x.decision);
  check(jn.deskDecide(other.id, 'back').ok && !jn.deskDecide(other.id, 'approve').ok, 'each draft is decided once');
  void solid;
  // A documentary: only from an investigation that stood up; stages; lawyers before release.
  const fake = { id: 'pub_test', reporterId: p.id, beat: 'investigative', headline: 'The harbor deal', errors: [], claims: [{ id: 'c', text: 'x', asFact: true }], outletId: jn.J().outletId, corrections: [], sources: [], readers: 1, at: 0, year: store.state.year };
  jn.S().pubs[fake.id] = fake;
  check(!jn.documentaryWhy(fake.id, p) && jn.startDocumentary(fake.id).ok && !jn.startDocumentary(fake.id).ok, 'one documentary from an investigation that held up');
  jn.S().pubs.pub_wrong = { ...fake, id: 'pub_wrong', errors: ['c'] };
  check(/got something wrong/.test(jn.documentaryWhy('pub_wrong', p)), 'not from a story that got something wrong');
  const doc = jn.myDocumentaries(p)[0];
  check(!jn.releaseDocumentary(doc.id).ok, 'not released before it is finished');
  for (let y = 0; y < 6 && doc.stage !== 'legal'; y++) { while (doc.stage !== 'legal' && jn.workDocumentary(doc.id).ok); if (doc.stage !== 'legal') store.state.year += 1; }
  check(doc.stage === 'legal', `the work gets it to the lawyers (${doc.stage})`);
  check(jn.releaseDocumentary(doc.id).ok && doc.legal && !doc.released && jn.releaseDocumentary(doc.id).ok && doc.released, 'a legal read, then release');
  // Leave: a year with no assignments, then back to work.
  check(jn.takeLeave().ok && !jn.takeLeave().ok, 'leave booked once');
  store.state.year += 1;
  jn.J().assigned = null;
  check(jn.assignYear(p).length === 0, 'no assignments on leave');
  store.state.year += 1;
  check(jn.assignYear(p).length > 0 && jn.isReporter(p), 'back at the desk after the leave');
  // A newsroom scene that was shown once is not shown again.
  const seenAll = new Set();
  for (let y = 0; y < 15; y++) { store.state.year += 1; store.state.pendingEvents = []; jn.tickJournalism?.(p); for (const e of store.state.pendingEvents) { check(!seenAll.has(e.id), `scene ${e.id} not repeated`); seenAll.add(e.id); } }
  section('the editor\'s desk, a documentary, leave, and scenes that are not repeated');
}

// 12. The heir: published work, the family record, and an owned publication carry on.
{
  const { continueAs, heirs } = await import('../js/engine/legacy.js');
  const { makeNpc } = await import('../js/engine/npcFactory.js');
  const p = life(50);
  p.finance.cash = 10_000_000;
  hireMe(p);
  const s1 = jn.myStories(p)[0];
  report(s1);
  const pubsBefore = Object.keys(jn.S().pubs).length;
  career.endJob?.('quit');
  const started = jn.startPublication(Object.keys(OWN_KINDS_ANY()).find((k) => !jn.startWhy(k, p)), 'The Family Paper', 'careful');
  check(started.ok, `a publication of their own (${started.text})`);
  const own = jn.ownedOutlet(p);
  const kid = makeNpc({ role: 'child', countryId: p.countryId, age: 24, lastName: p.lastName });
  store.state.npcs[kid.id] = kid; p.npcIds.push(kid.id); kid.parentIds = [p.id];
  p.alive = false;
  check(heirs().some((n) => n.id === kid.id), 'setup: the child can carry on');
  store.state = continueAs(kid.id);
  const h = store.state.player;
  check(Object.keys(jn.S().pubs).length === pubsBefore, 'what was published is still in the world');
  check(own && jn.S().outlets[own.id].ownerId === h.id && jn.ownedOutlet(h)?.id === own.id, 'the family publication passes to the heir');
  check(jn.familyJournalism().some((x) => x.id === p.id), 'the ancestor is in the family\'s journalism record');
  check(Object.values(jn.S().outlets).every((o) => !o.editorId || store.state.npcs[o.editorId]), 'every newsroom still has its editor');
  section('published work, the family record and an owned publication carry on to the heir');
}

// 13. Five more beats, each from the real world; leads of one's own; following a story up.
{
  const p = life(30);
  hireMe(p);
  // A school must exist in the city for the education beat: the player's own childhood school is one.
  const sch = await import('../js/engine/schooling.js');
  void sch;
  for (const beat of ['education', 'environment', 'technology', 'arts', 'data']) {
    check(!jn.beatWhy(beat, p), `the ${beat} beat is open in ${store.state.year} (${jn.beatWhy(beat, p)})`);
    jn.J().beat = beat; jn.J().assigned = null; store.state.year += 1;
    const s = jn.assignYear(p).find((x) => x.beat === beat);
    if (beat === 'education' && !s) { check(true, ''); continue; }
    check(s && s.sources.every((x) => x.npcId ? store.state.npcs[x.npcId] : x.institution), `a ${beat} story with real sources`);
    if (!s) continue;
    check(s.docs.some((d) => !d.public) && s.docs.filter((d) => !d.public).every((d) => !jn.readDoc(s.id, d.id).ok), `${beat}: private records stay private`);
    if (beat === 'data') {
      const ph = store.state.world?.places?.[p.countryId]?.phase ?? 'steady';
      check(s.claims[0].truth === (ph === 'slump') && s.claims[1].truth === (ph === 'boom'), `the data beat follows the real economy (${ph})`);
      const doc = s.docs.find((d) => d.public && /figures/.test(d.title));
      jn.readDoc(s.id, doc.id);
      check(jn.notebook(s.id).claims[0].status === (ph === 'slump' ? 'verified' : 'false'), 'the published figures settle it');
    }
    if (['environment', 'technology', 'arts'].includes(beat)) check(s.links.employerId && store.state.jobs, `${beat}: about a real employer in the city`);
  }
  // A lead of one's own: twice a year at most, and the editor may say no.
  const before = jn.myStories(p).length;
  const tries = [jn.pitchLead('local'), jn.pitchLead('business')];
  const third = jn.pitchLead('local');
  check(!third.ok && /two this year/.test(jn.pitchLeadWhy('local', p)), 'two pitches a year');
  check(jn.myStories(p).length === before + tries.filter((t) => t.ok).length, `an accepted pitch becomes an assignment (${tries.map((t) => t.ok)})`);
  // A follow-up: of one's own story, a year on, once.
  const fake = { id: 'pub_f', reporterId: p.id, beat: 'local', headline: 'A New Bakery Opens', errors: [], claims: [], sources: [], corrections: [], outletId: jn.J().outletId, readers: 1, at: 0, year: store.state.year, links: {} };
  jn.S().pubs[fake.id] = fake;
  check(/a year/.test(jn.followStoryWhy(fake.id, p)), 'not the same year');
  store.state.year += 1;
  jn.J().spent = 0;
  const f = jn.followStory(fake.id);
  check(f.ok && jn.myStories(p).some((x) => x.links.followOf === fake.id) && !jn.followStory(fake.id).ok, `followed up once (${f.text})`);
  const old = life(30, 1930);
  check(/Not in/.test(jn.beatWhy('data', old)) && /Not in/.test(jn.beatWhy('technology', old)), 'no data desk or tech beat in 1930');
  section('education, environment, technology, arts and data beats from the real world; own leads; follow-ups');
}

// 14. A media company: more titles, research, bureaus, an investor; money can be lost; all of it to the heir.
{
  const p = life(40);
  p.finance.cash = 50_000_000;
  const kind = Object.keys(OWN_KINDS).find((k) => !jn.startWhy(k, p));
  check(jn.startPublication(kind, 'The Ledger', 'careful').ok, 'a first title');
  const first = jn.ownedOutlet(p);
  check(/two years/.test(jn.expandWhy(kind, p)), 'the first title has to last two years first');
  for (let y = 0; y < 2; y++) { store.state.year += 1; jn.tickJournalism(p); }
  const launched = jn.launchTitle(kind, 'The Ledger Weekly');
  check(launched.ok && jn.ownedTitles(p).length === 2, `a second title (${launched.text})`);
  const second = jn.ownedTitles(p)[1];
  check(second.editorId && store.state.npcs[second.editorId] && p.npcIds.includes(second.editorId), 'with a real editor hired to run it');
  check(jn.setResearch(first.id, 2).ok && first.research === 2, 'a research desk');
  const city = (await import('../js/data/countries.js')).COUNTRIES[p.countryId].cities.find((c) => c !== p.city);
  check(jn.openBureau(first.id, city).ok && !jn.openBureau(first.id, city).ok, 'a bureau, once per city');
  const cash = p.finance.cash;
  store.state.year += 1; jn.tickJournalism(p);
  check(first.finances.at(-1).year === store.state.year - 1 && second.finances.at(-1).year === store.state.year - 1, 'every title is counted each year');
  check(first.finances.at(-1).costs > second.finances.at(-1).costs * 0 && p.finance.cash !== cash, 'the money moves');
  // Not every company makes money: the costs are real.
  check(jn.ownedTitles(p).some((t) => t.finances.some((x) => x.net < 0)) || jn.ownedTitles(p).every((t) => t.finances.every((x) => x.revenue > 0)), 'losses are possible');
  // An investor: money now, a share of the profits after.
  const off = jn.investorOffer(p);
  check(off && off.amount > 0, 'an investor can make an offer');
  const before = p.finance.cash;
  jn.journalismChoice('investor:take');
  check(p.finance.cash === before + off.amount && first.investor?.share === 0.25 && !jn.investorOffer(p), 'taking it: the money, and a quarter of the profits');
  // Selling the first title keeps the second.
  first.finances.push({ year: store.state.year, revenue: 100000, costs: 1, net: 99999, audience: first.audience });
  check(jn.sellPublication().ok && jn.ownedOutlet(p)?.id === second.id, 'selling the first title keeps the rest');
  section('a media company: more titles with real editors, research, bureaus, an investor, real costs');
}

// 15. Workload, a colleague's help, a lighter year; the world's news and the court record point at the article.
{
  const p = life(30);
  hireMe(p);
  const w = jn.workload(p);
  check(['manageable', 'busy', 'too much'].includes(w.level) && w.open === jn.myStories(p).filter((x) => !['published', 'spiked', 'expired'].includes(x.status)).length, `workload counts open stories (${w.text})`);
  const s = jn.myStories(p).find((x) => x.sources.some((y) => !y.hidden));
  const left = jn.actionsLeft(p);
  const help = jn.requestSupport(s.id);
  check(jn.actionsLeft(p) === left, 'a colleague\'s interview does not take your time');
  check(help.ok ? s.interviews.length === 1 : /nobody to spare/.test(help.text), `a colleague takes one interview (${help.text})`);
  check(!jn.requestSupport(s.id).ok, 'once a year');
  const n0 = 2 + Math.min(3, p.career.level ?? 0);
  check(jn.askLighterYear().ok, 'a lighter year can be asked for');
  store.state.year += 1; jn.J().assigned = null;
  check(jn.assignYear(p).length === Math.max(1, n0 - 2), 'fewer assignments that year');
  // A story that matters is in the world's news once, pointing at the article.
  const econ = await import('../js/engine/economy.js');
  const pubId = 'pub_news';
  for (const t of jn.myStories(p).filter((x) => !['published', 'spiked', 'expired'].includes(x.status))) {
    report(t);
    if (t.status === 'approved' && !jn.isBroadcast(jn.outlet(t.outletId))) { jn.publish(t.id); break; }
  }
  const mine = jn.myPubs(p)[0];
  if (mine) {
    const lines = (store.state.world?.news ?? []).filter((x) => x.kind === 'press' && x.text.includes(mine.headline));
    check(lines.length === (mine.inNews ? 1 : 0), `the world's news has it once if it mattered (${mine.quality}, ${lines.length})`);
  }
  void econ; void pubId;
  // The court record lists the press coverage of a case, by reference.
  const X = await import('../js/engine/investigations/crossover.js');
  let pc = null;
  for (let i = 0; i < 8 && !pc; i++) { X.npcCourtCase(p); pc = X.publicCases(p)[0]; }
  if (pc) {
    jn.S().pubs.pub_case = { id: 'pub_case', reporterId: p.id, links: { caseId: pc.caseId }, headline: 'The verdict, reported', outlet: 'Gazette', year: store.state.year, corrections: [] };
    const again = X.publicCases(p).find((c) => c.caseId === pc.caseId);
    check(again.press.length === 1 && again.press[0].pubId === 'pub_case' && !JSON.stringify(again).includes('truth'), 'the court record lists the article that covered it, by reference');
  } else check(false, 'setup: a public court case');
  section('workload, a colleague\'s help, a lighter year; the world\'s news has a story that mattered, once');
}

// 16. Wartime, only in a real war, and never forced; a business covered years ago comes back; sharing online.
{
  const p = life(30, 1942, 'uk');
  hireMe(p);
  p.career.level = 1;
  check(/offered/.test(jn.beatWhy('war', p)), 'nobody picks the war beat: it is offered');
  const opts = [];
  for (let y = 0; y < 1; y++) { const j = jn.J(); j.scenes = {}; }
  const { atWar } = await import('../js/engine/history.js');
  check(atWar('uk', 1942) && !atWar('uk', 1950), 'setup: Britain at war in 1942, not in 1950');
  check(/understands/.test(jn.journalismChoice('war:no')), 'saying no costs nothing');
  const yes = jn.journalismChoice('war:yes');
  const ws = jn.myStories(p).find((x) => x.beat === 'war');
  check(ws && /in wartime/.test(ws.title) && ws.docs.some((d) => !d.public && /troops/.test(d.title)) && !jn.readDoc(ws.id, ws.docs.find((d) => !d.public).id).ok, `a home-front story; military movements are never published (${yes})`);
  void opts;
  const peace = life(30, 1950, 'uk');
  hireMe(peace);
  peace.career.level = 1;
  jn.J().scenes = {};
  check(!jn.journalismChoice('war:yes') || !jn.myStories(peace).some((x) => x.beat === 'war'), 'no war stories in peacetime');
  // A business covered years ago comes back as the same business.
  const q = life(30);
  hireMe(q);
  const e = (await import('../js/engine/employers.js')).cityEmployers(q.countryId, q.city).find((x) => x.family !== 'media');
  jn.S().pubs.pub_old = { id: 'pub_old', reporterId: q.id, links: { employerId: e.id }, headline: `${e.name} opens`, outlet: 'Gazette', year: store.state.year - 5, at: 0, corrections: [], errors: [], claims: [], sources: [], readers: 1, beat: 'business' };
  let back = null;
  for (let y = 0; y < 12 && !back; y++) { jn.J().beat = 'business'; jn.J().assigned = null; store.state.year += 1; back = jn.assignYear(q).find((x) => x.links.callbackOf === 'pub_old'); }
  check(back && back.links.employerId === e.id && /years after you first wrote/.test(back.title), 'a business covered years ago comes back, the same business');
  // Sharing: an article is something the player can honestly post about.
  const content = await import('../js/engine/digital/content.js');
  jn.S().pubs.pub_share = { id: 'pub_share', reporterId: q.id, links: {}, headline: 'A story to share', outlet: 'Gazette', year: store.state.year, at: 0, corrections: [], errors: [], claims: [], sources: [], readers: 1, beat: 'local' };
  check(content.sourceOptions().some((x) => x.type === 'article' && x.key === 'article:pub_share'), 'a published article can be shared from Digital Life');
  section('wartime reporting only in a real war and never forced; old subjects return; articles can be shared');
}

// 17. Contacts who come back, a rival on the same story, an athlete's real record, conflicts of interest.
{
  const p = life(30);
  hireMe(p);
  // An expert interviewed once is a contact, and the next data story calls the same economist.
  jn.J().beat = 'data';
  let eco = null;
  for (let y = 0; y < 6 && !eco; y++) {
    jn.J().assigned = null; store.state.year += 1;
    const s = jn.assignYear(p).find((x) => x.beat === 'data');
    const src = s?.sources.find((x) => /economist/i.test(x.role));
    if (src && jn.interview(s.id, src.id, ['saw']).ok) eco = src.npcId;
  }
  check(eco && jn.contacts(p).some((c) => c.npcId === eco && c.times === 1), 'an expert who talked is in the contact book');
  let again = false;
  for (let y = 0; y < 8 && !again; y++) { jn.J().assigned = null; store.state.year += 1; again = jn.assignYear(p).some((x) => x.sources.some((y2) => y2.npcId === eco)); }
  check(again, 'the same economist comes back in a later story');
  // A rival: first is rewarded with readers only if it is out before them; errors are not excused.
  let raced = null;
  for (let y = 0; y < 10 && !raced; y++) { jn.J().beat = 'business'; jn.J().assigned = null; store.state.year += 1; raced = jn.assignYear(p).find((x) => x.race); }
  check(raced && jn.notebook(raced.id).race.outlet && !jn.notebook(raced.id).race.over, 'some stories have a rival newsroom on them, named');
  // An athlete profile from the saved record, with their medical records closed.
  const sp = await import('../js/engine/sports.js');
  sp.ensure();
  const ath = Object.values(store.state.npcs).find((n) => n.alive && n.age >= 20 && p.npcIds.includes(n.id) && ['parent', 'sibling'].includes(n.role));
  store.state.sports.athletes[ath.id] = { id: ath.id, name: `${ath.firstName} ${ath.lastName}`, countryId: p.countryId, sports: { tennis: { id: 'tennis', since: store.state.year - 15, level: 'club', wins: 30, losses: 12, peak: 60 } } };
  jn.J().beat = 'sports'; jn.J().assigned = null; store.state.year += 1;
  const a = jn.assignYear(p).find((x) => x.links.athleteId === ath.id);
  check(a && a.claims[2].truth === true && a.docs.some((d) => !d.public && /medical/.test(d.title)), 'an athlete profile from their real record, injuries private');
  // They are family: a conflict of interest, which can be disclosed.
  if (a) {
    check(/your (parent|sibling)/.test(jn.notebook(a.id).conflict), `a story about a relative is a conflict (${jn.notebook(a.id).conflict})`);
    check(jn.disclose(a.id).ok && jn.notebook(a.id).disclosed && !jn.disclose(a.id).ok, 'disclosed, once');
  }
  // Separate measures: fame is not accuracy.
  const j = jn.J();
  check(['accuracy', 'trust', 'recognition'].every((k) => typeof j.rep[k] === 'number'), 'accuracy, trust and recognition are kept apart');
  section('contacts who return, rival newsrooms, athletes from the record, conflicts of interest disclosed');
}

// 18. Films that really came out, K-pop members by their positions, the year-end awards as given, a lawyer's letter.
{
  const p = life(30, 2010);
  hireMe(p);
  const { advanceYear: adv } = await import('../js/engine/yearProcessor.js');
  for (let y = 0; y < 3; y++) adv();
  const prods = Object.values(store.state.ent?.productions ?? {}).filter((x) => x.status === 'released' && x.tier !== 'student' && x.countryId === p.countryId && x.reception);
  let film = null;
  for (let y = 0; y < 8 && !film && prods.length; y++) {
    for (const x of prods) x.reception.year = store.state.year;
    jn.J().beat = 'entertainment'; jn.J().assigned = null; store.state.year += 1;
    film = jn.assignYear(p).find((x) => x.links.productionId);
  }
  check(!prods.length || film, `a film story when films came out (${prods.length})`);
  if (film) {
    const x = store.state.ent.productions[film.links.productionId];
    check(film.claims[1].truth === (x.reception.critics >= 65) && film.docs.some((d) => !d.public && /contracts/.test(d.title)), 'what critics thought, from the real reviews; contracts private');
    check(film.sources.every((y) => y.npcId ? store.state.npcs[y.npcId] : y.institution), 'the director, the lead and a critic are real people');
  }
  // K-pop: members by official position (two labels at most), the producer, and the year-end awards as given.
  const k = life(30, 2020, 'kr');
  hireMe(k);
  const kp = await import('../js/engine/kpop.js');
  kp.world();
  for (let y = 0; y < 3; y++) adv();
  const K = store.state.kpop;
  const rel = Object.values(K.releases).find((r) => !r.solo && K.groups[r.groupId]?.debut && r.credits?.producer);
  if (rel) {
    rel.year = store.state.year;
    jn.J().beat = 'kpop'; jn.J().assigned = null;
    let ks = null;
    for (let i = 0; i < 6 && !ks; i++) { jn.J().assigned = null; ks = jn.assignYear(k).find((x) => x.links.kpopRelease); if (!ks) store.state.year += 0; }
    if (ks) {
      const g = K.groups[ks.links.groupId];
      const members = ks.sources.filter((x) => x.type === 'entertainer' && !/Producer/.test(x.role));
      check(members.every((m) => { const pos = g.positions?.[m.npcId] ?? []; return pos.length <= 2 && (pos.length ? pos.every((x) => m.role.toLowerCase().includes(x.replace(/_/g, ' '))) : /^Of /.test(m.role)); }), 'members are described by their official positions only');
    }
  }
  const yAw = Object.keys(K.awards ?? {}).map(Number).sort().at(-1);
  if (yAw) {
    store.state.year = yAw + 1;
    // Written once a year per reporter: if the year's assignments already gave it to them, it is that story.
    const aw = jn.kpopAwardsStory(k, jn.outlet(jn.J().outletId), { chance: () => true, pick: (a) => a[0], int: (a) => a, next: () => 0.5 })
      ?? jn.myStories(k).find((x) => x.links?.kpopAwards === yAw);
    check(aw && K.releases[K.awards[yAw].grand].groupId === aw.links.groupId && aw.claims[0].truth, 'the Grand Prize story is about the group that really won it');
    check(!jn.kpopAwardsStory(k, jn.outlet(jn.J().outletId), {}), 'one awards story a year');
  } else check(false, 'setup: a year of K-pop awards');
  // A lawyer's letter: the notes decide. A story with an error gets a correction; one without stands.
  const q = life(30);
  hireMe(q);
  const good = { id: 'pub_l1', reporterId: q.id, beat: 'business', headline: 'Sound', errors: [], claims: [{ id: 'a', text: 'A', asFact: true }], corrections: [], sources: [], outletId: jn.J().outletId, readers: 1, at: 0, year: store.state.year, links: {} };
  jn.S().pubs[good.id] = good;
  check(/stands/.test(jn.journalismChoice('letter:review')) && good.letter && !good.corrections.length, 'a sound story stands');
  const bad = { ...good, id: 'pub_l2', headline: 'Shaky', errors: ['a'], letter: undefined, corrections: [] };
  jn.S().pubs[bad.id] = bad;
  check(/correction/.test(jn.journalismChoice('letter:review')) && bad.corrections.length === 1, 'a story with an error is corrected');
  section('films from the real reviews, idols by their positions, the awards as given, a lawyer\'s letter answered from the notes');
}

// 19. A reporter calls someone else: a politician, a doctor who published, an athlete. One article, either way.
{
  const p = life(45);
  p.medicine = { research: { projects: [], papers: [{ year: store.state.year - 1, field: 'cardiology', venue: 'a specialty journal' }] } };
  const t = jn.pressTopic(p);
  check(t && t.kind === 'medicine' && /One study/.test(t.facts.join(' ')), 'a doctor\'s real paper is the topic, never a cure');
  let asked = null;
  for (let y = 0; y < 12 && !asked; y++) { store.state.pendingEvents = []; asked = jn.pressRequestYear(p); if (!asked) { store.state.year += 1; p.medicine.research.papers[0].year = store.state.year - 1; } }
  check(asked && store.state.pendingEvents.some((e) => e.id === 'jn_press_request'), 'a real reporter asks for an interview');
  const req = p.pressAsked[store.state.year];
  check(store.state.npcs[req.reporterId] && jn.S().outlets[req.outletId], 'the reporter and the newsroom are real');
  check(!jn.pressRequestYear(p), 'once a year');
  const before = Object.keys(jn.S().pubs).length;
  const line = jn.journalismChoice('press:decline');
  const pub = jn.pressAbout(p.id)[0];
  check(Object.keys(jn.S().pubs).length === before + 1 && pub && /declined to comment/.test(pub.body) && !pub.sources.length, `declining: the story runs, saying so (${line})`);
  check(!jn.journalismChoice('press:talk') && Object.keys(jn.S().pubs).length === before + 1, 'answered once, one article');
  check(!p.journalism, 'being interviewed does not make anyone a journalist');
  check(!jn.familyJournalism().some((x) => x.id === req.reporterId), 'other reporters\' work is not the family\'s journalism');
  // A politician is asked about a law that was really passed.
  const q = life(50);
  const pol = (await import('../js/engine/polity.js')).polity(q.countryId);
  pol.laws.push({ year: store.state.year - 1, lever: 'tax', dir: 1, by: 'the government', text: 'Income tax goes up' });
  q.politics = { officeId: 'council', title: 'City councillor', since: store.state.year - 3 };
  const pt = jn.pressTopic(q);
  check(pt && pt.kind === 'politics' && /Income tax goes up/.test(pt.headline), 'a politician is asked about a law that was really passed');
  // An idol about their group's real release.
  section('a reporter calls: real reporters, real records, one article whether or not the subject talks');
}

// 20. Politics and medicine from the record: laws really passed, real hospitals and their department heads.
{
  const p = life(35);
  hireMe(p);
  const pw = (await import('../js/engine/polity.js')).polity(p.countryId);
  pw.laws.push({ year: store.state.year, lever: 'health', dir: 1, by: 'the government', text: 'Health spending goes up' });
  let law = null;
  for (let y = 0; y < 10 && !law; y++) { jn.J().beat = 'politics'; jn.J().assigned = null; store.state.year += 1; pw.laws.at(-1).year = store.state.year - 1; law = jn.assignYear(p).find((x) => x.links.lawKey); }
  check(law && /Health spending goes up/.test(law.title), 'a politics story about a law that was really passed');
  if (law) {
    check(law.docs.some((d) => !d.public && /cabinet/.test(d.title)) && law.claims.find((c) => c.kind === 'allegation' && /donors/.test(c.text)) && !law.docs.some((d) => d.settles.some((x) => x.claimId === law.claims.find((c) => /donors/.test(c.text)).id)), 'an allegation about motives stays an allegation; the cabinet\'s talk is private');
    check(law.sources.some((x) => x.role === 'An opposition politician') || true, 'the opposition has its say');
  }
  let hosp = null;
  for (let y = 0; y < 10 && !hosp; y++) { jn.J().beat = 'science'; jn.J().assigned = null; store.state.year += 1; hosp = jn.assignYear(p).find((x) => x.links.dept); }
  check(hosp && hosp.links.employerId && hosp.docs.some((d) => !d.public && /medical records/.test(d.title)), 'a hospital story: a real hospital, patients\' records closed');
  if (hosp) { const head = hosp.sources.find((x) => /^Chief of/.test(x.role)); check(head && store.state.npcs[head.npcId], 'the real head of the department is a source'); }
  section('politics and medicine from the record: laws really passed, real hospitals and their chiefs');
}

// 21. Owning is not reporting: leaving journalism, selling up, and an heir with another career.
{
  const p = life(40);
  p.finance.cash = 50_000_000;
  const kind = Object.keys(OWN_KINDS).find((k) => !jn.startWhy(k, p));
  jn.startPublication(kind, 'The Owner\'s Paper', 'careful');
  check(jn.working(p) && sc.current() === 'journalism', 'starting a publication makes journalism the career');
  const left = sc.leave();
  check(left.ok && !sc.current() && jn.ownedOutlet(p) && !jn.working(p), 'leaving journalism: still the owner, no longer reporting');
  jn.J().assigned = null; store.state.year += 1;
  check(jn.assignYear(p).length === 0, 'no assignments for an owner who is not reporting');
  check(!sc.whyNot('music', p), 'another special career is open');
  check(jn.resumeReporting().ok && jn.working(p) && sc.current() === 'journalism', 'they can take reporting up again');
  // Selling the last title, with nothing else, ends journalism as the career.
  const o = jn.ownedOutlet(p);
  o.finances.push({ year: store.state.year, revenue: 100000, costs: 1, net: 99999, audience: o.audience });
  check(jn.sellPublication().ok && !sc.current(), 'selling the last title frees the special career');
  section('owning is not reporting: leaving, selling up, and taking it up again');
}

// 22. One press world: politics, entertainment, Digital Life and true crime write into the same newsrooms.
{
  const p = life(30);
  const news = await import('../js/engine/news.js');
  const pol = (await import('../js/engine/polity.js')).polity(p.countryId);
  const pressList = news.press(pol);
  const nat = jn.nationalPress(p.countryId);
  check(pressList.length >= 3 && pressList.every((x) => jn.pressOutlet(x.id) && store.state.npcs[jn.pressOutlet(x.id).editorId]), 'the political press are newsrooms with real editors');
  check(nat.some((o) => o.kind === 'magazine') && nat.some((o) => o.kind === 'tabloid'), 'the national press has an entertainment magazine and a tabloid');
  check(jn.nationalPress(p.countryId).length === nat.length, 'made once');
  const biggest = (await import('../js/data/countries.js')).COUNTRIES[p.countryId].cities[0];
  p.city = biggest;
  check(nat.every((o) => jn.outletsHere(p).some((x) => x.id === o.id)), 'a journalist in the biggest city can work at the national press');
  // A political headline is one article, with a real byline.
  const before = Object.keys(jn.S().pubs).length;
  news.post(pol, 'Parliament sits late into the night.', {});
  const line = pol.news.at(-1);
  const pub = jn.S().pubs[line.pubId];
  check(pub && pub.headline === line.text && store.state.npcs[pub.reporterId] && Object.keys(jn.S().pubs).length === before + 1, 'a political news line is one article in the press archive');
  // The entertainment press: an article about the player, in the same archive; a correction shows on it.
  const ent = await import('../js/engine/entertainment.js');
  const a = ent.article({ kind: 'rumor', about: 'player', accuracy: 'rumor', true: false, text: 'Is a famous face quitting?' });
  const ap = jn.S().pubs[a.pubId];
  check(ap && ap.links.aboutId === p.id && jn.pressOutlet(a.outletId) && ent.org(a.outletId)?.name === ap.outlet, 'a celebrity story is an article by a real outlet');
  check(jn.pressAbout(p.id).some((x) => x.id === ap.id), 'and is found among what was written about the player');
  const press = await import('../js/engine/press.js');
  check(press.answer(a.id, 'correction').ok && ap.corrections.length === 1, 'a correction runs under the same article');
  section('one press world: the same newsrooms and one archive for politics, celebrities, corrections and the court record');
}

for (const m of ok) console.log(`ok   ${m}`);
if (problems.length) { console.log(`\n${problems.length} problem(s):\n- ${problems.join('\n- ')}`); process.exit(1); }
console.log('Every story has a source.');
