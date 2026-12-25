// harness: open(settings) -> page with game loaded & started
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), http = require('http');
const GAME = process.env.GAME_DIR || require('path').join(__dirname, '..'), LIB = __dirname + '/lib/node_modules/three';
exports.launch = () => chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
exports.open = async (browser, set = {}, vp = { width: 1000, height: 625 }, start = true, dir = GAME) => {
  const page = browser.newContext ? await browser.newPage({ viewport: vp }) : await browser.newPage(); const errs = []; page.errs = errs;
  page.on('pageerror', e => errs.push('PE ' + e.message)); page.on('console', m => { if ((m.type() === 'error' || /THREE|shader/i.test(m.text())) && !/GPU stall|Failed to load resource|KHR_parallel_shader_compile/.test(m.text())) errs.push(m.text().slice(0, 900)); });
  await page.route('**/*', r => { const u = new URL(r.request().url());
    if (u.pathname.includes('@mediapipe')) { const f = (process.env.MEDIAPIPE || '') + u.pathname.replace(/^.*tasks-vision@[^/]*/, ''); return fs.existsSync(f) ? r.fulfill({ path: f, contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' } }) : r.fulfill({ status: 404 }); } // MEDIAPIPE=<folder of the unpacked npm package>
    if (u.host === 'cdn.jsdelivr.net') return r.fulfill({ path: LIB + u.pathname.replace('/npm/three@0.160.0', ''), contentType: 'text/javascript', headers: { 'access-control-allow-origin': '*' } });
    if (u.host === 'game.test') { const f = dir + (u.pathname === '/' ? '/index.html' : u.pathname); return fs.existsSync(f) ? r.fulfill({ path: f, contentType: f.endsWith('.html') ? 'text/html' : 'application/octet-stream' }) : r.fulfill({ status: 404 }); }
    return r.abort(); });
  await page.addInitScript(s => { try { localStorage.setItem('updraft.v2', JSON.stringify(s)); } catch (e) {} }, { tutorialDone: true, sound: false, control: 'keys', weather: 'clear', predators: false, ...set });
  const t = Date.now(); await page.goto((process.env.HTTPS ? 'https' : 'http') + '://game.test/' + (process.env.NOCHECK ? '' : '?check')); await page.waitForFunction('window.__updraft', null, { timeout: 60000 }).catch(e => { console.log('LOAD FAIL', errs.slice(0, 5)); throw e; }); page.loadMs = Date.now() - t;
  if (start) { await page.evaluate(() => document.getElementById('go').click()); await page.waitForTimeout(500); }
  return page;
};
