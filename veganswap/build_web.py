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
<meta name="claude:search" content="A small tool where you type a food you already eat, such as milk, mince or cheese, and get plant-based swaps with cooking tips and an honest protein comparison. Clean mobile-friendly page with a search box, clickable food chips and a nutrition-notes panel. Also known as a vegan substitute finder or plant-based alternatives lookup.">
<style>
  :root { --bg:#faf8f4; --card:#fff; --ink:#1f2a24; --muted:#5d6b63; --line:#e3dfd6;
          --green:#2f6b45; --greenbg:#e6f1ea; --warn:#8a5a00; --warnbg:#fff3d6; }
  @media (prefers-color-scheme: dark) {
    :root { --bg:#141a16; --card:#1c241f; --ink:#e8efe9; --muted:#9fb0a5; --line:#2c3a31;
            --green:#7fcf9c; --greenbg:#1f3327; --warn:#f0c46a; --warnbg:#3a2f12; } }
  * { box-sizing: border-box; }
  body { margin:0; background:var(--bg); color:var(--ink);
         font:16px/1.5 system-ui,-apple-system,Segoe UI,Roboto,sans-serif; }
  main { max-width:720px; margin:0 auto; padding:24px 16px 64px; }
  h1 { font-size:1.7rem; margin:0 0 4px; }
  .sub { color:var(--muted); margin:0 0 20px; }
  label { font-weight:600; display:block; margin-bottom:6px; }
  input[type=search] { width:100%; padding:12px 14px; font-size:1rem; color:var(--ink);
         background:var(--card); border:1px solid var(--line); border-radius:10px; }
  input:focus-visible, button:focus-visible, summary:focus-visible
         { outline:3px solid var(--green); outline-offset:2px; }
  .chips { display:flex; flex-wrap:wrap; gap:8px; margin:8px 0 22px; padding:0; list-style:none; }
  .chips button { font:inherit; padding:6px 12px; border-radius:999px; cursor:pointer;
         border:1px solid var(--line); background:var(--card); color:var(--ink); }
  .chips button:hover { border-color:var(--green); }
  .card { background:var(--card); border:1px solid var(--line); border-radius:12px;
          padding:16px; margin-bottom:12px; }
  .card h2 { font-size:1.05rem; margin:0 0 2px; }
  .meta { color:var(--muted); font-size:.9rem; margin:0 0 6px; }
  .tip { margin:6px 0 0; }
  .warn { margin:8px 0 0; padding:8px 10px; border-radius:8px; font-size:.92rem;
          background:var(--warnbg); color:var(--warn); }
  .heading { font-size:1.1rem; margin:0 0 10px; }
  .miss { background:var(--greenbg); border-radius:12px; padding:14px 16px; }
  details { background:var(--card); border:1px solid var(--line); border-radius:12px;
            padding:12px 16px; margin-top:28px; }
  summary { cursor:pointer; font-weight:600; }
  details ul { margin:10px 0 0; padding-left:20px; }
  footer { color:var(--muted); font-size:.85rem; margin-top:28px; }
</style>
</head>
<body>
<main>
  <h1>Vegan Swap Helper</h1>
  <p class="sub">Type a food or dish you already eat. Get plant-based swaps, with an honest protein comparison.</p>

  <label for="q">What do you usually eat?</label>
  <input id="q" type="search" placeholder="e.g. milk, mince, lasagne, cheese" autocomplete="off" style="margin-bottom:16px">
  <div id="out" aria-live="polite"></div>

  <p class="meta" style="margin-top:22px">Foods I know:</p>
  <ul class="chips" id="chips" aria-label="Foods I know"></ul>
  <p class="meta">Or a whole dish:</p>
  <ul class="chips" id="dishchips" aria-label="Dishes I know"></ul>

  <details>
    <summary>Before you switch: what a vegan diet doesn't give you automatically</summary>
    <ul id="notes"></ul>
  </details>

  <footer>
    Protein is per 100&nbsp;g (or 100&nbsp;ml) as eaten, so cooked for meat and lentils, and varies by brand.
    Check packet labels. This is not medical advice.
  </footer>
</main>
<script>
const SWAPS = __SWAPS__;
const NOTES = __NOTES__;
const DISHES = __DISHES__;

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

function renderFood(out, food) {
  const e = SWAPS[food];
  out.append(el("h2", "heading", e.protein == null
    ? `Instead of ${food}`
    : `Instead of ${food} (about ${e.protein}g protein per 100g)`));
  for (const s of e.swaps) {
    const card = el("div", "card");
    card.append(el("h2", null, s.name));
    card.append(el("p", "meta", s.small_portion
      ? "Used in small amounts, so it adds little protein."
      : s.protein == null ? "Protein varies a lot by brand. Check the label."
      : `About ${s.protein}g protein per 100g`));
    card.append(el("p", "tip", s.tip));
    if (!s.small_portion && e.protein != null && s.protein != null &&
        e.protein >= 3 && s.protein < e.protein * 0.5)
      card.append(el("p", "warn",
        `Much lower in protein than ${food} (${s.protein}g vs ${e.protein}g). Get protein elsewhere in the meal.`));
    out.append(card);
  }
}

function render(food) {
  const out = document.getElementById("out");
  out.replaceChildren();
  renderFood(out, food);
}

function renderDish(dish) {
  const out = document.getElementById("out");
  out.replaceChildren();
  const foods = DISHES[dish].foods;
  out.append(el("div", "miss", `${dish[0].toUpperCase() + dish.slice(1)} usually contains: ${foods.join(", ")}. Here is a swap for each.`));
  for (const f of foods) renderFood(out, f);
}

function notFound(text) {
  const out = document.getElementById("out");
  out.replaceChildren();
  out.append(el("div", "miss",
    `I don't have "${text}" yet. Try one of the foods or dishes below, or a simpler word like "milk" or "mince".`));
}

const input = document.getElementById("q");
function run(text) {
  if (!text.trim()) { document.getElementById("out").replaceChildren(); return; }
  const dish = match(text, dishNames);
  if (dish) return renderDish(dish);
  const food = match(text, foodNames);
  food ? render(food) : notFound(text.trim());
}
input.addEventListener("input", () => run(input.value));

const chips = document.getElementById("chips");
for (const key of Object.keys(SWAPS).sort()) {
  const li = document.createElement("li");
  const b = el("button", null, key);
  b.type = "button";
  b.addEventListener("click", () => { input.value = key; render(key); });
  li.append(b);
  chips.append(li);
}
const dishChips = document.getElementById("dishchips");
for (const key of Object.keys(DISHES).sort()) {
  const li = document.createElement("li");
  const b = el("button", null, key);
  b.type = "button";
  b.addEventListener("click", () => { input.value = key; renderDish(key); });
  li.append(b);
  dishChips.append(li);
}
const notes = document.getElementById("notes");
for (const n of NOTES) notes.append(el("li", null, n));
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
