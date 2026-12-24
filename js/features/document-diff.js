// Finds what changed between two texts. No page code in here, so it can be tested on its own.
// Lines are aligned first, then the words inside each changed stretch. Line breaks alone never count as a change.

const WORD = /[\p{sc=Han}\p{sc=Hiragana}\p{sc=Katakana}\p{sc=Thai}]|[\p{L}\p{N}\p{M}]+(?:[.,'’:/-][\p{L}\p{N}\p{M}]+)*|[^\s\p{L}\p{N}\p{M}]/gu, IS_WORD = /[\p{L}\p{N}]/u, MARK = /^[\p{P}]$/u;

/** Cuts a text into words and signs. A unit is a line, or a sentence when the line is very long. */
function read(text, opt, ids) {
  const s = [], e = [], key = [], word = [], start = [], from = []; let end = 0, unitAt = 0, lineEnd = -1, lineLong = false;
  for (const m of text.matchAll(WORD)) {
    const w = IS_WORD.test(m[0]); if (opt.punct && !w && m[0] !== '%' && MARK.test(m[0])) continue;
    let k = m[0].normalize('NFC'); if (opt.case) k = k.toLowerCase(); if (opt.punct && /\p{L}/u.test(k)) k = k.replace(/['’-]/g, '');
    const at = m.index, gap = text.slice(end, at), nl = gap.indexOf('\n'), first = !s.length; let unit = first || nl >= 0;
    if (at > lineEnd) { const from = text.lastIndexOf('\n', at) + 1; lineEnd = text.indexOf('\n', at); if (lineEnd < 0) lineEnd = text.length; lineLong = lineEnd - from > 1200; }
    if (!unit && lineLong && at - unitAt > 300 && /[.!?]["'”’)\]]*\s+$/.test(text.slice(Math.max(0, end - 2), at))) unit = true;
    if (unit) unitAt = at; if (!ids.has(k)) ids.set(k, ids.size);
    s.push(at); e.push(end = at + m[0].length); key.push(ids.get(k)); word.push(w); start.push(unit); from.push(first ? 0 : nl >= 0 ? end - m[0].length - gap.length + nl + 1 : at);
  }
  return { text, s, e, key, word, start, from, n: s.length };
}

/** Myers: the shortest list of edits, or null when it would take more than `cap` of them. */
function myers(a, b, a0, a1, b0, b1, cap, budget) {
  const N = a1 - a0, M = b1 - b0, max = Math.min(N + M, cap), o = max + 1, V = new Int32Array(2 * max + 3), old = [];
  for (let d = 0; d <= max; d++) {
    old.push(V.slice(o - d, o + d + 1));
    for (let k = -d; k <= d; k += 2) {
      let x = d === 0 ? 0 : k === -d || k !== d && V[o + k - 1] < V[o + k + 1] ? V[o + k + 1] : V[o + k - 1] + 1; const x0 = x;
      while (x < N && x - k < M && a[a0 + x] === b[b0 + x - k]) x++;
      V[o + k] = x; budget.left -= x - x0 + 1;
      if (x >= N && x - k >= M) {
        const out = []; let X = N, Y = M;
        for (let D = d; D > 0; D--) { const T = old[D], K = X - Y, down = K === -D || K !== D && T[D + K - 1] < T[D + K + 1], p = down ? K + 1 : K - 1, px = T[D + p], py = px - p; out.push(down ? [px, px, py, py + 1] : [px, px + 1, py, py]); X = px; Y = py; }
        return out.reverse().map(r => [r[0] + a0, r[1] + a0, r[2] + b0, r[3] + b0]);
      }
    }
    if (budget.left < 0) return null;
  }
  return null;
}
/** Places where the same few items in a row appear exactly once on both sides, in the same order. */
function anchors(a, b, a0, a1, b0, b1, gram) {
  const once = (t, i0, i1) => { const m = new Map(); for (let i = i0; i + gram <= i1; i++) { let k = t[i]; if (gram > 1) k = t.slice(i, i + gram).join(' '); m.set(k, m.has(k) ? -1 : i); } return m; };
  const A = once(a, a0, a1), B = once(b, b0, b1), both = []; for (const [k, i] of A) if (i >= 0 && B.get(k) >= 0) both.push([i, B.get(k)]);
  const top = [], back = new Array(both.length); // longest run that rises on both sides
  both.forEach((p, i) => { let lo = 0, hi = top.length; while (lo < hi) { const m = lo + hi >> 1; if (both[top[m]][1] < p[1]) lo = m + 1; else hi = m; } back[i] = lo ? top[lo - 1] : -1; top[lo] = i; });
  const out = []; for (let i = top.at(-1) ?? -1; i >= 0; i = back[i]) out.push(both[i]); return out.reverse();
}
/** Edits that turn a into b, as [a0, a1, b0, b1], in order. Very different stretches come back as one edit. */
export function edits(a, b, gram, budget = { left: 4e7 }) {
  const out = [], add = r => { const p = out.at(-1); if (p && p[1] === r[0] && p[3] === r[2]) { p[1] = r[1]; p[3] = r[3]; } else out.push([...r]); };
  const walk = (a0, a1, b0, b1) => {
    while (a0 < a1 && b0 < b1 && a[a0] === b[b0]) { a0++; b0++; } while (a0 < a1 && b0 < b1 && a[a1 - 1] === b[b1 - 1]) { a1--; b1--; }
    if (a0 === a1 && b0 === b1) return; if (a0 === a1 || b0 === b1) return add([a0, a1, b0, b1]);
    const r = budget.left > 0 && myers(a, b, a0, a1, b0, b1, 1500, budget); if (r) return r.forEach(add);
    const hold = budget.left > 0 ? anchors(a, b, a0, a1, b0, b1, gram) : []; if (!hold.length) return add([a0, a1, b0, b1]);
    let i = a0, j = b0; for (const [x, y] of hold) { if (x < i || y < j) continue; walk(i, x, j, y); i = x + 1; j = y + 1; } walk(i, a1, j, b1);
  };
  walk(0, a.length, 0, b.length); return out;
}

export function compare(oldText, newText, opt = {}) {
  const ids = new Map(), A = read(oldText, opt, ids), B = read(newText, opt, ids), names = new Map(), budget = { left: 4e7 };
  const units = T => { const at = []; T.start.forEach((x, i) => x && at.push(i)); const id = at.map((i, n) => { const k = T.key.slice(i, at[n + 1] ?? T.n).join(' '); if (!names.has(k)) names.set(k, names.size); return names.get(k); }); return { at: [...at, T.n], id }; };
  const U = units(A), W = units(B), size = (T, i, j) => j > i ? T.e[j - 1] - T.s[i] : 0, rows = [], changes = [];
  const words = (a0, a1, b0, b1) => {
    let ops = edits(A.key.slice(a0, a1), B.key.slice(b0, b1), 4, budget).map(r => [r[0] + a0, r[1] + a0, r[2] + b0, r[3] + b0]);
    for (let pass = 0, n = -1; pass < 6 && n !== ops.length; pass++) { // a word or two left standing between large edits only makes them harder to read
      n = ops.length; const next = []; for (const q of ops) { const p = next.at(-1), keep = p ? size(A, p[1], q[0]) : 99, big = r => Math.max(size(A, r[0], r[1]), size(B, r[2], r[3])); if (p && keep <= 30 && keep <= big(p) && keep <= big(q)) { p[1] = q[1]; p[3] = q[3]; } else next.push([...q]); } ops = next;
    }
    const lead = (T, i, lo) => { if (i >= T.n) return i; while (i > lo && !T.start[i]) i--; return i; }, tail = (T, i, hi) => { while (i < hi && !T.start[i]) i++; return i; };
    return ops.flatMap(r => { // a new paragraph and an edit in the line next to it are two changes
      const out = []; let [x0, x1, y0, y1] = r; const ex = tail(A, x0, x1), ey = tail(B, y0, y1);
      if ((ex > x0 || ey > y0) && (ex < x1 || ey < y1) && (ex === A.n || A.start[ex]) && (ey === B.n || B.start[ey])) { out.push([x0, ex, y0, ey]); x0 = ex; y0 = ey; }
      const lx = lead(A, x1, x0), ly = lead(B, y1, y0); if ((lx > x0 || ly > y0) && (lx < x1 || ly < y1) && A.start[lx] && B.start[ly]) { out.push([x0, lx, y0, ly]); x0 = lx; y0 = ly; }
      out.push([x0, x1, y0, y1]); return out;
    });
  };
  /** Pairs lines that share at least half of their words, then looks inside each pair. */
  const paired = (u0, u1, v0, v1) => {
    const n = u1 - u0, m = v1 - v0; if (n * m < 2 || !n || !m || (U.at[u1] - U.at[u0]) * m > 2e6 || n * m > 1e5) return null;
    const bag = (T, X, i) => { const c = new Map(); for (let k = X.at[i]; k < X.at[i + 1]; k++) c.set(T.key[k], (c.get(T.key[k]) ?? 0) + 1); return c; }, P = Array.from({ length: n }, (_, i) => bag(A, U, u0 + i)), Q = Array.from({ length: m }, (_, i) => bag(B, W, v0 + i)), len = (X, i) => X.at[i + 1] - X.at[i];
    const w = m + 1, sim = new Float32Array(n * m), best = new Float32Array((n + 1) * w);
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { let c = 0; for (const [k, x] of P[i]) c += Math.min(x, Q[j].get(k) ?? 0); const s = 2 * c / (len(U, u0 + i) + len(W, v0 + j)); sim[i * m + j] = s >= .5 ? s : 0; }
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) best[i * w + j] = Math.max(best[(i + 1) * w + j], best[i * w + j + 1], sim[i * m + j] ? sim[i * m + j] + best[(i + 1) * w + j + 1] : 0);
    const out = []; let i = 0, j = 0, pi = 0, pj = 0; const flush = () => { if (i > pi || j > pj) out.push([U.at[u0 + pi], U.at[u0 + i], W.at[v0 + pj], W.at[v0 + j]]); };
    while (i < n && j < m) { const s = sim[i * m + j]; if (s && best[i * w + j] === Math.fround(s + best[(i + 1) * w + j + 1])) { flush(); out.push(...words(U.at[u0 + i], U.at[u0 + i + 1], W.at[v0 + j], W.at[v0 + j + 1])); pi = ++i; pj = ++j; } else if (best[(i + 1) * w + j] >= best[i * w + j + 1]) i++; else j++; }
    i = n; j = m; flush(); return out;
  };
  const block = (u0, u1, v0, v1) => {
    const a0 = U.at[u0], a1 = U.at[u1], b0 = W.at[v0], b1 = W.at[v1], cost = l => l.reduce((n, r) => n + r[1] - r[0] + r[3] - r[2], 0);
    let ops = words(a0, a1, b0, b1); const two = paired(u0, u1, v0, v1); if (two && cost(two) <= cost(ops) * 1.3 + 1) ops = two; // text that was only wrapped differently does much worse in pairs
    let row = null, i = a0, j = b0; const cut = () => { if (row) { row.a1 = i; row.b1 = j; } row = { a0: i, a1, b0: j, b1, ops: [] }; rows.push(row); };
    const here = eq => { if (!row) return cut(); if (i === row.a0 && j === row.b0) return; const x = i === a1 || A.start[i], y = j === b1 || B.start[j]; if (x && y || eq && y && j - row.b0 > 80) cut(); };
    const same = to => { while (i < to) { here(true); i++; j++; } };
    for (const r of ops) { same(r[0]); here(false); const c = { a0: r[0], a1: r[1], b0: r[2], b1: r[3], i: changes.length, row }; row.ops.push(c); changes.push(c); i = r[1]; j = r[3]; } same(a1);
    if (!row) cut();
  };
  let u = 0, v = 0; const equal = to => { while (u < to) { rows.push({ a0: U.at[u], a1: U.at[u + 1], b0: W.at[v], b1: W.at[v + 1], ops: [] }); u++; v++; } };
  for (const [u0, u1, v0, v1] of edits(U.id, W.id, 1, budget)) { equal(u0); block(u0, u1, v0, v1); u = u1; v = v1; } equal(U.id.length);
  const count = (T, i, j) => { let n = 0; for (let k = i; k < j; k++) n += T.word[k]; return n; };
  return { A, B, rows, changes, added: changes.reduce((n, c) => n + count(B, c.b0, c.b1), 0), removed: changes.reduce((n, c) => n + count(A, c.a0, c.a1), 0) };
}

/** A row as pieces [kind, text, change number], where kind is 'same', 'old' or 'new'. Side is 'old', 'new' or 'both'. */
export function pieces({ A, B }, row, side) {
  const out = [], add = (k, t, i) => { if (t) out.push([k, t, i]); }, edge = (T, i, n) => i < n ? T.from[i] : T.text.length, cut = (T, i, j) => j > i ? T.text.slice(T.s[i], T.e[j - 1]) : '';
  const one = side === 'old', T = one ? A : B, x0 = one ? row.a0 : row.b0, x1 = one ? row.a1 : row.b1; let at = x1 > x0 ? T.from[x0] : 0; const stop = x1 > x0 ? edge(T, x1, T.n) : 0;
  for (const c of row.ops) {
    const p = one ? c.a0 : c.b0, q = one ? c.a1 : c.b1, has = q > p, gone = side === 'both' ? cut(A, c.a0, c.a1) : '';
    if (has) { add('same', T.text.slice(at, T.s[p])); at = T.s[p]; } else if (gone && p > x0) { const e = Math.max(at, T.e[p - 1]); add('same', T.text.slice(at, e)); at = e; }
    if (gone) { const gap = c.a0 > row.a0 ? A.text.slice(A.e[c.a0 - 1], A.s[c.a0]) : ''; if (!has && p > x0) add('same', gap.includes('\n') ? '\n' : /\s/.test(gap) ? ' ' : ''); add('old', gone, c.i); if (has ? A.word[c.a1 - 1] && B.word[c.b0] : p === x0 && x1 > x0) add('same', gone.includes('\n') ? '\n' : ' '); }
    if (has) { add(one ? 'old' : 'new', cut(T, p, q), c.i); at = T.e[q - 1]; }
  }
  if (x1 > x0) add('same', T.text.slice(at, stop));
  const f = out[0], l = out.at(-1); if (f?.[0] === 'same') f[1] = f[1].trimStart(); if (l?.[0] === 'same') l[1] = l[1].trimEnd(); return out.filter(x => x[1]);
}
