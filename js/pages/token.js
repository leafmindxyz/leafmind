// The token page. What it says depends on config.js: ca (the contract) and api (the server for free AI and for the holder allowance).
// The minimum, the allowance and the holding time come from the server itself, so the page cannot promise other numbers. Balances are read from public Base servers, never from ours.
import { CHAINS, rpc, text, units } from '../proof.js';
import { h, when } from '../ui.js';
const $ = s => document.querySelector(s), site = window.SITE ?? {}, scan = CHAINS[8453].explorer;

/* ---------- Settings ---------- */
const ca = /^0x[0-9a-f]{40}$/i.test(site.ca ?? '') && !/^0x0+$/.test(site.ca) ? site.ca : '';
const api = /^https:\/\/[a-z0-9.-]+$/i.test(site.api ?? '') ? site.api : '', x = /^https:\/\/(?:www\.)?((?:x|twitter)\.com\/\w+)\/?$/.exec(site.x ?? '');
const nice = n => { const [whole, part] = n.split('.'); return units(BigInt(whole), 0) + (part ? '.' + part : ''); }, money = n => n.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 4 });
const xlink = x ? `<a href="${h(x[0])}" target="_blank" rel="noopener">${h(x[1])}</a>` : '';
let later = ca ? 'Not announced yet' : 'Announced with the contract address', rules = null, hold = null, coin = 'tokens'; // what the server says: rules are the tiers, once holders are live; hold is the holding time in hours
let free = api ? 'Reading' : '';
const span = n => n ? `${n} hour${n === 1 ? '' : 's'}` : 'None', stay = '. It has to match the one on ';

$('#chip').textContent = ca ? 'On Base' : 'Not launched yet';
const terms = `${api ? '<dt>Free for everyone</dt><dd id="tfree"></dd>' : ''}<dt>Network</dt><dd>Base</dd><dt>Minimum to hold</dt><dd id="tmin"></dd><dt>Holding time</dt><dd id="thold"></dd><dt>Holder allowance</dt><dd id="tusd"></dd>`;
/** Writes the numbers in both places, or that they are not announced. */
function numbers() {
  const first = rules?.[0], min = first && `${nice(first.min_tokens)} ${coin}`, hours = hold === null ? later : span(hold), usd = first && `${money(first.allowance_usd)} of AI use per wallet and day`;
  $('#tmin').textContent = min ?? later; $('#thold').textContent = hours; $('#tusd').textContent = usd ? usd + rules.slice(1).map(t => `, ${money(t.allowance_usd)} from ${nice(t.min_tokens)} ${coin}`).join('') : later; if (api) $('#tfree').textContent = free;
  $('[data-min]').textContent = `Minimum: ${min ?? later.toLowerCase()}`; $('[data-hold]').textContent = `Holding time: ${hours.toLowerCase()}`; $('[data-usd]').textContent = `Holder allowance: ${first ? `${money(first.allowance_usd)} of AI use a day` : later.toLowerCase()}`;
}

/* ---------- Status ---------- */
if (!ca) {
  $('#now').innerHTML = `<h3>Status</h3><p class="say">The token does not exist yet.</p><p>The contract address will be posted here${xlink && ` and on ${xlink}`}. Anything sold under this name before that is not ours.</p>${api ? '<p class="soon">Once the token exists, holders will get a larger daily allowance than the free one.</p>' : ''}<dl class="facts2">${terms}</dl>`;
  $('#cnote').textContent = 'This opens together with the contract address. Until then there is no balance to read.';
} else {
  $('#now').innerHTML = `<h3>Status</h3><p class="say">${api ? 'The token is live.' : 'The token is live. The holder allowance is not open yet.'}</p><p>This is the only contract address of the Leafmind token${xlink && stay + xlink}.</p>
    <div class="addr"><code id="ca">${ca}</code><button class="btn" type="button" id="copy" aria-label="Copy the contract address">Copy</button></div><p class="links"><a href="${scan}/token/${ca}" target="_blank" rel="noopener">Open on BaseScan</a><a href="../features/base-check.html">Look at it in Base Check</a></p>
    <dl class="facts2"><dt>Name</dt><dd id="tname">Reading</dd><dt>Supply</dt><dd id="tsupply">Reading</dd>${terms}</dl><p class="small foot" id="tread" role="status">Asking the public Base servers.</p>`;
  $('#copy').onclick = async e => { const b = e.currentTarget; try { await navigator.clipboard.writeText(ca); b.textContent = 'Copied'; } catch { getSelection().selectAllChildren($('#ca')); b.textContent = 'Selected'; } setTimeout(() => { b.textContent = 'Copy'; }, 1800); };
  $('#caddr').disabled = $('#cgo').disabled = false; $('#tense').textContent = 'The token exists. These steps work once the holder allowance is open too.'; $('#once').textContent = 'once the holder allowance is open, '; $('#wheld').textContent = 'Not yet. The allowance is not open';
}
numbers();

/* ---------- What the server says ---------- */
let gone = false; // the address in the settings is not a token
const server = !api ? Promise.resolve() : (async () => {
  let j; try { j = await (await fetch(`${api}/health`, { signal: AbortSignal.timeout?.(9000) })).json(); } catch { /* described below */ } if (j?.ok !== true) j = null;
  // Free AI and the holder allowance open and close apart from each other. `live` in the answer is about the whole server, so it says nothing about holders.
  const shut = /^(off|setup)$/.test(j?.state), f = !shut && Number.isFinite(j?.free?.allowance_usd) ? j.free : null, on = f?.open === true;
  free = !j ? 'Could not be read' : !f ? 'Closed at the moment' : `${money(f.allowance_usd)} of AI use per browser and day${on ? '' : '. Used up for now'}`;
  $('#wfree').textContent = !j ? 'The server did not answer' : !f ? 'Not at the moment' : on ? `Yes, ${money(f.allowance_usd)} of AI use a day` : 'Used up for now. The app says when it starts again';
  if (j && !f) $('#all').textContent = 'The free AI is closed at the moment. ';
  if (Number.isFinite(j?.hold_hours)) hold = j.hold_hours; else if (!j && ca) later = 'Could not be read';
  if (!ca) { if (on) $('.say').textContent = 'The free AI is open. The token does not exist yet.'; return numbers(); }
  if (gone) return numbers();
  const good = j?.holders === 'live' && String(j.token).toLowerCase() === ca.toLowerCase() && Array.isArray(j.tiers) && j.tiers.length && j.tiers.every(t => /^\d+(\.\d+)?$/.test(t.min_tokens) && Number.isFinite(t.allowance_usd)) && hold !== null;
  if (good) { rules = j.tiers; $('#tense').textContent = 'Three steps, the last one every day.'; $('#chip').textContent = 'Live on Base'; $('#once').textContent = ''; $('#wheld').textContent = `Yes, ${money(rules[0].allowance_usd)} of AI use a day`; } else if (!j) $('#wheld').textContent = 'The server did not answer';
  $('.say').textContent = `The token ${good ? 'and the holder allowance are live.' : !j ? 'is live. The server for the allowance did not answer.' : `is live. The holder allowance is ${shut ? 'closed at the moment' : 'not open yet'}.`}`; numbers();
})();

/* ---------- What Base says ---------- */
const call = async data => (await rpc(8453, 'eth_call', [{ to: ca, data }, 'latest'])).slice(2), num = v => v?.length >= 64 ? BigInt('0x' + v.slice(0, 64)) : null;
let known; // one reading for the whole page; a failed one is tried again with the next check
const token = () => known ??= (async () => {
  if (await rpc(8453, 'eth_getCode', [ca, 'latest']) === '0x') throw Object.assign(new Error('There is no contract at this address on Base.'), { gone: true });
  const [name, symbol, decimals, supply] = await Promise.all(['0x06fdde03', '0x95d89b41', '0x313ce567', '0x18160ddd'].map(d => call(d).catch(e => { if (/could not reach|only one/i.test(e.message)) throw e; return null; }))), d = num(decimals);
  if (d === null || d > 36n || num(supply) === null) throw Object.assign(new Error('The contract at this address does not answer like a token.'), { gone: true });
  return { name: text(name)?.text, symbol: text(symbol)?.text, d: Number(d), supply: num(supply) };
})().catch(e => { known = null; throw e; });
if (ca) token().then(t => {
  $('#tname').textContent = `${t.name || 'No name given'}${t.symbol ? ` (${t.symbol})` : ''}`; $('#tsupply').textContent = units(t.supply, t.d); if (t.symbol) { coin = t.symbol; if (rules) numbers(); }
  $('#tread').textContent = `Name and supply read from Base on ${when(Date.now())}.`;
}, e => { if (e.gone) { gone = true; rules = null; later = 'Not announced yet'; numbers(); $('.say').textContent = 'The address set for this site is not a token.'; $('.say + p').textContent = 'Something is wrong in the settings of this site. Do not use this address until this message is gone.'; $('#tense').textContent = 'These are the steps once the token and the holder allowance are live.'; $('#chip').textContent = 'On Base'; $('#once').textContent = 'once it exists and the holder allowance is open, '; $('#wheld').textContent = 'Not yet. The address set for this site is wrong'; } $('#tname').textContent = $('#tsupply').textContent = 'Could not be read'; $('#tread').textContent = e.gone ? e.message : 'The public Base servers did not answer. Reload the page to try again.'; });

/* ---------- Checking an address ---------- */
let turn = 0; const out = $('#cout'), say = (head, rest = '', kind = '') => { out.innerHTML = `<p class="verdict ${kind}">${head}</p>${rest}`; };
$('#cform').onsubmit = async e => {
  e.preventDefault(); if (!ca) return; const me = ++turn, a = /(?<![0-9a-z])0x[0-9a-f]{40}(?![0-9a-z])/i.exec($('#caddr').value)?.[0];
  if (!a) { say('That is not a wallet address.', '<p class="small">It starts with 0x and has 40 characters after it, 0 to 9 and a to f.</p>', 'bad'); return $('#caddr').focus(); }
  if (a.toLowerCase() === ca.toLowerCase()) return say('That is the token contract itself.', '<p class="small">Paste the address of a wallet that holds the token.</p>');
  say('Reading the balance'); $('#cgo').disabled = true;
  try {
    const [t, raw] = await Promise.all([token(), call('0x70a08231' + a.slice(2).toLowerCase().padStart(64, '0')), server]), has = num(raw); if (me !== turn) return; if (has === null) throw new Error('Base gave no balance for this address.');
    const sym = t.symbol ? ' ' + t.symbol : '', min = rules?.[0].min_tokens, [whole, part = ''] = (min ?? '0').split('.'), need = min ? BigInt(whole + part.slice(0, t.d).padEnd(t.d, '0')) : null, enough = need !== null && has >= need, least = min && nice(min);
    say(need === null ? 'The minimum is not known yet, so this cannot be answered.' : enough ? 'Yes, this wallet holds enough now.' : 'No, this wallet holds less than the minimum.',
      `<dl class="facts2"><dt>Wallet</dt><dd class="mono">${h(a)}</dd><dt>Holds</dt><dd>${h(units(has, t.d) + sym)}</dd>${need === null ? '' : `<dt>Minimum</dt><dd>${h(least + sym)}</dd>${enough ? '' : `<dt>Missing</dt><dd>${h(units(need - has, t.d) + sym)}</dd>`}`}<dt>Read</dt><dd>${when(Date.now())}</dd></dl>${enough && hold ? `<p class="small">It counts once it has held that much for ${span(hold)} without a break. The server checks that when you sign in.</p>` : ''}${enough ? '<p class="row"><a class="btn go" href="../app.html#settings">Open the app and sign</a></p>' : ''}`, enough ? 'good' : '');
  } catch (x) { if (me === turn) say('The balance could not be read.', `<p class="small">${h(x.gone ? x.message : 'The public Base servers did not answer. Wait ten seconds, then check again.')}</p>`, 'bad'); } finally { if (me === turn) $('#cgo').disabled = false; }
};

/* ---------- The day, hour by hour ---------- */
function clock() {
  const n = new Date(), hour = n.getUTCHours(), left = 1440 - hour * 60 - n.getUTCMinutes(), two = v => String(v).padStart(2, '0');
  $('#clock').textContent = `It is ${two(hour)}:${two(n.getUTCMinutes())} UTC now. The next day starts in ${left > 59 ? `${left / 60 | 0} h ` : ''}${left % 60} min.`;
  $('#hours').innerHTML = Array.from({ length: 24 }, (_, i) => `<i class="${i < hour ? 'past' : i === hour ? 'on' : ''}" data-t="${two(i)}:00"></i>`).join('');
}
clock(); setInterval(clock, 20000);

/* ---------- The tree in the header: the Leafmind mark, laid in tiles ---------- */
{
  const cv = $('#tree'), c = cv.getContext('2d'), N = 19, s = cv.width / N, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const mark = new Path2D('M300 40C366 40 420 78 440 132C512 128 572 182 572 250C572 318 516 370 448 370H352V452C352 480 330 500 300 500C270 500 248 480 248 452V370H152C84 370 28 318 28 250C28 182 88 128 160 132C180 78 234 40 300 40Z');
  let seed = 8453; const rnd = () => { seed = Math.imul(seed ^ seed >>> 15, 1 | seed) + 0x6D2B79F5 | 0; return ((seed ^ seed >>> 14) >>> 0) / 4294967296; }, pick = a => a[rnd() * a.length | 0];
  const LEAF = ['#0061fe', '#0a7dff', '#3d9bfd', '#05a9ff', '#2fb4f3', '#a3ccfd', '#1a6fe8'], WARM = ['#ff8a5c', '#ffd34f', '#f49ae0', '#43d9b4'], TRUNK = ['#ff5c00', '#ff7a3d', '#ff8a5c'];
  const tile = trunk => [pick(trunk ? TRUNK : rnd() < .1 ? WARM : LEAF), rnd() < .72 ? pick('ooOSxd') : ''], cells = [];
  for (let r = 0; r < N; r++) for (let q = 0; q < N; q++) { const X = (q + .5) / N * 570 + 15, Y = (r + .5) / N * 570 - 12; if (!c.isPointInPath(mark, X, Y)) continue; const eye = (r === 7 || r === 8) && (q === 7 || q === 11); cells.push({ q, r, eye, trunk: Y > 370, t: eye ? ['#fff', ''] : tile(Y > 370) }); }
  const draw = (o, k = 1) => {
    const X = (o.q + .5) * s, Y = (o.r + .5) * s, m = s * .26 * k, [col, g] = o.t; c.fillStyle = col; c.fillRect(Math.floor(o.q * s), Math.floor(o.r * s), Math.ceil(s), Math.ceil(s)); if (!g) return;
    c.strokeStyle = c.fillStyle = '#fff'; c.lineWidth = s * .085; c.beginPath();
    if (g === 'x') { const n = m * .75; c.moveTo(X - n, Y - n); c.lineTo(X + n, Y + n); c.moveTo(X + n, Y - n); c.lineTo(X - n, Y + n); c.stroke(); } else if (g === 'S') { c.strokeRect(X - m, Y - m, m * 2, m * 2); c.fillRect(X - m * .36, Y - m * .36, m * .72, m * .72); } else if (g === 'd') { c.arc(X, Y, m * .4, 0, 7); c.fill(); } else { c.arc(X, Y, m, 0, 7); c.stroke(); if (g === 'O') { c.beginPath(); c.arc(X, Y, m * .38, 0, 7); c.fill(); } }
  };
  cells.forEach(o => draw(o)); let seen = true; new IntersectionObserver(([e]) => { seen = e.isIntersecting; }).observe(cv);
  if (!still) setInterval(() => {
    if (!seen || document.hidden) return; const o = pick(cells.filter(x => !x.eye)), t0 = performance.now(); o.t = tile(o.trunk);
    const grow = t => { const k = Math.min(1, Math.max(0, t - t0) / 260 + .05); draw(o, k); if (k < 1) requestAnimationFrame(grow); }; requestAnimationFrame(grow);
  }, 520);
}
