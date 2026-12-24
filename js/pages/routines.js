// The planner asks nextRun() from ../engine.js, the same function that schedules routines in the app.
import { nextRun } from '../engine.js';
import { plural } from '../ui.js';
let last = ''; const $ = s => document.querySelector(s), form = $('#plan'), fmt = (t, o) => new Date(t).toLocaleString('en', { ...o, timeZone: 'UTC' });
function show() {
  const time = $('#pt').value, days = [...form.querySelectorAll(':checked')].map(x => +x.value); $('#now').textContent = `It is now ${fmt(Date.now(), { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })} UTC.`; if (!days.length || !time) { last = ''; $('#next').innerHTML = `<p>${time ? 'Choose at least one day.' : 'Choose a time.'}</p>`; return; }
  const now = Date.now(), five = [], end = now + 30 * 864e5; let n = 0; for (let t = nextRun({ time, days }, now); t && (t <= end || five.length < 5); t = nextRun({ time, days }, t)) { if (five.length < 5) five.push(t); if (t <= end) n++; }
  const html = `<b>Next five runs</b><ol>${five.map(t => `<li><b>${fmt(t, { weekday: 'short' })}</b><span>${fmt(t, { month: 'short', day: 'numeric', year: 'numeric' })}</span><span>${time.slice(0, 5)} UTC</span></li>`).join('')}</ol><p class="small">${plural(n, 'run')} in the next 30 days.</p>`; if (html !== last) $('#next').innerHTML = last = html; // spoken only when it changes
}
form.oninput = show; form.onsubmit = e => e.preventDefault(); show(); setInterval(show, 30000);
