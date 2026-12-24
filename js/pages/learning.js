// The simulation on product/learning.html. MIN and calls() come from the app; the split and the winning rule are the same as in engine.js.
import { calls, MIN } from '../engine.js';
import { plural } from '../ui.js';

const MAX = 16, lab = document.getElementById('lab');
const split = l => ({ study: l.filter((_, i) => i % 2 === 0).slice(-6), exam: l.filter((_, i) => i % 2).slice(-4) });
const mean = a => a.reduce((n, x) => n + x, 0) / a.length, pct = v => `${Math.round(v * 100)}%`;
const LESSONS = [['A client asks for a new date', ['Offers two dates', 'Five sentences or fewer']], ['A landlord raises the rent', ['Asks for it in writing', 'States the current rent', 'Stays polite']], ['A friend needs a ride', ['Answers yes or no first']], ['A supplier sent the wrong part', ['Names the right part', 'Says what happens next']]];
// For each lesson and check: did the old version meet it, did the new one?
const CASES = { 'Clear win': [[[0, 1], [1, 1]], [[0, 1], [1, 1], [1, 1]], [[1, 1]], [[1, 1], [0, 1]]], 'Better, but one slip': [[[1, 1], [1, 0]], [[1, 1], [0, 1], [0, 1]], [[1, 1]], [[0, 1], [1, 1]]], 'A tie': [[[0, 0], [1, 1]], [[1, 1], [0, 0], [1, 1]], [[1, 1]], [[1, 1], [0, 0]]] };
let n = 8, name = 'Clear win', got = structuredClone(CASES[name]);

lab.innerHTML = `<div class="full"><div><label for="n">Lessons so far: <output id="no" for="n"></output></label><input type="range" id="n" min="0" max="${MAX}" step="1" value="${n}"></div><div><ol class="pips" id="pips"></ol><ul class="key"><li style="--c:var(--blue)">Studied</li><li style="--c:#ffcf4d">Kept for the exam</li><li style="--c:#dfe7f0">Older, not used now</li></ul></div></div><div id="sheet"></div><div class="verdict"><div id="out" aria-live="polite"></div></div><div class="wait" id="wait" hidden role="status"></div>`;
const $ = i => document.getElementById(i);
function draw(focus) {
  const all = Array.from({ length: n }, (_, i) => i), { study, exam } = split(all), few = n < MIN;
  $('no').textContent = n; $('n').setAttribute('aria-valuetext', plural(n, 'lesson'));
  $('pips').innerHTML = Array.from({ length: MAX }, (_, i) => { const c = i >= n ? '' : few ? 'spare' : study.includes(i) ? 'study' : exam.includes(i) ? 'test' : 'spare'; return `<li class="${c}">${i + 1}<span class="vh">${{ study: ', studied', test: ', in the exam', spare: ', not used', '': ', empty' }[c]}</span></li>`; }).join('');
  $('sheet').hidden = lab.querySelector('.verdict').hidden = few; $('wait').hidden = !few;
  if (few) { $('wait').innerHTML = `<b>${plural(MIN - n, 'more lesson')} needed</b><p>Learn now stays switched off until a tool has ${MIN} lessons.</p>`; return; }
  const rows = exam.map(i => { const k = (i - 1) / 2 % 4, m = got[k], score = s => m.filter(x => x[s]).length / m.length; return { i, k, m, before: score(0), after: score(1) }; });
  $('sheet').innerHTML = `<h3>The exam paper</h3><div class="seg" role="group" aria-label="Example results">${Object.keys(CASES).map(c => `<button type="button" data-c="${c}" aria-pressed="${c === name}">${c}</button>`).join('')}</div><table class="marks"><thead><tr><th scope="col">Check</th><th scope="col">Old</th><th scope="col">New</th></tr></thead>${rows.map(r => `<tbody><tr><th scope="rowgroup">Lesson ${r.i + 1}: ${LESSONS[r.k][0]}</th><td>${pct(r.before)}</td><td>${pct(r.after)}</td></tr>${r.m.map((x, c) => `<tr><td>${LESSONS[r.k][1][c]}</td>${[0, 1].map(s => `<td><button type="button" id="m${r.k}${c}${s}" data-m="${r.k},${c},${s}" aria-pressed="${!!x[s]}" aria-label="${s ? 'New' : 'Old'} version: ${LESSONS[r.k][1][c]}">${x[s] ? 'Met' : 'Missed'}</button></td>`).join('')}</tr>`).join('')}</tbody>`).join('')}</table>`;
  const before = mean(rows.map(r => r.before)), after = mean(rows.map(r => r.after)), worse = rows.filter(r => r.after < r.before), won = after > before && !worse.length;
  $('out').innerHTML = `<p class="small">Result</p><p class="big">${won ? 'Version 2 is now in use' : 'The new version was not better, so nothing changed'}</p><p>${won ? 'Version 1 stays in the list as an earlier version.' : worse.length ? `It did worse on lesson ${worse.map(r => r.i + 1).join(' and ')}. ${after > before ? 'The higher average does not save it.' : ''}` : after === before ? 'Both versions scored the same.' : 'It scored lower.'}</p>
    <div class="bars"><span>Before</span><i style="--w:${pct(before)}"></i><b>${pct(before)}</b><span>After</span><i class="new" style="--w:${pct(after)}"></i><b>${pct(after)}</b></div>
    <ul class="rule"><li><span>Average is higher</span><span class="${after > before ? 'good' : 'bad'}">${after > before ? 'Yes' : 'No'}</span></li><li><span>No lesson got worse</span><span class="${worse.length ? 'bad' : 'good'}">${worse.length ? 'No' : 'Yes'}</span></li><li><span>AI calls this would use</span><span>${calls(n)}</span></li></ul>
    <p class="small">${study.length} for studying, 1 for the new playbook, ${exam.length * 4} for the exam.</p>`;
  if (focus) $(focus)?.focus({ preventScroll: true });
}
$('n').oninput = e => { n = +e.target.value; draw(); };
$('sheet').onclick = e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.c) { name = b.dataset.c; got = structuredClone(CASES[name]); draw(); $('sheet').querySelector('.seg [aria-pressed=true]').focus({ preventScroll: true }); } else { const [k, c, s] = b.dataset.m.split(','); got[k][c][s] ^= 1; name = ''; draw(b.id); } };
draw();
