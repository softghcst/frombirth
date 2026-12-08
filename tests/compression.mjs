// Checks compressed saves (js/lz.js): text of every kind comes back exactly; a grown life is stored at a fraction of
// its size and loads the same; saves from before compression still load; the undo history and cloud bundles work
// with it; and the browser is asked to keep the saves.
// Run with: node tests/compression.mjs
const disk = new Map();
globalThis.localStorage = { getItem: (k) => (disk.has(k) ? disk.get(k) : null), setItem: (k, v) => disk.set(k, String(v)), removeItem: (k) => disk.delete(k), get length() { return disk.size; }, key: (i) => [...disk.keys()][i] };
Object.defineProperty(globalThis.localStorage, Symbol.iterator, { value: function* it() { yield* disk.keys(); } });

const { compress, decompress, packJSON, unpackJSON } = await import('../js/lz.js');
const { store } = await import('../js/state.js');
const { rng } = await import('../js/rng.js');
const { createLife } = await import('../js/engine/characterGen.js');
const { advanceYear } = await import('../js/engine/yearProcessor.js');
const { saveGame, loadGame, pushUndo, peekUndo, popUndo, askToKeep } = await import('../js/save.js');
const bundle = await import('../js/sync/bundle.js');
const { deathRoll } = await import('../js/engine/death.js');

rng.seed(3141);
deathRoll.spared = true;
const problems = [];
const ok = [];
const check = (cond, msg) => { if (!cond) problems.push(msg); };
const section = (msg) => { if (!problems.length) ok.push(msg); };

// ---------- 1. Any text comes back exactly ----------
let seed = 7; const r = () => (seed = (seed * 1103515245 + 12345) & 0x7fffffff);
const randomText = (n, alphabet) => Array.from({ length: n }, () => (alphabet ? alphabet[r() % alphabet.length] : String.fromCharCode(r() % 0xd800))).join('');
const texts = ['', 'a', 'aa', 'abababababababab', 'TOBEORNOTTOBEORTOBEORNOT', 'Zoë Ñúñez · 東京 · Ålesund · 😀👨‍👩‍👧 \u0000\u001f￿', '"\\\n\t{}[]', 'x'.repeat(70000),
  randomText(40000), randomText(60000, 'abcdefgh'), randomText(5000, '一丁丂 ')];
check(texts.every((t) => decompress(compress(t)) === t), 'every kind of text comes back exactly: empty, repeated, accented, emoji, control characters, Chinese, random');
const packed = compress(randomText(30000));
check(![...packed].some((c) => { const u = c.charCodeAt(0); return u >= 0xd800 && u <= 0xdfff; }) && [...packed].every((c) => c.charCodeAt(0) >= 32), 'compressed text never uses characters a browser could change when storing it');
check(packJSON({ a: 1 }) === '{"a":1}' && unpackJSON('{"a":1}').a === 1, 'small values are stored as plain JSON');
let threw = false; try { unpackJSON('LZ1:' + packed.slice(0, 10)); } catch { threw = true; }
check(threw, 'a damaged save is reported, not read as something else');
section('compression gives back exactly what it was given');

// ---------- 2. A grown life: a fraction of the room, and the same life ----------
do { store.state = createLife({ countryId: 'us' }); } while (store.state.player.royal);
for (let y = 0; y < 35 && store.state.player.alive; y++) { store.state.pendingEvents = []; advanceYear(); }
const json = JSON.stringify(store.state);
check(saveGame(store.state) !== false, 'a grown life saves');
const stored = disk.get(`frombirth.slot.${store.state.slotId}`);
check(stored.startsWith('LZ1:') && stored.length * 5 < json.length, `stored at under a fifth of its size (${Math.round(json.length / 1024)}K to ${Math.round(stored.length / 1024)}K characters)`);
const back = loadGame(store.state.slotId);
check(JSON.stringify(unpackJSON(stored)) === JSON.stringify(store.state), 'what is stored unpacks to exactly the life as saved');
check(back && back.player.firstName === store.state.player.firstName && back.player.age === store.state.player.age && back.player.id === store.state.player.id, 'and loads as the same life');
// Room: how many lives this size fit in the five million characters a browser usually allows.
check(Math.floor(5_000_000 / stored.length) >= 25, `about ${Math.floor(5_000_000 / stored.length)} lives like it fit (${Math.floor(5_000_000 / json.length)} before)`);
section('a grown life is stored compressed and loads the same');

// ---------- 3. Saves from before compression ----------
const oldId = 'life_old_plain';
const old = JSON.parse(json); old.slotId = oldId;
disk.set(`frombirth.slot.${oldId}`, JSON.stringify(old));
const oldBack = loadGame(oldId);
check(oldBack && oldBack.player.firstName === old.player.firstName, 'a save written as plain JSON still loads');
saveGame(oldBack);
check(disk.get(`frombirth.slot.${oldId}`).startsWith('LZ1:'), 'and is compressed the next time it is saved');
section('older saves load, and are compressed when next saved');

// ---------- 4. The undo history ----------
store.state = back;
const ageBefore = store.state.player.age;
pushUndo(store.state);
const list = JSON.parse(disk.get(`frombirth.undo.${store.state.slotId}`));
check(list.length === 1 && list[0].s.startsWith('LZ1:') && list[0].age === ageBefore, 'a turn kept for undo is compressed, with where it stands');
check(peekUndo(store.state.slotId)?.age === ageBefore, 'Age down says where it goes without unpacking the life');
advanceYear(); store.state.pendingEvents = [];
const undone = popUndo(store.state.slotId);
check(undone?.player.age === ageBefore, 'and taking the turn back returns the life as it was');
disk.set(`frombirth.undo.${store.state.slotId}`, JSON.stringify([JSON.stringify(back)]));
check(peekUndo(store.state.slotId)?.age === back.player.age && popUndo(store.state.slotId)?.player.age === back.player.age, 'an undo history kept before compression still works');
section('the undo history is compressed, and older history still works');

// ---------- 5. Cloud bundles carry the lives, not the compressed text ----------
const b = bundle.collect();
check(Object.values(b.slots).every((s) => typeof s === 'object' && s.player), 'a bundle for another device holds the lives themselves');
const kept = new Map(disk);
disk.clear();
bundle.apply(b);
check(loadGame(store.state.slotId)?.player.firstName === store.state.player.firstName && disk.get(`frombirth.slot.${store.state.slotId}`).startsWith('LZ1:'), 'and a device receiving it stores them compressed, and can load them');
for (const [k, v] of kept) disk.set(k, v);
section('cloud bundles carry lives and store them compressed');

// ---------- 6. Asking the browser to keep the saves ----------
check(await askToKeep() === null, 'where it cannot be asked, nothing happens');
let asked = 0;
Object.defineProperty(globalThis, 'navigator', { value: { storage: { persisted: async () => false, persist: async () => { asked += 1; return true; } } }, configurable: true });
check(await askToKeep() === true && asked === 1, 'the browser is asked to keep the saves for good');
globalThis.navigator.storage.persisted = async () => true;
check(await askToKeep() === true && asked === 1, 'and not asked again once it has agreed');
section('the browser is asked to keep the saves');

for (const line of ok) console.log(`ok   ${line}`);
if (problems.length) { for (const m of problems) console.log(`FAIL ${m}`); console.log(`${problems.length} problem(s).`); process.exit(1); }
console.log('Saves are small, and come back the same.');
