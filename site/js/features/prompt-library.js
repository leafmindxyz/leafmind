// Prompt Library: prompts with {{blanks}}, kept in this browser. Nothing is sent from here.
import { $, h, root, S, save, start, toast, toAssistant } from './kit.js';
import { download, plural, sure, when } from '../ui.js';
import { id, today } from '../store.js';

const MAX = 200, LONG = 20000, NAME = 80, num = n => n.toLocaleString('en');
const STARTERS = [
  { id: 's-work', group: 'Work', name: 'Meeting notes to actions', text: `Turn the meeting notes below into a short summary for {{audience}}.

1. Decisions: what was agreed.
2. Actions: a table with task, owner and due date. Write "not stated" where the notes do not say.
3. Open questions: what still needs an answer, and from whom.

Use only what is in the notes. Do not guess names or dates.

Notes:
{{meeting notes}}` },
  { id: 's-support', group: 'Support', name: 'Reply to a customer', text: `Write a reply to {{customer}} from the support team of {{company}}.

What we can offer: {{solution}}

Start by naming their problem in one sentence. Then explain the solution and the next step. Keep it warm, plain and under 150 words. Do not promise anything that is not listed above. If important information is missing, list it after the reply.

Their message:
{{customer message}}` },
  { id: 's-study', group: 'Study', name: 'Explain it, then test me', text: `Teach me {{topic}}. My level: {{my level}}.

First explain the idea in plain words with one everyday example. Then show how it works step by step. Point out the mistake learners make most often.

After that, ask me three questions, one at a time, from easy to hard. Wait for my answer before the next one, and tell me what was right and what was missing.` },
  { id: 's-writing', group: 'Writing', name: 'Edit my draft', text: `Edit the draft below for {{reader}}. The tone should be {{tone}}.

Keep my meaning, my facts and my voice. Cut what repeats, prefer short sentences, and fix grammar. Do not add new claims.

Return the edited text first. Then list the five most important changes with a short reason for each.

Draft:
{{draft text}}` },
  { id: 's-crypto', group: 'Crypto research', name: 'Research a crypto project', text: `Research the crypto project {{project}}. Official website: {{website}}

Cover each point and link the source:
1. What it does and who uses it today.
2. The team, and whether they are publicly known.
3. The token: what it is needed for, total supply, who holds it, and unlock dates.
4. The contract: address, whether the code is verified, audits, and who can change it.
5. The main risks and warning signs.

Separate checked facts from claims made by the project. Write "not found" where there is no reliable source. Do not predict a price and do not tell me to buy or sell.` },
  { id: 's-plan', group: 'Planning', name: 'Plan my week', text: `Plan my week. I have {{hours per day}} hours of focused time per day.

My most important goal: {{main goal}}

Put the hardest work first, group small tasks, and leave one fifth of the time free for surprises. If everything does not fit, say what to drop or move and why.

Return a table with day, task and time needed, then the first step for Monday.

Tasks and fixed appointments:
{{task notes}}` },
];

const BLANK = /\{\{[ \t]*([\p{L}\p{N}_-][\p{L}\p{N} _-]{0,59})\}\}/gu;
const blanks = text => [...new Set([...text.matchAll(BLANK)].map(m => m[1].trim()))], odd = text => [...text.replace(BLANK, '').matchAll(/\{\{[^{}\n]{0,80}\}\}/g)].map(m => m[0]);
const big = name => /(?:^|[ _-])(?:text|notes|document|message)$/i.test(name) || /\p{Ll}(?:Text|Notes|Document|Message)$/u.test(name);
const T = { cur: null, q: '', edit: null, note: '', vals: new Map() }; // edit: { id, name, text } while a prompt is being written
const get = i => S.prompts.find(p => p.id === i) ?? STARTERS.find(p => p.id === i), now = () => get(T.cur) ?? S.prompts[0] ?? STARTERS[0], starter = p => !!p.group;
const vals = p => { if (!T.vals.has(p.id)) T.vals.set(p.id, new Map()); return T.vals.get(p.id); }, missing = p => blanks(p.text).filter(b => !vals(p).get(b)?.trim());
const fill = (p, plain, done, open) => { let at = 0, out = ''; for (const m of p.text.matchAll(BLANK)) { const v = vals(p).get(m[1].trim()); out += plain(p.text.slice(at, m.index)) + (v?.trim() ? done(v) : open(m[0])); at = m.index + m[0].length; } return out + plain(p.text.slice(at)); };
const result = p => fill(p, s => s, s => s, s => s);
const changed = () => { const e = T.edit; if (!e) return false; const p = get(e.id); return e.name !== (p?.name ?? '') || e.text !== (p?.text ?? ''); };
const leave = async () => { if (changed() && !await sure('Leave without saving your changes?', 'Leave')) return false; T.edit = null; return true; };
const room = () => { if (S.prompts.length >= MAX) throw new Error(`You have ${MAX} prompts, which is the limit. Delete one first.`); };
const add = (name, text, used = 0) => { const p = { id: id(), name, text, at: Date.now(), used }; S.prompts.unshift(p); return p; };

/* ---------- Views ---------- */
const match = p => { const q = T.q.trim().toLowerCase(); return !q || `${p.name}\n${p.text}\n${p.group ?? ''}`.toLowerCase().includes(q); };
const groups = () => [['Your prompts', S.prompts.filter(match)], ['Starters', STARTERS.filter(match)]];
const isOn = p => !(T.edit && !T.edit.id) && p.id === now().id;
const list = () => { const g = groups(); return g.map(([n, ps], i) => `<h3>${n}${i ? '' : ` (${ps.length})`}</h3>${ps.map(p => `<button type="button" data-free data-act="open" data-v="${h(p.id)}" id="p-${h(p.id)}" aria-pressed="${isOn(p)}"><span>${h(p.name)}</span>${p.group ? `<span class="n">${p.group}</span>` : p.used ? `<span class="n">Used ${num(p.used)}×</span>` : ''}</button>`).join('') || `<p class="small none">${T.q.trim() ? 'No match. Try another word.' : 'None yet. Start with a new prompt, or use a starter below.'}</p>`}`).join(''); };
const options = () => { const g = groups(), all = g.flatMap(x => x[1]); return `${all.some(isOn) ? '' : `<option value="" selected>${all.length ? `Choose from ${plural(all.length, 'prompt')}` : 'No match'}</option>`}${g.map(([n, ps]) => ps.length ? `<optgroup label="${n}">${ps.map(p => `<option value="${h(p.id)}" ${isOn(p) ? 'selected' : ''}>${h(p.name)}</option>`).join('')}</optgroup>` : '').join('')}`; };
const preview = p => fill(p, h, v => `<mark>${h(v)}</mark>`, s => `<i>${h(s)}</i>`);
const need = p => { const m = missing(p); return m.length ? `Fill in ${m.length === 1 ? 'this blank' : `these ${m.length} blanks`} first: ${m.join(', ')}.` : ''; };
const use = () => {
  const p = now(), names = blanks(p.text), copyable = S.prompts.length < MAX;
  return `<h3>${h(p.name)}</h3><p class="small">${starter(p) ? `Starter for ${p.group.toLowerCase()}. ${copyable ? 'Using it saves a copy to your prompts.' : `You have ${MAX} prompts, so using it does not save a copy.`}` : `Saved ${when(p.at)}. ${p.used ? `Used ${plural(p.used, 'time')}` : 'Not used yet'}.`}</p>
    ${names.length ? `<div class="fills">${names.map((n, i) => { const v = h(vals(p).get(n) ?? ''); return `<div${big(n) ? ' class="wide"' : ''}><label for="b${i}">${h(n)}</label>${big(n) ? `<textarea class="fill" id="b${i}" data-b="${h(n)}">\n${v}</textarea>` : `<input type="text" id="b${i}" data-b="${h(n)}" autocomplete="off" value="${v}">`}</div>`; }).join('')}</div>` : '<p>This prompt has no blanks. It is ready to use.</p>'}
    <h4 id="vtitle">Preview</h4><div class="paper" id="view" data-scroll tabindex="0" role="region" aria-labelledby="vtitle">${preview(p)}</div><p id="need" class="bad" role="alert">${h(T.note)}</p>
    <div class="row act"><button type="button" class="btn go" data-act="send" id="send">Open in assistant</button><button type="button" class="btn" data-act="copy" id="copy">Copy</button></div>
    <div class="row manage">${starter(p) ? '<button type="button" class="link" data-act="adopt" id="adopt">Save a copy and edit it</button>' : '<button type="button" class="link" data-act="edit" id="edit">Edit</button><button type="button" class="link" data-act="twin" id="twin">Duplicate</button><button type="button" class="link" data-act="drop" id="drop">Delete</button>'}${names.length ? '<button type="button" class="link" data-act="empty" id="empty">Empty the blanks</button>' : ''}</div>`;
};
const size = () => { const n = T.edit.text.length; return `<span class="${n > LONG ? 'bad' : ''}">${num(n)} of ${num(LONG)} characters</span>`; };
const tags = () => { const b = blanks(T.edit.text), o = odd(T.edit.text); return `${b.length ? `<span class="small">${plural(b.length, 'blank')}:</span>${b.map(n => `<span class="tag">${h(n)}</span>`).join('')}` : '<span class="small">No blanks yet. Write {{customer}} where a part changes.</span>'}${o.length ? `<span class="bad small">${h(o[0])} is not a blank. Use up to 60 letters, digits, spaces, _ or -.</span>` : ''}`; };
const editor = () => `<h3>${T.edit.id ? 'Edit the prompt' : 'New prompt'}</h3><form data-form="keep" novalidate><label for="pname">Name</label><input type="text" id="pname" maxlength="${NAME}" autocomplete="off" placeholder="Reply to a customer" value="${h(T.edit.name)}"><label for="ptext">Prompt</label><textarea id="ptext" aria-describedby="psize" placeholder="Write a reply to {{customer}} about {{order message}}">\n${h(T.edit.text)}</textarea><p class="small" id="psize">${size()}</p><div id="blanks">${tags()}</div><p id="need" class="bad" role="alert">${h(T.note)}</p><div class="row"><button class="btn go" id="keep">Save the prompt</button><button type="button" class="btn" data-act="cancel" id="cancel">Cancel</button></div></form>`;

const paint = start({
  view: () => `<div class="studio lib"><div class="tools"><div class="top"><button type="button" class="btn" data-act="fresh" id="fresh">New prompt</button><label for="q">Search</label><input type="search" id="q" autocomplete="off" placeholder="Name or words" value="${h(T.q)}"><div class="choose"><label for="pick">Prompt</label><select id="pick">${options()}</select></div></div><div id="list" data-scroll>${list()}</div>
    <div class="files"><div class="row"><button type="button" class="btn" data-act="save" id="export" ${S.prompts.length ? '' : 'disabled'}>Export all</button><label class="btn">Import<input type="file" class="vh" id="import" accept=".json,application/json"></label></div><p class="small" id="filenote" role="status">${h(T.file ?? 'Your prompts are saved in this browser. Export them to keep a copy or share them.')}</p></div></div>
    <div class="desk">${T.edit ? editor() : use()}</div></div>`,
  input: e => {
    const t = e.target;
    if (t.id === 'q') { T.q = t.value; $('#list').innerHTML = list(); $('#pick').innerHTML = options(); }
    else if (t.dataset.b != null) { const p = now(); vals(p).set(t.dataset.b, t.value); $('#view').innerHTML = preview(p); if (T.note) $('#need').textContent = T.note = need(p); }
    else if (t.id === 'pname' || t.id === 'ptext') { T.edit[t.id.slice(1)] = t.value; $('#need').textContent = T.note = ''; $('#psize').innerHTML = size(); $('#blanks').innerHTML = tags(); }
  },
  change: async e => {
    const t = e.target;
    if (t.id === 'pick' && t.value) { const v = t.value; if (await leave()) go(v); else paint(); }
    if (t.id === 'import' && t.files[0]) { const f = t.files[0]; try { T.file = await bring(f); } catch (x) { T.file = x.message; } t.value = ''; if (T.edit) { $('#filenote').textContent = T.file; $('#list').innerHTML = list(); $('#pick').innerHTML = options(); $('#export').disabled = !S.prompts.length; } else paint(); }
  },
  saved: () => { // another tab can delete the prompt that is open here: say so instead of showing a different one under the cursor
    if (!T.edit && T.cur && !get(T.cur)) { T.cur = null; T.note = ''; if (root.contains(document.activeElement)) document.activeElement.blur(); toast('The open prompt was deleted in another tab.'); }
    T.cur ??= now().id; if ($('#list') && document.activeElement?.matches('input,textarea,select')) { $('#list').innerHTML = list(); $('#pick').innerHTML = options(); $('#export').disabled = !S.prompts.length; }
  },
  forms: {
    keep: async () => {
      const e = T.edit, name = e.name.trim(), text = e.text, stop = (m, at) => { T.note = m; $('#need').textContent = m; $(at).focus(); };
      if (!name) return stop('Give the prompt a name.', '#pname'); if (!text.trim()) return stop('Write the prompt first.', '#ptext'); if (text.length > LONG) return stop(`Shorten the prompt to ${num(LONG)} characters. It has ${num(text.length)} now.`, '#ptext');
      let p = S.prompts.find(p => p.id === e.id); if (p) Object.assign(p, { name, text, at: Date.now() }); else { room(); p = add(name, text); }
      T.edit = null; T.q = match(p) ? T.q : ''; await save('prompts'); go(p.id); toast('Saved'); $('#send').focus({ preventScroll: true });
    },
  },
  acts: {
    open: async v => { if (T.edit && !await leave()) return; go(v); },
    fresh: async () => { if (!await leave()) return; room(); write({ id: null, name: '', text: '' }); },
    edit: () => { const { id, name, text } = now(); write({ id, name, text }); },
    cancel: async () => { if (await leave()) go(now().id); },
    adopt: async () => { room(); const s = now(), p = add(s.name, s.text); T.vals.set(p.id, new Map(vals(s))); T.cur = p.id; await save('prompts'); write({ id: p.id, name: p.name, text: p.text }); },
    twin: async () => { room(); const s = now(), p = add(s.name.slice(0, NAME - 7) + ' (copy)', s.text); await save('prompts'); go(p.id); toast('Duplicated'); },
    drop: async () => { const p = now(); if (!await sure(`Delete “${p.name}”? This cannot be undone.`, 'Delete it')) return; S.prompts = S.prompts.filter(x => x.id !== p.id); T.vals.delete(p.id); await save('prompts'); go(null); toast('Deleted'); },
    empty: () => { T.vals.delete(now().id); T.note = ''; paint(); $('#b0')?.focus(); },
    send: async () => {
      const p = now(), m = missing(p); if (m.length) { $('#need').textContent = T.note = need(p); $(`#b${blanks(p.text).indexOf(m[0])}`).focus(); return; }
      const text = result(p); await count(p); toAssistant(text);
    },
    copy: async () => {
      const p = now(), n = missing(p).length;
      try { await navigator.clipboard.writeText(result(p)); } catch { return toast('The browser did not allow copying.'); }
      await count(p); paint(); toast(n ? `Copied. ${plural(n, 'blank')} still empty.` : 'Copied');
    },
    save: () => { download(`leafmind-prompts-${today()}.json`, JSON.stringify({ app: 'leafmind', kind: 'prompts', v: 1, exportedAt: new Date().toISOString(), prompts: S.prompts.map(({ name, text }) => ({ name, text })) }, null, 2)); $('#filenote').textContent = T.file = `Exported ${plural(S.prompts.length, 'prompt')}.`; },
  },
});
function go(i) { T.cur = i; T.note = ''; paint(); }
function write(e) { T.edit = e; T.note = ''; paint(); $('#pname').focus(); }
/** Counts one use. A starter is saved as a copy first, unless the same copy is already there. */
async function count(p) {
  if (starter(p)) { const s = p; p = S.prompts.find(x => x.name === s.name && x.text === s.text) ?? (S.prompts.length < MAX ? add(s.name, s.text) : null); if (!p) return; T.vals.set(p.id, new Map(vals(s))); T.cur = p.id; }
  p.used = (p.used || 0) + 1; await save('prompts');
}
async function bring(f) {
  if (f.size > 2e7) throw new Error('This file is too large. Choose a file exported from the Prompt Library.');
  let d; try { d = JSON.parse(await f.text()); } catch { throw new Error('This is not a JSON file. Choose a file exported from the Prompt Library.'); }
  const items = Array.isArray(d) ? d : d?.prompts; if (!Array.isArray(items)) throw new Error('No prompts are in this file. Choose a file exported from the Prompt Library.'); if (!items.length) throw new Error('This file is empty. Nothing was added.');
  const sig = (n, t) => JSON.stringify([n, t]), seen = new Set(S.prompts.map(p => sig(p.name, p.text))), fresh = []; let twice = 0, broken = 0, over = 0;
  for (const x of items) {
    const name = typeof x?.name === 'string' ? x.name.replace(/\s+/g, ' ').trim() : '', text = typeof x?.text === 'string' && x.text.trim() ? x.text : '';
    if (!name || !text || name.length > NAME || text.length > LONG) broken++; else if (seen.has(sig(name, text))) twice++; else if (S.prompts.length + fresh.length >= MAX) over++; else { seen.add(sig(name, text)); fresh.push({ id: id(), name, text, at: Date.now(), used: 0 }); }
  }
  S.prompts.unshift(...fresh); if (fresh.length) await save('prompts');
  return [`Added ${plural(fresh.length, 'prompt')}.`, twice && `Skipped ${plural(twice, 'duplicate')}.`, broken && `Skipped ${broken} with no name, no text, a name over ${NAME} or a text over ${num(LONG)} characters.`, over && `Left out ${over}, because ${MAX} prompts is the limit.`].filter(Boolean).join(' ');
}
addEventListener('beforeunload', e => { if (changed()) e.preventDefault(); });
