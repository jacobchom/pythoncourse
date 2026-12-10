"""Build web/index.html (one self-contained file) from data.py.
Run:  python3 build_web.py   then open web/index.html in any browser."""
import json
from pathlib import Path

from data import DISHES, NUTRITION_NOTES, SWAPS

TEMPLATE = r'''<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Vegan Swap Helper</title>
<meta name="claude:search" content="A bold supermarket-shelf-label styled tool. Type a food or dish you already eat, such as milk, mince or lasagne, and get plant-based swaps shown as price tags: a huge yellow protein number, a barcode of the swap's name, and a 35-block meter comparing its protein with the original. Black, white and signal yellow, condensed poster type, light and dark themes. Also known as a vegan substitute finder or plant-based alternatives lookup.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@62..125,400..900&display=swap" rel="stylesheet">
<style>
  /* Layout: a supermarket shelf-label. Signal-yellow hero with a giant typed field, then swap tags with a
     price-style protein number, a Code 39 barcode of the swap's name, and a 35-block meter (1 block = 1 g).
     All the colour is in the yellow; everything else is black on white. */
  :root {
    --paper:#f7f7f2; --card:#ffffff; --ink:#0f0f0e; --muted:#51514b; --line:#cfcfc6;
    --signal:#ffd60a; --on-signal:#0f0f0e;
    --red:#cf2a1b;
    --block-off:#e3e3da; --block-orig:#9a9a90;
    --display:"Archivo", "Arial Narrow", "Helvetica Neue", Arial, sans-serif;
    --body:"Archivo", "Helvetica Neue", Arial, system-ui, sans-serif;
    color-scheme: light;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --paper:#0f0f0e; --card:#191917; --ink:#f4f4ec; --muted:#a3a39a; --line:#3a3a35;
      --red:#ff6e5e; --block-off:#2a2a26; --block-orig:#6d6d64;
      color-scheme: dark;
    }
  }
  :root[data-theme="dark"] {
    --paper:#0f0f0e; --card:#191917; --ink:#f4f4ec; --muted:#a3a39a; --line:#3a3a35;
    --red:#ff6e5e; --block-off:#2a2a26; --block-orig:#6d6d64;
    color-scheme: dark;
  }

  * { box-sizing: border-box; }
  html { -webkit-text-size-adjust:100%; }
  body { margin:0; background:var(--paper); color:var(--ink); font:400 1rem/1.5 var(--body); }
  h1, h2, h3, h4, p, ul { margin:0; }
  h2, h3, h4 { text-wrap:balance; }
  button { font:inherit; color:inherit; }
  :focus-visible { outline:3px solid var(--ink); outline-offset:3px; }
  .wrap { max-width:1040px; margin:0 auto; padding:0 16px; }
  .sr { position:absolute; width:1px; height:1px; overflow:hidden; clip:rect(0 0 0 0); white-space:nowrap; }
  .caps { font-weight:700; font-size:.75rem; letter-spacing:.14em; text-transform:uppercase; }

  /* top bar */
  .bar { background:#0f0f0e; color:var(--signal); }
  .bar .wrap { display:flex; justify-content:space-between; align-items:center; gap:12px; height:46px; }
  .mark { font:900 1.5rem/1 var(--display); font-stretch:70%; letter-spacing:.02em; text-transform:uppercase; }
  .bar .caps { color:#d9d9cf; }

  /* hero */
  .hero { background:var(--signal); color:var(--on-signal); padding:30px 0 22px; }
  .hero :focus-visible { outline-color:var(--on-signal); }
  .ask-label { display:block; }
  .ask { display:block; width:100%; margin:6px 0 0; padding:0 0 4px; background:transparent; color:var(--on-signal);
         font:900 clamp(3.2rem, 14vw, 8rem)/.92 var(--display); font-stretch:62%; text-transform:uppercase;
         letter-spacing:-.005em; border:0; border-bottom:10px solid var(--on-signal); border-radius:0;
         -webkit-appearance:none; appearance:none; }
  .ask::placeholder { color:var(--on-signal); opacity:.28; }
  .ask:focus-visible { outline:0; }
  .ask::-webkit-search-cancel-button { -webkit-appearance:none; display:none; }
  .lede { max-width:58ch; padding:14px 0 18px; font-size:1.05rem; font-weight:500; }
  .rails { display:grid; gap:8px; }
  .rail { display:grid; grid-template-columns:4.4rem minmax(0,1fr); align-items:center; gap:10px; }
  .rail ul { display:flex; gap:8px; padding:2px 2px 8px; list-style:none; overflow-x:auto;
             scrollbar-width:thin; scrollbar-color:var(--on-signal) transparent; }
  .rail li { flex:none; }
  .chip { cursor:pointer; padding:6px 13px; white-space:nowrap; font-weight:600; font-size:.92rem;
          background:transparent; color:var(--on-signal); border:2px solid var(--on-signal); border-radius:0; }
  .chip:hover { background:rgba(15,15,14,.12); }
  .chip[aria-pressed="true"] { background:var(--on-signal); color:var(--signal); }

  /* results */
  #out { display:grid; gap:52px; padding:32px 0 8px; min-height:14rem; }
  .banner { background:var(--ink); color:var(--paper); padding:16px 20px 18px; display:grid; gap:10px; }
  .banner .caps { color:var(--signal); }
  .banner p { max-width:60ch; font-size:1.1rem; font-weight:600; }
  .parts { display:flex; flex-wrap:wrap; gap:8px; padding:0; list-style:none; }
  .parts li { border:2px solid var(--signal); color:var(--signal); padding:2px 10px; font-weight:700;
              text-transform:uppercase; font-size:.85rem; letter-spacing:.06em; }

  .sect { display:grid; gap:18px; }
  .sect-head { display:flex; flex-wrap:wrap; align-items:flex-end; gap:6px 16px; }
  .sect-head .caps { flex-basis:100%; color:var(--muted); }
  .sect-head h2, .sect-head h3 { font:900 clamp(2.4rem, 8.5vw, 4.6rem)/.92 var(--display); font-stretch:62%; text-transform:uppercase; }
  .ref { font-weight:700; font-size:.85rem; padding:3px 10px; border:2px solid var(--ink); text-transform:uppercase;
         letter-spacing:.06em; font-variant-numeric:tabular-nums; }
  .grid { display:grid; grid-template-columns:repeat(auto-fit, minmax(min(100%, 330px), 1fr)); gap:20px; align-items:start; }

  /* the tag */
  .tag { background:var(--card); border:3px solid var(--ink); padding:16px; display:grid; gap:14px; min-width:0;
         animation:drop .5s cubic-bezier(.2,.8,.2,1) both; animation-delay:calc(var(--i, 0) * 70ms); }
  .tag-top { display:flex; justify-content:space-between; align-items:flex-start; gap:12px; }
  .tag-top .caps { color:var(--muted); padding-top:3px; }
  .stamp { flex:none; transform:rotate(-4deg); border:2px solid var(--red); color:var(--red); padding:1px 8px;
           font-weight:800; font-size:.78rem; letter-spacing:.1em; text-transform:uppercase; white-space:nowrap; }
  .tag h3, .tag h4 { font:800 1.7rem/1.02 var(--display); font-stretch:70%; text-transform:uppercase; text-wrap:balance; }
  .figs { display:grid; grid-template-columns:auto minmax(0,1fr); gap:14px; align-items:stretch; }
  .price { background:var(--signal); color:var(--on-signal); padding:8px 14px 8px; display:grid; align-content:center; min-width:9.5rem; }
  .price .big { font:900 5.4rem/.82 var(--display); font-stretch:62%; font-variant-numeric:tabular-nums; letter-spacing:-.01em; }
  .price .big small { font-size:.32em; font-weight:800; letter-spacing:0; margin-left:.08em; }
  .price .big.word { font-size:2.2rem; line-height:.9; text-transform:uppercase; }
  .price .unit { margin-top:6px; font-weight:700; font-size:.7rem; letter-spacing:.12em; text-transform:uppercase; }
  .was { display:grid; align-content:center; gap:2px; }
  .was .caps { color:var(--muted); font-size:.68rem; }
  .was .old { font:800 1.7rem/1 var(--display); font-stretch:75%; font-variant-numeric:tabular-nums; }
  .was .old.struck { text-decoration:line-through; text-decoration-thickness:3px; text-decoration-color:var(--red); }
  .was .delta { font:800 1.15rem/1.1 var(--display); font-stretch:75%; font-variant-numeric:tabular-nums; margin-top:4px; }
  .was .delta.down { color:var(--red); }

  /* the meter: every block is 1 g of protein per 100 g, 35 g across */
  .meter { display:grid; gap:7px; }
  .mrow { display:grid; grid-template-columns:4.1rem 1fr 3rem; align-items:center; gap:8px; font-size:.8rem; }
  .mrow .who { color:var(--muted); font-weight:600; text-transform:uppercase; letter-spacing:.06em; font-size:.68rem; }
  .mrow .n { text-align:right; font-weight:800; font-variant-numeric:tabular-nums; }
  .track { position:relative; height:16px;
           background-image:linear-gradient(to right, var(--block-off) calc(100% - 2px), transparent 0);
           background-size:calc(100% / 35) 100%; background-repeat:repeat-x; }
  .fill { position:absolute; inset:0 auto 0 0; width:calc(var(--v) / 35 * 100%);
          background-image:linear-gradient(to right, var(--c) calc(100% - 2px), transparent 0);
          background-size:calc(100% / var(--v)) 100%; background-repeat:repeat-x;
          animation:fillin .9s steps(14) .2s both; }
  .mrow.orig .fill { --c:var(--block-orig); }
  .mrow.swap .fill { --c:var(--ink); }
  .mrow.unknown .track { background:none; outline:2px dashed var(--line); outline-offset:-2px; }
  .mrow.unknown .n { font-weight:500; font-size:.72rem; color:var(--muted); }
  .ticks { display:flex; justify-content:space-between; font-size:.68rem; color:var(--muted); font-weight:600;
           padding:0 calc(3rem + 8px) 0 calc(4.1rem + 8px); font-variant-numeric:tabular-nums; }

  .tip { font-size:1.02rem; }
  .callout { font-weight:700; padding:8px 0 0; border-top:2px solid var(--red); color:var(--red); font-size:.92rem; }
  .small-note { font-weight:600; font-size:.92rem; padding:8px 10px; background:var(--block-off); }
  .code { display:grid; gap:3px; padding-top:10px; border-top:2px solid var(--ink); color:var(--ink); }
  .barcode { height:34px; display:block; max-width:100%; }
  .code span { font-size:.64rem; letter-spacing:.2em; text-transform:uppercase; color:var(--muted); font-variant-numeric:tabular-nums; }

  .empty { padding:26px; border:3px dashed var(--line); font-size:1.1rem; }

  /* notes */
  .notes { margin-top:64px; padding-bottom:8px; display:grid; gap:18px; }
  .notes h2 { font:900 clamp(2.4rem, 8.5vw, 4.6rem)/.92 var(--display); font-stretch:62%; text-transform:uppercase; }
  .nutgrid { display:grid; grid-template-columns:repeat(auto-fit, minmax(min(100%, 230px), 1fr)); gap:14px; }
  .nut { border:3px solid var(--ink); background:var(--card); padding:14px; display:grid; gap:6px; align-content:start; }
  .nut b { font:800 1.7rem/1 var(--display); font-stretch:70%; text-transform:uppercase; }
  .nut span { color:var(--muted); }
  .doctor { grid-column:1 / -1; background:var(--ink); color:var(--paper); padding:16px 18px; font-weight:600; font-size:1.05rem; }
  footer { margin-top:40px; padding:18px 0 40px; border-top:2px solid var(--ink); color:var(--muted); font-size:.85rem; }
  footer p { max-width:72ch; }

  @keyframes drop { from { transform:translateY(-14px); } to { transform:none; } }
  @keyframes fillin { from { clip-path:inset(0 100% 0 0); } to { clip-path:inset(0 0 0 0); } }
  @media (prefers-reduced-motion: reduce) { .tag, .fill { animation:none; } }
  @media (max-width:560px) {
    .bar .caps { display:none; }
    .rail { grid-template-columns:1fr; gap:0; }
    .figs { grid-template-columns:1fr; }
    .price { min-width:0; }
    .was { grid-template-columns:auto auto; justify-content:start; align-items:baseline; gap:2px 16px; }
    .was .caps { grid-column:1 / -1; }
  }
</style>
</head>
<body>
<header class="bar">
  <div class="wrap">
    <h1 class="mark">Vegan swap helper</h1>
    <span class="caps">Protein per 100&nbsp;g, as eaten</span>
  </div>
</header>

<section class="hero">
  <div class="wrap">
    <label class="caps ask-label" for="q">I usually eat</label>
    <input class="ask" id="q" type="search" placeholder="Lasagne" autocomplete="off" spellcheck="false">
    <p class="lede">Type a food or a dish. Every swap comes as a price tag: the protein you get, how it compares, and how to cook it.</p>
    <div class="rails">
      <div class="rail"><span class="caps">Dishes</span><ul id="dishchips" aria-label="Dishes I know"></ul></div>
      <div class="rail"><span class="caps">Foods</span><ul id="chips" aria-label="Foods I know"></ul></div>
    </div>
  </div>
</section>

<div class="wrap">
  <main id="out" aria-live="polite"></main>

  <section class="notes" aria-labelledby="notes-h">
    <h2 id="notes-h">Before you switch</h2>
    <div class="nutgrid" id="notes"></div>
  </section>

  <footer>
    <p>Protein is rough, per 100&nbsp;g (or 100&nbsp;ml) as eaten, so cooked for meat and lentils. It varies by brand.
    Where sources disagreed, the tag says to check the label. The barcode on each tag is a real Code 39 barcode of the swap's name. This is not medical advice.</p>
  </footer>
</div>
<script>
const SWAPS = __SWAPS__;
const NOTES = __NOTES__;
const DISHES = __DISHES__;
const SCALE = 35;  // grams of protein across a full meter: 35 blocks, 1 block = 1 g

// Code 39: 9 elements per character (bar, space, bar ...), 1 = wide, 0 = narrow.
const CODE39 = {"0":"000110100","1":"100100001","2":"001100001","3":"101100000","4":"000110001","5":"100110000",
 "6":"001110000","7":"000100101","8":"100100100","9":"001100100","A":"100001001","B":"001001001","C":"101001000",
 "D":"000011001","E":"100011000","F":"001011000","G":"000001101","H":"100001100","I":"001001100","J":"000011100",
 "K":"100000011","L":"001000011","M":"101000010","N":"000010011","O":"100010010","P":"001010010","Q":"000000111",
 "R":"100000110","S":"001000110","T":"000010110","U":"110000001","V":"011000001","W":"111000000","X":"010010001",
 "Y":"110010000","Z":"011010000","-":"010000101",".":"110000100"," ":"011000100","*":"010010100"};

function table(mapping) {
  const t = {};
  for (const [key, e] of Object.entries(mapping)) {
    t[key] = key;
    for (const a of e.aliases || []) t[a] = key;
  }
  return t;
}
const foodNames = table(SWAPS), dishNames = table(DISHES);
const clean = s => s.trim().toLowerCase().replace(/-/g, " ").replace(/'s\b/g, "s");

function lev(a, b) {
  const d = Array.from({length: a.length + 1}, (_, i) => [i]);
  for (let j = 1; j <= b.length; j++) d[0][j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      d[i][j] = Math.min(d[i-1][j] + 1, d[i][j-1] + 1,
                         d[i-1][j-1] + (a[i-1] === b[j-1] ? 0 : 1));
  return d[a.length][b.length];
}

function match(raw, names) {
  const q = clean(raw);
  if (!q) return null;
  if (names[q]) return names[q];
  const words = new Set(q.split(/\s+/));
  let best = null;
  for (const name of Object.keys(names)) {
    const parts = name.split(" ");
    if ((q.includes(name) || parts.every(p => words.has(p))) &&
        (!best || name.length > best.length)) best = name;
  }
  if (best) return names[best];
  const strip = s => s.replace(/s$/, "");
  for (const name of Object.keys(names)) if (strip(q) === strip(name)) return names[name];
  let close = null, dist = 3;
  for (const name of Object.keys(names)) {
    const d = lev(q, name);
    if (d < dist && d <= Math.max(1, Math.floor(name.length / 5))) { close = name; dist = d; }
  }
  return close ? names[close] : null;
}

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text !== undefined) n.textContent = text;
  return n;
}
const NS = "http://www.w3.org/2000/svg";
const num = v => String(v);
const g = v => `${v} g`;
const pad2 = n => String(n).padStart(2, "0");

function barcode(name) {
  let text = name.toUpperCase().replace(/[^A-Z0-9 .\-]/g, "").replace(/\s+/g, " ").trim();
  if (text.length > 18) {  // cut at a word boundary, never mid-word
    const words = text.split(" ");
    text = "";
    for (const w of words) {
      if ((text + " " + w).trim().length > 18) break;
      text = (text + " " + w).trim();
    }
    if (!text) text = words[0].slice(0, 18);
  }
  if (!text) text = "SWAP";
  const bars = [];
  let x = 0;
  for (const ch of ["*", ...text, "*"]) {
    const pat = CODE39[ch];
    for (let i = 0; i < 9; i++) {
      const w = pat[i] === "1" ? 3 : 1;
      if (i % 2 === 0) bars.push([x, w]);
      x += w;
    }
    x += 1;  // gap between characters
  }
  x -= 1;
  const svg = document.createElementNS(NS, "svg");
  svg.setAttribute("viewBox", `0 0 ${x} 10`);
  svg.setAttribute("preserveAspectRatio", "none");
  svg.setAttribute("class", "barcode");
  svg.setAttribute("aria-hidden", "true");
  svg.style.width = Math.min(x * 1.5, 560) + "px";
  for (const [bx, bw] of bars) {
    const r = document.createElementNS(NS, "rect");
    r.setAttribute("x", bx); r.setAttribute("y", 0);
    r.setAttribute("width", bw); r.setAttribute("height", 10);
    r.setAttribute("fill", "currentColor");
    svg.append(r);
  }
  return {svg, text};
}

function meterRow(kind, label, value) {
  const row = el("div", `mrow ${kind}${value == null ? " unknown" : ""}`);
  row.append(el("span", "who", label));
  const track = el("span", "track");
  if (value) {
    const fill = el("i", "fill");
    fill.style.setProperty("--v", value);
    track.append(fill);
  }
  row.append(track, el("span", "n", value == null ? "varies" : g(value)));
  return row;
}

function priceBlock(s) {
  const box = el("div", "price");
  const big = el("div", "big");
  let unit;
  if (s.small_portion) {
    big.className = "big word"; big.textContent = "Small amounts"; unit = "Adds little protein";
  } else if (s.protein == null) {
    big.textContent = "?"; unit = "Varies. Check the label";
  } else {
    big.append(document.createTextNode(num(s.protein)), el("small", null, "g")); unit = "Protein per 100 g";
  }
  box.append(big, el("div", "unit", unit));
  return box;
}

function wasBlock(food, e, s) {
  const was = el("div", "was");
  was.append(el("span", "caps", `Was, as ${food}`));
  if (e.protein == null) {
    was.append(el("span", "old", "Varies"));
  } else {
    const same = s.protein != null && s.protein === e.protein;
    was.append(el("span", `old${s.protein != null && !same ? " struck" : ""}`, g(e.protein)));
  }
  if (e.protein != null && s.protein != null) {
    const d = Math.round((s.protein - e.protein) * 10) / 10;
    if (d < 0) was.append(el("span", "delta down", `−${Math.abs(d)} g`));
    else if (d > 0) was.append(el("span", "delta", `+${d} g`));
    else was.append(el("span", "delta", "Same"));
  }
  return was;
}

function swapTag(food, s, i, level, total) {
  const e = SWAPS[food];
  const low = !s.small_portion && e.protein != null && s.protein != null &&
              e.protein >= 3 && s.protein < e.protein * 0.5;
  const tag = el("article", "tag");
  tag.style.setProperty("--i", i);

  const top = el("div", "tag-top");
  top.append(el("span", "caps", `Swap ${i + 1} of ${total}`));
  if (low) top.append(el("span", "stamp", "Lower protein"));
  tag.append(top, el(level, null, s.name));

  if (s.small_portion) {
    tag.append(priceBlock(s));
  } else {
    const figs = el("div", "figs");
    figs.append(priceBlock(s), wasBlock(food, e, s));
    tag.append(figs);
    const meter = el("div", "meter");
    meter.setAttribute("role", "img");
    meter.setAttribute("aria-label",
      `Protein per 100 grams. Original ${e.protein == null ? "varies by brand" : e.protein}. Swap ${s.protein == null ? "varies by brand" : s.protein}.`);
    meter.append(meterRow("orig", "Was", e.protein), meterRow("swap", "Swap", s.protein));
    const ticks = el("div", "ticks");
    ticks.setAttribute("aria-hidden", "true");
    ticks.append(el("span", null, "0 g"), el("span", null, `${SCALE} g`));
    meter.append(ticks);
    tag.append(meter);
  }
  tag.append(el("p", "tip", s.tip));
  if (low) tag.append(el("p", "callout", "Get protein elsewhere in the meal."));

  const code = barcode(s.name);
  const foot = el("div", "code");
  foot.append(code.svg, el("span", null, `*${code.text}*`));
  tag.append(foot);
  return tag;
}

function foodSection(food, headLevel, startIndex) {
  const e = SWAPS[food];
  const sect = el("section", "sect");
  const head = el("div", "sect-head");
  head.append(el("span", "caps", "Instead of"), el(headLevel, null, food));
  if (e.protein != null) head.append(el("span", "ref", `${g(e.protein)} protein / 100 g`));
  sect.append(head);
  const grid = el("div", "grid");
  const level = headLevel === "h2" ? "h3" : "h4";
  e.swaps.forEach((s, i) => grid.append(swapTag(food, s, startIndex + i, level, e.swaps.length)));
  sect.append(grid);
  return sect;
}

const out = document.getElementById("out");
function showFood(food) { out.replaceChildren(foodSection(food, "h2", 0)); }
function showDish(dish) {
  const foods = DISHES[dish].foods;
  const banner = el("section", "banner");
  banner.append(el("span", "caps", "Dish"));
  banner.append(el("h2", "sr", dish));
  banner.append(el("p", null, `${dish[0].toUpperCase() + dish.slice(1)} is made with ${foods.length} animal-based ingredients. Each one has a swap below.`));
  const parts = el("ul", "parts");
  for (const f of foods) parts.append(el("li", null, f));
  banner.append(parts);
  out.replaceChildren(banner, ...foods.map(f => foodSection(f, "h3", 0)));
}
function showMissing(text) {
  const box = el("div", "empty");
  box.append(el("strong", null, `Nothing on the shelf for "${text}" yet. `),
             document.createTextNode("Pick a dish or food above, or try a simpler word like milk or mince."));
  out.replaceChildren(box);
}
function showEmpty() {
  const box = el("div", "empty");
  box.append(el("strong", null, "Nothing typed yet. "),
             document.createTextNode("Start typing, or pick a dish or food above."));
  out.replaceChildren(box);
}

const input = document.getElementById("q");
const chipButtons = [];
function markActive(kind, key) {
  for (const c of chipButtons)
    c.btn.setAttribute("aria-pressed", String(c.kind === kind && c.key === key));
}
function run(text) {
  if (!text.trim()) { markActive(null, null); showEmpty(); return; }
  const dish = match(text, dishNames);
  if (dish) { markActive("dish", dish); showDish(dish); return; }
  const food = match(text, foodNames);
  if (food) { markActive("food", food); showFood(food); return; }
  markActive(null, null);
  showMissing(text.trim());
}
input.addEventListener("input", () => run(input.value));

function buildChips(listId, mapping, kind) {
  const ul = document.getElementById(listId);
  for (const key of Object.keys(mapping).sort()) {
    const li = document.createElement("li");
    const btn = el("button", "chip", key);
    btn.type = "button";
    btn.setAttribute("aria-pressed", "false");
    btn.addEventListener("click", () => { input.value = key; run(key); });
    li.append(btn);
    ul.append(li);
    chipButtons.push({btn, kind, key});
  }
}
buildChips("dishchips", DISHES, "dish");
buildChips("chips", SWAPS, "food");

const notes = document.getElementById("notes");
for (const n of NOTES) {
  const i = n.indexOf(":");
  if (i > 0) {
    const card = el("div", "nut");
    card.append(el("b", null, n.slice(0, i)), el("span", null, n.slice(i + 1).trim()));
    notes.append(card);
  } else {
    notes.append(el("p", "doctor", n));
  }
}

// Open on a real example, and keep the typed text across a republish.
function start(data) {
  input.value = (data && typeof data.q === "string") ? data.q : "lasagne";
  run(input.value);
}
if (window.claude && window.claude.hot) {
  window.claude.hot.snapshot(() => ({q: input.value}));
  window.claude.hot.ready ? window.claude.hot.ready(start) : start(window.claude.hot.data || {});
} else {
  start({});
}
</script>
</body>
</html>
'''


def build():
    html = (TEMPLATE
            .replace("__SWAPS__", json.dumps(SWAPS, ensure_ascii=False))
            .replace("__NOTES__", json.dumps(NUTRITION_NOTES, ensure_ascii=False))
            .replace("__DISHES__", json.dumps(DISHES, ensure_ascii=False)))
    out = Path(__file__).parent / "web" / "index.html"
    out.write_text(html, encoding="utf-8")
    return out


if __name__ == "__main__":
    print("Wrote", build())
