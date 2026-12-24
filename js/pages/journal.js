// A page of the notebook to try, and the rule behind "days in a row". Both follow journal() in ../app.js. Days are UTC days.
import { today } from '../store.js';
import { plural } from '../ui.js';
const $ = s => document.querySelector(s);
const PROMPTS = ['What went better today than you expected?', 'Name one small thing you can finish before tomorrow.', 'What are you avoiding, and what is the first tiny step?', 'Who helped you lately? What would you tell them?', 'What did you see today that was worth a photo?', 'What would make tomorrow feel light?', 'What did you change your mind about this week?', 'Which worry can you put down for tonight?', 'What do you want to remember about today?', 'What took more energy than it gave back?', 'What are you learning, even slowly?', 'Where did you feel most like yourself today?', 'What is one thing you can say no to?', 'What made you laugh?'];
const ART = [['island-1280', '50% 40%'], ['scene', '22% 50%'], ['meadow', '60% 50%'], ['scene-soft', '40% 50%'], ['scene', '70% 50%'], ['meadow', '20% 50%'], ['scene', '50% 50%']];
const dayNo = d => Math.round(Date.parse(d) / 864e5), shift = (d, n) => new Date(Date.parse(d) + n * 864e5).toISOString().slice(0, 10), say = (d, o) => new Date(d).toLocaleDateString('en', { ...o, timeZone: 'UTC' });

const now = today(), mon = shift(now, -((new Date(now).getUTCDay() + 6) % 7)); let day = now, ask = dayNo(now) % PROMPTS.length; const text = {};
function page() {
  const [art, at] = ART[dayNo(day) % 7]; $('#jdate').innerHTML = `<b>${say(day, { weekday: 'long' })}</b><span>${say(day, { month: 'long', day: 'numeric', year: 'numeric' })} (UTC)</span>`; $('#jart').src = `../img/${art}.webp`; $('#jart').style.objectPosition = at;
  $('#jq').textContent = PROMPTS[ask]; $('#jtext').value = text[day] ?? '';
  $('#jweek').innerHTML = [0, 1, 2, 3, 4, 5, 6].map(i => shift(mon, i)).map(x => `<button type="button" data-d="${x}" aria-pressed="${x === day}" ${x > now ? 'disabled' : ''} aria-label="${say(x, { weekday: 'long', month: 'long', day: 'numeric' })}">${say(x, { weekday: 'short' })}<b>${+x.slice(8)}</b></button>`).join('');
}
$('#jweek').onclick = e => { const b = e.target.closest('[data-d]'); if (!b || b.disabled) return; day = b.dataset.d; ask = dayNo(day) % PROMPTS.length; page(); $(`[data-d="${day}"]`).focus({ preventScroll: true }); };
$('#jnext').onclick = () => { ask = (ask + 1) % PROMPTS.length; $('#jq').textContent = PROMPTS[ask]; }; $('#jtext').oninput = e => { text[day] = e.target.value; }; page();

const ten = Array.from({ length: 10 }, (_, i) => shift(now, i - 9)), has = Object.fromEntries([1, 2, 3, 5, 6].map(n => [shift(now, -n), true]));
$('#days10').innerHTML = ten.map(x => `<button type="button" data-x="${x}" aria-label="${say(x, { weekday: 'long', month: 'long', day: 'numeric' })}${x === now ? ', today' : ''}">${x === now ? 'Today' : say(x, { weekday: 'short' })}<b>${+x.slice(8)}</b></button>`).join('');
function count() {
  let n = 0; for (let x = has[now] ? now : shift(now, -1); has[x]; x = shift(x, -1)) n++;
  for (const b of $('#days10').children) b.ariaPressed = !!has[b.dataset.x];
  $('#count').textContent = n ? `${plural(n, 'day')} in a row` : 'A fresh page'; $('#why').textContent = !n ? 'Neither today nor yesterday has a page.' : has[now] ? 'Today is written.' : 'Today is still empty, so the count starts from yesterday.';
}
$('#days10').onclick = e => { const b = e.target.closest('[data-x]'); if (b) { has[b.dataset.x] = !has[b.dataset.x]; count(); } }; count();
