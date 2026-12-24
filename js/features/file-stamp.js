// File Stamp: put the fingerprint of a file on Base, and check one later. The file never leaves this page.
import { $, $$, copy, h, root, S, save, start, toast } from './kit.js';
import { awaitSeal, CHAINS, findSeal, readSeal, sealData, sha, SINK } from '../proof.js';
import { id, ls } from '../store.js';
import { download, short, sure, when } from '../ui.js';
import { byEmail, send } from '../wallet.js';

const MAX = 2e8, HASH = /^[0-9a-f]{64}$/, TX = /^0x[0-9a-f]{64}$/, ADDR = /^0x[0-9a-f]{40}$/i;
const F = { file: null, busy: '', error: '', net: 8453, step: '', done: '' }; // the Stamp part
const C = { file: null, busy: '', error: '', how: 'receipt', rec: null, recError: '', tx: '', net: 8453, step: '', lines: [], verdict: null }; // the Check part
const live = {}; // what happens to a stamp right now, by id: { kind: 'waiting' | 'failed' | 'slow', text }

const num = n => n.toLocaleString('en'), size = n => n < 1000 ? `${num(n)} bytes` : `${(n < 1e6 ? n / 1e3 : n / 1e6).toFixed(1)} ${n < 1e6 ? 'KB' : 'MB'} (${num(n)} bytes)`;
const link = (c, kind, v, t = short(v)) => `<a class="mono" href="${CHAINS[c].explorer}/${kind}/${h(v)}" target="_blank" rel="noopener">${t}</a>`;
const btn = (act, text, cls = 'btn', more = '') => `<button type="button" class="${cls}" data-act="${act}" ${more}>${text}</button>`;
const stampOf = i => S.stamps.find(s => s.id === i), name = s => `<bdi>${h(s)}</bdi>`;

/* ---------- Reading files ---------- */
async function takeFile(part, f) {
  if (!f || part.busy) return; Object.assign(part, { file: null, error: '', busy: `Making the fingerprint of ${f.name}` }); if (part === C) forget(); else F.done = ''; paint();
  try {
    if (f.size > MAX) throw new Error(`This file is ${size(f.size)}. The limit is 200 MB. Put a smaller file here, or stamp a ZIP of parts.`);
    let data; try { data = await f.arrayBuffer(); } catch { throw new Error('The browser could not read this. Choose a single file, not a folder, and check that it still exists.'); }
    if (!data.byteLength) throw new Error('This file is empty, and every empty file has the same fingerprint. Choose another file.');
    part.file = { name: f.name, size: data.byteLength, hash: await sha(data) };
  } catch (e) { part.error = e.message; }
  part.busy = ''; paint(); refocus(part === C ? '#cfile' : '#file');
}
/** A control that was switched off while it worked gets the focus back. */
const refocus = q => { if (document.activeElement === document.body) $(q, root)?.focus({ preventScroll: true }); };
const forget = () => { C.lines = []; C.verdict = null; };
async function takeReceipt(f) {
  if (!f) return; forget(); C.rec = null; C.recError = '';
  try {
    if (f.size > 1e5) throw 0; const r = JSON.parse(await f.text()); if (r?.leafmind === 1) throw new Error('This is a proof of accepted work, not a file receipt. Check it on the Proof page.'); if (r?.leafmindStamp !== 1) throw 0;
    const x = { file: String(r.name ?? ''), hash: String(r.hash).toLowerCase().replace(/^0x/, ''), chain: Number(r.chain), tx: String(r.tx).toLowerCase(), by: String(r.by ?? ''), at: Number(r.at), size: Number(r.size) };
    if (!HASH.test(x.hash) || !TX.test(x.tx) || !Object.hasOwn(CHAINS, x.chain)) throw new Error('This receipt is damaged: the fingerprint, network or transaction is missing. Ask for a new copy.'); C.rec = x;
  } catch (e) { C.recError = e instanceof Error && !(e instanceof SyntaxError) ? e.message : 'This is not a File Stamp receipt. Choose the JSON file that came with the stamp.'; }
  paint();
}

/* ---------- Stamping ---------- */
async function stamp() {
  const f = F.file, net = F.net, had = S.stamps.find(s => s.hash === f?.hash && s.chain === net); if (!f || F.step) return;
  if (had && !await sure(had.at ? `You already stamped this exact file on ${CHAINS[net].name}. A new stamp only shows a later time. Pay for another one?` : `A stamp of this file is already on its way on ${CHAINS[net].name}. Sending again can cost a second fee. Send again?`, 'Stamp again')) return;
  F.step = 'Confirm in your wallet'; F.error = F.done = ''; paint(); let s;
  try { s = await lost(t => t.hash === f.hash && t.chain === net); if (!s) { let from, since; const tx = await send(net, { to: SINK, data: sealData(f.hash, 1) }, v => { ({ from, since } = v); if (since) ls.set('stamp-try', JSON.stringify({ name: f.name, size: f.size, hash: f.hash, chain: net, from, since, on: Date.now() })); }); s = await keep({ name: f.name, size: f.size, hash: f.hash, chain: net, tx, from, since }); } } catch (e) { F.error = e.message; F.step = ''; paint(); return refocus('#go'); }
  F.step = ''; F.done = s.id; const end = follow(s.id); refocus('#go'); await end;
}
async function keep(v) {
  const s = { id: id(), ...v, by: null, at: null }; S.stamps.unshift(s); ls.del('stamp-try');
  try { await save('stamps'); } catch { toast('This browser could not save the stamp. Keep this page open, then download the receipt.'); } return s;
}
/** A stamp that was confirmed in the wallet after this page closed or gave up. It is found on chain, so nobody pays twice. */
async function lost(fits = () => true) {
  let t; try { t = JSON.parse(ls.get('stamp-try')); } catch { /* not ours */ } if (!t || !fits(t)) return null; if (!(Date.now() - t.on < 864e5)) return ls.del('stamp-try');
  const tx = await findSeal(t.chain, t.from, t.since, t.hash).catch(() => null); if (!tx || S.stamps.some(s => s.tx === tx)) return null; const { on, ...v } = t; return keep({ ...v, tx });
}
/** Waits until Base confirms the transaction. Looks the stamp up each time, because another tab may change the list. */
async function follow(i) {
  if (live[i]?.kind === 'waiting') return; const set = (kind, text) => { live[i] = { kind, text }; paint(); }, gone = () => !stampOf(i) || stampOf(i).at; if (gone()) return; set('waiting', 'Waiting for Base to confirm'); let r = null;
  try { r = await awaitSeal(stampOf(i), stampOf(i).hash, gone); } catch { /* the network could not be read */ }
  const s = stampOf(i); if (gone()) { delete live[i]; return paint(); } if (r) s.tx = r.tx;
  if (r?.at) { delete live[i]; s.by = r.by; s.at = r.at; } if (r) try { await save('stamps'); } catch { toast('This browser could not save the stamp. Download the receipt now.'); }
  if (r?.at) { toast('Stamped on ' + CHAINS[s.chain].name); return paint(); }
  if (r?.bad) return set('failed', 'The transaction failed, or it does not carry this fingerprint in a form that can be checked. Smart contract wallets can cause that, so use an ordinary wallet. You can remove this entry and stamp again.');
  set('slow', !r ? 'The network could not be read. Check your connection, then press Check again.' : r.pending ? 'Base has not confirmed it yet. Look at the transaction in your wallet, then press Check again.' : 'Base does not know this transaction. Look at it in your wallet. If it was dropped or cancelled there, remove this entry and stamp again.');
}
const receipt = s => { const { name, size, hash, chain, tx, by, at } = s; download(`leafmind-stamp-${hash.slice(0, 8)}.json`, JSON.stringify({ leafmindStamp: 1, name, size, hash, chain, tx, by, at }, null, 2)); };

/* ---------- Checking ---------- */
const txOf = t => /0x[0-9a-f]{64}(?![0-9a-f])/i.exec(t)?.[0].toLowerCase();
async function check() {
  if (C.step) return; forget(); C.error = ''; const f = C.file, byHand = C.how === 'hand', r = byHand ? null : C.rec, tx = byHand ? txOf(C.tx) : r?.tx, net = byHand ? C.net : r?.chain;
  const stop = (m, where) => { C.error = m; paint(); $(where)?.focus(); }; if (!f) return stop('Choose the file you want to check first.', '#cfile');
  if (!tx) return stop(byHand ? 'Enter the transaction hash. It starts with 0x and has 64 characters after it.' : 'Choose the receipt that came with the stamp.', byHand ? '#ctx' : '#crec');
  const line = (ok, t) => C.lines.push([ok, t]), end = (kind, title, text) => { C.verdict = { kind, title, text }; C.step = ''; paint(); const e = $('#verdict'); e?.focus({ preventScroll: true }); e?.scrollIntoView({ block: 'nearest' }); };
  line(null, `The fingerprint of ${name(f.name)} is <span class="mono">${f.hash}</span>`); const same = r?.hash === f.hash; if (r) line(same, same ? 'The receipt names the same fingerprint' : 'The receipt names a different fingerprint'); C.step = `Reading ${CHAINS[net].name}`; paint();
  let s; try { s = await readSeal(net, tx, f.hash); } catch (e) { line(null, 'The chain could not be read'); return end('na', 'The check is not finished', `${e.message} Nothing is decided yet. Press the button to check again.`); }
  const seen = link(net, 'tx', tx, 'transaction');
  if (!s || s.pending) { line(false, `${CHAINS[net].name} has no confirmed transaction with this hash`); return r && !same ? end('no', 'This is not the file on the receipt', 'The file was changed, or it is a different file. The transaction could not be found either.') : end('no', 'No stamp found', `If it was sent a moment ago, wait and check again. Otherwise the hash or the network is wrong.`); }
  if (s.bad) { line(false, `The ${seen} does not carry this fingerprint, or it failed`); return end('no', 'This file does not match the stamp', r && same ? 'The receipt points to a transaction that does not hold its fingerprint, so the receipt proves nothing.' : 'The file was changed after it was stamped, it is a different file, or the transaction is not a stamp. Changing one byte is enough.'); }
  line(true, `The ${seen} on ${CHAINS[net].name} carries this fingerprint`); let odd = r && !same;
  if (r) {
    const who = r.by.toLowerCase() === s.by.toLowerCase(), time = Math.abs(r.at - s.at) < 1000; odd ||= !who || !time;
    line(who, who ? `The receipt names the wallet that sent it, ${link(net, 'address', s.by)}` : `The receipt names ${ADDR.test(r.by) ? `another wallet, <span class="mono">${h(short(r.by))}</span>` : 'no valid wallet'}. The chain says ${link(net, 'address', s.by)}`);
    line(time, time ? 'The receipt gives the same time as the chain' : `The receipt says ${Number.isFinite(r.at) && Math.abs(r.at) < 8e15 && r.at ? when(r.at) : 'no valid time'}. The chain says ${when(s.at)}`);
    if (r.size !== f.size) { odd = true; line(false, `The receipt gives ${Number.isFinite(r.size) && r.size > 0 ? `a size of ${size(r.size)}` : 'no valid size'}. This file is ${size(f.size)}`); }
    if (r.file && r.file !== f.name) line(null, `The file was called ${name(r.file)} when it was stamped. The name is not part of the fingerprint`);
  } else line(null, `Sent by ${link(net, 'address', s.by)}`);
  end(odd ? 'mixed' : 'yes', odd ? 'The stamp is real, but the receipt has wrong details' : 'This file matches its stamp', `The wallet ${link(net, 'address', s.by)} knew this exact file no later than <b>${when(s.at)}</b>.${odd ? ' Use these values from the chain, not the ones on the receipt.' : ''} It does not show who made the file.${net === 84532 ? ' This stamp is on the practice network, so treat it as a test.' : ''}`);
}

/* ---------- The page ---------- */
const drop = (i, text, off) => `<label class="drop" data-drop="${i}"><span>${text}</span><input class="vh" type="file" id="${i}" ${i === 'crec' ? 'accept=".json,application/json"' : ''} ${off ? 'disabled' : ''}></label>`;
const card = f => `<dl class="fp"><div><dt>File</dt><dd>${name(f.name)}</dd></div><div><dt>Size</dt><dd>${size(f.size)}</dd></div><div><dt>Fingerprint (SHA-256)</dt><dd class="mono">${f.hash}</dd></div></dl>`;
const says = (p, i) => `${p.busy ? `<p class="step" role="status">${name(p.busy)}</p>` : ''}<p class="bad msg" id="${i}" role="alert">${h(p.error)}</p>`;
const state = s => { const l = live[s.id]; return s.at ? '' : l?.kind === 'waiting' ? `<p class="step">${l.text}</p>` : `<p class="${l?.kind === 'failed' ? 'bad' : 'small'}">${l?.text ?? 'Not confirmed yet. Press Check again to continue.'}</p>`; };
const done = () => { const s = stampOf(F.done); return !s ? '' : `<div class="judge" role="status"><h3 class="${s.at ? 'good' : ''}">${s.at ? 'Stamped. Keep the receipt with the file.' : 'Sent. The stamp counts when Base confirms it.'}</h3>${s.at ? `<p class="small">${when(s.at)}, by ${link(s.chain, 'address', s.by)}. The receipt has no file content. To check later you need this exact file, so keep an unchanged copy.</p><div class="row">${btn('receipt', 'Download receipt', 'btn', `id="dlnow" data-v="${s.id}"`)}</div>` : state(s)}</div>`; };
const stamping = () => { const c = CHAINS[F.net], off = F.busy || F.step; return `<section aria-labelledby="t1"><h2 id="t1">Stamp a file</h2><p class="small">Your browser reads the file here. It is not uploaded.</p>
  ${drop('file', F.file ? 'Choose or drop another file' : 'Choose or drop a file, up to 200 MB', off)}${says(F, 'ferr')}${F.file ? card(F.file) + btn('copy', 'Copy fingerprint', 'link', 'id="cphash" data-free') : ''}
  <p class="lab" id="nl">Network</p><div class="net" role="group" aria-labelledby="nl">${Object.values(CHAINS).map(x => `<button type="button" id="net-${x.id}" data-act="net" data-v="${x.id}" aria-pressed="${x.id === F.net}" ${off ? 'disabled' : ''}><b>${x.id === 8453 ? 'Live network' : 'Practice network'}</b><span class="small">${x.name}, ${x.id === 8453 ? 'costs real ETH' : 'free test ETH'}</span></button>`).join('')}</div>
  <div class="row">${btn('stamp', `Stamp on ${c.name}`, 'btn go', `id="go" ${!F.file || off ? 'disabled' : ''}`)}${F.file ? '' : '<span class="small">Choose a file first.</span>'}</div>${F.step ? `<p class="step gap" role="status">${F.step}</p>` : ''}${done()}
  <details class="ver gap" id="what"><summary>What your wallet will show</summary><ul class="dots"><li>A transaction of <b>0 ETH</b> on ${c.name}, plus the network fee, paid in ${F.net === 8453 ? 'real' : 'test'} ETH.</li><li>The address <span class="mono">${SINK}</span>. Nobody controls it, and no contract holds anything.</li><li>Data that starts with <span class="mono">0x4c4541464d31</span>${F.file ? `, then <span class="mono">${F.file.hash.slice(0, 8)}…</span>, your fingerprint` : ', followed by your fingerprint'}.</li><li>No permission to spend tokens. If your wallet shows something else, reject it.</li>${byEmail() ? '<li>An email wallet shows the address, the network and the fee. <b>View raw</b> shows the rest. Press <b>All Done</b> at the end.</li>' : ''}</ul></details></section>`; };
const checking = () => `<section aria-labelledby="t2"><h2 id="t2">Check a file</h2><p class="small">Works for anyone, without a wallet. The time is read from the chain.</p>
  <h3 class="lab">1. The file</h3>${drop('cfile', C.file ? 'Choose or drop another file' : 'Choose or drop the file', C.busy || C.step)}${C.busy ? `<p class="step" role="status">${name(C.busy)}</p>` : ''}${C.file ? card(C.file) : ''}
  <h3 class="lab" id="hl">2. The stamp</h3><div class="seg" role="group" aria-labelledby="hl">${[['receipt', 'Receipt file'], ['hand', 'Transaction hash']].map(([v, t]) => `<button type="button" id="how-${v}" data-act="how" data-v="${v}" aria-pressed="${C.how === v}" ${C.step ? 'disabled' : ''}>${t}</button>`).join('')}</div>
  ${C.how === 'receipt' ? `${drop('crec', C.rec ? 'Choose or drop another receipt' : 'Choose or drop the receipt', C.step)}<p class="bad msg" role="alert">${h(C.recError)}</p>${C.rec ? `<p class="small">Receipt for <b>${name(C.rec.file || 'a file without a name')}</b> on ${CHAINS[C.rec.chain].name}, transaction ${link(C.rec.chain, 'tx', C.rec.tx)}</p>` : ''}`
    : `<label for="ctx">Transaction hash</label><input type="text" class="mono" id="ctx" value="${h(C.tx)}" placeholder="0x" autocomplete="off" autocapitalize="off" spellcheck="false" ${C.step ? 'disabled' : ''}><label for="cnet">Network</label><select id="cnet" ${C.step ? 'disabled' : ''}>${Object.values(CHAINS).map(c => `<option value="${c.id}" ${c.id === C.net ? 'selected' : ''}>${c.name}${c.id === 8453 ? '' : ', practice'}</option>`).join('')}</select>`}
  <p class="bad msg" id="cerr" role="alert">${h(C.error)}</p><div class="row gap">${btn('check', 'Check this file', 'btn go', `id="cgo" ${C.busy || C.step ? 'disabled' : ''}`)}</div>
  ${C.lines.length ? `<ul class="checks gap">${C.lines.map(([ok, t]) => `<li class="${ok === null ? 'na' : ok ? '' : 'no'}"><span class="vh">${ok === null ? 'Note: ' : ok ? 'Passed: ' : 'Failed: '}</span>${t}</li>`).join('')}</ul>` : ''}${C.step ? `<p class="step" role="status">${C.step}</p>` : ''}
  ${C.verdict ? `<div class="judge" id="verdict" tabindex="-1"><h3 class="${{ yes: 'good', no: 'bad' }[C.verdict.kind] ?? ''}">${C.verdict.title}</h3><p>${C.verdict.kind === 'na' ? h(C.verdict.text) : C.verdict.text}</p></div>` : ''}</section>`;
const listed = () => `<section class="pad mine" aria-labelledby="t3"><h2 id="t3">Your stamps</h2>${S.stamps.length ? `<ul class="list">${S.stamps.map(s => `<li><div><b>${name(s.name)}</b><p class="small">${s.at ? `Stamped ${when(s.at)} on` : 'Sent on'} ${CHAINS[s.chain].name}${s.chain === 84532 ? ' (practice)' : ''}, transaction ${link(s.chain, 'tx', s.tx)}</p>${state(s)}</div><span class="row">${s.at ? btn('receipt', 'Download receipt', 'link', `id="dl-${s.id}" data-v="${s.id}" aria-label="Download receipt for ${h(s.name)}"`) : live[s.id]?.kind === 'waiting' ? '' : btn('again', 'Check again', 'btn', `id="ag-${s.id}" data-v="${s.id}" aria-label="Check again for ${h(s.name)}"`)}${btn('remove', 'Remove', 'link', `id="rm-${s.id}" data-v="${s.id}" aria-label="Remove ${h(s.name)}"`)}</span></li>`).join('')}</ul>` : '<p class="empty">No stamps yet. Choose a file above and stamp it. It will be listed here with its receipt.</p>'}</section>`;
const view = () => `<div class="two">${stamping()}${checking()}</div>${listed()}`;

/** File boxes survive a repaint, so a chooser that is open while Base confirms a stamp still works. */
const boxes = {}; const painted = () => { for (const e of $$('input[type=file]', root)) { const old = boxes[e.id]; if (!old) { boxes[e.id] = e; continue; } if (old === e) continue; const on = document.activeElement === e; old.disabled = e.disabled; e.replaceWith(old); if (on) old.focus({ preventScroll: true }); } };
const took = (i, f) => i === 'file' ? takeFile(F, f) : i === 'cfile' ? takeFile(C, f) : takeReceipt(f);
let first = true;
const paint = start({ view, painted,
  acts: { net: v => { F.net = +v; F.error = ''; paint(); }, stamp, check, copy: () => copy(F.file.hash), receipt: v => receipt(stampOf(v)), again: v => follow(v), how: v => { C.how = v; C.error = ''; forget(); paint(); },
    remove: async v => { const s = stampOf(v); if (!s || !await sure(`Remove the stamp of "${s.name.slice(0, 80)}" from this list? The record on ${CHAINS[s.chain].name} stays.${s.at ? ' Download the receipt first if you want to check the file later.' : ''}`, 'Remove')) return; S.stamps = S.stamps.filter(x => x.id !== v); await save('stamps'); paint(); $('#t3')?.scrollIntoView({ block: 'nearest' }); } },
  input: e => { if (e.target.id === 'ctx') { C.tx = e.target.value; C.error = $('#cerr').textContent = ''; } },
  change: e => { const t = e.target; if (t.id === 'cnet') { C.net = +t.value; forget(); return paint(); } if (t.type !== 'file') return; const f = t.files[0]; return f && took(t.id, f).then(() => { t.value = ''; }); },
  saved: () => { if (!first) return; first = false; lost().then(s => s && follow(s.id)); for (const s of S.stamps.filter(s => !s.at).slice(0, 3)) follow(s.id); },
});

/* Dropping: only a drop box takes a file, and a miss must not make the browser leave the page. */
const over = e => e.target.closest?.('[data-drop]'), hasFile = e => e.dataTransfer?.types.includes('Files'), dim = () => $$('.drop.on', root).forEach(x => x.classList.remove('on'));
document.addEventListener('dragover', e => { if (!hasFile(e)) return; e.preventDefault(); dim(); const d = over(e); if (d) d.classList.add('on'); else e.dataTransfer.dropEffect = 'none'; });
document.addEventListener('dragleave', e => { if (!e.relatedTarget) dim(); });
document.addEventListener('drop', e => { if (!hasFile(e)) return; e.preventDefault(); dim(); const d = over(e), f = e.dataTransfer.files; if (!d || $('input', d).disabled) return; if (f.length > 1) return toast('Drop one file at a time.'); took(d.dataset.drop, f[0]); });
