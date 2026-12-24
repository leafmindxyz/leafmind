// The only file that talks to a model. Requests go straight from this browser to the Claude API with the person's own key.
import { S, ls, save, today } from './store.js';

export const MODELS = { 'claude-opus-5-6': 'Claude Opus 5.6, best results', 'claude-sonnet-5-6': 'Claude Sonnet 5.6, half the price', 'claude-haiku-5-5': 'Claude Haiku 5.5, fastest and cheapest' };
export const PRICE = { 'claude-opus-5-6': [4, 20], 'claude-sonnet-5-6': [2, 10], 'claude-haiku-5-5': [.1, .5] }; // USD per 1M tokens
const ALSO = { 'claude-opus-5-5': [4, 20], 'claude-opus-5': [5, 25, .1], 'claude-opus-4-8': [5, 25, .1], 'claude-sonnet-5-5': [2, 10], 'claude-sonnet-5': [2, 10, .1] }; // models the API may pass a declined request to; the third number is the share a cached token costs, .05 if missing
export const key = () => { try { return sessionStorage.getItem('leafmind-key') ?? localStorage.getItem('leafmind-key'); } catch { return null; } };
export const forget = () => { for (const s of ['sessionStorage', 'localStorage']) try { window[s].removeItem('leafmind-key'); } catch { /* private mode */ } };
export const model = () => MODELS[ls.get('model')] ? ls.get('model') : 'claude-opus-5-6';
export const fail = (message, code) => { throw Object.assign(new Error(message), { code, plain: true }); };

let sdk, sdkKey;
function client() {
  const k = key(); if (!k) fail('No AI key is connected yet.', 'no_key');
  if (sdkKey !== k) { sdk = new Anthropic({ apiKey: k, dangerouslyAllowBrowser: true }); sdkKey = k; } // the key is the person's own, and stays on their device
  return sdk;
}
const LONG = 'This is more text than the AI can read at once. Shorten it, or start a new chat.', BUSY = 'The AI is busy right now. Try again in a minute.', BROKEN = 'The AI gave an unusable answer. Try again.', CUT = 'The connection broke before the answer was finished. Try again.';
/** What the API says, what the person reads, and a code for the rest of the app. The first match wins. */
const REASONS = [[/credit balance|billing_error/i, 'The AI account is out of credits.'], [/usage limits?|spend_limit/i, 'Your Claude account reached its spending limit. You can change it in the Claude Console.'], [/retention/i, 'This model needs an account with 30-day data retention. Choose another model in Settings.', 'bad_request', /CORS/],
  [/CORS requests are not allowed/i, 'Your Claude account does not allow requests from a browser. An admin of the account decides that.', 'blocked'], [/anthropic-workspace-id/i, 'This key covers a whole organization. Make a key for one workspace.', 'no_key'],
  [/web.?(search|fetch).{0,60}not enabled/i, 'Web search is turned off for your Claude account. An admin can turn it on in the Claude Console.', 'web_off'], [/mcp_servers_disabled/i, 'Your Claude organization does not allow connected apps. Remove them in Settings.'], [/mcp/i, 'A connected app could not be reached. Check it in Settings, or remove it.'],
  [/prompt is too long|request_too_large|exceed.{0,40}context/i, LONG, 'too_long'], [/image/i, 'The AI could not read this picture. Try another one.']];
function explain(e) {
  if (e.plain) return e;
  const say = (m, code) => Object.assign(new Error(m), { code, plain: true }), { APIUserAbortError, APIConnectionError, APIError, AnthropicError } = Anthropic;
  if (e instanceof APIUserAbortError || e.name === 'AbortError') return say('Stopped.', 'stopped');
  if (e instanceof APIConnectionError) return say('Could not reach the AI. Check the internet connection.', 'offline');
  if (!(e instanceof APIError)) { if (/tool parameter JSON/.test(e.message)) return say(BROKEN, 'down'); if (e instanceof AnthropicError) return say(CUT, 'offline'); console.error(e); return say('Something broke on our side. Try again.', 'error'); }
  const s = e.status, type = e.type ?? '', all = `${type} ${e.message} ${e.error?.error?.details?.error_code ?? ''}`, known = !(s >= 500) && REASONS.find(([yes, , , no]) => yes.test(all) && !no?.test(all));
  if (known) return Object.assign(say(known[1], known[2] ?? 'bad_request'), { why: all });
  if (s === 401) return say('The AI key was rejected. Check it in Settings.', 'no_key');
  if (s === 403) return say('This key is not allowed to do that. Check its workspace and role in the Claude Console.', 'no_key');
  if (s === 404) return Object.assign(say('Your key cannot use this model. Choose another one in Settings.', 'no_model'), { why: all });
  if (s === 402) return say('The AI account is out of credits.', 'bad_request');
  if (s === 413) return say(LONG, 'too_long');
  if (s === 429 || s === 529 || /overloaded|rate_limit/.test(type)) return say(BUSY, 'busy');
  if (s === 400 || type === 'invalid_request_error') return Object.assign(say('The AI could not accept this request. Try a shorter input.', 'bad_request'), { why: all });
  return say('The AI service had a problem. Try again shortly.', 'down');
}
const rate = m => { const k = Object.keys(PRICE).find(k => m === k || m?.startsWith(k + '-2')); if (k) return [...PRICE[k], /haiku/.test(k) ? .1 : .05]; const o = Object.keys(ALSO).find(k => m === k || m?.startsWith(k + '-2')); return o && [...ALSO[o], .05].slice(0, 3); };
/** Adds the estimated cost to today. After a handover every model that wrote something has its own line and its own price. The bill is in the Claude Console. */
function count(m, as = model()) {
  const u = m?.usage; if (!u) return 0; const each = u.iterations?.some(x => x.type === 'fallback_message') ? u.iterations.filter(x => x.type === 'fallback_message' || x.output_tokens) : [u];
  let usd = (u.server_tool_use?.web_search_requests ?? 0) * .01;
  for (const x of each) {
    const who = x.model ?? as, [a, b, share] = rate(who) ?? rate(as), read = x.cache_read_input_tokens ?? 0, wrote = x.cache_creation_input_tokens ?? 0, fresh = x.input_tokens ?? 0, long = /haiku/.test(who) && fresh + read + wrote > 1e5;
    usd += ((fresh + read * share + wrote * 1.25) * (long ? .5 : a) + (x.output_tokens ?? 0) * (long ? 2.5 : b)) / 1e6;
  }
  S.usage[today()] = (S.usage[today()] ?? 0) + usd; save('usage'); return usd;
}
export const spent = () => S.usage[today()] ?? 0;
const STOPS = { refusal: ['The AI declined this request.', 'refused'], max_tokens: ['The answer was cut off because it got too long. Ask for something shorter.', 'cut'], model_context_window_exceeded: [LONG, 'too_long'], schema_enforcement_failed: [BROKEN, 'unusable'] };
const FALLBACK = 'server-side-fallback-2026-07-01'; // a declined request is retried on another model
const MOST = 2.7e6; // characters; about a million tokens, which is all a model can read
/** Text cut in the middle of an emoji is not valid JSON for the API, so every string is mended. Long input is stopped here, before it costs anything. */
function pack(body) {
  let n = 0; const s = JSON.stringify(body, function (k, v) { if (typeof v !== 'string') return v; if (!/^(encrypted_\w+|signature)$/.test(k) && !(k === 'data' && this.type === 'base64')) n += v.length; return v.toWellFormed?.() ?? v; });
  if (n > MOST) fail(LONG, 'too_long'); return JSON.parse(s);
}
async function run(body, { betas = [], signal, onText, as = model() } = {}) {
  let s, m;
  try {
    const own = /haiku/.test(as) ? {} : { fallbacks: 'default' }, all = [...new Set([...(own.fallbacks ? [FALLBACK] : []), ...betas])];
    s = client().beta.messages.stream({ model: as, ...own, ...(all.length && { betas: all }), ...pack(body) }, { signal });
    if (onText) s.on('text', t => onText(t));
    m = await s.finalMessage(); m.usd = count(m, as); const bad = STOPS[m.stop_reason]; if (bad) fail(...bad); return m;
  } catch (e) { const part = m ?? s?.currentMessage; if (!m && part) count(part, as); throw Object.assign(explain(e), { part: part && settled(part.content) }); }
}
/** After a handover in the middle of an answer, the thinking and the open calls of the first model must not be used or sent back. */
function settled(content) {
  const cut = content.findLastIndex(b => b.type === 'fallback'), done = new Set(content.map(b => b.tool_use_id));
  return content.filter((b, i) => i >= cut || !/^(tool_use|thinking|redacted_thinking|connector_text)$/.test(b.type) && (!/^(server|mcp)_tool_use$/.test(b.type) || done.has(b.id)));
}
const textOf = m => m.content.filter(b => b.type === 'text');

/** A free request that tells whether the key works. */
export async function status() {
  try { await client().models.retrieve(model()); return { ok: true }; } catch (e) { const x = explain(e); return { ok: false, code: x.code === 'busy' ? 'down' : x.code, message: x.message }; } // the app asks again by itself after 'down'
}
export async function text({ system, content, effort = 'medium', maxTokens = 32000, ...opt }) {
  const m = await run({ max_tokens: maxTokens, system, output_config: { effort }, messages: [{ role: 'user', content }] }, opt), blocks = textOf(m);
  if (!blocks.some(b => b.text.trim())) fail(BROKEN, 'down'); return { blocks, text: blocks.map(b => b.text).join(''), model: m.model, usd: m.usd };
}
export async function json({ system, content, schema, effort = 'medium', ...opt }) {
  for (let again = true; ; again = false) try { // now and then an answer does not fit the form; asking once more usually helps
    const m = await run({ max_tokens: 16000, system, output_config: { effort, format: { type: 'json_schema', schema } }, messages: [{ role: 'user', content }] }, opt);
    try { return JSON.parse(m.content.slice(m.content.findLastIndex(b => b.type === 'fallback') + 1).filter(b => b.type === 'text').map(b => b.text).join('')); } catch { fail(BROKEN, 'unusable'); }
  } catch (e) { if (e.code !== 'unusable' || !again) throw e; }
}
/** One turn of a conversation with tools. The history is sent as it came; `box` is the workspace the model's own code ran in. */
export async function chat({ system, messages, tools, servers = [], box, ...opt }) {
  const had = t => messages.some(m => m.content.some(b => b.type.startsWith(t)));
  const m = await run({ max_tokens: 32000, system, messages, cache_control: { type: 'ephemeral' }, output_config: { effort: 'medium' }, thinking: { type: 'adaptive', block_binding: { prefix_mismatch_behavior: 'drop_block' } }, ...(box && { container: box }),
    tools: [...tools, ...servers.map(x => ({ type: 'mcp_toolset', mcp_server_name: x.name }))], ...(servers.length && { mcp_servers: servers }) },
  { ...opt, betas: ['thinking-binding-controls-2026-08-01', ...(servers.length || had('mcp_') ? ['mcp-client-2025-11-20'] : []), ...(had('fallback') ? [FALLBACK] : [])] });
  return { content: settled(m.content), stop: m.stop_reason, box: m.container?.id };
}
