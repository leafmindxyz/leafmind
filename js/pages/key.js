// Prices and the small calculator. Both read the same list prices the app uses.
import { MODELS, PRICE } from '../ai.js';
import { h } from '../ui.js';

const $ = s => document.querySelector(s), IDS = Object.keys(PRICE), name = m => MODELS[m].split(',')[0], usd = n => '$' + (n && n < 1 ? n < 1e-6 ? n.toFixed(7) : n < .001 ? n.toPrecision(2) : n.toFixed(n < .1 ? 4 : 3) : n.toFixed(2));
$('#prices tbody').innerHTML = IDS.map((m, i) => `<tr><th scope="row">${h(name(m))}${i ? '' : ' <span class="tag">Default</span>'}<span class="small">${h(MODELS[m].split(', ')[1])}</span></th><td class="num">$${PRICE[m][0].toFixed(2)}</td><td class="num">$${PRICE[m][1].toFixed(2)}</td></tr>`).join('');

const JOBS = [['Check a message', 900, 700], ['Explain a long letter', 6000, 1500], ['Build a page', 2500, 14000]], seg = $('.calc .seg'), tin = $('#tin'), tout = $('#tout');
seg.innerHTML = JOBS.map(([n], i) => `<button type="button" data-i="${i}">${h(n)}</button>`).join('');
const cost = (m, i, o) => { const [a, b] = /haiku/.test(m) && i > 1e5 ? [.5, 2.5] : PRICE[m]; return (i * a + o * b) / 1e6; };
const read = (el, max) => { const n = Number(el.value); return el.value.trim() !== '' && Number.isFinite(n) && n >= 0 && n <= max ? n : null; };
function draw() {
  const i = read(tin, 1e6), o = read(tout, 128e3); tin.setAttribute('aria-invalid', i === null); tout.setAttribute('aria-invalid', o === null);
  for (const b of seg.children) b.setAttribute('aria-pressed', JOBS[b.dataset.i][1] === i && JOBS[b.dataset.i][2] === o);
  if (i === null || o === null) { $('#sums').innerHTML = ''; $('#hint').textContent = 'Enter up to 1,000,000 tokens to read and up to 128,000 to write.'; return; }
  $('#sums').innerHTML = IDS.map(m => `<div><span>${h(name(m))}</span><b>${usd(cost(m, i, o))}</b><span>100 times: $${(cost(m, i, o) * 100).toFixed(2)}</span></div>`).join('');
  $('#hint').textContent = 'US dollars for one run. An estimate without taxes, web searches or repeated input.';
}
seg.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; [, tin.value, tout.value] = JOBS[b.dataset.i]; draw(); });
for (const el of [tin, tout]) el.addEventListener('input', draw); [, tin.value, tout.value] = JOBS[0]; draw();
