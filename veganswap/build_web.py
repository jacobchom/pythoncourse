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
<meta name="claude:search" content="A small tool where you type a food or dish you already eat, such as milk, mince or lasagne, and get plant-based swaps with cooking tips. Each swap shows a bar chart comparing its protein with the original. Mobile-friendly page with a sentence-style search field, scrolling suggestion chips and a nutrition-notes section. Also known as a vegan substitute finder or plant-based alternatives lookup.">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Hanken+Grotesk:wght@400;500;600;700&family=Young+Serif&display=swap" rel="stylesheet">
<style>
  /* Layout: one column. Sentence-style prompt on top, suggestion rails, then a grid of swap cards
     with protein bars on one shared 0-35 g scale. Bold move: the prompt is set as display type. */
  :root {
    --paper:#f2f4ef; --card:#fbfcf9; --ink:#17231d; --muted:#56635b; --line:#dbe1d7;
    --accent:#a8325e; --accent-soft:#f5dde6; --on-accent:#ffffff;
    --bar-base:#a7b2a9; --track:#e5eae1;
    --warn:#85500a; --warn-bg:#fcebc6;
    --display:"Young Serif", Georgia, "Times New Roman", serif;
    --body:"Hanken Grotesk", system-ui, -apple-system, "Segoe UI", Roboto, sans-serif;
    color-scheme: light;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --paper:#111815; --card:#1a231f; --ink:#e9efe9; --muted:#9aa99f; --line:#2b3730;
      --accent:#ec7b9b; --accent-soft:#3b1e29; --on-accent:#1a0d13;
      --bar-base:#5b6b60; --track:#26312b;
      --warn:#f1c36c; --warn-bg:#3a2e12;
      color-scheme: dark;
    }
  }
  :root[data-theme="dark"] {
    --paper:#111815; --card:#1a231f; --ink:#e9efe9; --muted:#9aa99f; --line:#2b3730;
    --accent:#ec7b9b; --accent-soft:#3b1e29; --on-accent:#1a0d13;
    --bar-base:#5b6b60; --track:#26312b;
    --warn:#f1c36c; --warn-bg:#3a2e12;
    color-scheme: dark;
  }

  * { box-sizing: border-box; }
  html { -webkit-text-size-adjust: 100%; }
  body { margin:0; background:var(--paper); color:var(--ink);
         font:400 1rem/1.55 var(--body); }
  .wrap { max-width:940px; margin:0 auto; padding:20px 16px 72px; }
  h1, h2, h3, h4, p { margin:0; }
  h2, h3, h4 { text-wrap: balance; }
  button { font:inherit; color:inherit; }
  :focus-visible { outline:3px solid var(--accent); outline-offset:3px; border-radius:6px; }

  /* top bar */
  .top { display:flex; align-items:baseline; justify-content:space-between; gap:12px;
         padding-bottom:14px; border-bottom:1px solid var(--line); }
  .mark { font:400 1.35rem/1 var(--display); letter-spacing:-.01em; }
  .mark span { color:var(--accent); }
  .basis { color:var(--muted); font-size:.85rem; text-align:right; }

  /* the prompt, set as a sentence */
  .ask { display:flex; flex-wrap:wrap; align-items:baseline; gap:4px 14px; padding:36px 0 8px; }
  .ask label { font:400 clamp(1.7rem, 6vw, 3rem)/1.15 var(--display); letter-spacing:-.015em; }
  .ask input { flex:1 1 11ch; min-width:0; background:transparent; color:var(--accent);
         font:400 clamp(1.7rem, 6vw, 3rem)/1.15 var(--display); letter-spacing:-.015em;
         border:0; border-bottom:3px solid var(--accent); border-radius:0; padding:0 2px 2px; }
  .ask input::placeholder { color:var(--muted); opacity:.55; }
  .ask input:focus-visible { outline:0; border-bottom-color:var(--ink); }
  .lede { color:var(--muted); max-width:62ch; padding-bottom:22px; }

  /* suggestion rails: native horizontal scrollers */
  .rails { display:grid; gap:10px; padding-bottom:26px; }
  .rail { display:flex; align-items:center; gap:10px; min-width:0; }
  .rail h2 { flex:none; width:4.6rem; font:600 .72rem/1.2 var(--body); letter-spacing:.08em;
             text-transform:uppercase; color:var(--muted); }
  .rail ul { display:flex; gap:8px; margin:0; padding:2px 2px 8px; list-style:none; min-width:0;
             overflow-x:auto; scrollbar-width:thin; scrollbar-color:var(--line) transparent; }
  .rail li { flex:none; }
  .chip { cursor:pointer; padding:6px 13px; border-radius:999px; white-space:nowrap;
          border:1px solid var(--line); background:var(--card); font-size:.92rem; }
  .chip:hover { border-color:var(--accent); }
  .chip[aria-pressed="true"] { background:var(--accent); border-color:var(--accent); color:var(--on-accent); }

  /* results */
  #out { display:grid; gap:28px; min-height:12rem; }
  .banner { background:var(--accent-soft); border-radius:16px; padding:18px 20px; display:grid; gap:10px; }
  .banner h2 { font:400 1.6rem/1.15 var(--display); }
  .banner p { color:var(--muted); }
  .parts { display:flex; flex-wrap:wrap; gap:6px; padding:0; margin:0; list-style:none; }
  .parts li { background:var(--card); border:1px solid var(--line); border-radius:999px;
              padding:2px 11px; font-size:.9rem; }
  .sect { display:grid; gap:12px; }
  .sect-head { display:flex; flex-wrap:wrap; align-items:baseline; gap:4px 12px; }
  .sect-head h2, .sect-head h3 { font:400 1.45rem/1.2 var(--display); }
  .sect-head .eyebrow { font:600 .72rem/1 var(--body); letter-spacing:.08em; text-transform:uppercase;
                        color:var(--muted); flex-basis:100%; }
  .pill { font-size:.82rem; padding:2px 10px; border-radius:999px; background:var(--track);
          color:var(--muted); font-variant-numeric:tabular-nums; }
  .grid { display:grid; grid-template-columns:repeat(auto-fit, minmax(min(100%, 285px), 1fr)); gap:12px; }

  .card { background:var(--card); border:1px solid var(--line); border-radius:16px;
          padding:16px; display:flex; flex-direction:column; gap:12px; min-width:0;
          animation:rise .45s cubic-bezier(.2,.7,.2,1) both; animation-delay:calc(var(--i, 0) * 55ms); }
  .card-head { display:flex; justify-content:space-between; align-items:flex-start; gap:10px; }
  .card-head :is(h3, h4) { font:600 1.05rem/1.3 var(--body); }
  .flag { flex:none; font-size:.75rem; font-weight:600; padding:2px 9px; border-radius:999px;
          background:var(--warn-bg); color:var(--warn); white-space:nowrap; }
  .tip { color:var(--ink); }
  .note { color:var(--muted); font-size:.92rem; padding:8px 10px; background:var(--track); border-radius:10px; }
  .warn { font-size:.9rem; padding:8px 10px; border-radius:10px; background:var(--warn-bg); color:var(--warn); }

  /* protein bars: original vs swap on a shared 0-35 g scale */
  .cmp { display:grid; gap:6px; }
  .row { display:grid; grid-template-columns:3.6rem 1fr 3.4rem; align-items:center; gap:8px; font-size:.85rem; }
  .row .who { color:var(--muted); }
  .row .num { text-align:right; font-weight:600; font-variant-numeric:tabular-nums; }
  .track { height:12px; border-radius:6px; background:var(--track); overflow:hidden; }
  .fill { display:block; height:100%; width:var(--w); border-radius:6px; background:var(--bar-base);
          transform-origin:left; animation:grow .7s cubic-bezier(.2,.7,.2,1) .12s both; }
  .row.swap .fill { background:var(--accent); }
  .row.unknown .track { background:transparent; border:1px dashed var(--line); }
  .row.unknown .num { font-weight:400; color:var(--muted); font-size:.8rem; }
  .scale { color:var(--muted); font-size:.75rem; display:flex; justify-content:space-between; padding-left:calc(3.6rem + 8px); padding-right:calc(3.4rem + 8px); }

  .empty { padding:22px; border:1px dashed var(--line); border-radius:16px; color:var(--muted); }
  .empty strong { color:var(--ink); }

  /* nutrition notes */
  .notes { margin-top:44px; display:grid; gap:14px; }
  .notes h2 { font:400 1.45rem/1.2 var(--display); }
  .notes .grid { grid-template-columns:repeat(auto-fit, minmax(min(100%, 200px), 1fr)); }
  .nut { background:var(--card); border:1px solid var(--line); border-radius:14px; padding:14px; display:grid; gap:4px; }
  .nut b { font-size:.95rem; }
  .nut span { color:var(--muted); font-size:.92rem; }
  .callout { border-left:4px solid var(--accent); background:var(--accent-soft); padding:12px 14px; border-radius:0 12px 12px 0; }
  footer { margin-top:32px; color:var(--muted); font-size:.85rem; max-width:70ch; }

  @keyframes rise { from { transform:translateY(8px); } to { transform:none; } }
  @keyframes grow { from { transform:scaleX(0); } to { transform:scaleX(1); } }
  @media (prefers-reduced-motion: reduce) { .card, .fill { animation:none; } }
  @media (max-width:520px) {
    .rail { align-items:flex-start; flex-direction:column; gap:2px; }
    .rail h2 { width:auto; }
    .rail ul { width:100%; }
    .basis { display:none; }
  }
</style>
</head>
<body>
<div class="wrap">
  <header class="top">
    <div class="mark">Swap<span>.</span></div>
    <div class="basis">Protein per 100&nbsp;g, as eaten</div>
  </header>

  <section class="ask">
    <label for="q">I usually eat</label>
    <input id="q" type="search" placeholder="lasagne, milk, mince" autocomplete="off" spellcheck="false">
  </section>
  <p class="lede">Type a food or a dish. You get plant-based swaps, how to cook them, and how their protein compares.</p>

  <div class="rails">
    <div class="rail"><h2>Dishes</h2><ul id="dishchips" aria-label="Dishes I know"></ul></div>
    <div class="rail"><h2>Foods</h2><ul id="chips" aria-label="Foods I know"></ul></div>
  </div>

  <main id="out" aria-live="polite"></main>

  <section class="notes" aria-labelledby="notes-h">
    <h2 id="notes-h">Before you switch</h2>
    <div class="grid" id="notes"></div>
  </section>

  <footer>
    Protein is rough, per 100&nbsp;g (or 100&nbsp;ml) as eaten, so cooked for meat and lentils. It varies by brand.
    Where sources disagreed, the page says to check the label. This is not medical advice.
  </footer>
</div>
<script>
const SWAPS = __SWAPS__;
const NOTES = __NOTES__;
const DISHES = __DISHES__;
const SCALE = 35;  // grams of protein at the right edge of every bar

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
const cap = s => s[0].toUpperCase() + s.slice(1);
const g = v => `${v} g`;

function barRow(kind, label, value) {
  const row = el("div", `row ${kind}${value == null ? " unknown" : ""}`);
  row.append(el("span", "who", label));
  const track = el("span", "track");
  if (value != null) {
    const fill = el("i", "fill");
    fill.style.setProperty("--w", Math.min(100, value / SCALE * 100) + "%");
    track.append(fill);
  }
  row.append(track, el("span", "num", value == null ? "varies" : g(value)));
  return row;
}

function swapCard(food, s, i, level) {
  const e = SWAPS[food];
  const low = !s.small_portion && e.protein != null && s.protein != null &&
              e.protein >= 3 && s.protein < e.protein * 0.5;
  const card = el("article", "card");
  card.style.setProperty("--i", i);
  const head = el("div", "card-head");
  head.append(el(level, null, s.name));
  if (low) head.append(el("span", "flag", "Lower protein"));
  card.append(head);

  if (s.small_portion) {
    card.append(el("p", "note", "Used in small amounts, so it adds little protein."));
  } else {
    const cmp = el("div", "cmp");
    const label = `Protein per 100 grams: original ${e.protein == null ? "varies by brand" : e.protein}, swap ${s.protein == null ? "varies by brand" : s.protein}`;
    cmp.setAttribute("role", "img");
    cmp.setAttribute("aria-label", label);
    cmp.append(barRow("orig", "Original", e.protein), barRow("swap", "Swap", s.protein));
    const scale = el("div", "scale");
    scale.append(el("span", null, "0"), el("span", null, `${SCALE} g`));
    scale.setAttribute("aria-hidden", "true");
    cmp.append(scale);
    card.append(cmp);
    if (e.protein == null || s.protein == null)
      card.append(el("p", "note", "No reliable figure for one side, because brands vary. Check the label."));
  }
  card.append(el("p", "tip", s.tip));
  if (low) card.append(el("p", "warn",
    `Much lower in protein than ${food} (${s.protein}g vs ${e.protein}g). Get protein elsewhere in the meal.`));
  return card;
}

function foodSection(food, headLevel, startIndex) {
  const e = SWAPS[food];
  const sect = el("section", "sect");
  const head = el("div", "sect-head");
  head.append(el("span", "eyebrow", "Instead of"));
  head.append(el(headLevel, null, cap(food)));
  if (e.protein != null) head.append(el("span", "pill", `${g(e.protein)} protein`));
  sect.append(head);
  const grid = el("div", "grid");
  const cardLevel = headLevel === "h2" ? "h3" : "h4";
  e.swaps.forEach((s, i) => grid.append(swapCard(food, s, startIndex + i, cardLevel)));
  sect.append(grid);
  return sect;
}

const out = document.getElementById("out");
function showFood(food) {
  out.replaceChildren(foodSection(food, "h2", 0));
}
function showDish(dish) {
  const foods = DISHES[dish].foods;
  const banner = el("section", "banner");
  banner.append(el("h2", null, cap(dish)));
  banner.append(el("p", null, "Usually made with these animal-based foods. Each has a swap below."));
  const parts = el("ul", "parts");
  for (const f of foods) parts.append(el("li", null, f));
  banner.append(parts);
  out.replaceChildren(banner, ...foods.map((f, i) => foodSection(f, "h3", i)));
}
function showMissing(text) {
  const box = el("div", "empty");
  box.append(el("strong", null, `I don't have "${text}" yet. `),
             document.createTextNode("Pick a dish or food above, or try a simpler word like milk or mince."));
  out.replaceChildren(box);
}
function showEmpty() {
  const box = el("div", "empty");
  box.append(el("strong", null, "Nothing typed yet. "),
             document.createTextNode("Start typing, or tap a dish or food above."));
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
    const c = el("p", "callout", n);
    c.style.gridColumn = "1 / -1";
    notes.append(c);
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
