// The call to the Claude API with the owner's key, and the count of what it cost.
import { Problem, stop } from './errors.js';
import { cost } from './settings.js';

const API = 'https://api.anthropic.com/v1/messages', VERSION = '2026-10-21', LONGEST = 10 * 60_000;
const head = (s, betas) => ({ 'content-type': 'application/json', 'x-api-key': s.key, 'anthropic-version': VERSION, ...(betas.length && { 'anthropic-beta': betas.join(',') }) });

/** Turns an error of the API into one for the visitor. What is about the owner's account stays here. */
async function trouble(r) {
  let e; try { e = (await r.json()).error; } catch { /* not JSON */ }
  const m = String(e?.message ?? ''), code = e?.details?.error_code;
  if (/usage limits/i.test(m) || code === 'enforced_spend_limit_reached') return new Problem('closed_month', 'The free AI is used up for now. Your own Claude key works as always.');
  if (r.status === 429 || r.status === 529) return new Problem('ai_busy');
  if (r.status === 413 || /prompt is too long/i.test(m)) return new Problem('too_long');
  if ([401, 402, 403, 404].includes(r.status) || /credit balance|billing|retention|organization|workspace|api.?key/i.test(m)) return new Problem('setup');
  if (r.status === 400) return new Problem('bad_request', m.slice(0, 500) || undefined);
  return new Problem('ai_down');
}
/** The exact length of a long prompt. This call is free. */
export async function count(s, body, betas) {
  const { model, messages, system, tools, tool_choice, thinking, output_config, cache_control } = body;
  const r = await fetch(`${API}/count_tokens`, { method: 'POST', headers: head(s, betas), body: JSON.stringify({ model, messages, system, tools, tool_choice, thinking, output_config, cache_control }), signal: AbortSignal.timeout(20_000) }).catch(() => stop('ai_down'));
  if (!r.ok) throw await trouble(r); return (await r.json()).input_tokens;
}

/** Keeps only the beginning and the end of the stream, where the usage stands, and only until it is counted. */
class Meter {
  first = ''; last = ''; dec = new TextDecoder();
  add(chunk) { const t = this.dec.decode(chunk, { stream: true }); if (this.first.length < 16_000) this.first += t; this.last = this.last.length + t.length > 65_536 ? (this.last + t).slice(-32_768) : this.last + t; }
  find(text, type, end) { const lines = text.split('\n').filter(l => l.startsWith('data:') && l.includes(`"${type}"`)); for (const l of end ? lines.reverse() : lines) try { const x = JSON.parse(l.slice(5)); if (x.type === type) return x; } catch { /* cut line */ } }
  /** Nano-dollars. If the end is missing, the longest possible answer is assumed; if the beginning is missing too, null: the full amount set aside. */
  total(model, most) {
    const start = this.find(this.first, 'message_start')?.message?.usage; if (!start) return null; const end = this.find(this.last, 'message_delta', true)?.usage, whole = end?.output_tokens != null && this.find(this.last, 'message_stop', true);
    return cost(model, { ...start, ...Object.fromEntries(Object.entries(end ?? {}).filter(([, v]) => v != null)), ...(!whole && { output_tokens: most }) });
  }
}

/** Sends the request on and passes the answer through. `settle` is called exactly once, also when the stream breaks. When the visitor leaves, the answer is paid for anyway, so it is read to the end to learn its real cost. */
export async function relay(s, body, betas, waitUntil, settle) {
  const off = new AbortController(), timer = setTimeout(() => off.abort(), LONGEST); let gone = false;
  let r; try { r = await fetch(API, { method: 'POST', headers: head(s, betas), body: JSON.stringify(body), signal: off.signal }); } catch { clearTimeout(timer); await settle(null); stop('ai_down'); }
  if (!r.ok) { const p = await trouble(r); clearTimeout(timer); await settle(0); throw p; }
  const { readable, writable } = new TransformStream(), out = writable.getWriter(), meter = new Meter();
  const left = () => { gone = true; }; out.closed.catch(left); const over = new Promise(ok => off.signal.addEventListener('abort', ok, { once: true }));
  waitUntil((async () => {
    let broke = false; const from = r.body.getReader();
    try { for (;;) { const { done, value } = await from.read(); if (done) break; meter.add(value); if (!gone) await Promise.race([out.write(value).catch(left), over]); } } catch { broke = true; }
    clearTimeout(timer); await settle(meter.total(body.model, body.max_tokens)); // before the end is sent, so that the site can ask for the new balance at once
    if (!gone) await (broke ? out.abort(new Error('The answer broke off.')) : out.close()).catch(() => {});
  })());
  return new Response(readable, { headers: { 'content-type': 'text/event-stream; charset=utf-8', ...(r.headers.get('request-id') && { 'request-id': r.headers.get('request-id') }) } });
}
