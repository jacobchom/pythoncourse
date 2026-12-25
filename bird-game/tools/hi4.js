// hi4.js <maps> <quality>: load each map, fly a moment, report errors
const { open, launch } = require('./h.js');
(async () => { const b = await launch();
  for (const m of process.argv[2].split(',')) { const p = await open(b, { biome: m, quality: process.argv[3] || 'high', survival: 'off', tutorialDone: true, weather: 'clear' }); await p.waitForTimeout(2500); console.log(process.argv[3], m, JSON.stringify(await p.evaluate(() => window.__updraft.bird.state)), JSON.stringify(p.errs.slice(0, 3))); await p.close(); }
  await b.close(); })();
