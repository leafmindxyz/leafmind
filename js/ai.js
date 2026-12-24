// The only file that talks to a model. With the person's own key, requests go straight from this browser to the Claude API.
// Without one they go to Leafmind's server, if config.js has its address (`api`). It adds its own key and sets a limit per day.
import { S, locks, ls, save, today } from './store.js';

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
function explain(e, served) {
  if (e.plain) return e;
  const say = (m, code) => Object.assign(new Error(m), { code, plain: true }), { APIUserAbortError, APIConnectionError, APIError, AnthropicError } = Anthropic;
  if (e instanceof APIUserAbortError || e.name === 'AbortError') return say('Stopped.', 'stopped');
  if (served && e instanceof APIConnectionError) { lost = true; return say(AWAY, 'offline'); }
  if (served && e instanceof APIError) { lost = false; const x = e.error?.error; return x?.details?.error_code ? refused(x) : e.status === 529 || /overloaded|rate_limit/.test(e.type) ? say(BUSY, 'busy') : say('The AI service had a problem. Try again shortly.', 'down'); }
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
/** What an answer cost. After a handover every model that wrote something has its own line and its own price. The bill is in the Claude Console. */
function price(m, as) {
  const u = m?.usage; if (!u) return 0; const each = u.iterations?.some(x => x.type === 'fallback_message') ? u.iterations.filter(x => x.type === 'fallback_message' || x.output_tokens) : [u];
  let usd = (u.server_tool_use?.web_search_requests ?? 0) * .01;
  for (const x of each) {
    const who = x.model ?? as, [a, b, share] = rate(who) ?? rate(as), read = x.cache_read_input_tokens ?? 0, wrote = x.cache_creation_input_tokens ?? 0, fresh = x.input_tokens ?? 0, long = /haiku/.test(who) && fresh + read + wrote > 1e5;
    usd += ((fresh + read * share + wrote * 1.25) * (long ? .5 : a) + (x.output_tokens ?? 0) * (long ? 2.5 : b)) / 1e6;
  }
  return usd;
}
/** Adds the estimated cost to today. */
function count(m, as = model()) { const usd = price(m, as); if (!m?.usage) return 0; S.usage[today()] = (S.usage[today()] ?? 0) + usd; save('usage'); return usd; }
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
  if (served()) return serve(body, { betas, signal, onText }); let s, m;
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

/* ---------- Leafmind's server: the free allowance of every visitor, or the larger one of a wallet that holds the token ---------- */
const API = String(window.SITE?.api ?? '').replace(/\/+$/, ''), AWAY = 'Could not reach the free AI. Check the internet connection, or use your own key in Settings.', OWN = ' You can use your own key until then. Add it in Settings.';
const mem = {}, shelf = k => k.startsWith('holder') ? 'sessionStorage' : 'localStorage'; // a signature counts for one tab, the free allowance for the whole browser
const read = k => { try { return JSON.parse(window[shelf(k)].getItem('leafmind-' + k)); } catch { return mem[k] ?? null; } };
const put = (k, v) => { mem[k] = v; try { if (v) window[shelf(k)].setItem('leafmind-' + k, JSON.stringify(v)); else window[shelf(k)].removeItem('leafmind-' + k); } catch { /* private mode */ } };
const alive = t => t?.token && Date.parse(t.expires_at) > Date.now() + 6e4 ? t : null;
/** Called when the allowance or the state of the server changed. */
export const on = { tell: () => {} };
let H = null, soon, asked = 0, asking = null, shut = null, lost = false, seenAt = 0; // H: what /health said. shut: closed for a while, and why
/** The signed in wallet. It has to be the connected one. */
export const holder = () => { const t = API && alive(read('holder')); return t && t.address.toLowerCase() === ls.get('address')?.toLowerCase() ? t : null; };
/** Who pays for the next request: 'key', 'holder', 'free', or '' when there is no way. */
export const mode = () => key() ? 'key' : !API ? '' : holder() ? 'holder' : H && !H.free ? '' : 'free';
export const ready = () => !!mode(), any = () => !!key() || !!API, offered = !!API, served = () => !!API && !key(), seen = () => !!read('guest') || !!holder(), offers = () => H;

const day = t => Date.parse(t) - Date.now() < 864e5 ? `at ${t.slice(11, 16)} UTC` : `on ${new Date(t).toLocaleDateString('en', { month: 'long', day: 'numeric', timeZone: 'UTC' })} at ${t.slice(11, 16)} UTC`;
const again = t => t ? ` It starts again ${day(t)}.` : ' There is no date for the restart yet.';
/** What the server refused, in words, with a code for the app. 'used': wait for the reset. */
const NO = {
  allowance_used: (t, say) => [`What is left of ${/network/.test(say) ? 'the free AI for your network' : 'your free AI'} today is not enough for this.${again(t)}${OWN}`, 'used'], closed_today: t => [`The free AI for everybody is used up for today.${again(t)}${OWN}`, 'used'], closed_month: t => [`The free AI for everybody is used up for now.${again(t)}${OWN}`, 'used'],
  too_many_guests: t => [`Free AI was started too often from your network today.${t ? again(t) : ' Try again tomorrow, UTC.'}${OWN}`, 'used'], free_off: () => ['Free AI is switched off at the moment. You can use your own key. Add it in Settings.', 'closed'],
  session: () => ['Your wallet sign-in has ended. Sign in again in Settings, or try again to use the free AI.', 'session'], not_enough: () => ['This wallet does not hold enough tokens, or has not held them long enough. The free AI still works.', 'not_enough'],
  not_live: () => ['The allowance for token holders is not open at the moment. The free AI may still work. Try again.', 'not_enough'],
  too_long: () => ['This is more than the free AI accepts in one request. Shorten it, start a new chat, or use your own key in Settings.', 'too_long'], too_costly: () => ['This one request could cost more than a whole day of free AI. Make it smaller, or use your own key in Settings.', 'too_long'],
  rate: () => ['Too many requests in a short time. Wait a minute, then try again.', 'busy'], busy: () => ['Your other requests are still running. Try again in a few seconds.', 'busy'], ai_busy: () => [BUSY, 'busy'], ai_down: () => ['The AI service had a problem. Try again shortly.', 'down'], chain: () => ['Base could not be reached to check your wallet. Try again in a minute.', 'down'],
  guest: () => ['The free AI did not recognise this browser. Try again.', 'guest'], origin: () => ['The free AI does not work on this address of the site. You can use your own key in Settings.', 'closed'],
};
function refused(x) {
  const c = x?.details?.error_code, t = x?.details?.resets_at, [message, code] = NO[/^(off|setup)$/.test(c) ? 'free_off' : c]?.(t, x.message) ?? [x?.message || 'The free AI could not take this request.', c ?? 'down'];
  if (/^closed_|^too_many/.test(c)) shut = { until: t ? Date.parse(t) : Date.now() + 6e5, message }; if (/^(session|not_enough|not_live)$/.test(c)) signOut(); if (/^(off|setup|free_off)$/.test(c) && H) H.free = null;
  return Object.assign(new Error(message), { code, plain: true });
}
async function call(path, { body, token } = {}) {
  const was = lost; let r, j; try { r = await fetch(API + path, { method: body ? 'POST' : 'GET', headers: { ...(body && { 'content-type': 'application/json' }), ...(token && { authorization: `Bearer ${token}` }) }, ...(body && { body: JSON.stringify(body) }), signal: AbortSignal.timeout?.(20000) }); j = await r.json(); lost = false; } catch { lost = true; if (!was) on.tell(); fail(AWAY, 'offline'); }
  if (was) on.tell();
  if (!r.ok) throw refused(j?.error); return j;
}
const health = async () => H && Date.now() - asked < (H.free?.open ? 6e5 : 6e4) ? H : asking ??= call('/health').then(j => { if (!j?.limits?.models?.length) fail(AWAY, 'offline'); H = j; asked = Date.now(); if (j.state === 'off' || j.state === 'setup') H.free = null; return H; }).finally(() => { asking = null; });
/** The token of this browser. The first use of the AI asks for one, never opening a page. Only one tab asks. */
const guest = async bad => { const l = await locks, get = async () => { const t = read('guest'); if (alive(t) && t.token !== bad) return t; const n = t?.token ? await call('/guest', { body: { token: t.token } }).catch(e => { if (e.code !== 'guest') throw e; return call('/guest', { body: {} }); }) : await call('/guest', { body: {} }); put('guest', { token: n.token, expires_at: n.expires_at }); return n; }; return l ? l.request('leafmind-guest', get) : get(); };
const pass = async bad => holder() ?? guest(bad);

/** What is left today, as a share of the allowance. Null before the first request. */
export function left() { const x = served() && read(holder() ? 'holder-left' : 'free-left'); return !x ? null : Date.parse(x.resets) <= Date.now() ? { ...x, usd: x.all, part: 1 } : { ...x, part: x.all > 0 ? Math.max(0, x.usd / x.all) : 0 }; }
async function look() {
  const who = holder() ? 'holder' : 'free', t = holder() ?? alive(read('guest')); if (!t) return null; seenAt = Date.now();
  try { const a = await call('/allowance', { token: t.token }); if (!a.open) refused({ details: { error_code: 'closed_today', resets_at: a.resets_at } }); else shut = null; put(who + '-left', { usd: a.left_usd, all: a.allowance_usd, resets: a.resets_at }); return a; } catch (e) { if (e.code === 'guest') put('guest', { ...t, expires_at: 0 }); if (!/^(guest|session|not_enough)$/.test(e.code)) throw e; return null; } finally { on.tell(); }
}
/** The state of the free AI as far as this tab knows, without asking the server. */
export function known() {
  const L = left(), no = (code, message) => ({ ok: false, code, message });
  if (lost) return no('offline', AWAY); if (!mode()) return no('closed', NO.free_off()[0]); if (shut && Date.now() < shut.until) return no('used', shut.message);
  if (L && L.part < .01) return no('used', `Your free AI for today is used up.${again(L.resets)}${OWN}`); if (mode() === 'free' && H?.free.open === false) return no('used', `The free AI for everybody is used up for today.${again(new Date(Date.parse(today()) + 864e5).toISOString())}${OWN}`); return { ok: true };
}
const part = p => p > 0 && p < .01 ? 'under 1%' : `${Math.floor(p * 100 + 1e-9)}%`;
/** One quiet line: what is left. */
export function meter() { const k = known(), L = left(), n = mode() === 'holder' ? 'Holder AI' : 'Free AI'; return k.ok ? L ? `${n}: ${part(L.part)} left today` : `${n}: ready` : `${n}: ${{ used: 'used up for now', offline: 'cannot be reached' }[k.code] ?? 'switched off'}`; }
/** The rough share of a day that a job takes, from its tokens in and out. Null when it cannot be known. */
export const share = (input, output) => { const all = left()?.all ?? H?.free?.allowance_usd, p = PRICE[H?.limits.models[0]]; return served() && all && p ? (input * p[0] + output * p[1]) / 1e6 / all : null; };
/** How much text may be read whole for one question, in characters. */
export const reach = () => served() ? Math.min(12e4, (H?.limits.max_input_tokens ?? 6e4) * 2 / 3) : 12e4;

/** Two requests at a time. The server sets the highest possible cost of each one aside, so more would only be refused. */
let going = 0, held = 0; const line = [];
const enter = signal => new Promise((ok, no) => {
  const stop = () => { line.splice(line.indexOf(go), 1); no(new DOMException('Stopped', 'AbortError')); }, go = () => { signal?.removeEventListener('abort', stop); going++; ok(); };
  if (signal?.aborted) return no(new DOMException('Stopped', 'AbortError')); if (going < 2) return go(); line.push(go); signal?.addEventListener('abort', stop);
});
const leave = () => { going--; line.shift()?.(); };
/** Asks for no longer an answer than the server allows and than what is left today can pay. */
function fit(b, as, limits) {
  const p = PRICE[as], text = JSON.stringify(b), size = new Blob([text]).size, n = Math.min(b.max_tokens, limits.max_output_tokens); if (size > limits.max_body_bytes) throw refused({ details: { error_code: 'too_long' } });
  const input = (/"citations":\{"enabled":true/.test(text) ? limits.max_input_tokens : Math.min(size + 3000, limits.max_input_tokens)) * (p?.[0] ?? 0) * 1.25 / 1e6, L = left(), can = L && p ? ((L.usd - held - input) * .97) / p[1] * 1e6 : n;
  const max_tokens = Math.floor(Math.min(n, Math.max(2000, can))); return { b: { ...b, max_tokens }, need: input + max_tokens * (p?.[1] ?? 0) / 1e6 };
}
async function serve(body, { betas, signal, onText }) {
  let s, m, as, need = 0, inside = false, broke = false;
  try {
    await enter(signal); inside = true; const { limits } = await health(); as = limits.models[0]; const all = pack(body); let x = fit(all, as, limits), bad, smaller = false; held += need = x.need;
    for (let t; ;) try {
      t = await pass(bad); if (signal?.aborted) throw new DOMException('Stopped', 'AbortError');
      s = new Anthropic({ apiKey: t.token, baseURL: API, dangerouslyAllowBrowser: true }).beta.messages.stream({ model: as, ...(betas.length && { betas }), ...x.b }, { signal }); // not a key: a pass of our server, worth one allowance
      if (onText) s.on('text', t => onText(t)); m = await s.finalMessage(); lost = false; break;
    } catch (e) {
      const c = e.error?.error?.details?.error_code; if (c === 'guest' && !bad) { bad = t.token; continue; } // a pass that ran out is renewed once
      if (smaller || !/^(allowance_used|busy)$/.test(c)) throw e; smaller = true; await look().catch(() => {}); // another tab or a stopped answer used more than this tab knew: ask once more, for no longer an answer than what is left can pay
      held = Math.max(0, held - need); need = 0; const y = fit(all, as, limits); if (y.b.max_tokens >= x.b.max_tokens) throw e; x = y; held += need = x.need;
    }
    m.usd = 0; const end = STOPS[m.stop_reason]; if (end) fail(...end); return m; // nothing of this is the person's bill
  } catch (e) { broke = !m && !e.error?.error?.details; const p = m ?? s?.currentMessage; throw Object.assign(explain(e, true), { by: as, part: p && settled(p.content) }); } finally {
    if (inside) { leave(); held = Math.max(0, held - need); } const k = holder() ? 'holder-left' : 'free-left', L = read(k), cost = price(m ?? s?.currentMessage, as); if (L && cost) put(k, { ...L, usd: Math.max(0, L.usd - cost) }); on.tell();
    if (inside) { clearTimeout(soon); soon = setTimeout(() => { if (!going) look().catch(() => {}); }, broke ? 2500 : 700); } // the server knows the exact cost once the answer has ended
  }
}
/** A conversation as the server takes it: text and our own tools. Thinking goes back only to the model that wrote it. */
const portable = (messages, as, web) => messages.map(m => ({ role: m.role, content: m.role === 'user' || m.by === as ? m.content.filter(b => web || !/^server_tool_use$|._tool_result$/.test(b.type)) : m.content.flatMap(b => b.type === 'text' ? b.text.trim() ? [{ type: 'text', text: b.text }] : [] : b.type === 'tool_use' ? [{ type: b.type, id: b.id, name: b.name, input: b.input }] : []) })).filter(m => m.content.length);
/** And as the person's own key takes it: thinking from the server's account means nothing there. */
const home = messages => messages.some(m => m.by) ? messages.map(({ by, ...m }) => by ? { ...m, content: m.content.filter(b => !/thinking$/.test(b.type)) } : m).filter(m => m.content.length) : messages;
const INDOORS = `\nHere you cannot search the web, open web pages or use connected apps. If the task needs that, say plainly that it works only with the person's own Claude key, which they can add in Settings, and do the part that is possible without it. Never present something you remember as looked up now.`;

/** Proves with a signed message that a wallet is the person's own. It moves nothing. `sign` asks the wallet. */
export async function signIn({ from, sign }) {
  const { message } = await call('/session', { body: { address: from } });
  if (!String(message).toLowerCase().startsWith(`${location.host} wants you to sign in with your ethereum account:\n${from}\n`.toLowerCase())) fail('The server sent a message that is not for this site and wallet, so nothing was signed.');
  const signature = await sign(message), t = await call('/session', { body: { message, signature } }); put('holder', { token: t.token, address: t.address, expires_at: t.expires_at }); shut = null;
  const a = await look(); if (!a?.holds_enough) throw refused({ details: { error_code: 'not_enough' } });
}
export const signOut = () => { if (!API) return; put('holder'); put('holder-left'); on.tell(); };
if (API) addEventListener('storage', e => { if (/^leafmind-(guest|free-left|address)$/.test(e.key)) on.tell(); }); // another tab used the AI

/** A free request that tells whether the key works. */
export async function status() {
  if (served()) try { const k = known(); if (!k.ok && k.code === 'used' && Date.now() - seenAt < 3e5) return k; if (lost) asked = 0; await health(); await look(); return known(); } catch (e) { const k = known(); return k.ok ? { ok: false, code: e.code, message: e.message } : k; }
  try { await client().models.retrieve(model()); return { ok: true }; } catch (e) { const x = explain(e); return { ok: false, code: x.code === 'busy' ? 'down' : x.code, message: x.message }; } // the app asks again by itself after 'down'
}
export async function text({ system, content, effort = 'medium', maxTokens = 32000, ...opt }) {
  if (served() && maxTokens > 32000) system += `\n\nKeep the whole answer under about ${Math.round(((await health().catch(() => null))?.limits.max_output_tokens ?? 16000) * .7)} tokens. A longer one is cut off.`;
  const m = await run({ max_tokens: maxTokens, system, output_config: { effort }, messages: [{ role: 'user', content }] }, opt), blocks = textOf(m);
  if (!blocks.some(b => b.text.trim())) fail(BROKEN, 'down'); return { blocks, text: blocks.map(b => b.text).join(''), model: m.model, usd: m.usd };
}
export async function json({ system, content, schema, effort = 'medium', ...opt }) {
  if (served() && effort === 'high') effort = 'medium'; for (let again = true; ; again = false) try { // now and then an answer does not fit the form; asking once more usually helps
    const m = await run({ max_tokens: 16000, system, output_config: { effort, format: { type: 'json_schema', schema } }, messages: [{ role: 'user', content }] }, opt);
    try { return JSON.parse(m.content.slice(m.content.findLastIndex(b => b.type === 'fallback') + 1).filter(b => b.type === 'text').map(b => b.text).join('')); } catch { fail(BROKEN, 'unusable'); }
  } catch (e) { if (e.code !== 'unusable' || !again) throw e; }
}
/** One turn of a conversation with tools. The history is sent as it came; `box` is the workspace the model's own code ran in. */
export async function chat({ system, messages, tools, servers = [], box, ...opt }) {
  const thinking = { type: 'adaptive', block_binding: { prefix_mismatch_behavior: 'drop_block' } }, betas = ['thinking-binding-controls-2026-08-01'];
  if (served()) {
    const { limits: { models: [as], web_searches: n } } = await health(), m = await run({ max_tokens: 32000, system: n ? system : system + INDOORS, messages: portable(messages, as, n > 0), cache_control: { type: 'ephemeral' }, output_config: { effort: 'medium' }, thinking,
      tools: tools.flatMap(t => !t.type ? [t] : n && /^web_search/.test(t.type) ? [{ ...t, max_uses: Math.min(n, t.max_uses) }] : []) }, { ...opt, betas });
    return { content: m.content, stop: m.stop_reason, by: as };
  }
  messages = home(messages); const had = t => messages.some(m => m.content.some(b => b.type.startsWith(t)));
  const m = await run({ max_tokens: 32000, system, messages, cache_control: { type: 'ephemeral' }, output_config: { effort: 'medium' }, thinking, ...(box && { container: box }),
    tools: [...tools, ...servers.map(x => ({ type: 'mcp_toolset', mcp_server_name: x.name }))], ...(servers.length && { mcp_servers: servers }) },
  { ...opt, betas: [...betas, ...(servers.length || had('mcp_') ? ['mcp-client-2025-11-20'] : []), ...(had('fallback') ? [FALLBACK] : [])] });
  return { content: settled(m.content), stop: m.stop_reason, box: m.container?.id };
}
