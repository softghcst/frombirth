// Measures where the features sit on the default face at each stage (baby, toddler, kid, grown-up), in the avatar's own
// units, by drawing each feature alone; with each stage's make-up transform, so build.py can place every mark by the
// features nearest it. Also measures the frame kid_marks_template.png was drawn in. Usage: node landmarks.cjs <out.json>
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const root = path.join(__dirname, '..', '..'); const out = process.argv[2];
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.css': 'text/css', '.json': 'application/json' };
const server = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); fs.readFile(p, (e, b) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] ?? 'application/octet-stream' }); res.end(b); }); }).listen(0, async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: 1024, height: 1024 }, deviceScaleFactor: 1 });
  await pg.goto(`http://localhost:${server.address().port}/index.html`);
  const res = await pg.evaluate(async () => {
    const { characterAvatarSvg, fitTransforms } = await import('/js/CharacterAvatar.js');
    const { resolveLook } = await import('/js/avatar/catalog.js');
    const { PART_BY_ID } = await import('/js/avatarManifest.js');
    const a = { v: 3, inherited: { head: 'head_17_dimple_oval', skin: 'sand', eyes: 'eyes_woman_02_almond', eyeColor: 'brown', brows: 'brows_woman_02_straight_soft', nose: 'nose_adult_02_button', lips: 'lips_adult_06_neutral_straight', hairColor: 'black', hairTexture: 'straight', marks: [], tweaks: {} }, style: { hair: 'bald', glasses: null, makeup: [] } };
    const HEAD = { baby: 'head_00_toddler', toddler: 'head_00_toddler', kid: 'head_00_kid', adult: 'head_17_dimple_oval' };
    const AGE = { baby: 1, toddler: 4, kid: 9, adult: 30 };
    const cv = document.createElement('canvas'); cv.width = cv.height = 1024; const cx = cv.getContext('2d', { willReadFrequently: true });
    const bbox = async (svg, keep) => {
      // only the <use> elements whose href matches keep are drawn
      const doc = new DOMParser().parseFromString(svg, 'image/svg+xml'); const s = doc.documentElement;
      s.setAttribute('viewBox', '0 0 512 512'); s.setAttribute('width', 1024); s.setAttribute('height', 1024);
      s.querySelectorAll('defs use').forEach(() => {});
      [...s.querySelectorAll('use')].forEach((u) => { if (!u.closest('defs') && !keep.test(u.getAttribute('href'))) u.remove(); });
      // inline the referenced files so the canvas can draw them
      for (const u of [...s.querySelectorAll('use')]) {
        const [file, frag] = u.getAttribute('href').split('#');
        const t = await (await fetch(file.replace(/^\./, ''))).text();
        const d2 = new DOMParser().parseFromString(t, 'image/svg+xml'); const el = d2.getElementById(frag);
        const g = doc.createElementNS('http://www.w3.org/2000/svg', 'g'); g.innerHTML = el ? el.outerHTML.replace(/ id="[^"]*"/, '') : '';
        if (u.getAttribute('transform')) g.setAttribute('transform', u.getAttribute('transform'));
        u.replaceWith(g);
      }
      const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(s)], { type: 'image/svg+xml' }));
      const img = new Image(); img.src = url; await img.decode();
      cx.clearRect(0, 0, 1024, 1024); cx.drawImage(img, 0, 0, 1024, 1024);
      const px = cx.getImageData(0, 0, 1024, 1024).data; const boxes = [[1e9, 1e9, -1, -1], [1e9, 1e9, -1, -1]];
      for (let y = 0; y < 1024; y++) for (let x = 0; x < 1024; x++) if (px[(y * 1024 + x) * 4 + 3] > 100) {
        const bx = boxes[x < 512 ? 0 : 1]; bx[0] = Math.min(bx[0], x); bx[1] = Math.min(bx[1], y); bx[2] = Math.max(bx[2], x); bx[3] = Math.max(bx[3], y);
      }
      const all = [Math.min(boxes[0][0], boxes[1][0]), Math.min(boxes[0][1], boxes[1][1]), Math.max(boxes[0][2], boxes[1][2]), Math.max(boxes[0][3], boxes[1][3])];
      const u = (bx) => bx.map((v) => v / 2);
      return { left: u(boxes[0]), right: u(boxes[1]), all: u(all) };
    };
    const outp = {};
    for (const st of ['baby', 'toddler', 'kid', 'adult']) {
      const look = { ...resolveLook(a, 't', 'female', { child: st !== 'adult' }), hair: null, kidClothes: null, clothes: null };
      const svg = characterAvatarSvg(look, { age: AGE[st], gender: 'female', face: 'female', mood: 70 });
      const fit = PART_BY_ID[HEAD[st]].fit;
      outp[st] = { viewBox: svg.match(/viewBox="([^"]+)"/)[1], makeup: fitTransforms(HEAD[st], st, {}).makeup, fit,
        eyes: await bbox(svg, /\/(baby_)?eyes\//), brows: await bbox(svg, /\/eyebrows\//), nose: await bbox(svg, /\/noses\//),
        mouth: await bbox(svg, /\/(lips|pacifiers)\//) };
    }
    return outp;
  });
  fs.writeFileSync(out, JSON.stringify(res, null, 1)); await b.close(); server.close();
});
