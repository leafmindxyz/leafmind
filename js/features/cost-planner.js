// Cost Planner: what a job costs on each model, from list prices and the same cache rules as count() in ai.js.
import { copy, h, $, start } from './kit.js';
import { MODELS, PRICE } from '../ai.js';
import { ls } from '../store.js';
import { when } from '../ui.js';

const IDS = Object.keys(MODELS), name = m => MODELS[m].split(',')[0], WRITE = 1.25, SEARCH = .01, CONTEXT = 1e6, MAX_OUT = 128e3, MIN_CACHE = 512;
const int = n => Math.round(n).toLocaleString('en'), many = n => n.toLocaleString('en', { maximumFractionDigits: 2 }), runs = n => `${many(n)} ${n === 1 ? 'run' : 'runs'}`;
const money = n => { if (!n) return '$0.00'; if (n < 1e-6) return 'under $0.000001'; const d = n >= 1e3 ? 0 : n >= 1 ? 2 : Math.max(2, 2 - Math.floor(Math.log10(n))); return '$' + n.toLocaleString('en', { minimumFractionDigits: Math.min(2, d), maximumFractionDigits: d }); };

/** key: [label, hint, lowest, highest, whole number, value when left empty (null: must be filled in)] */
const F = {
  input: ['Input tokens per run', 'Everything you send: instructions, documents and the question.', 0, 1e9, true, 0],
  output: ['Output tokens per run', 'The answer. The thinking a model does first is billed as output too.', 0, 1e9, true, 0],
  search: ['Web searches per run', '$0.01 each. The pages found also count as input tokens.', 0, 1000, false, 0],
  perDay: ['Runs per day', 'On a day when the job runs.', .01, 1e8, false, null],
  days: ['Days per month', 'From 1 to 31. A year is twelve of these months.', 1, 31, true, null],
  repeat: ['Input that repeats, in percent', 'The part that is identical in every run and comes first, such as instructions or a manual.', 0, 100, false, 0],
  share: ['Runs that share one cached copy', 'A copy lasts about five minutes after its last use. Enter 1 if runs are further apart.', 1, 1e8, true, 1],
  budget: ['Monthly budget in US dollars (optional)', '', 0, 1e12, false, null],
};
const SETS = { chat: ['Short chat reply', { input: 800, output: 300, perDay: 50, days: 30 }], report: ['Summarise a report', { input: 12000, output: 900, perDay: 5, days: 22 }], daily: ['Daily routine', { input: 6000, output: 1200, search: 3, perDay: 1, days: 30 }], inbox: ['Support inbox', { input: 6000, output: 400, perDay: 200, days: 30, repeat: 80, share: 10 }] };
const BLANK = { input: '', output: '', search: '0', perDay: '1', days: '30', repeat: '0', share: '1', budget: '' };
const old = (() => { try { return JSON.parse(ls.get('cost-plan') ?? '{}') ?? {}; } catch { return {}; } })();
const D = { v: Object.fromEntries(Object.keys(BLANK).map(k => [k, typeof old[k] === 'string' ? old[k].slice(0, 20) : BLANK[k]])), sample: '' };
const keep = () => ls.set('cost-plan', JSON.stringify(D.v)), CHARS = 2.7, guess = () => Math.ceil(D.sample.length / CHARS);

/** Reads one box: { n } or { bad }. Commas and spaces are fine between thousands, but 1,5 is not read as 15. */
function read(k) {
  const [, , lo, hi, whole, empty] = F[k], raw = D.v[k].trim(), s = /^\d{1,3}([,\s]\d{3})+(\.\d*)?$/.test(raw) ? raw.replace(/[,\s]/g, '') : raw; if (!s) return empty == null && k !== 'budget' ? { bad: 'Enter a number.' } : { n: empty };
  const n = Number(s); if (!/^\d*\.?\d+$|^\d+\.$/.test(s) || !isFinite(n)) return { bad: whole ? 'Use digits only, such as 1200.' : 'Use digits, and a point for decimals, such as 2.5.' };
  if (n < lo || n > hi) return { bad: `Enter a number from ${many(lo)} to ${many(hi)}.` }; if (whole && n % 1) return { bad: 'Use a whole number.' }; return { n };
}
/** The cost of one run on model m, with and without a shared cached copy. */
function price(m, p) {
  const haiku = /haiku/.test(m), [i, o] = haiku && p.input > 1e5 ? [.5, 2.5] : PRICE[m], again = p.input * p.repeat / 100, n = Math.min(p.share, Math.max(1, Math.floor(p.perDay)));
  const rest = (p.output * o) / 1e6 + p.search * SEARCH, plain = p.input * i / 1e6 + rest, cached = again < MIN_CACHE ? plain : (p.input - again + again * (WRITE + (n - 1) * (haiku ? .1 : .05)) / n) * i / 1e6 + rest;
  const run = Math.min(plain, cached), day = run * p.perDay, month = day * p.days; return { m, run, day, month, year: month * 12, plain: plain * p.perDay * p.days, saves: (plain - run) * p.perDay * p.days, long: haiku && p.input > 1e5, again, n };
}
function plan() {
  const p = {}, bad = {}; for (const k in F) { const r = read(k); if (r.bad) bad[k] = r.bad; else p[k] = r.n; }
  if (Object.keys(bad).length) return { bad }; if (!p.input && !p.output && !p.search) return { bad, empty: true };
  const rows = IDS.map(m => price(m, p)), low = Math.min(...rows.map(r => r.run)), best = rows.filter(r => r.run - low < 1e-12); return { bad, p, rows, best };
}
const cheapest = ({ rows, best }) => { if (best.length > 1) return `${best.length === rows.length ? 'All three models cost' : best.map(r => name(r.m)).join(' and ') + ' cost'} the same for this job: ${money(best[0].month)} a month.`; const top = rows.reduce((a, b) => b.month > a.month ? b : a); return `${name(best[0].m)} is the cheapest: ${money(best[0].month)} a month. ${name(top.m)} is the most expensive: ${money(top.month)} a month.`; };
function caching({ p, rows }) {
  const [{ again, n }] = rows; if (!p.repeat) return ['No repeated input is entered, so caching saves nothing here.'];
  if (again < MIN_CACHE) return [`The repeated part is about ${int(again)} tokens. Below about ${MIN_CACHE} tokens nothing is cached, so the full price is used.`];
  const out = p.share > n ? [`You have ${runs(p.perDay)} a day, so at most ${int(n)} can share one copy.`] : [];
  if (!rows.some(r => r.saves > 1e-12)) return [...out, 'Saving a copy costs 25% more than normal input, and here it is not used again. The full price is cheaper, so the plan leaves caching off.'];
  return [...out, ...rows.map(r => `${name(r.m)}: saves ${money(r.saves)} a month, ${Math.round(r.saves / r.plain * 100)}% less than ${money(r.plain)} without caching.`)];
}
const fits = ({ p, rows }) => rows.map(r => { const n = Math.floor(p.budget / (r.run * p.days) + 1e-9), all = Math.floor(p.budget / r.run + 1e-9); return `${name(r.m)}: ${n ? `${runs(n)} per day` : all ? `less than one run per day, ${runs(all)} a month` : 'not even one run'}. ${r.month <= p.budget + 1e-9 ? 'Your plan fits.' : `Your plan is ${money(r.month - p.budget)} a month over.`}`; });
const warnings = ({ p, rows }) => [p.input + p.output > CONTEXT && `Input plus output is ${int(p.input + p.output)} tokens. That is over the limit of 1,000,000 tokens for one run, so this run would fail. Split the job into smaller parts.`, p.output > MAX_OUT && `One answer can have at most ${int(MAX_OUT)} output tokens. Split the job into smaller parts.`, rows.some(r => r.long) && 'Claude Haiku 5.5 has a higher price for input over 100,000 tokens: $0.50 in and $2.50 out per million. It is used here.'].filter(Boolean);
const list = a => `<ul class="cp-lines">${a.map(t => `<li>${h(t)}</li>`).join('')}</ul>`;

function result(x = plan()) {
  if (x.empty) return '<p class="empty">Paste a typical text, type the input and output tokens, or load an example above. The comparison appears here.</p>';
  if (!x.rows) return '<p class="empty">Correct the marked numbers above to see the comparison.</p>';
  const top = Math.max(...x.rows.map(r => r.month)), one = x.best.length === 1 && x.best[0], cell = (t, v) => `<td class="num" data-l="${t}">${money(v)}</td>`, warn = warnings(x);
  return `${warn.length ? `<div class="cp-warn">${warn.map(t => `<p>${h(t)}</p>`).join('')}</div>` : ''}<p class="cp-best">${h(cheapest(x))}</p>
    <table class="tab cp-tab"><caption class="vh">Estimated cost for each model</caption><thead><tr><th scope="col">Model</th><th scope="col" class="num">Per run</th><th scope="col" class="num">Per day</th><th scope="col" class="num">Per month</th><th scope="col" class="num">Per year</th></tr></thead><tbody>${x.rows.map(r => `<tr><th scope="row">${h(name(r.m))}${r === one ? ' <span class="tag good">Cheapest</span>' : ''}</th>${cell('Per run', r.run)}${cell('Per day', r.day)}${cell('Per month', r.month)}${cell('Per year', r.year)}</tr>`).join('')}</tbody></table>
    <h3>Cost per month</h3><ul class="cp-bars">${x.rows.map(r => `<li><span>${h(name(r.m))}</span><i aria-hidden="true" style="--w:${top ? r.month / top * 100 : 0}%"></i><b>${money(r.month)}</b></li>`).join('')}</ul>
    <div class="cols2 cp-more"><section><h3>What caching saves</h3>${list(caching(x))}</section><section><h3>What your budget covers</h3>${x.p.budget == null ? '<p class="small">Enter a monthly budget above to see how many runs per day fit.</p>' : list(fits(x))}</section></div>
    <div class="row"><button type="button" class="btn" id="copy" data-act="copy">Copy as text</button></div>`;
}
const count = () => D.sample ? `${int(D.sample.length)} characters, about ${int(guess())} tokens.${D.v.input === String(guess()) ? ' Filled in below.' : ' The number below was changed by hand.'}` : 'About 2.7 characters make one token in English on these models. The text stays on this page and is not saved.';
const box = (k, bad) => { const [label, hint] = F[k]; return `<div class="cp-f"><label for="f-${k}">${label}</label><input type="text" inputmode="${F[k][4] ? 'numeric' : 'decimal'}" autocomplete="off" maxlength="20" id="f-${k}" data-k="${k}" value="${h(D.v[k])}" aria-describedby="e-${k} n-${k}" ${bad[k] ? 'aria-invalid="true"' : ''}><p class="bad small" id="e-${k}">${bad[k] ?? ''}</p><p class="small" id="n-${k}">${hint}</p></div>`; };
const view = () => {
  const x = plan(), f = k => box(k, x.bad);
  return `<div class="two"><div><h2>One run</h2><p class="small" id="ex-l">Load an example. The numbers are only a starting point:</p><div class="seg cp-seg" role="group" aria-labelledby="ex-l">${Object.entries(SETS).map(([k, [t]]) => `<button type="button" id="ex-${k}" data-act="set" data-v="${k}">${t}</button>`).join('')}</div>
      <label for="sample">Paste a typical input (optional)</label><textarea id="sample" aria-describedby="count" placeholder="The text you would send in one run">${h(D.sample)}</textarea><p class="small" id="count">${count()}</p>
      <div class="cp-pair">${f('input')}${f('output')}</div>${f('search')}</div>
    <div><h2>How often</h2><div class="cp-pair">${f('perDay')}${f('days')}</div><h2 class="cp-h">Repeated text</h2>${f('repeat')}${f('share')}<h2 class="cp-h">Budget</h2>${f('budget')}<button type="button" class="link" id="clear" data-act="clear">Clear all numbers</button></div></div>
  <div class="pad cp-out"><h2>Estimated cost</h2><p class="small">This is an estimate from the list prices known to this version of Leafmind, not a bill. Taxes and discounts are not included. Check <a href="https://claude.com/pricing" target="_blank" rel="noopener">claude.com/pricing</a> before a big job.</p><div id="result">${result(x)}</div></div>`;
};
/** Updates everything except the boxes, so typing is never disturbed. */
function refresh() {
  const x = plan(); keep(); $('#count').textContent = count(); $('#result').innerHTML = result(x);
  for (const k in F) { $('#e-' + k).textContent = x.bad[k] ?? ''; $('#f-' + k).toggleAttribute('aria-invalid', !!x.bad[k]); if (x.bad[k]) $('#f-' + k).setAttribute('aria-invalid', 'true'); }
}
function text() {
  const x = plan(), { p } = x; if (!x.rows) throw new Error('Enter the numbers first.');
  return [`Leafmind cost estimate, ${when(Date.now())}`, '', `One run: ${int(p.input)} input tokens, ${int(p.output)} output tokens, ${many(p.search)} web searches`, `How often: ${runs(p.perDay)} per day, ${p.days} days per month`, `Repeated input: ${many(p.repeat)}%, ${int(p.share)} ${p.share === 1 ? 'run' : 'runs'} per cached copy`, '', ...x.rows.map(r => `${name(r.m)}: ${money(r.run)} per run, ${money(r.day)} per day, ${money(r.month)} per month, ${money(r.year)} per year`), '', cheapest(x), '', 'Caching', ...caching(x), ...(p.budget != null ? ['', `Budget of ${money(p.budget)} a month`, ...fits(x)] : []), ...(warnings(x).length ? ['', ...warnings(x)] : []), '', 'An estimate from list prices, not a bill. Current prices: https://claude.com/pricing'].join('\n');
}
const fill = v => { D.sample = $('#sample').value = ''; const budget = D.v.budget; D.v = { ...BLANK, ...v, budget: v ? budget : '' }; for (const k in F) $('#f-' + k).value = D.v[k] = String(D.v[k]); refresh(); };
start({
  view, acts: { set: k => fill(SETS[k][1]), clear: () => fill(), copy: () => copy(text()) },
  input({ target: t }) { if (t.id === 'sample') { D.sample = t.value; $('#f-input').value = D.v.input = t.value ? String(guess()) : ''; } else if (t.dataset.k) D.v[t.dataset.k] = t.value; else return; refresh(); },
});
