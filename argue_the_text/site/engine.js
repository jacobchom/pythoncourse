/* The quotation engine. No page code in here, so tests can run it in Node.
   Everything that decides whether a quotation is genuine lives in this file. */
(function (root) {
  const normWord = w => {
    w = w.toLowerCase().replace(/’/g, "'").replace(/'d$/, "ed").replace(/['-]/g, "");
    return w === "&" ? "and" : w;
  };
  // Words of a string with their positions, so a match can be shown in the original wording.
  function tokens(s) {
    const out = [], re = /to-(?:morrow|night|day)\b|[A-Za-z0-9éÉ&][A-Za-z0-9éÉ'’]*|['’][A-Za-z]+/gi;
    let m;
    while ((m = re.exec(s))) {
      const w = normWord(m[0]);
      if (w) out.push({ w, i: m.index, j: m.index + m[0].length });
    }
    return out;
  }
  const norm = s => tokens(s).map(t => t.w).join(" ");
  const COMMON = new Set("a an the and or but of to in on is it its be i he she you we they my his her your this that with for as at by was were not no do did me him them so if what who".split(" "));
  const strong = ws => ws.filter(w => !COMMON.has(w)).length;

  // Quotations inside double or single quotation marks.
  function extract(s) {
    const out = [], put = (q, i, j) => { q = q.trim(); if (tokens(q).length) out.push({ q, i, j }); };
    let m, rest = s;
    const dbl = /[“"]([^“”"]+)[”"]/g;
    while ((m = dbl.exec(s))) {
      put(m[1], m.index, m.index + m[0].length);
      rest = rest.slice(0, m.index) + " ".repeat(m[0].length) + rest.slice(m.index + m[0].length);
    }
    const sgl = /(^|[\s(\[—–-])['‘]([^'’‘]*(?:['’](?=[A-Za-z])[^'’‘]*)*)['’](?=[\s.,;:!?)\]—–-]|$)/g;
    while ((m = sgl.exec(rest))) put(m[2], m.index + m[1].length, m.index + m[0].length);
    return out.sort((a, b) => a.i - b.i);
  }
  const pieces = q => q.split(/\s*(?:\[?\s*(?:\.\s?\.\s?\.|…)\s*\]?)\s*/).filter(p => tokens(p).length);

  class Engine {
    constructor(bank, texts) {
      this.quotes = bank.quotes;
      this.poems = Object.fromEntries(bank.poems.map(p => [p.key, p]));
      this.byId = Object.fromEntries(bank.quotes.map(q => [q.id, q]));
      this.titles = new Set(["macbeth", "an inspector calls", "jekyll and hyde", "strange case of dr jekyll and mr hyde", "worlds and lives", ...bank.poems.map(p => norm(p.title))]);
      for (const q of this.quotes) q.n = tokens(q.q).map(t => t.w);
      this.index = {};
      for (const [k, v] of Object.entries(texts)) {
        const lines = typeof v === "string" ? [["", "", v]] : v;
        const ws = [], at = [];
        lines.forEach((l, n) => { for (const t of tokens(l[2])) { ws.push(t.w); at.push([n, t.i, t.j]); } });
        this.index[k] = { lines, ws, at, s: " " + ws.join(" ") + " " };
      }
    }
    // scope: {text:"macbeth"} or {text:"poems", poems:["homing", ...]}
    inScope(scope) {
      return this.quotes.filter(q => !q.bad && (!q.off || scope.loose) && q.text === scope.text && (!q.poem || !scope.poems || scope.poems.includes(q.poem)));
    }
    fullKeys(scope) {
      return scope.text === "poems" ? (scope.poems || Object.keys(this.poems)).filter(k => this.index[k])
        : this.index[scope.text] ? [scope.text] : [];
    }
    hasFull(scope) {
      return scope.text === "poems" ? (scope.poems || Object.keys(this.poems)).every(k => this.index[k]) : !!this.index[scope.text];
    }
    show(key, a, b) { // original wording for words a..b-1
      const x = this.index[key], [la, i] = x.at[a], [lb, , j] = x.at[b - 1];
      if (la === lb) return x.lines[la][2].slice(i, j);
      const mid = [x.lines[la][2].slice(i)];
      for (let n = la + 1; n < lb; n++) mid.push(x.lines[n][2]);
      mid.push(x.lines[lb][2].slice(0, j));
      return mid.join(" / ").replace(/--/g, "—");
    }
    place(key, a) {
      const l = this.index[key].lines[this.index[key].at[a][0]];
      if (key === "macbeth") return `${l[1]}, Act ${l[0].replace(".", ", Scene ")}`;
      return this.poems[key] ? l[0] : l[0];
    }
    locate(key, n) {
      const x = this.index[key], at = x.s.indexOf(" " + n + " ");
      if (at < 0) return -1;
      return at === 0 ? 0 : x.s.slice(1, at + 1).trim().split(" ").length;
    }
    /* status: "exact"   word for word in the text or the checked bank
               "close"   nearly right; .fix is the true wording
               "wrong"   the full text is here and these words are not in it
               "unknown" copyright text, not in the bank: we cannot say */
    check(q, scope) {
      const parts = pieces(q);
      if (!parts.length) return { status: "wrong" };
      const all = parts.map(p => this.checkOne(p, scope));
      const order = ["exact", "close", "unknown", "wrong"];
      const worst = all.reduce((a, b) => order.indexOf(b.status) > order.indexOf(a.status) ? b : a);
      return { ...worst, where: all[0].where || worst.where };
    }
    checkOne(q, scope) {
      const ws = tokens(q).map(t => t.w), n = ws.join(" ");
      if (!ws.length) return { status: "wrong" };
      for (const k of this.fullKeys(scope)) {
        const a = this.locate(k, n);
        if (a >= 0) return { status: "exact", where: this.place(k, a) };
        if (this.index[k + "2"] && this.index[k + "2"].s.includes(" " + n + " ")) return { status: "exact", where: "a variant reading in another edition" };
      }
      for (const b of this.inScope(scope)) {
        if ((" " + b.n.join(" ") + " ").includes(" " + n + " ")) return { status: "exact", where: `${b.who}, ${b.at}` };
      }
      const near = ws.length > 1 ? this.nearest(ws, scope) : null;
      if (near) return { status: "close", ...near };
      return { status: this.hasFull(scope) ? "wrong" : "unknown" };
    }
    nearest(ws, scope) {
      let best = { r: 0 };
      const need = ws.length < 4 ? 0.66 : 0.6, N = ws.length;
      const lcs = (a, b) => {
        let p = new Array(b.length + 1).fill(0);
        for (const x of a) { const c = [0]; b.forEach((y, j) => c.push(x === y ? p[j] + 1 : Math.max(p[j + 1], c[j]))); p = c; }
        return p[b.length];
      };
      const tryIt = (win, make) => {
        const hit = lcs(ws, win), r = 2 * hit / (N + win.length);
        const got = ws.filter(w => win.includes(w));
        if (r > best.r && r >= need && strong(got) >= Math.min(N < 4 ? 1 : 2, strong(ws)) && strong(got) > 0) best = { r, make };
      };
      for (const k of this.fullKeys(scope)) {
        const x = this.index[k], want = {};
        ws.forEach(w => (want[w] = (want[w] || 0) + 1));
        const have = {}; let c = 0;
        for (let i = 0; i < x.ws.length; i++) {
          const w = x.ws[i]; have[w] = (have[w] || 0) + 1; if (have[w] <= (want[w] || 0)) c++;
          if (i >= N) { const o = x.ws[i - N]; if (have[o] <= (want[o] || 0)) c--; have[o]--; }
          if (i >= N - 1 && c / N >= need && c / N >= best.r) {
            const a = i - N + 1;
            for (const [s, e] of [[a, i + 1], [Math.max(0, a - 1), i + 1], [a, Math.min(x.ws.length, i + 2)]])
              tryIt(x.ws.slice(s, e), () => ({ fix: this.show(k, s, e), where: this.place(k, s) }));
          }
        }
      }
      if (!this.hasFull(scope)) for (const b of this.inScope(scope)) {
        for (let s = 0; s < b.n.length; s++) for (const len of [N - 1, N, N + 1])
          if (len > 0 && s + len <= b.n.length) tryIt(b.n.slice(s, s + len), () => ({ fix: b.q, where: `${b.who}, ${b.at}` }));
      }
      return best.make ? best.make() : null;
    }
    // Which bank quotations did this message use? Counts quoted fragments and unmarked runs.
    used(msg, scope) {
      const inQ = extract(msg).flatMap(e => pieces(e.q)).map(p => tokens(p).map(t => t.w));
      const all = " " + norm(msg) + " ";
      return this.inScope(scope).filter(b => {
        const s = " " + b.n.join(" ") + " ";
        if (all.includes(s) && (b.n.length > 2 || inQ.some(w => (" " + w.join(" ") + " ").includes(s)))) return true;
        if (inQ.some(w => s.includes(" " + w.join(" ") + " ") && (strong(w) >= 2 || w.length >= b.n.length / 2))) return true;
        for (let i = 0; i + 5 <= b.n.length; i++) {
          const run = b.n.slice(i, i + 5);
          if (strong(run) >= 2 && all.includes(" " + run.join(" ") + " ")) return true;
        }
        return false;
      }).map(b => b.id);
    }
    /* Turn what the AI wrote into safe parts: {t:"text"} or {t:"quote", id}.
       The AI cites [[id]]; wording it typed itself is kept only if it checks out. */
    parts(raw, scope, live, said) {
      const ok = new Set(this.inScope(scope).map(q => q.id)), out = [];
      let removed = 0;
      if (live) raw = raw.replace(/\[\[?[^\]]*\]?$/, "").replace(/\[$/, "");
      // A citation wrapped in quotation marks would show two sets of them.
      raw = raw.replace(/["“‘']\s*(\[\[[^\]]+\]\])\s*([.,;:!?]?)["”’']/g, "$1$2");
      const saidN = said ? " " + norm(said) + " " : "";
      const GONE = "[quotation removed: not verified]";
      // Citations become placeholder characters, so quotation marks cannot straddle one unseen.
      const ids = [];
      let s = raw.replace(/\*+/g, "").replace(/\[\[\s*([^\]]+?)\s*\]\]/g, (_, g) => {
        const good = g.split(/[,;\s]+/).filter(id => id && (ok.has(id) || (removed++, false)));
        return good.map(id => (ids.push(id), "\uE000")).join(" ");
      });
      const openAt = x => Math.max(x.lastIndexOf("“") > x.lastIndexOf("”") ? x.lastIndexOf("“") : -1,
        x.split('"').length % 2 === 0 ? x.lastIndexOf('"') : -1);
      const good = q => this.titles.has(norm(q)) || this.check(q, scope).status === "exact" || (saidN && saidN.includes(" " + norm(q) + " "));
      if (live && openAt(s) >= 0) s = s.slice(0, openAt(s)); // hold back a quotation until it can be checked
      let r = "", p = 0;
      for (const e of extract(s)) {
        r += s.slice(p, e.i); p = e.j;
        if (e.q.includes("\uE000")) {
          r += e.q.split(/(\uE000)/).map(x => tokens(x).length < 2 || good(x) ? x : (removed++, GONE)).join("");
        } else if (good(e.q)) r += s.slice(e.i, e.j);
        else if (tokens(e.q).length === 1) r += e.q;        // a stressed word, not a quotation
        else { r += GONE; removed++; }
      }
      let tail = s.slice(p);
      const o = openAt(tail);
      if (o >= 0) { // never closed: drop to the end of that line
        const nl = tail.indexOf("\n", o);
        tail = tail.slice(0, o) + GONE + (nl < 0 ? "" : tail.slice(nl)); removed++;
      }
      r += tail;
      r.split(/(\uE000)/).forEach(x => {
        if (x === "\uE000") out.push({ t: "quote", id: ids.shift() }); else if (x) out.push({ t: "text", s: x });
      });
      return { parts: out, removed };
    }
    plain(raw, scope, said) { // the same, as text: for the transcript and Copy
      return this.parts(raw, scope, false, said).parts.map(p => p.t === "text" ? p.s : `“${this.byId[p.id].q}”`).join("");
    }
    // Best unused quotations for a debate: ranked by shared themes, characters and wording.
    rank(scope, { themes = [], about = [], talk = "" }, skip) {
      const no = new Set(skip), t = new Set(tokens(talk).map(x => x.w));
      const multi = scope.poems && scope.poems.length > 1;
      return this.inScope(scope).filter(q => !no.has(q.id)).map((q, i) => {
        let s = 0;
        s += 3 * q.themes.filter(x => themes.includes(x)).length + 3 * q.about.filter(x => about.includes(x)).length;
        s += q.themes.filter(x => t.has(x)).length + q.about.filter(x => t.has(x.toLowerCase().split(" ").pop())).length;
        s += 0.4 * tokens(q.point).filter(x => x.w.length > 4 && t.has(x.w)).length;
        return { q, s, i, multi };
      }).sort((a, b) => b.s - a.s || a.i - b.i).map(x => x.q);
    }
  }
  root.QuoteEngine = Engine;
  root.quoteTools = { tokens, norm, extract, pieces };
  if (typeof module !== "undefined") module.exports = { Engine, tokens, norm, extract, pieces };
})(typeof window !== "undefined" ? window : globalThis);
