// Drives the finished page like a person would: real mouse, touch, wheel and keyboard. Run: node tests/check.mjs
import { createRequire } from 'node:module'; import { readFileSync } from 'node:fs';
const { chromium } = createRequire(import.meta.url)(process.env.PLAYWRIGHT || 'playwright');
const root = new URL('..', import.meta.url).pathname, url = 'file://' + root + 'pocket-planet.html', want = readFileSync(root + 'src/prompt.txt', 'utf8');
let bad = 0; const ok = (n, c, d = '') => { console.log((c ? 'PASS ' : 'FAIL ') + n + (d !== '' ? '  [' + d + ']' : '')); if (!c) bad++; };
const angle = (a, b) => 2 * Math.acos(Math.min(1, Math.abs(a.reduce((s, x, i) => s + x * b[i], 0)))) * 57.3;
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
for (const [label, opt] of [['laptop 1280x800', { viewport: { width: 1280, height: 800 } }], ['phone 390x844', { viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, deviceScaleFactor: 2 }]]) {
  console.log('\n== ' + label + ', network off =='); const phone = !!opt.hasTouch, W = opt.viewport.width, H = opt.viewport.height;
  const c = await b.newContext(opt); await c.setOffline(true); const p = await c.newPage(), errs = [], net = [];
  p.on('console', m => { if (m.type() === 'error') errs.push(m.text()); }); p.on('pageerror', e => errs.push(e.message)); p.on('request', r => { if (!/^(file|data|blob):/.test(r.url())) net.push(r.url()); });
  const S = f => p.evaluate(f), till = (f, a) => p.waitForFunction(f, a, { timeout: 180000, polling: 60 });
  await p.goto(url); await till(() => window.pocketPlanet?.state.frames > 4); ok('opens with no network', true); 
  ok('only instruction on screen is "Drag to move time"', await S(() => getComputedStyle(document.getElementById('hint')).opacity === '1' && document.getElementById('hint').textContent === 'Drag to move time'));
  await S(() => pocketPlanet.quality(0));
  const cdp = phone && await c.newCDPSession(p), T = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts.map(([x, y], id) => ({ x, y, id })) });
  const drag = async (x0, y0, x1, y1) => { const n = 8; if (phone) { await T('touchStart', [[x0, y0]]); for (let i = 1; i <= n; i++) await T('touchMove', [[x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n]]); await T('touchEnd', []); } else { await p.mouse.move(x0, y0); await p.mouse.down(); for (let i = 1; i <= n; i++) await p.mouse.move(x0 + (x1 - x0) * i / n, y0 + (y1 - y0) * i / n); await p.mouse.up(); } };
  const tap = async (x, y) => phone ? p.touchscreen.tap(x, y) : p.mouse.click(x, y);
  // spin
  const cy = H * .40, q0 = await S(() => pocketPlanet.spin), t0 = await S(() => pocketPlanet.state.T); await drag(W * .4, cy, W * .7, cy + 30); const q1 = await S(() => pocketPlanet.spin); ok('drag spins the planet', angle(q0, q1) > 15, angle(q0, q1).toFixed(0) + ' degrees'); ok('spinning does not drop a meteor', await S(() => pocketPlanet.state.meteors) === 0);
  const q2 = await S(() => pocketPlanet.spin), f2 = await S(() => pocketPlanet.state.frames); await till(f => pocketPlanet.state.frames > f + 6, f2); ok('planet also turns slowly by itself', angle(q2, await S(() => pocketPlanet.spin)) > .05);
  // zoom
  if (phone) { await T('touchStart', [[W * .4, cy], [W * .6, cy]]); for (let i = 1; i < 8; i++) await T('touchMove', [[W * .4 - i * 12, cy], [W * .6 + i * 12, cy]]); await T('touchEnd', []); } else { await p.mouse.move(W / 2, cy); await p.mouse.wheel(0, -500); }
  await till(() => pocketPlanet.state.zoom > 1.4); ok(phone ? 'pinch zooms in' : 'scroll zooms in', true, (await S(() => pocketPlanet.state.zoom)).toFixed(2) + 'x');
  if (phone) { await T('touchStart', [[W * .1, cy], [W * .9, cy]]); for (let i = 1; i < 12; i++) await T('touchMove', [[W * .1 + i * 12, cy], [W * .9 - i * 12, cy]]); await T('touchEnd', []); } else await p.mouse.wheel(0, 600); await till(() => pocketPlanet.state.zoom < 1.05); ok('and zooms back out', true);
  // sound
  await till(() => pocketPlanet.sound.ctx?.state === 'running'); ok('sound starts after first touch', true);
  await S(() => { const s = pocketPlanet.sound, a = window.an = s.ctx.createAnalyser(); a.fftSize = 8192; a.smoothingTimeConstant = 0; s.out.connect(a); window.loud = () => { const d = new Float32Array(8192); a.getFloatTimeDomainData(d); return Math.sqrt(d.reduce((x, y) => x + y * y, 0) / 8192); }; window.beds = () => s.beds.map(([g]) => +g.value.toFixed(3)); });
  await till(() => loud() > .003); ok('sound is really playing', true, 'level ' + (await S(() => loud())).toFixed(3)); const beds = [await S(() => beds())];
  // slider: drag to each era
  const bar = await p.locator('#bar').boundingBox(), X = i => bar.x + 34 + (bar.width - 68) * i / 6, Y = bar.y + bar.height / 2, names = [], sizes = []; let at = 0;
  for (let i = 1; i <= 6; i++) { await drag(X(at), Y, X(i), Y); at = i; await till(i => Math.abs(pocketPlanet.state.T - i) < .12, i); names.push(await S(() => pocketPlanet.era)); if (i === 3 || i === 5) { await p.waitForTimeout(1500); beds.push(await S(() => beds())); } }
  ok('slider drags through every era', names.join() === 'Oceans,Green land,Forests and animals,Villages,Cities at night,Rockets and satellites', names.join(' > ')); ok('sound changes with the era', new Set(beds.map(String)).size === 3);
  // reveal and request
  await till(() => pocketPlanet.state.reveal); ok('reveal appears at the end', /An AI built this from a written request\./.test(await p.locator('#reveal').innerText()) && /Claude Opus 5\.6/.test(await p.locator('#reveal').innerText()));
  await p.waitForTimeout(1100); await (phone ? p.locator('#ask').tap() : p.locator('#ask').click()); ok('button opens the request', await p.locator('#request').isVisible()); ok('request text matches exactly', await S(() => document.getElementById('text').textContent) === want, want.length + ' characters');
  await p.locator('#close').click(); await p.locator('#back').click(); await till(() => !pocketPlanet.state.reveal); ok('"Keep exploring" closes the reveal', true);
  await drag(X(6), Y, X(3), Y); await till(() => Math.abs(pocketPlanet.state.T - 3) < .12); ok('slider also goes backwards', true);
  await p.locator('#time').focus(); await p.keyboard.press('ArrowLeft'); await till(() => pocketPlanet.state.target < 2.9); ok('arrow keys move the slider', true);
  // meteor
  await tap(W * .5, cy); await till(() => pocketPlanet.state.impacts > 0); ok('tap drops a meteor', await S(() => pocketPlanet.state.meteors) === 1 && await S(() => pocketPlanet.craters) === 1, 'impact and crater'); await tap(W * .03, H * .14); await p.waitForTimeout(200); ok('tapping empty space does nothing', await S(() => pocketPlanet.state.meteors) === 1);
  // mute
  await p.locator('#mute').click(); await till(() => loud() < .0005); ok('mute silences it', await S(() => pocketPlanet.sound.muted)); await p.locator('#mute').click(); await till(() => loud() > .003); ok('unmute brings it back', true);
  // names
  const name = async n => { await p.fill('#name', n); await p.press('#name', 'Enter'); await till(n => pocketPlanet.state.name === n, n); return S(() => pocketPlanet.state.signature); };
  const a1 = await name('Jacob'), a2 = await name('Ada'), a3 = await name('Mum'), a4 = await name('Jacob'); ok('different names give different planets', new Set([a1, a2, a3]).size === 3, [a1, a2, a3].join(' ')); ok('same name gives the same planet', a1 === a4); (globalThis.seen ||= []).push(a1);
  ok('page never scrolls sideways', await S(() => document.documentElement.scrollWidth <= innerWidth)); ok('zero console errors', errs.length === 0, errs.join('|').slice(0, 300)); ok('zero network requests', net.length === 0, net.join()); await c.close();
}
ok('\nsame name matches between laptop and phone', seen[0] === seen[1], seen[0]);
await b.close(); console.log(bad ? '\n' + bad + ' FAILED' : '\nALL PASSED'); process.exit(bad ? 1 : 0);
