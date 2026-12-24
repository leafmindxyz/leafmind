// The tool list on product/studio.html, drawn from the same file the app uses.
import { BUILTIN } from '../tools.js';
import { h } from '../ui.js';

const $ = i => document.getElementById(i), all = BUILTIN.filter(t => !t.hidden), names = [...new Set(all.map(t => t.group))]; let group = '';
const words = t => [t.name, t.about, t.group, ...t.fields.flatMap(f => [f.label, f.hint]), t.playbook].join(' ').toLowerCase();
const HELP = { 'Every day': 'home life school', Work: 'job office email', Onchain: 'crypto base blockchain wallet token' }; // so that everyday words find something
const row = t => `<details><summary><span><b>${h(t.name)}</b>${h(t.about)}</span><span class="takes">${t.fields.map(f => `<i>${h(f.label)}</i>`).join('')}</span></summary><div class="in"><div><b>Its instructions, version 1</b><p>${h(t.playbook)}</p></div><a class="btn go" href="../app.html?tool=${encodeURIComponent(t.id)}#studio" aria-label="Open ${h(t.name)} in Studio">Open this tool</a></div></details>`;
function draw() {
  const q = $('find').value.trim().toLowerCase().split(/\s+/).filter(Boolean).map(w => w.length > 4 ? w.replace(/s$/, '') : w), hit = all.filter(t => (!group || t.group === group) && q.every(w => (words(t) + ' ' + HELP[t.group]).includes(w)));
  $('groups').innerHTML = ['', ...names].map(g => `<button type="button" data-g="${h(g)}" aria-pressed="${g === group}">${h(g || 'All')}</button>`).join('');
  $('count').textContent = `${hit.length} of ${all.length} tools`;
  $('list').innerHTML = names.map(g => [g, hit.filter(t => t.group === g)]).filter(([, l]) => l.length).map(([g, l]) => `<h3>${h(g)}</h3>${l.map(row).join('')}`).join('') || '<div class="none"><b>No tool matches that.</b><p>Describe the job in Studio and Leafmind makes the tool for you. <a href="../app.html#studio">Open Studio</a></p></div>';
}
$('find').oninput = draw;
$('groups').onclick = e => { const b = e.target.closest('button'); if (!b) return; group = b.dataset.g; draw(); $('groups').querySelector('[aria-pressed=true]').focus(); };
draw();
