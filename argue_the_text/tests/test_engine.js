// Run: node tests/test_engine.js
const assert = require("assert"), fs = require("fs"), path = require("path");
const { Engine } = require("../site/engine.js");
const load = f => JSON.parse(fs.readFileSync(path.join(__dirname, "../site", f)));
const bank = load("bank.json"), E = new Engine(bank, load("texts.json"));
const M = { text: "macbeth" }, J = { text: "jekyll" }, I = { text: "inspector" }, P = { text: "poems", poems: ["homing", "london"] };
const check = (q, s) => E.check(q, s);

// Every quotation in the bank passes the app's own checker.
for (const q of bank.quotes) assert.equal(check(q.q, { text: q.text, poems: q.poem && [q.poem] }).status, "exact", q.id + " " + q.q);

// Famous misquotations are caught and corrected.
for (const [bad, fix, s] of [["Is this a dagger I see before me", "dagger which I see", M], ["Lead on Macduff", "Lay on, Macduff", M],
  ["man is not truly one but truly two", "truly one, but truly two", J]]) {
  const c = check(bad, s); if (c.status !== "exact") { assert.equal(c.status, "close", bad); assert(c.fix.includes(fix), c.fix); }
}
assert.equal(check("the quality of mercy is not strained", M).status, "wrong");
assert.equal(check("we are all in this together", I).status, "unknown"); // copyright text: never claims to know

// The AI cannot show a quotation the app has not checked.
const t = (raw, s, said, live) => E.plain ? E.parts(raw, s, live, said) : 0;
const text = r => r.parts.map(p => p.t === "text" ? p.s : `<${p.id}>`).join("");
let r = t('He says "I am a totally invented line" here.', M); assert(!text(r).includes("invented")); assert.equal(r.removed, 1);
r = t('See [[macbeth-1]] and [[macbeth-9999]].', M); assert(text(r).includes("<macbeth-1>") && !text(r).includes("9999"));
r = t('See [[jekyll-1]].', M); assert(!text(r).includes("jekyll")); // wrong text for this debate
r = t('He says “I am an unfinished inven', M, "", true); assert(!text(r).includes("unfinished"));
r = t('In "In a London Drawingroom" the light', P); assert(text(r).includes("In a London Drawingroom"));

// Unproven quotations stay out unless switched on, even if the AI guesses an id.
const one = E.byId["inspector-1"]; one.off = true;
assert(!E.inScope(I).includes(one) && E.inScope({ ...I, loose: true }).includes(one));
assert(!text(t("See [[inspector-1]].", I)).includes("inspector-1")); assert.equal(check(one.q, I).status, "unknown"); one.off = false;

// Used and missed quotations.
const used = E.used('She begs "unsex me here" and fears "the milk of human kindness"', M); assert(used.length >= 2);
const rest = E.rank(M, { themes: ["guilt"], about: [], talk: "blood" }, used); assert(rest.length && rest.every(q => !used.includes(q.id)));

// Every ready-made claim uses themes the bank knows, and has quotations to suggest.
const C = new Function(fs.readFileSync(path.join(__dirname, "../site/content.js"), "utf8") + ";return {TEXTS,POEMS,PAIRS,LEVELS}")();
for (const [k, T] of Object.entries(C.TEXTS)) for (const [, claim, th] of T.claims || []) for (const x of th) assert(bank.quotes.some(q => q.text === k && q.themes.includes(x)), `${k}: ${claim}: ${x}`);
for (const k of Object.keys(E.poems)) assert(C.POEMS[k] && bank.quotes.filter(q => q.poem === k).length >= 4, k);
for (const [a, b] of C.PAIRS) assert(E.poems[a] && E.poems[b]);
assert.equal(C.LEVELS.length, 5);
console.log(`ok: ${bank.quotes.length} quotations and the safety rules pass`);
