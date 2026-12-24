// The public checker, and a small working model of a batch. The rules come from ../proof.js, the file the app uses.
import { CHAINS, commit, inspect, leafOf, readSeal, salt, sealData, tree } from '../proof.js';
import { BUILTIN } from '../tools.js';
import { h, short, when } from '../ui.js';
const $ = s => document.querySelector(s);

/* ---------- Checking a file: the same steps, in the same order, as the Proof screen ---------- */
const link = (c, kind, v) => `<a class="mono" href="${CHAINS[c].explorer}/${kind}/${h(v)}" target="_blank" rel="noopener">${h(short(v))}</a>`;
const NAMES = Object.fromEntries(BUILTIN.map(t => [t.id, t.name]));
let turn = 0;
async function check(raw, name, mark) {
  const me = ++turn, lines = []; let f, r, verdict = 'Checking';
  const paint = () => { if (me === turn) $('#result').innerHTML = `<h3>${h(name)}</h3><p class="verdict">${verdict}</p><ul class="checks">${lines.map(([ok, t]) => `<li class="${ok === null ? 'na' : ok ? '' : 'no'}">${t}</li>`).join('')}</ul>${f && r ? about(f, mark) : ''}`; };
  const line = (ok, t) => { lines.push([ok, t]); paint(); return ok; }, end = t => { verdict = t; paint(); }, bad = () => end('<span class="bad">This proof is not valid.</span>');
  try { f = JSON.parse(raw); if (f.leafmind !== 1) throw 0; r = await inspect(f); } catch { r = null; line(false, 'This is not a Leafmind proof file.'); return end('<span class="bad">Nothing to check.</span>'); }
  let ok = line(r.output, r.output ? 'The text matches the receipt' : 'The text was changed after the receipt was made');
  if (r.input !== null) ok = line(r.input, r.input ? 'The input matches the receipt' : 'The input was changed') && ok; if (!ok) return bad();
  if (!f.seal) { line(null, 'Not sealed on chain yet, so there is no independent proof of time'); return end('The text and receipt match. There is no seal.'); }
  if (!line(r.batch, r.batch ? 'The receipt belongs to the sealed batch' : 'The receipt does not belong to this batch')) return bad();
  try {
    if (!Object.hasOwn(CHAINS, f.seal.chain) || !/^0x[0-9a-f]{64}$/i.test(f.seal.tx)) { line(false, 'The network or transaction in this file is not valid'); return bad(); }
    const s = await readSeal(f.seal.chain, f.seal.tx, f.seal.root);
    if (s?.pending) { line(null, 'Base knows the transaction, but it is not in a block yet'); return end('The file is intact, but the seal is not confirmed yet. Check again in a minute.'); }
    if (!line(!!s?.at, s?.at ? `Sealed ${when(s.at)} by ${link(f.seal.chain, 'address', s.by)} on ${CHAINS[f.seal.chain].name}, in transaction ${link(f.seal.chain, 'tx', f.seal.tx)}` : s?.bad ? 'The transaction in this file does not carry this seal' : 'The chain has no record of this seal')) return bad();
    end(+f.seal.chain === 8453 ? '<span class="good">This proof is valid.</span>' : '<span class="good">This proof is valid, on the practice network.</span>');
  } catch (e) { line(null, `Could not read the chain: ${h(e.message)}`); end('The file is intact, but the seal was not checked.'); }
}
function about({ receipt: r, output }, mark) {
  const t = Date.parse(r.acceptedAt), text = h(output);
  return `<dl class="facts2"><dt>Tool</dt><dd>${h(Object.hasOwn(NAMES, r.tool) ? NAMES[r.tool] : r.tool)}, version ${h(r.playbookVersion)}</dd><dt>Model, as stated</dt><dd>${h(r.model)}</dd><dt>Accepted, as stated</dt><dd>${Number.isNaN(t) ? 'No valid time' : when(t)}${r.edited ? ', after editing' : ''}</dd></dl><div class="paper" tabindex="0" role="group" aria-label="The text in the file">${mark ? text.replace(h(mark), m => `<mark>${m}</mark>`) : text}</div>`;
}
const read = f => { if (f) f.text().then(t => check(t, f.name), () => check('', f.name)); };
$('#pfile').onchange = e => { read(e.target.files[0]); e.target.value = ''; };
const drop = $('#pdrop'); for (const n of ['dragover', 'dragleave', 'drop']) drop.addEventListener(n, e => { e.preventDefault(); drop.classList.toggle('on', n === 'dragover'); if (n === 'drop') read(e.dataTransfer.files[0]); });
const example = async change => {
  let f; try { f = await (await fetch(new URL('./proof-example.json', import.meta.url))).json(); } catch { $('#result').innerHTML = '<h3>Result</h3><p class="bad">The example could not be loaded. Reload the page and try again.</p>'; return; }
  if (change) f.output = f.output.replace('31 January 2027', '15 February 2027'); return check(JSON.stringify(f), change ? 'Our example, with one date changed' : 'Our example, unchanged', change ? '15 February 2027' : '');
};
$('#exok').onclick = () => example(false); $('#exbad').onclick = () => example(true); example(false);

/* ---------- Four example receipts, joined with the real functions ---------- */
const R = [['Letter', 'You can cancel until 31 January 2027.'], ['Meeting', 'Ana sends the offer on Friday.'], ['Scam check', 'High risk. Do not open the link.'], ['Week plan', 'Tax papers first, then the launch page.']].map(([name, text], i) => ({ name, text, s: salt(), id: crypto.randomUUID(), at: new Date(Date.UTC(2026, 11, 21, 9 + i)).toISOString() }));
let on = 0, job = 0; const cut = x => `${x.slice(0, 4)}…${x.slice(-3)}`;
async function grow(focus) {
  const me = ++job, leaves = await Promise.all(R.map(async r => { const o = await commit(r.s, r.text), i = await commit(r.s, '{}'); return leafOf({ v: 1, id: r.id, tool: 'example', playbook: i, playbookVersion: 1, model: 'example', edited: false, input: i, output: o, acceptedAt: r.at }); }));
  const t = await tree(leaves), order = leaves.map((l, i) => i).sort((a, b) => leaves[a] < leaves[b] ? -1 : 1), pairs = await Promise.all([0, 2].map(k => tree([leaves[order[k]], leaves[order[k + 1]]]).then(x => x.root))), need = t.proof(leaves[on]), at = order.indexOf(on) >> 1; if (me !== job) return;
  $('#tree').innerHTML = `<div class="lv"><div class="node top"><b>Batch fingerprint</b><code>${cut(t.root)}</code></div><i class="fork big"></i>${pairs.map((p, i) => `<div class="node pair ${i === at ? 'way' : ''} ${need.includes(p) ? 'need' : ''}"><b>Pair ${i + 1}</b><code>${cut(p)}</code></div>`).join('')}<i class="fork sm"></i><i class="fork sm"></i>${order.map(i => `<button type="button" class="node ${i === on ? 'on' : ''} ${need.includes(leaves[i]) ? 'need' : ''}" data-i="${i}" aria-pressed="${i === on}"><b>${R[i].name}</b><code>${cut(leaves[i])}</code></button>`).join('')}</div>`;
  $('#data').innerHTML = `<span><code>4c4541464d31</code>LEAFM1, the mark</span><span class="r"><code>${t.root}</code>Batch fingerprint</span><span><code>${sealData(t.root, R.length).slice(-8)}</code>${R.length} receipts</span>`;
  $('#bnote').textContent = `To check "${R[on].name}", its proof file holds only the two values outlined in blue. It does not show the other receipts, only that something else was in the batch.`;
  if (focus) $(`#tree [data-i="${on}"]`).focus({ preventScroll: true });
}
$('#btext').value = R[0].text; $('#btext').oninput = e => { R[on].text = e.target.value; grow(); };
$('#tree').onclick = e => { const b = e.target.closest('[data-i]'); if (b) { on = +b.dataset.i; $('#btext').value = R[on].text; grow(true); } }; grow();
