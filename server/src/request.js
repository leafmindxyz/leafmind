// What may be asked. Everything that is not named here is refused, because the owner pays for it.
import { stop } from './errors.js';

const FIELDS = new Set(['model', 'max_tokens', 'messages', 'system', 'stream', 'tools', 'tool_choice', 'thinking', 'output_config', 'cache_control', 'stop_sequences', 'metadata']);
const TOOL = new Set(['type', 'name', 'description', 'input_schema', 'strict', 'cache_control', 'eager_input_streaming', 'input_examples']);
const SEARCH = new Set(['type', 'name', 'max_uses', 'allowed_domains', 'blocked_domains', 'user_location', 'cache_control']);
const BLOCKS = new Set(['text', 'image', 'document', 'tool_use', 'tool_result', 'thinking', 'redacted_thinking']), INSIDE = new Set(['text', 'image', 'document']), SEARCHED = new Set(['server_tool_use', 'web_search_tool_result', 'code_execution_tool_result', 'bash_code_execution_tool_result']);
export const BETAS = ['thinking-binding-controls-2026-08-01'];
const IMAGE = 4784, IMAGES = 10, EXTRA = 2500; // the most tokens one picture can cost, pictures per request, and what the API adds for tools and forms

const no = m => stop('bad_request', m), obj = x => x && typeof x === 'object' && !Array.isArray(x);
const only = (x, keys, what) => { for (const k of Object.keys(x)) if (!keys.has(k)) no(`${what}${k} is not allowed with the free AI.`); };

export async function readBody(stream, max) {
  if (!stream) no('The request is empty.');
  const parts = [], r = stream.getReader(); let n = 0;
  for (;;) { const { done, value } = await r.read(); if (done) break; if ((n += value.length) > max) { r.cancel().catch(() => {}); stop('too_long'); } parts.push(value); }
  const all = new Uint8Array(n); let at = 0; for (const p of parts) { all.set(p, at); at += p.length; }
  let body; try { body = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(all)); } catch { no('The request is not valid JSON.'); } if (!obj(body)) no('The request is not a JSON object.');
  return { body, bytes: n };
}
export const betasOf = request => { const all = [...new Set((request.headers.get('anthropic-beta') ?? '').split(',').map(x => x.trim()).filter(Boolean))]; for (const b of all) if (!BETAS.includes(b)) no(`The beta ${b.slice(0, 60)} is not allowed with the free AI.`); return all; };

/** The bytes of the text after compatibility letters are taken apart, as a tokenizer may do: one letter can become eighteen. */
const spread = (body, seen) => { try { return new TextEncoder().encode(JSON.stringify(body, (k, v) => seen.has(v) ? '' : v).normalize('NFKC')).length; } catch { no('The request is nested too deeply.'); } };
/** Checks a request and returns the most tokens it can put in the prompt. A token is never shorter than one byte. Infinity: only the API can count it. */
export function check(body, bytes, s) {
  only(body, FIELDS, '');
  if (!s.models.includes(body.model)) no(`The free AI runs on ${s.models.join(', ')}.`);
  if (body.stream !== true) no('stream must be true.');
  if (!Number.isInteger(body.max_tokens) || body.max_tokens < 1 || body.max_tokens > s.maxOut) no(`max_tokens must be from 1 to ${s.maxOut}.`);
  let pictures = 0, data = 0, searches = 0, cited = false; const seen = new Set();
  const cache = x => { if (x?.cache_control != null && (x.cache_control.type !== 'ephemeral' || (x.cache_control.ttl ?? '5m') !== '5m')) no('Only the 5-minute cache is allowed with the free AI.'); };
  const block = (b, inside) => {
    if (!obj(b) || (inside && !INSIDE.has(b.type)) || !(BLOCKS.has(b.type) || (s.searches && SEARCHED.has(b.type)))) no(`Content of the type ${String(b?.type).slice(0, 60)} is not allowed with the free AI. If the chat began with your own Claude key, start a new one.`); cache(b);
    if (b.type === 'image') { if (b.source?.type !== 'base64' || typeof b.source.data !== 'string' || ++pictures > IMAGES) no(`Pictures must be sent as base64, ${IMAGES} at most.`); data += b.source.data.length; seen.add(b.source); }
    if (b.type === 'document') { if (b.source?.type !== 'text') no('Documents must be sent as text.'); if (b.citations?.enabled) cited = true; } // for citations the API numbers every sentence, which adds tokens
    if (b.type === 'tool_result' && Array.isArray(b.content)) b.content.forEach(x => block(x, true));
  };
  if (!Array.isArray(body.messages) || !body.messages.length) no('messages is empty.');
  for (const m of body.messages) { if (!obj(m) || !['user', 'assistant'].includes(m.role)) no('Each message is from user or assistant.'); if (Array.isArray(m.content)) m.content.forEach(b => block(b)); else if (typeof m.content !== 'string') no('The content of a message is missing.'); }
  if (Array.isArray(body.system)) for (const b of body.system) { if (b?.type !== 'text') no('system must be text.'); cache(b); } else if (body.system != null && typeof body.system !== 'string') no('system must be text.');
  cache(body);
  if (body.tools != null && !Array.isArray(body.tools)) no('tools must be a list.');
  for (const t of body.tools ?? []) {
    if (obj(t) && (t.type ?? 'custom') === 'custom') { only(t, TOOL, 'tools: '); cache(t); continue; }
    if (!s.searches || !/^web_search_\d{8}$/.test(t?.type)) no(`The tool ${String(t?.type ?? t?.name).slice(0, 60)} is not allowed with the free AI.`);
    only(t, SEARCH, 'tools: '); cache(t); if (searches || !Number.isInteger(t.max_uses) || t.max_uses < 1 || t.max_uses > s.searches) no(`Web search needs max_uses from 1 to ${s.searches}.`); searches = t.max_uses;
  }
  if (body.output_config != null) { if (!obj(body.output_config)) no('output_config must be an object.'); only(body.output_config, new Set(['effort', 'format']), 'output_config: '); }
  if (body.thinking != null) { if (!obj(body.thinking)) no('thinking must be an object.'); only(body.thinking, new Set(['type', 'display', 'block_binding']), 'thinking: '); }
  return { searches, bound: cited ? Infinity : Math.max(bytes - data, spread(body, seen)) + pictures * IMAGE + EXTRA };
}
