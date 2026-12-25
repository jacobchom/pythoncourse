// birds.js <outdir> <quality> [species,...] : close-ups of your bird (side, front, above, landed, bird's-eye) for before-and-after pictures. GAME_DIR picks the copy
const { launch, open } = require('./h.js'), fs = require('fs'); const [, , out, q, L] = process.argv; fs.mkdirSync(out, { recursive: true });
(async () => { const b = await launch(); const p = await open(b, { quality: q, biome: 'island', tod: 'noon' }, { width: 640, height: 384 }, true); await p.addStyleTag({ content: 'body > *:not(canvas), .hud { visibility: hidden !important; }' });
  for (const sp of (L || 'falcon,eagle,osprey,owl').split(',')) { await p.evaluate(s => document.querySelector('#birdpick [data-id="' + s + '"]').click(), sp);
    for (const [n, x, y, z, st, view] of [['side', 2.2, 0.5, 0.2, 'flying'], ['front', 0.6, 0.3, 2, 'flying'], ['top', 0.3, 2.3, -0.8, 'flying'], ['land', 1.3, 0.4, 0.9, 'landed'], ['eye', 0, 0, 0, 'flying', 'eye']]) {
      await p.evaluate(async ([x, y, z, st, view]) => { const U = window.__updraft, b = U.bird, v = U.village; U.setSetting('view', view || 'chase'); const X = v.x - 90, Z = v.z, G = Math.max(0, U.terrainH(X, Z)), Y = st === 'landed' ? G : G + 60;
        window.__camHook = view ? null : c => { c.position.set(b.pos.x + x, b.pos.y + y, b.pos.z + z); c.up.set(0, 1, 0); c.lookAt(b.pos.x, b.pos.y, b.pos.z); c.fov = 50; c.updateProjectionMatrix(); c.updateMatrixWorld(); }; const raf = () => new Promise(f => requestAnimationFrame(f));
        for (let i = 0; i < 5; i++) { b.state = st; if (st === 'landed') b.vel.set(0, 0, 0); else { b.pos.set(X, Y, Z); b.vel.set(0, 0, 18); b.flapAmp = 0; } await raf(); } }, [x * .5, y * .5, z * .5, st, view]);
      await p.screenshot({ path: `${out}/${sp}_${q}_${n}.png` }); } }
  const E = p.errs.filter(e => !/vertexColors/.test(e)); if (E.length) console.log('ERR', E.slice(0, 3)); await b.close(); })().catch(e => { console.log('FAIL', e.message.slice(0, 300)); process.exit(1); });
