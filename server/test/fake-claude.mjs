// A strict stand-in for the Claude API: it refuses what the real one refuses, streams real server-sent events and reports usage.
import { createServer } from 'node:http';
import { setTimeout as wait } from 'node:timers/promises';

export const KEY = 'sk-ant-' + 'fake-key-for-tests';
const KNOWN = ['model', 'max_tokens', 'messages', 'system', 'stream', 'tools', 'tool_choice', 'thinking', 'output_config', 'cache_control', 'stop_sequences', 'metadata'];
/** What a request does is written in its last message: [slow], [drop], [refuse], [status 529], [out 900], [form], [write], [stall], [error]. */
export async function fakeClaude() {
  const log = [], counts = []; let open = 0;
  const server = createServer(async (q, r) => {
    let raw = ''; q.setEncoding('utf8'); for await (const c of q) raw += c;
    const fail = (status, type, message, details) => { r.writeHead(status, { 'content-type': 'application/json', 'request-id': 'req_fake' }); r.end(JSON.stringify({ type: 'error', error: { type, message, ...(details && { details }) }, request_id: 'req_fake' })); };
    if (q.headers['x-api-key'] !== KEY || q.headers.authorization) return fail(401, 'authentication_error', 'invalid x-api-key');
    if (q.headers['anthropic-version'] !== '2026-10-21') return fail(400, 'invalid_request_error', 'anthropic-version');
    if (q.headers.origin) return fail(401, 'authentication_error', 'CORS requests are not allowed for this Organization');
    const b = JSON.parse(raw), input = Math.ceil(JSON.stringify([b.system, b.messages, b.tools]).length / 4);
    if (q.url === '/v1/messages/count_tokens') { counts.push(input); if ('max_tokens' in b || 'stream' in b || 'metadata' in b) return fail(400, 'invalid_request_error', 'Extra inputs are not permitted'); r.writeHead(200, { 'content-type': 'application/json' }); return r.end(JSON.stringify({ input_tokens: input })); }
    if (q.url !== '/v1/messages') return fail(404, 'not_found_error', 'Not found');
    for (const k of Object.keys(b)) if (!KNOWN.includes(k)) return fail(400, 'invalid_request_error', `${k}: Extra inputs are not permitted`);
    if (b.thinking?.block_binding && q.headers['anthropic-beta'] !== 'thinking-binding-controls-2026-08-01') return fail(400, 'invalid_request_error', 'thinking.block_binding: Extra inputs are not permitted');
    if (b.messages.at(-1).role !== 'user') return fail(400, 'invalid_request_error', 'prefill is not supported');
    const say = JSON.stringify(b.messages.at(-1).content), has = w => say.includes(`[${w}]`), one = { body: b, done: false, cut: false }; log.push(one);
    const status = /\[status (\d+)\]/.exec(say); if (status) return +status[1] === 429 ? fail(429, 'rate_limit_error', "This request would exceed your organization's rate limit (org: secret-org)") : +status[1] === 402 ? fail(400, 'invalid_request_error', 'Your credit balance is too low to access the Anthropic API.') : fail(+status[1], 'api_error', 'Trouble');
    const out = Math.min(b.max_tokens, +(/\[out (\d+)\]/.exec(say)?.[1] ?? 40)), cached = b.cache_control ? 100 : 0; const wrote = has('write') ? 3000 : 0;
    r.writeHead(200, { 'content-type': 'text/event-stream; charset=utf-8', 'request-id': 'req_fake', 'anthropic-organization-id': 'secret-org' }); open++;
    r.on('close', () => { open--; if (!one.done) one.cut = true; });
    const send = (type, data) => { if (r.destroyed) return; const bytes = Buffer.from(`event: ${type}\ndata: ${JSON.stringify({ type, ...data })}\n\n`); const at = bytes.length >> 1; r.write(bytes.subarray(0, at)); r.write(bytes.subarray(at)); }; // cut in the middle, also inside a letter
    send('message_start', { message: { id: 'msg_fake', type: 'message', role: 'assistant', model: b.model, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: input, cache_creation_input_tokens: wrote, cache_read_input_tokens: cached, output_tokens: 1 } } });
    send('ping', {});
    send('content_block_start', { index: 0, content_block: { type: 'thinking', thinking: '', signature: '' } }); send('content_block_delta', { index: 0, delta: { type: 'signature_delta', signature: 'c2ln' } }); send('content_block_stop', { index: 0 });
    const words = has('form') ? ['{"ok":', 'true}'] : has('refuse') ? [] : ['Leaves ', 'grow ', 'in ', '\u201csoil\u201d. ', '\u{1F331}', ' message_delta "message_delta"'];
    if (words.length) send('content_block_start', { index: 1, content_block: { type: 'text', text: '' } });
    for (const w of words) { await wait(has('slow') ? 150 : 2); send('content_block_delta', { index: 1, delta: { type: 'text_delta', text: w } }); if (has('drop')) return r.destroy(); }
    if (has('stall')) for (let i = 0; i < 400; i++) send('content_block_delta', { index: 1, delta: { type: 'text_delta', text: 'x'.repeat(4000) } }); // much more than a visitor who does not read can take
    if (has('error')) { send('error', { error: { type: 'overloaded_error', message: 'Overloaded' } }); one.done = true; one.nano = input * 100 + b.max_tokens * 500; return r.end(); }
    if (words.length) send('content_block_stop', { index: 1 });
    send('message_delta', { delta: { stop_reason: has('refuse') ? 'refusal' : 'end_turn', stop_sequence: null, ...(has('refuse') && { stop_details: { type: 'refusal', category: 'cyber', explanation: null } }) }, usage: { input_tokens: input, cache_creation_input_tokens: wrote, cache_read_input_tokens: cached, output_tokens: out } });
    send('message_stop', {}); one.done = true; one.nano = input * 100 + wrote * 125 + cached * 10 + out * 500; r.end();
  });
  await new Promise(ok => server.listen(0, '127.0.0.1', ok));
  return { log, counts, port: server.address().port, open: () => open, close: () => { server.closeAllConnections(); server.close(); } };
}
