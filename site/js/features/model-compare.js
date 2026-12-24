// Model Compare: one question, two models, one choice. The score lives in S.duels.
import { AI, copy, h, keyless, S, save, start, $ } from './kit.js';
import { id } from '../store.js';
import { md, plural, sure, when } from '../ui.js';

const IDS = Object.keys(AI.MODELS), name = m => AI.MODELS[m]?.split(',')[0] ?? m, now = AI.model(), at = IDS.indexOf(now);
/** The API may answer with a dated model id; this brings it back to the one we know. */
const known = m => IDS.find(k => m === k || m?.startsWith(k + '-')) ?? m;
const money = n => { if (!n) return '$0.00'; if (n < 1e-6) return 'under $0.000001'; return '$' + n.toLocaleString('en', { minimumFractionDigits: 2, maximumFractionDigits: n < 1 ? Math.max(2, 2 - Math.floor(Math.log10(n))) : 2 }); };
const secs = ms => (ms / 1000).toFixed(1) + ' s', AB = ['A', 'B'];
/** Form state, and `run`: the comparison on screen. A side is { as, state, text, usd, ms, by, error }. */
const D = { m: [now, IDS[at + 1] ?? IDS[at - 1]], q: '', system: '', blind: true, run: null, error: '' };
let stopper = null;

const busy = () => !!D.run?.sides.some(s => s.state === 'wait'), done = r => r.sides.every(s => s.state === 'done'), open = r => !r.blind || r.picked != null || !busy() && !done(r), swapped = s => s.by && s.by !== s.as;
const label = (r, i) => open(r) ? `<span class="small">Answer ${AB[i]}</span>${h(name(r.sides[i].as))}` : `Answer ${AB[i]}`;

function side(i) {
  const r = D.run, s = r.sides[i], show = open(r);
  const state = s.state === 'wait' ? `<p class="step">${s.text ? 'Writing' : 'Thinking'}</p>` : s.state === 'fail' ? `<p class="bad">${h(s.error)}${s.code === 'no_key' ? ' <a href="../app.html#settings">Open Settings</a>' : ''}</p>` : `<p><button type="button" class="link" id="copy-${i}" data-act="copy" data-v="${i}">Copy answer ${AB[i]}</button></p>`;
  const cost = !show || s.state !== 'done' ? '' : `<dl class="mc-cost"><div><dt>Time</dt><dd>${secs(s.ms)}</dd></div><div><dt>Estimated cost</dt><dd>${money(s.usd)}</dd></div></dl>`;
  const other = show && swapped(s) ? `<p class="mc-swap small"><b>${h(name(s.by))} wrote this answer.</b> ${h(name(s.as))} declined the question, so the Claude service passed it on. It does not count as a win for ${h(name(s.as))}. The cost counts what each of the two wrote, at its own price.</p>` : '';
  return `<h3 id="side-h-${i}">${label(r, i)}</h3><div class="md">${s.text ? md(s.text) : ''}</div>${state}${cost}${other}`;
}
function verdict() {
  const r = D.run; if (busy()) return '';
  if (!done(r)) return `<div class="judge"><h3 id="verdict-h" tabindex="-1">${r.stopped ? 'You stopped this comparison' : 'This comparison is not scored'}</h3><p>${r.stopped ? 'Nothing was added to the score. The part that was already written can still be billed.' : 'Two complete answers are needed to choose. Fix the problem above, then press Compare again.'}</p></div>`;
  if (r.picked == null) return `<div class="judge"><h3 id="verdict-h" tabindex="-1">Which answer is better?</h3><p class="small">${r.blind ? 'The names, times and costs appear after you choose.' : 'Your choice is added to the score.'}</p><div class="row"><button type="button" class="btn" id="pick-a" data-act="pick" data-v="0">A is better</button><button type="button" class="btn" id="pick-b" data-act="pick" data-v="1">B is better</button><button type="button" class="btn" id="pick-tie" data-act="pick" data-v="tie">About the same</button></div></div>`;
  const s = r.sides[r.picked]; return `<div class="judge"><h3 id="verdict-h" tabindex="-1">${s ? `You chose answer ${AB[r.picked]}, by ${h(name(s.by))}` : 'You called it a tie'}</h3><p>${s && swapped(s) ? `Saved, but not as a win for ${h(name(s.as))}, because another model answered.` : 'Saved to your score below.'}</p></div>`;
}
const duel = () => !D.run ? '' : `<h3 class="mc-q"><span class="small">Your question</span>${h(D.run.q)}</h3><div class="mc-pair">${[0, 1].map(i => `<section id="side-${i}" aria-labelledby="side-h-${i}">${side(i)}</section>`).join('')}</div>${verdict()}`;

/* ---------- The score ---------- */
/** Only answers a model wrote itself count for it. */
function score(m) {
  let wins = 0, ties = 0, n = 0, ms = 0, usd = 0;
  for (const d of S.duels) { const i = d.models.findIndex((x, k) => x === m && (d.by?.[k] ?? x) === m); if (i < 0) continue; n++; ms += d.ms[i]; usd += d.usd[i]; if (d.winner === 'tie') ties++; else if (d.pick == null ? d.winner === m : d.pick === i) wins++; }
  return { m, wins, ties, n, ms: ms / n, usd: usd / n };
}
function board() {
  if (!S.duels.length) return '<h2>Your score</h2><p class="empty">No comparisons yet. Ask a question above and choose the better answer. Your score starts here.</p>';
  const rows = [...new Set([...IDS, ...S.duels.flatMap(d => d.models)])].map(score).sort((a, b) => b.wins - a.wins || b.n - a.n), last = [...S.duels].sort((a, b) => b.at - a.at).slice(0, 10), cell = (t, v) => `<td class="num" data-l="${t}">${v}</td>`;
  return `<h2>Your score</h2><table class="tab mc-tab"><thead><tr><th scope="col">Model</th><th scope="col" class="num">Wins</th><th scope="col" class="num">Ties</th><th scope="col" class="num">Comparisons</th><th scope="col" class="num">Average time</th><th scope="col" class="num">Average cost</th></tr></thead><tbody>${rows.map(r => `<tr><th scope="row">${h(name(r.m))}</th>${cell('Wins', r.wins)}${cell('Ties', r.ties)}${cell('Comparisons', r.n)}${cell('Average time', r.n ? secs(r.ms) : '–')}${cell('Average cost', r.n ? money(r.usd) : '–')}</tr>`).join('')}</tbody></table>
    <p class="small mc-note">Costs are estimates. ${S.duels.some(d => d.by) ? 'Answers that another model wrote after a decline are left out. ' : ''}A few comparisons can mislead; ten or more on the same kind of work say more.</p>
    <h2 class="mc-last">Last ${last.length === 1 ? 'question' : plural(last.length, 'question')}</h2><ul class="list">${last.map(d => `<li><div><b class="mc-line">${h(d.question)}</b><span class="small">${d.winner === 'tie' ? `Tie between ${h(d.models.map(name).join(' and '))}` : `Better: ${h(name(d.winner))}${d.pick != null && d.winner !== d.models[d.pick] ? `, in place of ${h(name(d.models[d.pick]))}` : ''}. Compared: ${h(d.models.map(name).join(' and '))}`}. ${when(d.at)}</span></div><button type="button" class="link" id="del-${h(d.id)}" data-act="drop" data-v="${h(d.id)}" aria-label="Delete the question: ${h(d.question.slice(0, 60))}">Delete</button></li>`).join('')}</ul>`;
}

const choose = i => `<div><label for="m${i}">${i ? 'Second' : 'First'} model</label><select id="m${i}">${IDS.map(k => `<option value="${k}" ${k === D.m[i] ? 'selected' : ''}>${h(AI.MODELS[k])}</option>`).join('')}</select></div>`;
/** The free AI has one model, so there is nothing to compare with it. */
const alone = () => AI.served() ? '<p class="keyless"><b>Comparing two models needs your own Claude API key.</b> <a href="../app.html#settings">Add it in Settings</a><span class="small">The free AI has only one model.</span></p>' : keyless();
const view = () => `${alone()}<div class="pad"><form data-form="ask"><div class="cols2 mc-models">${choose(0)}${choose(1)}</div>
  <label for="q">Your question</label><textarea id="q" placeholder="Write a task you do often, with the text it needs" aria-describedby="q-err">\n${h(D.q)}</textarea><p id="q-err" class="bad" role="alert">${h(D.error)}</p>
  <label for="system">Style for both answers (optional)</label><input type="text" id="system" placeholder="Short and plain, for a customer" value="${h(D.system)}">
  <div class="row"><label class="switch" for="blind"><input type="checkbox" id="blind" ${D.blind ? 'checked' : ''}>Blind mode: hide the names until I choose</label></div>
  <div class="row"><button class="btn go" id="run" ${!AI.key() || busy() ? 'disabled' : ''}>Compare</button><button type="button" class="btn" id="stop" data-act="stop" ${busy() ? '' : 'hidden'}>Stop</button><span class="small">Two answers, paid on your own key.</span></div></form>
  <p id="now" class="vh" role="status"></p><div id="duel" class="mc-duel">${duel()}</div></div><div class="pad mc-board" id="board">${board()}</div>`;

const say = t => { const e = $('#now'); if (e) e.textContent = t; }, draw = () => { $('#duel').innerHTML = duel(); };
const focus = i => document.getElementById(i)?.focus({ preventScroll: true });

async function ask() {
  if (busy()) return; const q = D.q.trim(); D.error = q ? '' : 'Write a question first.'; $('#q-err').textContent = D.error; if (!q) return focus('q');
  const models = [...D.m]; if (D.blind && Math.random() < .5) models.reverse();
  const r = D.run = { q, blind: D.blind, picked: null, stopped: false, sides: models.map(as => ({ as, state: 'wait', text: '' })) }, system = D.system.trim() || undefined, { signal } = stopper = new AbortController();
  draw(); say('Both models are answering.'); $('#stop').hidden = false; focus('stop');
  let due = 0; const later = i => { r.sides[i].dirty = true; due ||= setTimeout(() => { due = 0; r.sides.forEach((s, k) => { if (s.dirty) { s.dirty = false; const e = $('#side-' + k); if (e) e.innerHTML = side(k); } }); }, 90); };
  await Promise.all(r.sides.map(async (s, i) => {
    const t0 = performance.now();
    try { const a = await AI.text({ system, content: q, as: s.as, signal, onText: t => { s.text += t; later(i); } }); Object.assign(s, { state: 'done', text: a.text, usd: a.usd, by: known(a.model) ?? s.as }); }
    catch (e) { Object.assign(s, { state: 'fail', error: e.message || 'This answer did not arrive. Try again.', code: e.code, ...(e.code === 'refused' && { text: '' }) }); r.stopped ||= e.code === 'stopped'; }
    s.ms = performance.now() - t0; later(i); if (busy()) say(`Answer ${AB[i]} ${s.state === 'done' ? 'is ready' : 'failed'}. The other one is still being written.`);
  }));
  clearTimeout(due); const had = document.activeElement?.id === 'stop' || document.activeElement === document.body; draw(); $('#stop').hidden = true; $('#run').disabled = !AI.key();
  say(done(r) ? 'Both answers are ready. Choose the better one.' : 'The comparison ended without two answers.'); if (had) focus('verdict-h');
}

const acts = {
  stop: () => stopper?.abort(),
  copy: i => copy(D.run.sides[i].text),
  async pick(v) {
    const r = D.run; if (r.picked != null || !done(r)) return; r.picked = v;
    const d = { id: id(), at: Date.now(), question: r.q, models: r.sides.map(s => s.as), usd: r.sides.map(s => s.usd), ms: r.sides.map(s => Math.round(s.ms)), winner: v === 'tie' ? 'tie' : r.sides[v].by, ...(v !== 'tie' && { pick: +v }) }; if (r.sides.some(swapped)) d.by = r.sides.map(s => s.by);
    S.duels.unshift(d); draw(); $('#board').innerHTML = board(); focus('verdict-h'); await save('duels');
  },
  async drop(i) { if (!await sure('Delete this comparison? It also leaves the score.', 'Delete')) return; S.duels = S.duels.filter(d => d.id !== i); $('#board').innerHTML = board(); await save('duels'); },
};
const typed = ({ target: t }) => { if (t.id === 'q') { D.q = t.value; if (D.error && t.value.trim()) $('#q-err').textContent = D.error = ''; } else if (t.id === 'system') D.system = t.value; };
/** Picking the model of the other box swaps the two, so they always differ. */
const change = ({ target: t }) => { if (t.id === 'blind') D.blind = t.checked; if (!/^m[01]$/.test(t.id)) return; const i = +t.id[1]; if (t.value === D.m[1 - i]) D.m[1 - i] = D.m[i]; D.m[i] = t.value; $('#m' + (1 - i)).value = D.m[1 - i]; };

const paint = start({ view, acts, forms: { ask }, input: typed, change });
addEventListener('storage', e => { if (e.key === 'leafmind-key') paint(); }); // the key was added or removed in another tab
