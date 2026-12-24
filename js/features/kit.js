// What all ten feature pages share: saved work, one event handler, the key notice, and the mosaic strip.
import * as AI from '../ai.js';
import { health, load, S, save } from '../store.js';
import { h, toast } from '../ui.js';

export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const root = $('#tool');
/** Puts text in the assistant's message box and opens it there. Nothing is sent until the person presses Send. */
export const toAssistant = text => { try { sessionStorage.setItem('leafmind-draft', text); } catch { return toast('This browser does not allow saving here.'); } location.href = '../app.html#assistant'; };
export const copy = async text => { try { await navigator.clipboard.writeText(text); toast('Copied'); } catch { toast('The browser did not allow copying.'); } };
/** A line that says the AI needs a key, or what is left of the free AI. Empty when there is a key. */
export const keyless = () => AI.key() ? '' : AI.any() ? `<p class="keyless${AI.known().ok ? ' fine' : ''}" id="ai-line"><b>${AI.meter()}.</b> <a href="../app.html#settings">${AI.known().ok ? 'Your options' : 'Use your own key'}</a><span class="small">${AI.known().ok ? "Your text goes through Leafmind's server to Anthropic." : h(AI.known().message)}</span></p>` : '<p class="keyless"><b>This part needs your own Claude API key.</b> <a href="../app.html#settings">Add it in Settings</a><span class="small">Looking around is free.</span></p>';
export const clock = () => new Date().toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }) + ' UTC';

const mark = a => a.id ? '#' + CSS.escape(a.id) : a.dataset.act ? `[data-act="${CSS.escape(a.dataset.act)}"]${a.dataset.v === undefined ? '' : `[data-v="${CSS.escape(a.dataset.v)}"]`}` : null; // how to find the same control again after drawing

/**
 * Starts a tool. `view()` returns the HTML of the whole tool. `acts` holds one function per data-act button,
 * `forms` one per data-form form: each gets (value of data-v, event, element). Errors are shown as a toast.
 * `uses`: the tool has something for the AI. Returns paint(), which draws again and keeps focus, the caret, scroll inside boxes, and open <details id>.
 */
export function start({ view, acts = {}, forms = {}, input, change, painted, saved, uses }) {
  const paint = () => {
    const a = document.activeElement, keep = root.contains(a) && a !== root ? [mark(a), a.selectionStart, a.selectionEnd] : null, open = $$('details[open][id]', root).map(d => d.id), at = $$('[data-scroll][id]', root).map(e => [e.id, e.scrollTop]);
    root.innerHTML = view(); for (const i of open) document.getElementById(i)?.setAttribute('open', ''); for (const [i, y] of at) { const e = document.getElementById(i); if (e) e.scrollTop = y; }
    if (keep?.[0]) { const e = $(keep[0], root); e?.focus({ preventScroll: true }); try { if (keep[1] != null) e.setSelectionRange(keep[1], keep[2]); } catch { /* not a text box */ } } painted?.();
  };
  const on = new Set(), run = async (k, b, fn) => { if (k && on.has(k)) return; on.add(k); b?.setAttribute('aria-busy', 'true'); try { await fn(); } catch (e) { toast(e.message || 'That did not work.'); } finally { on.delete(k); if (b?.isConnected) b.removeAttribute('aria-busy'); } }; // by name, because drawing again makes new buttons
  root.addEventListener('click', e => { const b = e.target.closest('[data-act]'); if (!b || b.disabled || !acts[b.dataset.act]) return; const free = !b.matches('button:not([data-free])'); run(free ? '' : `${b.dataset.act} ${b.dataset.v}`, free ? null : b, () => acts[b.dataset.act](b.dataset.v, e, b)); });
  root.addEventListener('submit', e => { const f = e.target.dataset.form; if (!f) return; e.preventDefault(); run(`form ${f} ${e.target.dataset.v}`, e.submitter, () => forms[f](e.target.dataset.v, e, e.target)); });
  if (input) root.addEventListener('input', input); if (change) root.addEventListener('change', e => run('', null, () => change(e)));
  const warn = Object.assign(document.createElement('p'), { className: 'keyless', hidden: true }); warn.setAttribute('role', 'alert'); root.before(warn);
  health.tell = () => { warn.hidden = !health.error; warn.textContent = health.error && `Not saved. ${health.error}`; };
  addEventListener('unhandledrejection', e => { if (e.reason?.plain) { e.preventDefault(); toast(e.reason.message); } });
  if (AI.served() && uses) { AI.on.tell = () => { const e = $('#ai-line'); if (e && AI.served()) e.outerHTML = keyless(); }; AI.status().then(AI.on.tell); }
  load(() => { saved?.(); if (!root.contains(document.activeElement) || !document.activeElement.matches('input,textarea,select')) paint(); }).then(ok => { if (!ok) { health.error = 'Leafmind could not open the storage of this browser, so your work is lost when you close the tab. A private window or strict settings can cause this. Reload the page to try again.'; health.tell(); } saved?.(); paint(); });
  return paint;
}
export { AI, h, S, save, toast };

import '../strip.js';
