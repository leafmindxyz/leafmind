// The document search of the app, on example texts held in this tab only. Nothing is loaded from or saved to the browser's storage.
import { find } from '../engine.js';
import { S } from '../store.js';
import { h, plural } from '../ui.js';
const $ = s => document.querySelector(s);
const DOCS = [
  { name: 'Lease, 14 Harbour Street', text: `The tenancy of flat 3 begins on 1 March 2026 and ends on 28 February 2027. It does not renew by itself.\n\nThe monthly rent is 940 euro, due on the 5th day of each month.\n\nThe tenant pays a deposit of 1,880 euro before moving in. The landlord returns it within 30 days after the flat is handed back, less the cost of damage beyond normal wear.\n\nEither party may end the lease early with two months of written notice, by post or email.\n\nPets are allowed after written permission from the landlord.` },
  { name: 'Dishwasher manual', text: `Error codes. E09: the heating does not work. Call customer service.\n\nE15: the leak protection is on. Close the tap, tilt the machine slightly so the water can run out of the base, and call customer service if the code returns.\n\nE24: the water does not drain. Check the hose for kinks and clean the filter.\n\nClean the filter once a month under running water. Add salt when the salt light is on.` },
  { name: 'Notes from the plumber', text: `The valve under the kitchen sink is worn. It holds for now, but plan to replace it before winter.\n\nPart needed: angle valve, half inch. About 40 minutes of work. The main water tap is behind the panel in the hall.` },
];
const words = q => [...new Set(q.toLowerCase().match(/[\p{L}\p{N}]{2,}/gu) ?? [])];
const lit = (text, w) => { if (!w.length) return h(text); const re = new RegExp(`(${w.toSorted((a, b) => b.length - a.length).join('|')})`, 'giu'); return text.split(re).map((x, i) => i % 2 ? `<mark>${h(x)}</mark>` : h(x)).join(''); };
function show() {
  const q = $('#mq').value, mine = $('#mine').value.trim(), w = words(q); S.docs = [...DOCS, ...(mine ? [{ name: 'Your text', text: mine }] : [])]; const hits = w.length ? find(q, 3) : [];
  for (const b of document.querySelectorAll('[data-q]')) b.ariaPressed = b.dataset.q === q.trim();
  $('#found').innerHTML = !w.length ? '<h3>Type a word to search</h3><p class="small">Words of two letters or more count.</p>' : `<h3>${hits.length ? `${plural(hits.length, 'passage')} found, best first` : 'Nothing found'}</h3>` + (hits.length ? hits.map(x => { const low = `${x.name} ${x.text}`.toLowerCase(), got = w.filter(k => low.includes(k)); return `<article class="hit"><b>${h(x.name)} <span class="tag">${h(got.join(', '))}</span></b><p tabindex="0">${lit(x.text, w)}</p></article>`; }).join('')
    : `<p class="miss">No document contains ${w.length > 1 ? 'any of these words' : `"${h(w[0])}"`}. The search matches letters, not meaning. ${q.trim() === 'terminate' ? 'The lease says "end the lease early", so a search for "terminate" misses it. ' : ''}In a large collection, Leafmind first asks the AI for synonyms to close that gap.</p>`) + (hits.length ? '<p class="small" style="margin-top:14px">Rare words count for more than common ones. A word also matches inside a longer word.</p>' : '');
}
$('#mq').oninput = $('#mine').oninput = show; for (const b of document.querySelectorAll('[data-q]')) b.onclick = () => { $('#mq').value = b.dataset.q; show(); }; show();
