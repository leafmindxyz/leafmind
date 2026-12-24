// Everything a person makes is kept in this browser: work in IndexedDB, small settings in localStorage.
export const ls = {
  get(k) { try { return localStorage.getItem('leafmind-' + k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem('leafmind-' + k, v); } catch { /* private mode */ } },
  del(k) { try { localStorage.removeItem('leafmind-' + k); } catch { /* private mode */ } },
};
const EMPTY = { docs: [], tools: [], books: {}, runs: [], lessons: [], auto: {}, chats: [], pages: [], journal: {}, routines: [], seals: [], apps: [], usage: {}, prompts: [], duels: [], decks: [], focus: { tasks: [], log: [] }, stamps: [] };
export const S = structuredClone(EMPTY), blank = k => structuredClone(EMPTY[k]);

let db = null, opened = false, gone = false, changed = () => {};
const REV = 'rev', NEWEST = ['runs', 'chats', 'pages', 'seals', 'prompts', 'duels', 'decks', 'stamps']; // lists that grow at the front
let channel = null; try { channel = new BroadcastChannel('leafmind'); } catch { /* missing, or site data is blocked */ }
/** Locks between tabs, or nothing where the browser has none or blocks site data. */
export const locks = (async () => { try { await navigator.locks.query(); return navigator.locks; } catch { return null; } })();
/** What went wrong with saving, in words for the person. Empty while all is well. */
export const health = { error: '', tell: () => {} };
const report = t => { if (health.error !== t) { health.error = t; health.tell(); } };

const open = () => new Promise((ok, no) => {
  const r = indexedDB.open('leafmind', 1), t = setTimeout(() => no(new Error('The database did not answer.')), 8000); r.onupgradeneeded = () => r.result.createObjectStore('kv');
  r.onerror = () => { clearTimeout(t); no(r.error); }; r.onsuccess = () => { clearTimeout(t); const d = r.result; d.onclose = () => { if (db === d) db = null; }; d.onversionchange = () => { d.close(); if (db === d) db = null; }; ok(d); };
});
const once = (mode, fn) => new Promise((ok, no) => { const t = db.transaction('kv', mode); t.oncomplete = () => ok(); t.onabort = () => no(t.failed ?? t.error ?? new Error('The browser stopped the save.')); fn(t.objectStore('kv'), e => { t.failed = e; try { t.abort(); } catch { /* stopped already */ } }); });
/** Some browsers drop the connection while a tab sleeps, so one lost connection is opened again. */
async function talk(mode, fn) { try { db ??= await open(); return await once(mode, fn); } catch (e) { if (!/^(InvalidStateError|UnknownError|AbortError)$/.test(e?.name)) throw e; db = await open(); return once(mode, fn); } }

/* ---------- Two tabs: each save joins what this tab changed with what the others saved ---------- */
const was = {}, rev = {}; // the parts as they were when this tab last agreed with the database, item by item
const sign = x => { const s = JSON.stringify(x) ?? ''; if (s.length < 99) return s; let a = 0xdeadbeef, b = 0x41c6ce57; for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); } return `${s.length}:${a >>> 0}:${b >>> 0}`; };
const items = x => { if (!Array.isArray(x)) return new Map(Object.entries(x)); const m = new Map(); for (const i of x) { let k = String(i?.id ?? i?.name ?? `${i?.at} ${i?.task}`); while (m.has(k)) k += '+'; m.set(k, i); } return m; };
const signs = x => new Map([...items(x)].map(([k, v]) => [k, sign(v)])), isObj = x => x && typeof x === 'object' && !Array.isArray(x);
const signed = (k, x) => k === 'focus' ? { tasks: signs(x.tasks), log: signs(x.log) } : signs(x);
const adopt = (mine, x) => { if (!isObj(mine) || !isObj(x)) return x; for (const k in mine) if (!(k in x)) delete mine[k]; return Object.assign(mine, x); }; // the same object, so work in progress keeps its hold on it
function join(k, base, mine, theirs) {
  const M = items(mine), T = items(theirs), out = new Map(), added = [];
  for (const [i, t] of T) {
    if (!M.has(i)) { if (!base.has(i)) out.set(i, t); continue; } // new there, or deleted here
    const m = M.get(i); if (k === 'usage') { out.set(i, t + m - Number(base.get(i) ?? 0)); continue; }
    const now = sign(m); out.set(i, now !== base.get(i) || now === sign(t) ? m : adopt(m, t));
  }
  for (const [i, m] of M) if (!T.has(i) && !base.has(i)) added.push([i, m]);
  if (!Array.isArray(mine)) return Object.fromEntries([...out, ...added]); const list = l => [...l].map(x => x[1]); return NEWEST.includes(k) ? [...list(added), ...list(out)] : [...list(out), ...list(added)];
}
const merge = (k, x) => k === 'focus' ? { tasks: join('tasks', was.focus.tasks, S.focus.tasks, x.tasks), log: join('log', was.focus.log, S.focus.log, x.log) } : join(k, was[k], S[k], x);
const right = (k, x) => x && typeof x === 'object' && Array.isArray(x) === Array.isArray(EMPTY[k]) && (k !== 'focus' || Array.isArray(x.tasks) && Array.isArray(x.log)) ? x : blank(k);

/** Takes over what other tabs saved. */
export async function fresh(...keys) {
  if (!opened || gone) return; let any = false;
  await talk('readonly', s => { const r = s.get(REV); r.onsuccess = () => { const R = r.result ?? {}; for (const k of keys) if ((R[k] ?? 0) !== rev[k]) { const g = s.get(k); g.onsuccess = () => { const x = right(k, g.result), base = signed(k, x); S[k] = merge(k, x); was[k] = base; rev[k] = R[k] ?? 0; any = true; }; } }; });
  return any;
}
if (channel) channel.onmessage = async e => {
  if (e.data === 'wipe') { gone = true; return location.reload(); }
  try { if (Array.isArray(e.data) && await fresh(...e.data.filter(k => k in EMPTY))) changed(); } catch { /* the next save joins it */ }
};
addEventListener('pageshow', e => { if (e.persisted) fresh(...Object.keys(EMPTY)).then(any => { if (any) changed(); }, () => {}); }); // back from a frozen page

export async function load(onChange) {
  const got = {}; let R = {};
  try { await talk('readonly', s => { const r = s.get(REV); r.onsuccess = () => { R = r.result ?? {}; }; for (const k in EMPTY) { const g = s.get(k); g.onsuccess = () => { got[k] = g.result; }; } }); }
  catch (e) { console.error(e); opened = false; return false; }
  for (const k in EMPTY) { S[k] = right(k, got[k]); was[k] = signed(k, S[k]); rev[k] = R[k] ?? 0; }
  opened = true; changed = onChange ?? changed; fresh(...Object.keys(EMPTY)).then(any => { if (any) changed(); }, () => {}); return true; // a save in another tab may have come in between
}
let asked = false; const late = new Set(); // parts that could not be saved yet
/** Asks the browser not to clear this work when space runs low. */
const keep = async () => { if (asked) return; asked = true; try { if (!await navigator.storage.persisted()) await navigator.storage.persist(); } catch { /* an old browser */ } };
/** Saves the named parts together: all of them or none. Rejects with words for the person. */
export async function save(...keys) {
  if (!opened || gone) return; keys = [...new Set(keys)]; let undo = [], joined = false; const back = () => { for (const [k, base, n] of undo) { was[k] = base; rev[k] = n; } undo = []; };
  try {
    await talk('readwrite', (s, stop) => {
      back(); const r = s.get(REV); r.onsuccess = () => {
        const R = { ...r.result }; let n = keys.length;
        for (const k of keys) {
          const put = x => { try { undo.push([k, x ? signed(k, x) : was[k], x ? R[k] ?? 0 : rev[k]]); if (x) { S[k] = merge(k, x); joined = true; } was[k] = signed(k, S[k]); s.put(S[k], k); rev[k] = R[k] = (R[k] ?? 0) + 1; if (!--n) s.put(R, REV); } catch (e) { stop(e); } };
          if ((R[k] ?? 0) === rev[k]) put(); else { const g = s.get(k); g.onsuccess = () => put(right(k, g.result)); }
        }
      };
    });
  } catch (e) {
    back(); for (const k of keys) late.add(k); console.error(e);
    const full = /quota/i.test(`${e?.name} ${e?.message}`), text = full ? 'This browser is out of space, so the last change was not saved. Download your data in Settings, then delete documents, pages or chats you no longer need.' : 'This browser could not save the last change. Download your data in Settings, then reload this page.';
    report(text); throw Object.assign(new Error(text), { unsaved: true, plain: true, code: 'unsaved' });
  }
  for (const k of keys) late.delete(k); channel?.postMessage(keys); if (keys.some(k => k !== 'usage')) keep(); if (joined) changed();
  if (late.size) save(...late).catch(() => {}); else report('');
}
export async function wipe() {
  if (opened) await talk('readwrite', s => s.clear()); gone = true;
  for (const s of ['localStorage', 'sessionStorage']) try { for (const k of Object.keys(window[s])) if (k.startsWith('leafmind-')) window[s].removeItem(k); } catch { /* private mode */ }
  channel?.postMessage('wipe');
}
export const id = () => crypto.randomUUID();
export const today = () => new Date().toISOString().slice(0, 10); // days are UTC days
