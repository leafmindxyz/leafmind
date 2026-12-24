// The data file: what goes in, and a strict reading of what comes back, because a file can be damaged or made by a stranger.
import { nextRun } from './engine.js';
import { CHAINS } from './proof.js';
import { S } from './store.js';
import { BUILTIN } from './tools.js';

const FORMAT = 1;
/** Everything a person made. The API key lives elsewhere, and the tokens of connected apps are left out. */
export const pack = () => new Blob([`{"leafmind-data":${FORMAT},"saved":${JSON.stringify(new Date().toISOString())}`, ...Object.keys(S).map(k => `,\n${JSON.stringify(k)}:${JSON.stringify(k === 'apps' ? S.apps.map(({ token, ...a }) => a) : S[k])}`), '}'], { type: 'application/json' });

/* Each reader returns a clean item, or null for one that cannot be used. */
const obj = x => x && typeof x === 'object' && !Array.isArray(x) ? x : null, list = x => Array.isArray(x) ? x : [], str = (x, max = Infinity) => typeof x === 'string' ? x.slice(0, max) : '', num = (x, or = null) => Number.isFinite(x) ? x : or;
const SAFE = /^[\w-]{1,80}$/, code = x => typeof x === 'string' && SAFE.test(x) && !(x in {}) ? x : null, hex = (x, n) => typeof x === 'string' && RegExp(`^0x[0-9a-f]{${n}}$`, 'i').test(x) ? x : null, day = x => /^\d{4}-\d\d-\d\d$/.test(x) && Number.isFinite(Date.parse(x));
const model = x => str(x, 80).replace(/[^\w.@:-]/g, ''), at = x => Math.abs(num(x, 0)) < 8.64e15 ? num(x, 0) : 0, some = (l, fn) => list(l).map(x => obj(x) && fn(x)).filter(Boolean), texts = x => obj(x) && Object.fromEntries(Object.entries(x).filter(([k, v]) => code(k) && typeof v === 'string'));
const FIELDS = ['v', 'id', 'tool', 'playbook', 'playbookVersion', 'model', 'edited', 'input', 'output', 'acceptedAt'], receipt = r => obj(r) && FIELDS.every(k => ['string', 'number', 'boolean'].includes(typeof r[k])) && Number.isFinite(Date.parse(r.acceptedAt)) ? Object.fromEntries(FIELDS.map(k => [k, r[k]])) : null;
const block = b => { b = obj(b); if (!b || !code(b.type)) return null; if (b.type === 'text') return typeof b.text === 'string' ? { ...b, citations: b.citations ? list(b.citations).filter(obj) : undefined } : null; return ('id' in b && !code(b.id)) || ('tool_use_id' in b && !code(b.tool_use_id)) || ('name' in b && !code(b.name)) || ('input' in b && !obj(b.input)) ? null : b; };
const shown = x => Object.fromEntries(Object.entries(obj(x) ?? {}).filter(([k, v]) => code(k) && obj(v)).map(([k, v]) => [k, code(v.run) ? { run: v.run } : code(v.page) ? { page: v.page, name: str(v.name, 200) } : {}]));
const pending = p => { p = obj(p); if (!p) return null; const ask = some(p.ask, a => code(a.id) && code(a.name) && obj(a.input) ? { id: a.id, name: a.name, input: a.input, label: str(a.label, 400) } : null); return ask.length && ask.length === list(p.ask).length ? { done: some(p.done, block), ask } : null; };
const sent = s => hex(s.from, 40) ? { from: s.from, ...(Number.isInteger(s.since) && { since: s.since }) } : {}; // lets a lost transaction be found again
const READ = {
  docs: d => code(d.id) && str(d.text) ? { id: d.id, name: str(d.name, 200) || 'Document', text: d.text, at: at(d.at) } : null,
  tools: t => { const fields = some(t.fields, f => code(f.key) ? { key: f.key, label: str(f.label, 200) || 'Input', hint: str(f.hint, 400), big: !!f.big } : null).slice(0, 3); return /^my-[\w-]{1,60}$/.test(t.id) && str(t.name) && str(t.playbook) && fields.length ? { id: t.id, group: 'Yours', name: str(t.name, 60), about: str(t.about, 160), fields, playbook: t.playbook } : null; },
  runs: r => { const input = texts(r.input), ok = r.verdict === 'accepted' && receipt(r.receipt) && hex('0x' + r.salt, 32); return code(r.id) && code(r.tool) && input && typeof r.output === 'string' ? { id: r.id, tool: r.tool, input, facts: str(r.facts) || null, output: r.output, model: model(r.model), v: num(r.v, 1), at: at(r.at), verdict: ok ? 'accepted' : r.verdict === 'rejected' ? 'rejected' : null, ...(ok && { edited: !!r.edited, salt: r.salt, receipt: receipt(r.receipt), seal: code(r.seal) }) } : null; },
  lessons: l => { const criteria = list(l.criteria).filter(c => str(c)), input = texts(l.input); return code(l.id) && code(l.tool) && input && criteria.length ? { id: l.id, tool: l.tool, input, facts: str(l.facts) || null, criteria, reference: str(l.reference) || null, at: at(l.at) } : null; },
  chats: c => { const all = list(c.messages), messages = some(all, m => { const content = some(m.content, block); return ['user', 'assistant'].includes(m.role) && content.length && content.length === list(m.content).length ? { role: m.role, content, ...(m.off === true && { off: true }) } : null; }); return code(c.id) && messages.length === all.length ? { id: c.id, title: str(c.title, 200) || 'Chat', messages, shown: shown(c.shown), pending: pending(c.pending), ...(code(c.box) && { box: c.box }), at: at(c.at) } : null; },
  pages: p => { const versions = some(p.versions, v => Number.isInteger(v.v) && str(v.html) ? { v: v.v, html: v.html, change: str(v.change), run: code(v.run) } : null); return code(p.id) && versions.length ? { id: p.id, brief: str(p.brief), name: str(p.name, 60) || 'Page', versions, at: at(p.at) } : null; },
  routines: r => { const days = [...new Set(list(r.days))].filter(d => Number.isInteger(d) && d >= 0 && d < 7).sort(), x = { id: r.id, name: str(r.name, 60) || 'Routine', task: str(r.task, 8000), time: r.time, days, on: r.on === true, chat: code(r.chat), error: str(r.error, 400) || null, ...(at(r.last) && { last: at(r.last) }) }; return code(r.id) && x.task && days.length && /^([01]\d|2[0-3]):[0-5]\d$/.test(r.time) ? { ...x, next: nextRun(x) } : null; }, // a restored routine waits for its next time
  seals: s => { const tx = hex(s.tx, 64), by = hex(s.by, 40), done = at(s.at); return code(s.id) && CHAINS[s.chain] && hex('0x' + s.root, 64) ? { ...sent(s), id: s.id, chain: s.chain, root: s.root, count: num(s.count, 0), tx, by, at: tx && by && done ? done : null } : null; },
  apps: a => /^[\w-]{1,40}$/.test(a.name) && /^https:\/\/\S+$/.test(a.url) ? { name: a.name, url: a.url, token: '' } : null,
  prompts: p => code(p.id) && str(p.text) ? { id: p.id, name: str(p.name) || 'Prompt', text: p.text, at: at(p.at), used: num(p.used, 0) } : null,
  duels: d => { const models = list(d.models).map(model), nums = l => list(l).map(x => num(x, 0)); return code(d.id) && models.length === 2 ? { id: d.id, at: at(d.at), question: str(d.question), models, usd: nums(d.usd), ms: nums(d.ms), winner: model(d.winner), ...([0, 1].includes(d.pick) && { pick: d.pick }), ...(d.by && { by: list(d.by).map(model) }) } : null; },
  decks: d => code(d.id) ? { id: d.id, name: str(d.name, 80) || 'Deck', at: at(d.at), cards: some(d.cards, c => code(c.id) && str(c.front) ? { id: c.id, front: c.front, back: str(c.back), ease: Math.min(3, Math.max(1.3, num(c.ease, 2.5))), days: Math.min(3650, Math.max(0, num(c.days, 0))), reps: num(c.reps, 0), due: at(c.due) } : null), log: some(d.log, x => at(x.at) ? { at: x.at, grade: num(x.grade, 3) } : null) } : null,
  stamps: s => { const tx = hex(s.tx, 64), by = hex(s.by, 40); return code(s.id) && CHAINS[s.chain] && hex('0x' + s.hash, 64) && tx ? { id: s.id, name: str(s.name, 300), size: num(s.size, 0), hash: s.hash, chain: s.chain, tx, by, at: by && at(s.at) ? at(s.at) : null, ...sent(s) } : null; },
};
const pairs = (x, ok) => Object.fromEntries(Object.entries(obj(x) ?? {}).map(([k, v]) => [k, ok(k, v)]).filter(p => p[1] !== null));
const FOCUS = { tasks: t => code(t.id) && str(t.name) ? { id: t.id, name: str(t.name, 120), done: !!t.done } : null, log: x => at(x.at) && str(x.task) && num(x.min, 0) > 0 ? { at: x.at, task: str(x.task, 120), min: x.min } : null };
const BOOKS = b => { const v = some(b, p => Number.isInteger(p.v) && str(p.text) && ['live', 'old', 'rejected'].includes(p.status) ? { v: p.v, text: p.text, status: p.status, ...(p.after != null && { why: str(p.why), before: num(p.before, 0), after: num(p.after, 0), tested: num(p.tested, 0) }), ...(at(p.at) && { at: at(p.at) }) } : null); return v.filter(p => p.status === 'live').length === 1 && new Set(v.map(p => p.v)).size === v.length ? v : null; };
const MAPS = {
  books: (k, b) => code(k) ? BOOKS(b) : null, auto: (k, n) => code(k) ? num(n) : null, usage: (k, n) => day(k) && num(n, -1) >= 0 ? n : null,
  journal: (k, e) => { e = obj(e); if (!day(k) || !e) return null; const x = { text: str(e.text, 100000), place: str(e.place, 120), photo: /^[A-Za-z0-9+/]+=*$/.test(e.photo) ? e.photo : '', prompt: str(e.prompt, 400) }; return x.text || x.place || x.photo ? x : null; },
};
const size = x => Array.isArray(x) ? x.length : Object.keys(obj(x) ?? {}).length, unique = l => [...new Map(l.map(x => [x.id ?? x.name, x])).values()];

/** Reads a data file. Returns the clean parts, how many items were left out, and when it was saved. */
export function unpack(raw) {
  let f; try { f = obj(JSON.parse(raw)); } catch { f = null; } const no = t => { throw new Error(t); };
  if (!f) no('That file is damaged, or it is not a Leafmind data file. Nothing was changed.'); if (f.leafmind) no('That is a proof file. Check it under Proof.');
  if (f['leafmind-data'] > FORMAT) no('That file comes from a newer version of Leafmind. Reload this page and try again.');
  if (!Array.isArray(f.runs) || !('docs' in f || 'chats' in f)) no('That is not a Leafmind data file. Nothing was changed.');
  const data = {}; let lost = 0;
  for (const k of Object.keys(S)) {
    const x = f[k]; if (k === 'focus') { data.focus = {}; for (const p in FOCUS) { data.focus[p] = some(x?.[p], FOCUS[p]); lost += size(x?.[p]) - size(data.focus[p]); } continue; }
    data[k] = MAPS[k] ? pairs(x, MAPS[k]) : unique(some(x, READ[k])); lost += size(x) - size(data[k]);
  }
  const known = new Set([...BUILTIN, ...data.tools].map(t => t.id)); for (const p of ['books', 'auto']) for (const k in data[p]) if (!known.has(k)) delete data[p][k];
  const seals = new Set(data.seals.map(s => s.id)); for (const r of data.runs) if (r.seal && !seals.has(r.seal)) r.seal = null; // it can be sealed again
  return { data, lost, saved: Number.isFinite(Date.parse(f.saved)) ? Date.parse(f.saved) : null };
}
