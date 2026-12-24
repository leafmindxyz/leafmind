// Focus Timer: one session at a time, kept in localStorage so that every tab and every reload sees the same one.
import { id, locks, ls, today } from '../store.js';
import { plural, sure, when } from '../ui.js';
import { $, h, S, save, start, toast } from './kit.js';

const MIN = 6e4, DAY = 864e5, LENGTHS = [25, 48, 90], R = 134, ROUND = 2 * Math.PI * R, TITLE = document.title;
const D = { task: '', len: 25, own: '', add: '', all: false, note: '' };
let T = null, ready = false, day = today();

/* ---------- The session: { id, phase: work | rest | break, task, ms, left, from } ---------- */
// While it runs `from` is a clock time and `left` is what was left then. While paused `from` is null.
const fine = t => t && (t.phase === 'rest' ? [t.min, t.at, t.rest].every(Number.isFinite) : ['work', 'break'].includes(t.phase) && t.ms > 0 && Number.isFinite(t.left) && (t.from === null || Number.isFinite(t.from)));
const read = () => { try { const t = JSON.parse(ls.get('focus')); return fine(t) ? t : null; } catch { return null; } };
const works = (() => { ls.set('focus-try', '1'); const ok = ls.get('focus-try') === '1'; ls.del('focus-try'); return ok; })();
const put = t => { T = t; if (t) ls.set('focus', JSON.stringify(t)); else ls.del('focus'); };
const left = (t, now = Date.now()) => Math.min(t.ms, Math.max(0, t.from === null ? t.left : t.left - (now - t.from)));
const over = t => t && t.phase !== 'rest' && t.from !== null && left(t) <= 0;
const lock = async fn => { const l = await locks; return l ? l.request('leafmind-focus', fn) : fn(); };
const BACK = 'Your break is over. Ready for the next one?', sync = () => { const was = T; T = read(); if (!T && was?.phase === 'break' && left(was) < 1000) D.note = BACK; }; // another tab may have closed it
const rest = min => min <= 30 ? 5 : min <= 60 ? 10 : 20;
const digits = ms => { const s = Math.ceil(ms / 1000); return `${String(s / 60 | 0).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`; };
const hours = m => m < 60 ? `${m} min` : `${m / 60 | 0} h${m % 60 ? ` ${m % 60} min` : ''}`;

async function log(t, at, min) {
  if (!S.focus.log.some(x => x.at === at && x.task === t.task)) S.focus.log.push({ at, task: t.task, min });
  try { await save('focus'); } catch { toast('The session could not be saved. This browser is out of space.'); }
  const late = Date.now() - at > 30 * MIN; D.note = late ? `Your session on "${t.task}" ended ${when(at)} and was saved: ${plural(min, 'minute')}.` : '';
  put(late ? null : { id: t.id, phase: 'rest', task: t.task, min, at, rest: rest(t.ms / MIN) });
}
/** Runs alone across tabs: takes the newest state, closes what has ended, then does the asked change. */
const change = (fn = () => {}) => lock(async () => {
  if (works) sync(); const t = T;
  if (over(t)) { const at = t.from + t.left; if (t.phase === 'work') await log(t, at, Math.round(t.ms / MIN)); else { put(null); D.note = BACK; } ring(t, at); }
  await fn(); paint();
});
/** Changes the running session only if it is still the one on this screen. */
const onWork = fn => { const was = T?.id; return change(() => { if (T?.phase === 'work' && T.id === was) return fn(T); }); };

/* ---------- The bell ---------- */
let ear = null; const bell = () => ls.get('focus-bell') !== 'off';
const wake = () => { try { ear ??= new AudioContext(); if (ear.state !== 'running') ear.resume().catch(() => {}); } catch { /* no sound here */ } };
function chime() {
  if (ear?.state !== 'running') return; const t = ear.currentTime + .03;
  for (const [f, v, d] of [[528, .16, 2.8], [1056, .05, 1.7], [1584, .02, 1]]) { const o = ear.createOscillator(), g = ear.createGain(); o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + d); o.connect(g).connect(ear.destination); o.start(t); o.stop(t + d); }
}
function ring(t, at) { // the first tab that can make a sound rings, the others stay quiet
  const tag = t.id + t.phase; if (!bell() || Date.now() - at > 2 * MIN || ear?.state !== 'running' || ls.get('focus-rang') === tag) return; ls.set('focus-rang', tag); chime();
}
for (const e of ['pointerdown', 'keydown']) addEventListener(e, () => { if (!ear && bell() && T?.from) wake(); });

/* ---------- Drawing ---------- */
const btn = (act, text, cls = 'btn', more = '') => `<button type="button" class="${cls}" data-act="${act}" data-free ${more}>${text}</button>`;
const mins = () => D.len || Number(D.own), valid = n => Number.isInteger(n) && n >= 1 && n <= 240;
const dial = () => { const on = T && T.phase !== 'rest', p = on ? 1 - left(T) / T.ms : 0; return `<div class="dial ${on && T.from === null ? 'off' : ''}"><svg viewBox="0 0 280 280" aria-hidden="true"><circle cx="140" cy="140" r="${R}"/><circle class="arc" cx="140" cy="140" r="${R}" stroke-dasharray="${ROUND}" stroke-dashoffset="${ROUND * (1 - p)}" ${p ? '' : 'visibility="hidden"'}/></svg><div><b id="digits" role="timer" aria-label="Time left">${on ? digits(left(T)) : valid(mins()) ? digits(mins() * MIN) : '--:--'}</b><span class="small">${!on ? 'minutes' : T.phase === 'break' ? 'Break' : T.from === null ? 'Paused' : `ends ${new Date(T.from + T.left).toISOString().slice(11, 16)} UTC`}</span></div></div>`; };
const bellBox = () => `<label class="switch" for="bell"><input type="checkbox" id="bell" ${bell() ? 'checked' : ''}>Bell at the end</label>`;
const inList = () => S.focus.tasks.find(t => t.name === T.task && !t.done);

const idle = () => `${dial()}${D.note ? `<p class="judge" style="margin:0 0 20px">${h(D.note)}</p>` : ''}<form data-form="begin" novalidate>
  <label for="task">Task for this session</label><input type="text" id="task" maxlength="120" autocomplete="off" placeholder="One thing you can work on now" value="${h(D.task)}">
  <fieldset class="lens"><legend>How long</legend><div class="seg">${LENGTHS.map(n => `<button type="button" id="len${n}" data-act="len" data-v="${n}" data-free aria-pressed="${D.len === n}">${n} min</button>`).join('')}<button type="button" id="len0" data-act="len" data-v="0" data-free aria-pressed="${!D.len}">Custom</button></div>
  ${D.len ? '' : `<div class="own"><label for="own" style="margin-top:14px">Minutes, 1 to 240</label><input type="number" id="own" min="1" max="240" step="1" inputmode="numeric" value="${h(D.own)}"></div>`}</fieldset>
  <div class="row main-row"><button class="btn go" id="main">Start</button>${bellBox()}</div></form>`;
const work = () => `${dial()}<div class="now"><h2>${h(T.task)}</h2><p class="small">${T.from === null ? 'Paused. The time you are away is not counted.' : `${plural(Math.round(T.ms / MIN), 'minute')}, one task.`}</p>
  <div class="row">${T.from === null ? btn('resume', 'Resume', 'btn go', 'id="main"') : btn('pause', 'Pause', 'btn go', 'id="main"')}${btn('early', 'Finish early', 'btn', 'id="early"')}${btn('cancel', 'Cancel', 'link', 'id="cancel"')}</div><div class="row" style="margin-top:12px">${bellBox()}</div>${bell() && !ear && T.from ? '<p class="small">After a reload the browser stays silent until you click or press a key on this page.</p>' : ''}</div>`;
const pause = () => `${dial()}<div class="now"><h2>Take a break</h2><p class="small">Stand up and look away from the screen. A break is not added to your week.</p><div class="row">${btn('endBreak', 'End the break', 'btn', 'id="main"')}${bellBox()}</div></div>`;
const after = () => `<div class="now"><p class="tag good">Session saved</p><h2 style="margin-top:14px">${plural(T.min, 'minute')} on ${h(T.task)}</h2><p class="small">Ended ${when(T.at)}. A break of ${T.rest} minutes fits this length.</p>
  <div class="row">${btn('rest', `Start a ${T.rest} minute break`, 'btn go', 'id="main"')}${btn('skip', 'Skip the break', 'btn', 'id="skip"')}${inList() ? btn('tickNow', 'Mark the task as done', 'link', 'id="tickNow"') : ''}</div></div>`;

const tasks = () => { const busy = T?.phase === 'work', cur = busy ? T.task : D.task.trim(), all = [...S.focus.tasks].sort((a, b) => a.done - b.done), done = all.filter(t => t.done).length;
  return `<h2>Your tasks</h2><form class="add" data-form="add"><div><label for="add">Add a task</label><input type="text" id="add" maxlength="120" autocomplete="off" value="${h(D.add)}"></div><button class="btn" id="addBtn">Add</button></form>
  ${all.length ? `<ul class="list todo">${all.map(t => `<li class="${t.done ? 'done' : ''} ${!t.done && t.name === cur ? 'on' : ''}"><label class="switch" for="t-${h(t.id)}"><input type="checkbox" id="t-${h(t.id)}" data-tick="${h(t.id)}" ${t.done ? 'checked' : ''}><span>${h(t.name)}</span></label>${t.done || busy ? '' : t.name === cur ? '<span class="small">Picked</span>' : btn('pick', 'Pick', 'link', `id="p-${h(t.id)}" data-v="${h(t.id)}" aria-label="Pick ${h(t.name)}"`)}${btn('drop', 'Delete', 'link', `id="d-${h(t.id)}" data-v="${h(t.id)}" aria-label="Delete ${h(t.name)}"`)}</li>`).join('')}</ul>${done > 1 ? btn('clear', `Delete ${done} finished tasks`, 'link', 'id="clear"') : ''}` : '<p class="empty">No tasks yet. Add what you plan to do, then pick one to start.</p>'}`; };

function week() {
  const t0 = Date.parse(day), days = [6, 5, 4, 3, 2, 1, 0].map(i => ({ at: t0 - i * DAY, min: 0 })), logs = S.focus.log.filter(x => x.at >= days[0].at && x.at < t0 + DAY).sort((a, b) => b.at - a.at), sum = new Map();
  for (const x of logs) { days[Math.floor((x.at - days[0].at) / DAY)].min += x.min; sum.set(x.task, (sum.get(x.task) ?? 0) + x.min); }
  const total = logs.reduce((n, x) => n + x.min, 0), max = Math.max(1, ...days.map(d => d.min)), top = [...sum].sort((a, b) => b[1] - a[1]).slice(0, 5), name = (at, o) => new Date(at).toLocaleDateString('en', { ...o, timeZone: 'UTC' });
  return `<section class="pad week" aria-labelledby="wk"><h2 id="wk">Last seven days</h2><p class="small">Days are UTC days. A session counts on the day it ends.</p><div class="cols2"><div><h3>${total ? `${hours(total)} in ${plural(logs.length, 'session')}` : 'No sessions yet'}</h3><ul class="days">${days.map(d => `<li class="${d.min ? '' : 'none'}"><span>${name(d.at, { weekday: 'short', month: 'short', day: 'numeric' })}</span><i style="width:${d.min / max * 100}%"></i><b>${d.min} min</b></li>`).join('')}</ul></div>
    <div><h3>Top tasks</h3>${top.length ? `<ul class="list">${top.map(([k, m]) => `<li><span>${h(k)}</span><b>${hours(m)}</b></li>`).join('')}</ul>` : '<p class="empty">Finish a session and its task shows up here.</p>'}</div></div>
    ${logs.length ? `<div class="log"><h3>Sessions</h3><ul class="list">${logs.slice(0, D.all ? undefined : 5).map(x => `<li><span>${h(x.task)}<br><span class="small">Ended ${when(x.at)}, ${plural(x.min, 'minute')}</span></span>${btn('unlog', 'Delete', 'link', `data-v="${x.at}" id="l-${x.at}" aria-label="Delete ${plural(x.min, 'minute')} on ${h(x.task)}, ended ${when(x.at)}"`)}</li>`).join('')}</ul>${logs.length > 5 ? btn('all', D.all ? 'Show fewer' : `Show all ${logs.length}`, 'link', 'id="all"') : ''}</div>` : ''}</section>`;
}
const view = () => `<div class="two"><div>${!T ? idle() : { work, rest: after, break: pause }[T.phase]()}</div><div>${tasks()}</div></div>${week()}`;

function show() { // the parts that move every second
  const on = T && T.phase !== 'rest', ms = on ? left(T) : 0; document.title = !on ? TITLE : `${T.from === null ? 'Paused ' : ''}${digits(ms)} · ${T.phase === 'break' ? 'Break' : T.task} · Leafmind`;
  if (!on) return; const e = $('#digits'), a = $('.arc'), s = digits(ms), p = 1 - ms / T.ms; if (e && e.textContent !== s) e.textContent = s; if (a) { a.setAttribute('stroke-dashoffset', ROUND * (1 - p)); a.setAttribute('visibility', p ? 'visible' : 'hidden'); }
}
let closing = false;
const tick = async () => { if (!ready) return; if (day !== today()) { day = today(); paint(); } if (over(T) && !closing) { closing = true; try { await change(); } finally { closing = false; } if (T?.phase === 'rest') toast('Session finished and saved'); } show(); };
const at = s => $(s)?.focus({ preventScroll: true }), byId = v => S.focus.tasks.find(t => t.id === v);

const paint = start({
  view, painted: show, saved: () => { if (ready) return paint(); ready = true; T = read(); if (over(T)) tick(); },
  acts: {
    len: v => { D.len = +v; paint(); if (!D.len) at('#own'); },
    pause: () => onWork(t => { put({ ...t, left: left(t), from: null }); }), resume: () => { if (bell()) wake(); return onWork(t => { if (t.from === null) put({ ...t, from: Date.now() }); }); },
    early: async () => { await onWork(async t => { const min = Math.floor((t.ms - left(t)) / MIN); if (min) return log(t, Date.now(), min); put(null); toast('That was less than a minute, so nothing was saved.'); }); at('#main'); },
    cancel: async () => { if (!T) return; const was = T.id; if (T.ms - left(T) >= MIN && !await sure('Cancel this session? The minutes so far are not saved.', 'Cancel the session')) return; await change(() => { if (T?.id === was && T.phase === 'work') put(null); }); at('#main'); },
    rest: () => { if (bell()) wake(); return change(() => { if (T?.phase === 'rest') put({ id: T.id, phase: 'break', task: '', ms: T.rest * MIN, left: T.rest * MIN, from: Date.now() }); }); },
    skip: async () => { await change(() => { if (T?.phase === 'rest') put(null); }); at('#main'); }, endBreak: () => change(() => { if (T?.phase === 'break') put(null); }),
    tickNow: async () => { const t = inList(); if (t) t.done = true; if (D.task === T.task) D.task = ''; await save('focus'); paint(); at('#main'); },
    pick: v => { D.task = byId(v)?.name ?? ''; D.note = ''; paint(); at('#main'); },
    drop: async v => { S.focus.tasks = S.focus.tasks.filter(t => t.id !== v); await save('focus'); paint(); at('#add'); },
    clear: async () => { S.focus.tasks = S.focus.tasks.filter(t => !t.done); await save('focus'); paint(); at('#add'); },
    unlog: async v => { const x = S.focus.log.find(x => x.at === +v); if (!x || !await sure(`Delete ${plural(x.min, 'minute')} on "${x.task}" from your record?`, 'Delete')) return; S.focus.log = S.focus.log.filter(y => y.at !== x.at); await save('focus'); paint(); },
    all: () => { D.all = !D.all; paint(); },
  },
  forms: {
    begin: async () => {
      const task = D.task.trim(), n = mins(); if (!task) { at('#task'); return toast('Write down one task first.'); } if (!valid(n)) { at('#own'); return toast('Choose a whole number of minutes from 1 to 240.'); }
      if (bell()) wake(); D.note = ''; await change(() => { if (T && T.phase !== 'rest') return toast('A session is already running in another tab.'); put({ id: id(), phase: 'work', task, ms: n * MIN, left: n * MIN, from: Date.now() }); }); at('#main');
    },
    add: async () => { const name = D.add.trim(); if (!name) return toast('Write the task first.'); if (S.focus.tasks.some(t => t.name === name && !t.done)) return toast('That task is already on your list.'); S.focus.tasks.push({ id: id(), name, done: false }); D.add = ''; await save('focus'); paint(); at('#add'); },
  },
  input: e => { const k = e.target.id; if (['task', 'own', 'add'].includes(k)) D[k] = e.target.value; if (k === 'own') $('#digits').textContent = valid(mins()) ? digits(mins() * MIN) : '--:--'; },
  change: async e => {
    if (e.target.id === 'bell') { ls.set('focus-bell', e.target.checked ? 'on' : 'off'); if (e.target.checked) { wake(); setTimeout(chime, 60); } }
    const t = byId(e.target.dataset.tick); if (t) { t.done = e.target.checked; if (t.done && D.task.trim() === t.name) D.task = ''; await save('focus'); paint(); }
  },
});
setInterval(tick, 250); document.addEventListener('visibilitychange', tick);
addEventListener('storage', e => { if (e.key === 'leafmind-focus' || e.key === 'leafmind-focus-bell' || e.key === null) { sync(); if (ready) paint(); } });
