// Draws a lash template for each grown-up woman's eye shape: the face zoomed in on the eyes (1254 x 1254), with the
// eyes, brows and nose as they are in the game, on a transparent background; a guide with each eye's box and upper lid
// marked; and measurements.json: each eye's box and the top of its upper lid (in the picture's pixels), the frame
// (viewBox) the picture shows, and the transform that places each eye (left and right) in the portrait, so the drawn
// lashes can be traced back into the eye drawing's own frame (trace.py). Usage: node scripts/lashes/templates.cjs
const { chromium } = require('playwright'); const http = require('http'); const fs = require('fs'); const path = require('path');
const root = path.join(__dirname, '..', '..'); const OUT = path.join(root, 'assets', 'clothes_templates', 'lashes');
const SHAPES = ['01_round', '02_almond', '03_upturned', '04_downturned', '05_hooded', '06_monolid', '07_deep_set'];
const PX = 1254;
const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.svg': 'image/svg+xml', '.css': 'text/css', '.json': 'application/json' };
const server = http.createServer((req, res) => { const p = path.join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname)); fs.readFile(p, (e, b) => { if (e) { res.writeHead(404); return res.end(); } res.writeHead(200, { 'content-type': TYPES[path.extname(p)] ?? 'application/octet-stream' }); res.end(b); }); }).listen(0, async () => {
  const b = await chromium.launch(); const pg = await b.newPage({ viewport: { width: PX, height: PX }, deviceScaleFactor: 1 });
  await pg.goto(`http://localhost:${server.address().port}/index.html`);
  const all = {};
  for (const shape of SHAPES) {
    const eyes = `eyes_woman_${shape}`;
    const info = await pg.evaluate(async ({ eyes, PX }) => {
      const { characterAvatarSvg, fitTransforms } = await import('/js/CharacterAvatar.js');
      const { resolveLook } = await import('/js/avatar/catalog.js');
      const a = { v: 3, inherited: { head: 'head_17_dimple_oval', skin: 'tan', eyes, eyeColor: 'brown', brows: 'brows_woman_02_straight_soft', nose: 'nose_adult_02_button', lips: 'lips_adult_06_neutral_straight', hairColor: 'black', hairTexture: 'straight', marks: [], tweaks: {} }, style: { hair: 'bald', glasses: null, makeup: [] } };
      const look = { ...resolveLook(a, 't', 'female', { child: false }), hair: null };
      const f = fitTransforms(look.head ?? 'head_17_dimple_oval', 'adult', {}, {});
      const svg0 = characterAvatarSvg(look, { age: 30, gender: 'female', face: 'female', mood: 70 });
      // where each eye is: its transform as a matrix
      const mat = (t) => { const g = document.createElementNS('http://www.w3.org/2000/svg', 'g'); const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); s.appendChild(g); document.body.appendChild(s); g.setAttribute('transform', t.match(/transform="([^"]*)"/)[1]); const m = g.transform.baseVal.consolidate().matrix; s.remove(); return [m.a, m.b, m.c, m.d, m.e, m.f]; };
      const fit = fitTransforms('head_17_dimple_oval', 'adult', {}, { eyes: look.eyes ?? eyes, nose: look.nose, lips: look.lips });
      const L = mat(fit.eyesL), R = mat(fit.eyesR);
      const ap = (m, x, y) => [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]];
      const cl = ap(L, 210.5, 301), cr = ap(R, 301.5, 301);
      const w = (cr[0] - cl[0]) * 2.0, cx = (cl[0] + cr[0]) / 2, cy = cl[1] - w * 0.06;
      const vb = [cx - w / 2, cy - w / 2, w, w];
      const box = vb.map((v) => +v.toFixed(3)).join(' ');
      const show = (svg) => svg.replace(/viewBox="[^"]*"/, `viewBox="${box}"`).replace(/<svg /, `<svg width="${PX}" height="${PX}" `);
      return { full: show(svg0), noEyes: show(svg0.split(`${eyes}.svg`).join('nothing.svg')), eyesOnly: null, vb, L, R, file: eyes };
    }, { eyes, PX });
    const shot = async (svg) => { await pg.setContent(`<body style="margin:0;background:transparent">${svg}</body>`); await pg.waitForTimeout(400); return pg.screenshot({ omitBackground: true, clip: { x: 0, y: 0, width: PX, height: PX } }); };
    fs.writeFileSync(path.join(OUT, `woman_lashes_${shape}.png`), await shot(info.full));
    const noEyes = await shot(info.noEyes);
    fs.writeFileSync(path.join(OUT, `.noeyes_${shape}.png`), noEyes);
    all[shape] = { eyes: info.file, viewBox: info.vb, left: info.L, right: info.R };
  }
  fs.writeFileSync(path.join(OUT, 'frames.json'), JSON.stringify(all, null, 1));
  await b.close(); server.close();
});
