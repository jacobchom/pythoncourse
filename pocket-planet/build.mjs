// Packs everything into one file: pocket-planet.html. Run: npm install && node build.mjs
import { build } from 'esbuild'; import { readFileSync, writeFileSync } from 'node:fs';
const here = new URL('.', import.meta.url).pathname, src = here + 'src/', read = f => readFileSync(src + f, 'utf8');
const used = [...new Set(['main.js', 'world.js'].flatMap(f => [...read(f).matchAll(/THREE\.([A-Za-z0-9]+)/g)].map(m => m[1])))];
const run = async o => (await build({ bundle: true, write: false, format: 'iife', legalComments: 'inline', target: 'es2021', ...o })).outputFiles[0].text;
const three = await run({ stdin: { contents: `import {${used}} from 'three'; window.THREE={${used}};`, resolveDir: process.env.THREE_DIR || here }, minify: true });
const app = await run({ entryPoints: [src + 'main.js'] });
const icons = ['M12 3c1 4 5 5.500 5 10.500a5 5 0 01-10 0c0-2 1-3 2-4 .5 1.500 1 2 1.500 2C11 8 10.500 6 12 3z', 'M2 9c2.500-3 4.500-3 7 0s4.500 3 7 0 4-3 6-1M2 16c2.500-3 4.500-3 7 0s4.500 3 7 0 4-3 6-1', 'M12 21v-9M12 13c0-5 3-8 9-8 0 6-3 9-9 8zM12 16c0-3-2.500-6-8-6 0 4 3 7 8 6z', 'M12 3l5.500 8h-3l4 6h-13l4-6h-3zM12 17v4', 'M3 11.500L12 4l9 7.500M6 10v10h12V10M10.500 20v-5h3v5', 'M3 21V10h5v11M8 21V4h7v17M15 21v-9h6v9M11.500 8v.01M11.500 12v.01M11.500 16v.01M18 16v.01', 'M12 2c4 3 5 7.500 4 13H8C7 9.500 8 5 12 2zM8 11l-3.500 5V19L8 15M16 11l3.500 5V19L16 15M10.500 18v3M13.500 18v3M12 8.500v.01'];
const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const parts = { '<!--STOPS-->': icons.map((d, i) => `<span style="--i:${i}"><svg viewBox="0 0 24 24"><path d="${d}"/></svg></span>`).join(''), '<!--PROMPT-->': esc(read('prompt.txt')), '/*THREE*/': three.replace(/<\/script/g, '<\\/script'), '/*APP*/': app.replace(/<\/script/g, '<\\/script') };
let html = read('page.html'); for (const k in parts) html = html.replace(k, () => parts[k]);
writeFileSync(here + 'pocket-planet.html', html); console.log('pocket-planet.html', Math.round(html.length / 1024) + ' KB');
