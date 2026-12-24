// Base Check: paste an address, read plain facts about it from the chain.
import { $, copy, clock, h, root, start } from './kit.js';
import { CHAINS } from '../proof.js';
import { read } from './base-check-read.js';

const EXAMPLES = [['USDC', '0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913'], ['WETH', '0x4200000000000000000000000000000000000006']];
let address = '', chain = 8453, busy = false, wrong = '', out = null, error = '';
const link = (a, t, c = out.chain) => `<a href="${CHAINS[c].explorer}/address/${h(a)}" target="_blank" rel="noopener">${t}</a>`;

/** Returns a sentence (HTML) when the text is not an address. */
function problem(a) {
  if (!a) return 'Paste an address first. It starts with 0x.';
  if (/^(0x)?[0-9a-f]{64}$/i.test(a)) return 'This looks like a transaction hash, not an address. Copy it, open <a href="../app.html#studio">Studio</a> and choose Explain a transaction. It reads transactions on Base.';
  if (/\.eth$/i.test(a)) return 'Names are not looked up here. Paste the full address that starts with 0x.';
  if (!/^0x/i.test(a)) return 'An address starts with 0x. Copy the whole address and paste it again.';
  if (/[^0-9a-f]/i.test(a.slice(2))) return 'An address has only the numbers 0 to 9 and the letters a to f after 0x. Copy it again.';
  return a.length === 42 ? '' : `An address has 40 characters after 0x. This one has ${a.length - 2}. Copy it again.`;
}
const row = f => `<li class="fact"><h4>${h(f.what)}</h4><div><p class="val${f.addr ? ' mono' : ''}">${f.addr ? link(f.value, h(f.value)) : `<bdi>${h(f.value)}</bdi>`}</p><p class="small">${h(f.means)}</p></div><span class="tag${f.look ? ' look' : ''}">${f.look ? 'Look closer' : 'Note'}</span></li>`;
const result = () => {
  const look = out.groups.flatMap(g => g.rows).filter(f => f.look).length;
  return `<div class="res-top"><div><h3 id="res" tabindex="-1">${h(out.kind)} on ${CHAINS[out.chain].name}</h3><p class="mono">${h(out.address)}</p><p class="small">Read ${h(out.at)}. ${look ? `${look} ${look === 1 ? 'line asks' : 'lines ask'} you to look closer.` : 'No line stands out.'} These are facts, not advice, and they do not show whether it is safe.</p></div>
    <div class="row"><a class="btn" id="scan" href="${CHAINS[out.chain].explorer}/address/${h(out.address)}" target="_blank" rel="noopener">Open on BaseScan</a><button class="btn" type="button" id="cp" data-act="copy" data-free>Copy address</button></div></div>
    ${out.groups.map(g => `<section class="group"><h3>${h(g.name)}</h3><ul>${g.rows.map(row).join('')}</ul></section>`).join('')}`;
};
const view = () => `<div class="pad"><form data-form="check" novalidate>
  <label for="addr">Address</label><input type="text" class="mono" id="addr" value="${h(address)}" placeholder="0x" autocomplete="off" autocapitalize="off" spellcheck="false" aria-describedby="addr-msg" ${wrong ? 'aria-invalid="true"' : ''}><p class="bad msg" id="addr-msg" role="alert">${wrong}</p>
  <p class="lab" id="nl">Network</p><div class="seg" role="group" aria-labelledby="nl">${Object.values(CHAINS).map(c => `<button type="button" id="net-${c.id}" data-act="net" data-v="${c.id}" aria-pressed="${c.id === chain}" ${busy ? 'disabled' : ''}>${c.name}</button>`).join('')}</div>
  <div class="row"><button class="btn go" id="go" ${busy ? 'disabled' : ''}>Check address</button><span class="small">Or try a known token on Base:</span>${EXAMPLES.map(([n], i) => `<button class="btn" type="button" id="ex-${n}" data-act="example" data-v="${i}" ${busy ? 'disabled' : ''}>${n}</button>`).join('')}</div></form></div>
  <div class="pad result" aria-busy="${busy}">${busy ? `<p class="step" role="status">Reading ${CHAINS[chain].name}</p>` : error ? `<p class="bad" role="alert">${h(error)}</p>` : out ? result() : `<p class="empty">Nothing checked yet. Paste an address above, or open an example to see what a check looks like.</p>`}</div>`;

async function check() {
  address = address.trim(); wrong = problem(address); if (wrong) { paint(); return $('#addr').focus(); }
  const a = '0x' + address.slice(2); busy = true; out = null; error = ''; paint();
  try { const r = await read(chain, a); out = { ...r, address: a, chain, at: clock() }; } catch (e) { error = /^The public/.test(e.message) ? e.message : `The ${CHAINS[chain].name} server gave an answer that could not be read. Wait a moment, then check again.`; }
  busy = false; paint(); if (error) $('#go').focus({ preventScroll: true }); if (out) { const e = $('#res'); e.focus({ preventScroll: true }); e.scrollIntoView({ block: 'nearest' }); if (e.getBoundingClientRect().bottom > innerHeight * .7) e.scrollIntoView({ block: 'center' }); }
}
const paint = start({ view,
  acts: { net: v => { if (+v === chain) return; chain = +v; out = null; error = ''; paint(); }, example: v => { address = EXAMPLES[v][1]; chain = 8453; return check(); }, copy: () => copy(out.address) },
  forms: { check },
  input: e => { if (e.target.id !== 'addr') return; address = e.target.value; if (wrong) { wrong = ''; $('#addr-msg', root).textContent = ''; e.target.removeAttribute('aria-invalid'); } },
});
