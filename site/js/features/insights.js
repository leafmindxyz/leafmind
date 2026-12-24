// Insights: counts what is already saved in this browser. It reads and never writes.
import { allTools, live } from '../engine.js';
import { ls, today } from '../store.js';
import { download, plural } from '../ui.js';
import { $, AI, h, root, S, start } from './kit.js';

const DAY = 864e5, SPANS = { 7: '7 days', 30: '30 days', 90: '90 days', all: 'All' }, FIRST = Date.UTC(2020, 0);
const D = { span: SPANS[ls.get('insights')] ? ls.get('insights') : '30' };
const iso = t => new Date(t).toISOString().slice(0, 10), say = (t, o = { month: 'short', day: 'numeric' }) => new Date(t).toLocaleDateString('en', { ...o, timeZone: 'UTC' }), full = t => say(t, { dateStyle: 'medium' });
const num = n => n.toLocaleString('en'), usd = n => !n ? '$0.00' : n < .0001 ? 'under $0.0001' : `$${n < .01 ? n.toFixed(4) : n.toLocaleString('en', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
const good = at => Number.isFinite(at) && at >= FIRST, KEYS = ['cost', 'runs', 'accepted', 'edited', 'corrected', 'lessons', 'sessions', 'minutes', 'cards'];

/* ---------- Counting ---------- */
function count() {
  const end = Date.parse(today()), cards = S.decks.flatMap(d => d.log ?? []), costs = Object.entries(S.usage).map(([d, usd]) => ({ at: Date.parse(d), usd })).filter(x => x.usd > 0);
  const seen = [S.runs, S.lessons, S.duels, S.focus.log, cards, costs].flatMap(l => l.map(x => x.at)).filter(good), first = seen.length ? Math.floor(seen.reduce((a, b) => Math.min(a, b)) / DAY) * DAY : end;
  const from = D.span === 'all' ? Math.min(first, end) : end - (D.span - 1) * DAY, within = l => l.filter(x => good(x.at) && x.at >= from && x.at < end + DAY);
  const days = Array.from({ length: (end - from) / DAY + 1 }, (_, i) => ({ at: from + i * DAY, ...Object.fromEntries(KEYS.map(k => [k, 0])) })), on = x => days[Math.floor((x.at - from) / DAY)];
  const runs = within(S.runs), lessons = within(S.lessons), duels = within(S.duels);
  for (const x of within(costs)) on(x).cost += x.usd; for (const x of lessons) on(x).lessons++; for (const x of within(cards)) on(x).cards++;
  for (const r of runs) { const d = on(r); d.runs++; if (r.verdict === 'accepted') { d.accepted++; if (r.edited) d.edited++; } else if (r.verdict === 'rejected') d.corrected++; }
  for (const x of within(S.focus.log)) { const d = on(x); d.sessions++; d.minutes += x.min; }
  const sum = Object.fromEntries(KEYS.map(k => [k, days.reduce((n, d) => n + d[k], 0)]));
  return { any: seen.length > 0, from, end, days, sum, runs, lessons, duels };
}
/** Days while they fit, then weeks from Monday, then months. A group never reaches outside the period. */
function group(days) {
  const unit = days.length <= 31 ? 'day' : days.length <= 371 ? 'week' : 'month', key = t => unit === 'day' ? t : unit === 'week' ? Math.floor((t / DAY + 3) / 7) : iso(t).slice(0, 7), out = [];
  for (const d of days) { let g = out.at(-1); if (g?.key !== key(d.at)) out.push(g = { key: key(d.at), at: d.at, ...Object.fromEntries(KEYS.map(k => [k, 0])) }); g.to = d.at; for (const k of KEYS) g[k] += d[k]; }
  for (const g of out) g.name = g.at === g.to ? full(g.at) : `${full(g.at)} to ${full(g.to)}`; return { unit, out };
}

/* ---------- Charts ---------- */
const ceil = (max, whole) => { const p = 10 ** Math.floor(Math.log10(max)), top = p * [1, 2, 4, 6, 8, 10].find(k => k * p >= max * .9999); return whole ? Math.max(2, top) : top; };
function chart(k, title, { unit, out }, fmt, tickFmt, none) {
  const max = Math.max(...out.map(g => g[k])); if (!max) return `<p class="empty">${none}</p>`;
  const top = ceil(max, k !== 'cost'), step = Math.ceil(out.length / 5), n = out.length, best = out.find(g => g[k] === max), active = out.filter(g => g[k]).length, total = out.reduce((s, g) => s + g[k], 0);
  return `<p class="sum" id="s-${k}">${fmt(total)} in total, on ${active} of ${plural(n, unit)}. Highest: ${fmt(max)}, ${best.name}.</p>
  <div class="chart"><div class="plot" role="group" aria-label="${title} by ${unit}. Use the arrow keys to read each ${unit}." aria-describedby="s-${k}">${[1, .5, 0].map(f => `<span class="line ${f ? '' : 'base'}" style="top:${(1 - f) * 100}%" aria-hidden="true"><span>${tickFmt(top * f)}</span></span>`).join('')}
    ${out.map((g, i) => `<button type="button" class="col" id="c-${k}-${i}" tabindex="${i === n - 1 ? 0 : -1}" data-n="${h(g.name)}" data-t="${h(fmt(g[k]))}" aria-label="${h(`${g.name}: ${fmt(g[k])}`)}">${g[k] ? `<i style="height:max(2px,${g[k] / top * 100}%)"></i>` : ''}</button>`).join('')}</div>
    <div class="x" aria-hidden="true">${out.map((g, i) => (n - 1 - i) % step ? '' : `<span style="left:${(i + .5) / n * 100}%">${unit === 'month' ? say(g.at, { month: 'short', year: '2-digit' }) : say(g.at)}</span>`).join('')}</div><div class="tip" aria-hidden="true" hidden><b></b><span></span></div></div>`;
}
const tip = (b, on) => {
  const box = b.closest('.chart'), t = $('.tip', box); t.hidden = !on; if (!on) return; $('b', t).textContent = b.dataset.t; $('span', t).textContent = b.dataset.n;
  const a = box.getBoundingClientRect(), r = b.getBoundingClientRect(), w = t.offsetWidth / 2, x = r.left + r.width / 2 - a.left; t.style.left = `${Math.max(w, Math.min(a.width + 20 - w, x))}px`;
};
const isCol = e => e.target.closest?.('.col'), rest = c => { const f = document.activeElement; if (f?.matches('.col') && c.contains(f)) tip(f, true); };
root.addEventListener('pointerover', e => { const b = isCol(e); if (b) tip(b, true); }); root.addEventListener('pointerout', e => { const b = isCol(e); if (b) { tip(b, false); rest(b.closest('.chart')); } });
root.addEventListener('focusin', e => { const b = isCol(e); if (!b) return; for (const c of b.parentElement.querySelectorAll('.col')) c.tabIndex = c === b ? 0 : -1; tip(b, true); }); root.addEventListener('focusout', e => { const b = isCol(e); if (b) tip(b, false); });
root.addEventListener('keydown', e => {
  const b = isCol(e); if (!b) return; if (e.key === 'Escape') return tip(b, false); const all = [...b.parentElement.querySelectorAll('.col')], i = all.indexOf(b), to = { ArrowLeft: i - 1, ArrowRight: i + 1, Home: 0, End: all.length - 1 }[e.key];
  if (to === undefined) return; e.preventDefault(); all[Math.max(0, Math.min(all.length - 1, to))].focus();
});

/* ---------- Tables ---------- */
const table = (label, heads, rows) => `<div class="scroll" tabindex="0" role="region" aria-label="${label}"><table class="tab"><thead><tr>${heads.map(([t, n]) => `<th scope="col"${n ? ' class="num"' : ''}>${t}</th>`).join('')}</tr></thead><tbody>${rows.map(r => `<tr>${r.map((c, i) => i ? `<td${heads[i][1] ? ' class="num"' : ''}>${c}</td>` : `<th scope="row">${c}</th>`).join('')}</tr>`).join('')}</tbody></table></div>`;
const modelName = m => AI.MODELS[m]?.split(',')[0] ?? (m || 'Not recorded');

function byTool({ runs, lessons }) {
  const known = Object.fromEntries(allTools().map(t => [t.id, t])), T = {}, of = i => T[known[i] ? i : ''] ??= { id: known[i] ? i : '', runs: 0, accepted: 0, edited: 0, corrected: 0, lessons: 0 };
  for (const r of runs) { const t = of(r.tool); t.runs++; if (r.verdict === 'accepted') { t.accepted++; if (r.edited) t.edited++; } else if (r.verdict === 'rejected') t.corrected++; } for (const l of lessons) of(l.tool).lessons++;
  const rows = Object.values(T).sort((a, b) => !a.id - !b.id || b.runs - a.runs), need = rows.filter(t => t.id).sort((a, b) => b.corrected + b.edited - a.corrected - a.edited)[0], name = t => t.id ? h(known[t.id].name) : 'Deleted tool', fixes = t => t.corrected + t.edited;
  if (!rows.length) return '<p class="empty">No tool was used in this period. <a href="../app.html#studio">Open Studio</a> to use one.</p>';
  return `<p class="small">${need && fixes(need) ? `${name(need)} needed the most changes: ${fixes(need)} of ${plural(need.runs, 'run')}.` : 'No answer was edited or corrected in this period.'} Edited answers are part of the accepted ones.</p>
    ${table('Results by tool', [['Tool'], ['Runs', 1], ['Accepted', 1], ['Edited', 1], ['Corrected', 1], ['Lessons', 1], ['Version in use', 1], ['Next step']], rows.map(t => [name(t), t.runs, t.accepted, t.edited, t.corrected, t.lessons, t.id ? live(t.id)?.v ?? '–' : '–', !t.id ? '–' : fixes(t) || t.lessons ? `<a href="../app.html#evolve" aria-label="Teach it: ${name(t)}">Teach it</a>` : `<a href="../app.html${t.id === 'ui' ? '#build' : `?tool=${encodeURIComponent(t.id)}#studio`}" aria-label="Open ${name(t)}">Open</a>`]))}`;
}
const byModel = runs => { const n = {}; for (const r of runs) n[r.model ?? ''] = (n[r.model ?? ''] ?? 0) + 1; return table('Runs by model', [['Model'], ['Runs', 1], ['Share', 1]], Object.entries(n).sort((a, b) => b[1] - a[1]).map(([m, c]) => [h(modelName(m)), c, `${Math.round(c / runs.length * 100)}%`])); };
function byDuel(duels) {
  const M = {}; for (const d of duels) d.models.forEach((m, i) => { if ((d.by?.[i] ?? m) !== m) return; const x = M[m] ??= { n: 0, won: 0, tie: 0, usd: [], ms: [] }; x.n++; if (d.winner === 'tie') x.tie++; else if (d.pick == null ? d.winner === m : d.pick === i) x.won++; for (const k of ['usd', 'ms']) if (Number.isFinite(d[k]?.[i])) x[k].push(d[k][i]); });
  const avg = l => l.reduce((a, b) => a + b, 0) / l.length;
  return table('Model Compare results', [['Model'], ['Compared', 1], ['Won', 1], ['Ties', 1], ['Average cost', 1], ['Average time', 1]], Object.entries(M).sort((a, b) => b[1].won - a[1].won).map(([m, x]) => [h(modelName(m)), x.n, x.won, x.tie, x.usd.length ? usd(avg(x.usd)) : '–', x.ms.length ? `${(avg(x.ms) / 1000).toFixed(1)} s` : '–']));
}
const HEADS = { cost: 'Cost', runs: 'Runs', accepted: 'Accepted', edited: 'Edited', corrected: 'Corrected', lessons: 'Lessons', sessions: 'Focus sessions', minutes: 'Focus minutes', cards: 'Cards reviewed' };
const dayRows = days => table('Daily numbers', [['Day (UTC)'], ...Object.values(HEADS).map(t => [t, 1])], days.filter(d => KEYS.some(k => d[k])).reverse().map(d => [full(d.at), ...KEYS.map(k => k === 'cost' ? usd(d[k]) : num(d[k]))]));

/* ---------- The page ---------- */
const seg = () => `<div class="seg" role="group" aria-label="Period">${Object.entries(SPANS).map(([k, t]) => `<button type="button" id="p-${k}" data-act="span" data-v="${k}" data-free aria-pressed="${D.span === k}">${t}</button>`).join('')}</div>`;
function view() {
  const c = count(), s = c.sum;
  if (!c.any) return `<div class="pad"><div class="start"><h2>There is nothing to count yet</h2><p>Your numbers appear here after you use a tool, review some cards or finish a focus session in this browser. Work done in another browser is not counted.</p><div class="row"><a class="btn go" href="../app.html#studio">Open Studio</a><a class="btn" href="focus-timer.html">Start a focus session</a><a class="btn" href="study-cards.html">Review study cards</a></div></div></div>`;
  const judged = s.accepted + s.corrected, clean = s.accepted - s.edited, g = group(c.days), quiet = !KEYS.some(k => s[k]) && !c.duels.length;
  const top = `<div class="top">${seg()}${quiet ? '' : '<button type="button" class="btn" id="csv" data-act="csv" data-free>Export CSV</button>'}</div><p class="small span">${full(c.from)} to ${full(c.end)}, in UTC days. An answer counts on the day it was made.</p>`;
  if (quiet) return `<div class="pad">${top}<div class="start"><h2>Nothing in this period</h2><p>You have older numbers. Choose a longer period, or All, to see them.</p></div></div>`;
  const tile = (v, t, more = '') => `<div><b>${v}</b><span>${t}${more && `<br>${more}`}</span></div>`, tick = n => num(n), money = n => !n ? '$0' : `$${Number.isInteger(n) ? num(n) : n >= .01 ? n.toFixed(2) : +n.toPrecision(2)}`, count1 = w => n => `${num(n)} ${n === 1 ? w : w + 's'}`;
  return `<div class="pad">${top}<div class="stats">${tile(usd(s.cost), 'AI cost, estimated')}${tile(num(s.accepted), 'Accepted answers', `of ${plural(s.runs, 'run')}`)}${tile(judged ? `${Math.round(clean / judged * 100)}%` : '–', 'Accepted without edits', judged ? `${clean} of ${judged} judged` : 'no answer judged yet')}${tile(num(s.lessons), 'Lessons')}${tile(num(s.minutes), 'Focus minutes', plural(s.sessions, 'session'))}${tile(num(s.cards), 'Cards reviewed')}</div>
  <section class="part"><h2>Cost by ${g.unit}</h2>${chart('cost', 'Estimated AI cost', g, usd, money, 'No AI cost in this period.')}<p class="small" style="margin-top:12px">Estimated from token counts and list prices. The bill in your Claude Console is what counts. <a href="cost-planner.html">Plan a job</a></p></section>
  <section class="part"><h2>Activity by ${g.unit}</h2><p class="small">Each chart has its own scale.</p><div class="trio"><div><h3>AI answers</h3>${chart('runs', 'AI answers', g, count1('answer'), tick, 'No answers in this period. <a href="../app.html#studio">Open Studio</a>')}</div><div><h3>Focus minutes</h3>${chart('minutes', 'Focus minutes', g, count1('minute'), tick, 'No focus sessions in this period. <a href="focus-timer.html">Start one</a>')}</div><div><h3>Cards reviewed</h3>${chart('cards', 'Cards reviewed', g, count1('card'), tick, 'No cards reviewed in this period. <a href="study-cards.html">Review some</a>')}</div></div>
    <details class="rows" id="rows" style="margin-top:20px"><summary>Read the daily numbers as a table</summary>${dayRows(c.days)}</details></section>
  <section class="part"><h2>By tool</h2>${byTool(c)}</section>
  ${c.runs.length ? `<section class="part"><h2>By model</h2>${byModel(c.runs)}</section>` : ''}
  ${c.duels.length ? `<section class="part"><h2>Model Compare</h2><p class="small">${plural(c.duels.length, 'comparison')} that you judged. <a href="model-compare.html">Compare again</a></p>${byDuel(c.duels)}</section>` : ''}</div>`;
}
const cell = v => { const s = String(v), t = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s; return /[",\r\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t; };
const paint = start({
  view,
  acts: {
    span: v => { D.span = v; ls.set('insights', v); paint(); },
    csv: () => { const c = count(), rows = [['Day (UTC)', 'Estimated cost (USD)', ...KEYS.slice(1).map(k => HEADS[k])], ...c.days.map(d => [iso(d.at), +d.cost.toFixed(6), ...KEYS.slice(1).map(k => d[k])])]; download(`leafmind-insights-${iso(c.from)}-to-${iso(c.end)}.csv`, rows.map(r => r.map(cell).join(',')).join('\r\n') + '\r\n', 'text/csv'); },
  },
});
document.addEventListener('visibilitychange', () => { if (!document.hidden && root.innerHTML) paint(); });
