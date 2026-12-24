// A prepared pile of messages and a prepared answer. Moving a message shows the correction you would give the real tool.
import { h, plural, toast } from '../ui.js';
const root = document.getElementById('demo'), GROUPS = ['Needs you now', 'Can wait', 'Ignore'];
const PILE = [ // [from, message, group, short version, reply]
  ['Slack, #general', '14 new messages', 2, 'nobody named you'],
  ['Ana', 'The launch page goes live at 15:00 UTC. I need your yes on the price line before then.', 0, 'needs a yes on the price line before 15:00 UTC', 'Yes, the price line is good. Go ahead.'],
  ['Domain host', 'Payment for leafandloaf.example failed. The name expires tonight.', 0, 'a payment failed and the name expires tonight', 'I am updating the card today. Please keep the name active.'],
  ['Weekly report', 'Your numbers for last week are ready', 2, 'numbers are ready'],
  ['Calendar', 'Standup moved to 10:30 UTC tomorrow', 1, 'standup is now 10:30 UTC tomorrow'],
  ['Tomas', 'Could you look at the oven quote when you have a moment? This week is fine.', 1, 'oven quote, this week'],
  ['Figma', '9 new comments on Menu cards', 1, '9 comments on Menu cards'],
  ['GitHub', 'Ines requested your review on the opening hours change', 1, 'review for Ines, opening hours'],
  ['ShoeStreet', '48 hours only, 30% off everything', 2, 'a sale'],
];
let place = null; // null while it is still a pile
const moved = () => PILE.map((m, i) => [m, place[i]]).filter(([m, g]) => m[2] !== g), wishes = () => moved().map(([m, g]) => `${m[0]} (${m[3]}) belongs under "${GROUPS[g]}"`);
const copy = async (t, note) => { try { await navigator.clipboard.writeText(t); toast(note); } catch { toast('The browser did not allow copying.'); } };
const item = (m, i, n) => `<li class="so-it" style="--i:${n}"><p><b>${h(m[0])}</b> ${h(m[3])}${place[i] !== m[2] ? `<span class="mv">Moved by you, was ${GROUPS[m[2]].toLowerCase()}</span>` : ''}</p><select data-i="${i}" id="mv${i}" aria-label="List for ${h(m[0])}">${GROUPS.map((g, k) => `<option value="${k}" ${k === place[i] ? 'selected' : ''}>${g}</option>`).join('')}</select>${m[4] && place[i] === 0 ? `<p class="re"><span class="small">Reply you could send</span><br>${h(m[4])}</p>` : ''}</li>`;
function paint(focus) {
  let n = 0; const w = place ? wishes() : [];
  root.innerHTML = `<div class="so-bar">${place ? '<button class="btn" type="button" data-a="pile" id="go">Back to the pile</button>' : '<button class="btn go" type="button" data-a="sort" id="go">Sort the pile</button>'}<button class="btn" type="button" data-a="copy">Copy the messages</button><p class="small">Today's focus in this example: finishing the launch page</p></div>
    ${place ? `<div class="so-out">${GROUPS.map((g, k) => { const l = PILE.map((m, i) => [m, i]).filter(([, i]) => place[i] === k); return `<section class="g${k}"><h3>${g} <span>${plural(l.length, 'message')}</span></h3>${l.length ? `<ul>${l.map(([m, i]) => item(m, i, n++)).join('')}</ul>` : '<p class="so-none">Empty</p>'}</section>`; }).join('')}</div>
    <div class="so-teach" aria-live="polite">${w.length ? `<h3>${plural(w.length, 'correction')} for the real tool</h3><ul>${w.map(x => `<li>${h(x)}</li>`).join('')}</ul><p class="small">In Studio, press Not right, paste these lines and press Teach it. A line that explains the reason, such as "reviews that block a colleague are urgent", teaches it more than a single name.</p><div class="row" style="margin-top:14px"><button class="btn" type="button" data-a="wish">Copy the corrections</button></div>` : '<h3>Would you place one differently?</h3><p class="small" style="margin-top:4px">Change its list above, and see how you would teach the real tool.</p>'}</div>`
    : `<ul class="so-pile">${PILE.map(m => `<li><b>${h(m[0])}</b><span>${h(m[1])}</span></li>`).join('')}</ul>`}`;
  if (focus) document.getElementById(focus)?.focus({ preventScroll: true });
}
root.addEventListener('click', e => { const a = e.target.closest('[data-a]')?.dataset.a; if (a === 'sort') { place = PILE.map(m => m[2]); paint('go'); } if (a === 'pile') { place = null; paint('go'); } if (a === 'copy') copy(PILE.map(m => `${m[0]}: ${m[1]}`).join('\n'), 'Copied. Paste it into the tool in Studio'); if (a === 'wish') copy(wishes().join('\n'), 'Copied'); });
root.addEventListener('change', e => { const i = e.target.dataset.i; if (i === undefined) return; place[i] = +e.target.value; paint(`mv${i}`); for (const x of root.querySelectorAll('.so-it')) x.style.animation = 'none'; });
paint();
