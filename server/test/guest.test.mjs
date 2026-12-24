// The free AI for visitors without a wallet. No blockchain is needed here.
import { test, before, after, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { runInThisContext } from 'node:vm';
import { build } from 'esbuild';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { fakeClaude, KEY } from './fake-claude.mjs';

const HOST = '127.0.0.1', SITE = 'https://leafmind.xyz', DAY = 86_400_000;
globalThis.window = globalThis; runInThisContext(readFileSync(new URL('./anthropic.min.js', import.meta.url), 'utf8')); // the SDK the site itself uses
const { Anthropic } = globalThis; let claude, script; const running = [];
before(async () => { claude = await fakeClaude(); script = (await build({ entryPoints: [new URL('./entry.js', import.meta.url).pathname], bundle: true, format: 'esm', write: false, external: ['cloudflare:workers'] })).outputFiles[0].text; });
after(() => claude.close()); afterEach(() => Promise.all(running.splice(0).map(m => m.dispose())));

/** The server as it is right after the first deploy with a key: no token address, nothing else set. */
async function up(more = {}, keep) {
  const mf = new Miniflare({ ...convertV4MiniflareOptions({ modules: [{ type: 'ESModule', path: 'index.js', contents: script }], compatibilityDate: '2026-12-17', durableObjects: { LEDGER: { className: 'Ledger', useSQLite: true }, RELAY: { className: 'Relay', useSQLite: true } }, bindings: { ANTHROPIC_API_KEY: KEY, FAKE_CLAUDE: `http://${HOST}:${claude.port}`, ...more } }), ...keep && { resourcePersistencePath: keep } }); running.push(mf);
  const url = (await mf.ready).origin, call = (path, { ip = '203.0.113.7', ...o } = {}) => fetch(url + path, { ...o, headers: { origin: SITE, 'cf-connecting-ip': ip, ...(o.body && { 'content-type': 'application/json' }), ...o.headers } });
  const post = (path, body, o = {}) => call(path, { method: 'POST', body: JSON.stringify(body), ...o }), json = async p => (await p).json();
  return { url, call, post, crash: () => mf.dispose(running.splice(running.indexOf(mf), 1)), clock: ms => call(`/__clock?shift=${ms}`), rows: () => json(call('/__rows')), tidy: () => json(call('/__tidy')), health: () => json(call('/health')),
    guest: async (ip, token) => { const r = await post('/guest', token ? { token } : {}, { ip }); assert.equal(r.status, 200, await r.clone().text()); return (await r.json()).token; },
    ask: (token, text = 'Hi', { ip, ...more } = {}) => post('/v1/messages', { stream: true, model: 'claude-haiku-5-5', max_tokens: 1000, messages: [{ role: 'user', content: text }], ...more }, { ip, headers: auth(token) }),
    left: (token, ip) => json(call('/allowance', { ip, headers: auth(token) })) };
}
const auth = t => ({ authorization: `Bearer ${t}` }), errorOf = async r => (await r.json()).error?.details ?? {};
const refused = async (p, status, code) => { const r = await p, d = await errorOf(r); assert.deepEqual([r.status, d.error_code], [status, code]); return d; };
const near = (a, b) => assert.ok(Math.abs(a - b) < 2e-6, `${a} is not ${b}`), nano = from => claude.log.slice(from).reduce((n, l) => n + l.nano, 0);

test('a visitor without key, account or wallet uses the AI as soon as the Claude key is set', async () => {
  const s = await up(), h = await s.health(); assert.deepEqual([h.state, h.live, h.free, h.holders, h.token, h.tiers, h.to_fix], ['live', true, { open: true, allowance_usd: .03 }, 'not_live', null, [], []]);
  const r = await s.post('/guest', {}), g = await r.json(); assert.deepEqual(Object.keys(g), ['token', 'expires_at']); assert.match(g.token, /^lg1\./); assert.ok(Date.parse(g.expires_at) > Date.now() + DAY); assert.equal(r.headers.get('access-control-allow-origin'), SITE); assert.equal(r.headers.get('cache-control'), 'no-store');
  const v = await s.left(g.token); assert.deepEqual([v.kind, v.address, v.holds_enough, v.allowance_usd, v.used_usd, v.left_usd, v.open], ['guest', null, false, .03, 0, .03, true]); assert.match(v.resets_at, /T00:00:00\.000Z$/); assert.deepEqual(v.limits, h.limits);
  const n = claude.log.length;
  for (const o of [{ apiKey: g.token }, { apiKey: null, authToken: g.token }]) { const c = new Anthropic({ baseURL: s.url, dangerouslyAllowBrowser: true, defaultHeaders: { origin: SITE, 'cf-connecting-ip': '203.0.113.7' }, ...o }), m = await c.beta.messages.stream({ model: h.limits.models[0], max_tokens: h.limits.max_output_tokens, messages: [{ role: 'user', content: 'Hello [out 700]' }] }).finalMessage(); assert.equal(m.usage.output_tokens, 700); }
  const now = await s.left(g.token); near(now.used_usd, nano(n) / 1e9); near(now.left_usd, .03 - now.used_usd); // the real cost, not what was set aside
  const id = claude.log.at(-1).body.metadata.user_id; assert.match(id, /^[0-9a-f]{32}$/); assert.ok(!Buffer.from(g.token.split('.')[1], 'base64url').toString().includes(id));
  await refused(s.post('/session', { address: '0x4200000000000000000000000000000000000006' }), 503, 'not_live'); await refused(s.call('/allowance', { headers: auth('lm1.x.y') }), 503, 'not_live');
});

test('an ordinary day fits: three full pages, or a long chat with 5,000 tokens of context', async () => {
  const s = await up(), page = 'Build a page [out 16000] ' + 'a brief '.repeat(2000), t = await s.guest(); // 16,000 bytes, the longest answer there is
  for (let i = 0; i < 3; i++) { const r = await s.ask(t, page, { max_tokens: 16000 }); assert.equal(r.status, 200, `page ${i}`); await r.text(); }
  await refused(s.ask(t, page, { max_tokens: 16000 }), 429, 'allowance_used');
  const c = await s.guest('203.0.113.8'); let n = 0; for (;; n++) { const r = await s.ask(c, 'Chat [out 600] ' + 'some words '.repeat(1800), { max_tokens: 16000, ip: '203.0.113.8' }); if (r.status !== 200) { assert.equal((await errorOf(r)).error_code, 'allowance_used'); break; } await r.text(); } // about 5,000 tokens each time, nothing from the cache
  assert.ok(n >= 20, `${n} answers`);
  const w = await s.guest('203.0.113.9'); assert.equal((await s.ask(w, 'x'.repeat(1.5e5), { max_tokens: 16000, ip: '203.0.113.9' })).status, 200); // the largest request of all fits too
});

test('renewal goes on with the use of the day, also after the token has expired', async () => {
  const s = await up(), t = await s.guest(); await (await s.ask(t, 'Hi [out 900]')).text(); const used = (await s.left(t)).used_usd; assert.ok(used > 0);
  const t2 = await s.guest('198.51.100.1', t); assert.notEqual(t2, t); assert.equal((await s.left(t2)).used_usd, used); assert.equal((await s.left(t)).used_usd, used); // both are the same guest
  for (let i = 0; i < 40; i++) await s.guest(undefined, t); assert.equal((await s.rows()).spent.find(r => r.k.startsWith('n:')).used, 1); // renewals are not new visitors
  await s.clock(8 * DAY); await refused(s.call('/allowance', { headers: auth(t) }), 401, 'guest'); const d = await refused(s.ask(t), 401, 'guest'); assert.equal(d.resets_at, undefined);
  const t3 = await s.guest(undefined, t); await (await s.ask(t3, 'Hi [out 900]')).text(); const again = await s.guest(undefined, t); assert.ok((await s.left(again)).used_usd > 0); // an expired token cannot be renewed twice for two allowances
  await s.clock(40 * DAY); await s.guest(undefined, t); assert.equal((await s.rows()).spent.filter(r => r.k.startsWith('n:') && r.day === new Date(Date.now() + 40 * DAY).toISOString().slice(0, 10))[0].used, 1); // too old: counts as a new visitor
});

test('forged, changed and foreign tokens', async () => {
  const s = await up({ SITES: `${SITE} https://other.example` }), n = claude.log.length, t = await s.guest(), [, body, sig] = t.split('.'), x = JSON.parse(Buffer.from(body, 'base64url')), as = o => Buffer.from(JSON.stringify({ ...x, ...o })).toString('base64url');
  for (const bad of ['', 'lg1.x.y', 'lg1.', `lg1.${as({ w: 'f'.repeat(32) })}.${sig}`, `lg1.${as({ e: x.e + DAY })}.${sig}`, `lg1.${body}.${'A'.repeat(43)}`, `lg2.${body}.${sig}`, t + 'A', KEY]) { await refused(s.call('/allowance', { headers: auth(bad) }), 401, 'guest'); await refused(s.ask(bad), 401, 'guest'); }
  await refused(s.call('/allowance', { headers: { ...auth(t), origin: 'https://other.example' } }), 401, 'guest'); await refused(s.post('/guest', {}, { headers: { origin: 'https://evil.example' } }), 403, 'origin');
  const fresh = JSON.parse(Buffer.from((await s.guest(undefined, `lg1.${as({ w: 'f'.repeat(32) })}.${sig}`)).split('.')[1], 'base64url')); assert.ok(![x.w, 'f'.repeat(32)].includes(fresh.w)); // a forged one is not renewed: a new visitor, and counted as one
  assert.equal((await s.rows()).spent.find(r => r.k.startsWith('n:')).used, 2);
  const h = await up({ TOKEN_ADDRESS: '0x4200000000000000000000000000000000000006', MIN_TOKENS: '100' }), g = await h.guest(); assert.equal((await h.health()).holders, 'live');
  await refused(h.call('/allowance', { headers: auth(g.replace('lg1', 'lm1')) }), 401, 'session'); assert.equal((await h.left(g)).kind, 'guest'); // a guest cannot dress up as a holder
  const a = privateKeyToAccount(generatePrivateKey()), { message } = await (await h.post('/session', { address: a.address })).json(), { token } = await (await h.post('/session', { message, signature: await a.signMessage({ message }) })).json(); assert.match(token, /^lm1\./); await refused(h.ask(token.replace('lm1', 'lg1')), 401, 'guest');
  for (const b of ['', '[]', '{', '"x"']) await refused(s.call('/guest', { method: 'POST', body: b, headers: { 'content-type': 'application/json' } }), 400, 'bad_request'); assert.equal((await s.post('/guest', { token: 5 })).status, 200); assert.equal(claude.log.length, n);
});

test('clearing the storage: many tokens from one address share one limit', async () => {
  const s = await up({ FREE_IP_USD: '0.05', FREE_GUESTS_PER_IP: '12' }), n = claude.log.length, all = []; for (let i = 0; i < 12; i++) all.push(await s.guest());
  const d = await refused(s.post('/guest', {}), 429, 'too_many_guests'); assert.match(d.resets_at, /T00:00:00\.000Z$/); assert.ok(await s.guest('198.51.100.9')); assert.ok(await s.guest(undefined, all[0])); // others, and those who were here before, still get in
  let r; for (const t of all) for (;;) { r = await s.ask(t, 'Hi [out 8000]', { max_tokens: 8000 }); if (r.status !== 200) break; await r.text(); }
  const e = (await r.json()).error; assert.equal(e.details.error_code, 'allowance_used'); assert.match(e.message, /network/); assert.ok(nano(n) <= 5e7, String(nano(n))); assert.ok(nano(n) > 4e7);
  const last = await s.left(all.at(-1)); assert.equal(last.used_usd, 0); assert.ok(last.left_usd < .005); assert.equal((await s.left(all[0])).allowance_usd, .03); // the address decides what is left
});

test('changing the address does not bring a new allowance for the same token', async () => {
  const s = await up(), n = claude.log.length, t = await s.guest(); let ok = 0;
  for (let i = 0; i < 30; i++) { const r = await s.ask(t, 'Hi [out 8000]', { max_tokens: 8000, ip: `198.51.100.${i}` }); if (r.status === 200) ok++; await r.text(); }
  assert.ok(ok >= 5 && ok <= 7, String(ok)); assert.ok(nano(n) <= 3e7);
});

test('new addresses and new tokens at once run into the budget for all visitors', async () => {
  const s = await up({ FREE_DAY_BUDGET_USD: '0.02' }), n = claude.log.length; let last;
  for (let i = 0; i < 12; i++) { const ip = `198.51.100.${i}`; last = await s.ask(await s.guest(ip), 'Hi [out 8000]', { max_tokens: 8000, ip }); if (last.status !== 200) break; await last.text(); }
  await refused(Promise.resolve(last), 429, 'closed_today'); assert.ok(nano(n) <= 2e7);
});

test('IPv6: a whole /64 is one address, however it is written', async () => {
  const s = await up({ FREE_GUESTS_PER_IP: '5' }); for (const ip of ['2001:db8:0:7::1', '2001:db8:0:7:aaaa:bbbb:cccc:dddd', '2001:0db8:0000:0007::5', '2001:DB8:0:7:1::', '2001:db8::7:0:0:0:9']) await s.guest(ip);
  await refused(s.post('/guest', {}, { ip: '2001:db8:0:7:ffff::2' }), 429, 'too_many_guests'); assert.ok(await s.guest('2001:db8:0:8::1'));
  assert.equal((await s.rows()).spent.filter(r => r.k.startsWith('n:')).length, 2);
});

test('50 requests at once cannot pass the limit of a token, an address or everybody', async () => {
  const run = async (more, tokens, max, codes) => {
    const s = await up({ REQUESTS_PER_MINUTE: '600', ...more }), all = []; for (let i = 0; i < tokens; i++) all.push(await s.guest(`198.51.100.${more.FREE_IP_USD ? 1 : i}`)); const n = claude.log.length;
    const r = await Promise.all(Array.from({ length: 50 }, (_, i) => s.ask(all[i % tokens], 'Hi [slow] [out 1000]', { ip: `198.51.100.${more.FREE_IP_USD ? 1 : i % tokens}` }))), ok = r.filter(x => x.status === 200), no = r.filter(x => x.status !== 200);
    for (const x of no) assert.ok(codes.includes((await errorOf(x)).error_code)); await Promise.all(ok.map(x => x.text())); assert.ok(ok.length >= 2 && ok.length < 10, String(ok.length)); assert.equal(claude.log.length - n, ok.length); assert.ok(nano(n) <= max * 1e9);
    const rows = await s.rows(); assert.equal(rows.hold.length, 0); assert.ok(rows.spent.every(x => x.held === 0)); assert.equal(rows.spent.find(x => x.k.startsWith('f:')).used, nano(n));
  };
  await run({ FREE_USD: '0.004' }, 1, .004, ['busy']); await run({ FREE_IP_USD: '0.004' }, 10, .004, ['busy']); await run({ FREE_DAY_BUDGET_USD: '0.004' }, 25, .004, ['busy']);
});

test('when visitors have used up their share, the rest stays for holders', async () => {
  const s = await up({ FREE_USD: '0.02', FREE_DAY_BUDGET_USD: '0.02', DAY_BUDGET_USD: '0.05' }), t = await s.guest();
  for (let i = 0; i < 4; i++) { const r = await s.ask(t, 'Hi [out 8000]', { max_tokens: 8000 }); assert.equal(r.status, 200); await r.text(); }
  const other = await s.guest('198.51.100.2'); await refused(s.ask(other, 'Hi', { max_tokens: 16000, ip: '198.51.100.2' }), 429, 'closed_today'); assert.equal((await s.left(other)).open, false); assert.equal((await s.health()).free.open, false); assert.equal((await s.health()).state, 'live');
  const row = k => s.rows().then(r => r.spent.find(x => x.k.startsWith(k)).used); assert.ok(5e7 - await row('d:') >= 3e7); assert.equal(await row('d:'), await row('f:'));
  for (const [more, code] of [[{ DAY_BUDGET_USD: '0.0005' }, 'closed_today'], [{ MONTH_BUDGET_USD: '0.0005' }, 'closed_month']]) { const x = await up(more); await refused(x.ask(await x.guest()), 429, code); assert.equal((await x.health()).free.open, false); } // the budgets above still hold for visitors
});

test('FREE=off, ENABLED=off, no key, and mistakes in settings', async () => {
  const on = await up(), t = await on.guest(), n = claude.log.length, state = async more => { const s = await up(more), h = await s.health(); return [s, h]; };
  let [s, h] = await state({ FREE: 'off' }); assert.deepEqual([h.state, h.live, h.free, h.holders], ['not_live', false, null, 'not_live']); for (const p of [s.post('/guest', {}), s.post('/guest', { token: t }), s.ask(t), s.call('/allowance', { headers: auth(t) })]) await refused(p, 503, 'free_off');
  [s, h] = await state({ ENABLED: 'off' }); assert.deepEqual([h.state, h.free, h.holders], ['off', null, 'not_live']); await refused(s.post('/guest', {}), 503, 'off'); await refused(s.ask(t), 503, 'off');
  for (const more of [{ ANTHROPIC_API_KEY: '' }, { FREE_USD: 'lots' }, { FREE: 'maybe' }, { FREE_GUESTS_PER_IP: '1.5' }]) { [s, h] = await state(more); assert.equal(h.state, 'setup'); assert.equal(h.live, false); assert.equal(h.free?.open ?? false, false); assert.ok(h.to_fix[0].includes(Object.keys(more)[0])); await refused(s.post('/guest', {}), 503, 'setup'); await refused(s.ask(t), 503, 'setup'); }
  [s, h] = await state({ TOKEN_ADDRESS: '0x12', MIN_TOKENS: '5' }); assert.deepEqual([h.state, h.holders, h.token], ['live', 'not_live', null]); assert.match(h.to_fix[0], /TOKEN_ADDRESS/); await s.guest(); await refused(s.post('/session', { address: 'x' }), 503, 'setup'); // a mistake about the token does not close the AI for visitors
  assert.equal(claude.log.length, n);
});

test('midnight: a new allowance, a late answer counts on its day, and nothing about guests stays', async () => {
  const s = await up({ FREE_USD: '0.0012' }), eve = Math.ceil(Date.now() / DAY) * DAY, at = ms => s.clock(eve + ms - Date.now()), today = new Date(eve).toISOString().slice(0, 10); await at(-3000);
  const t = await s.guest(), late = await s.ask(t, 'Late [slow] [out 1000]'); assert.equal(late.status, 200); await refused(s.ask(t), 429, 'busy'); assert.equal(Date.parse((await s.left(t)).resets_at), eve);
  await at(1000); const now = await s.left(t); assert.deepEqual([now.used_usd, now.left_usd, Date.parse(now.resets_at)], [0, .0012, eve + DAY]);
  const next = await s.ask(t, 'Hi [out 900]'); assert.equal(next.status, 200); await Promise.all([late.text(), next.text()]);
  let r = await s.rows(); assert.equal(r.hold.length, 0); const day = k => r.spent.filter(x => x.k.startsWith(k)); assert.equal(day('g:').length, 2); assert.equal(day('a:').length, 2); assert.equal(day('g:').find(x => x.day < today).used, claude.log.at(-2).nano); assert.ok(r.spent.every(x => x.held === 0));
  assert.equal(new Set(day('a:').map(x => x.k.split(':')[1])).size, 2); assert.ok(!JSON.stringify(r).includes('203.0.113')); // the code of an address is another one every day
  assert.equal(r.alarm % DAY, 20 * 60_000); assert.ok(r.alarm >= eve);
  await at(20 * 60_000 + 5000); r = await s.tidy(); assert.ok(r.spent.filter(x => /^[gan]:/.test(x.k)).every(x => x.day === today)); assert.equal(r.spent.filter(x => x.k.startsWith('f:')).length, 2); assert.equal(r.alarm, eve + DAY + 20 * 60_000); // still something from today, so it comes back tomorrow
  await at(DAY + 21 * 60_000); r = await s.tidy(); assert.equal(r.spent.filter(x => /^[gan]:/.test(x.k)).length, 0); assert.ok(r.spent.some(x => x.k.startsWith('m:')));
});

test('the runtime really wakes the counter up, without any visitor', async () => {
  const s = await up(), due = Math.ceil(Date.now() / DAY) * DAY + 20 * 60_000, at = ms => s.clock(due + ms - Date.now()); await at(-1500); await (await s.ask(await s.guest())).text(); assert.equal((await s.rows()).alarm, due); await at(DAY); // it wakes up in a second, and by then a day has passed
  let r; for (let i = 0; i < 50; i++) { r = await s.rows(); if (!r.spent.some(x => /^[gan]:/.test(x.k))) break; await wait(100); } assert.equal(r.spent.filter(x => /^[gan]:/.test(x.k)).length, 0); assert.ok(r.spent.some(x => x.k.startsWith('m:')));
});

test('settling: errors are free, a broken stream costs the longest answer, a lost report costs what was set aside', async () => {
  const s = await up(), t = await s.guest(); let was = 0; const step = async () => { const u = (await s.left(t)).used_usd, d = u - was; was = u; return d; };
  const e = await s.ask(t, '[status 500]'); assert.equal((await errorOf(e)).error_code, 'ai_down'); near(await step(), 0);
  await (await s.ask(t, '[drop]')).text().catch(() => {}); await wait(200); const d = await step(); assert.ok(d >= .0005 && d < .00052, String(d));
  await (await s.ask(t, '[write] [out 300]')).text(); near(await step(), claude.log.at(-1).nano / 1e9);
  await s.call('/__break?what=settle'); await (await s.ask(t, 'Hi')).text(); await s.call('/__break'); const held = await step(); assert.ok(held > .0008); // more than the real cost
  await s.clock(16 * 60_000); await (await s.ask(t, 'Hi')).text(); const r = await s.rows(); assert.equal(r.hold.length, 0); assert.ok(r.spent.every(x => x.held === 0)); assert.ok(await step() >= 0); for (const k of ['g:', 'a:', 'f:', 'd:', 'm:']) near(r.spent.find(x => x.k.startsWith(k)).used / 1e9, was);
});

test('rate limits are per visitor, and generous for an address many share', async () => {
  const s = await up({ REQUESTS_PER_MINUTE: '5' }), t = await s.guest(), all = await Promise.all(Array.from({ length: 12 }, () => s.ask(t, 'Hi', { max_tokens: 10 }))), codes = await Promise.all(all.map(async r => r.status === 200 ? (await r.text(), 'ok') : (await errorOf(r)).error_code)); assert.ok(codes.filter(c => c === 'rate').length >= 2);
  for (let i = 0; i < 6; i++) { const r = await s.ask(await s.guest(), 'Hi', { max_tokens: 10 }); assert.equal(r.status, 200); await r.text(); } // others at the same address go on
  let last; for (let i = 0; i < 110; i++) last = await s.post('/guest', { token: t }); await refused(Promise.resolve(last), 429, 'rate');
});

test('100 visitors of a phone network behind one address, 40 of them in the same second', async () => {
  const s = await up(), all = await Promise.all(Array.from({ length: 100 }, () => s.guest())); await refused(s.post('/guest', {}), 429, 'too_many_guests');
  const say = async (t, how = '') => { const r = await s.ask(t, 'some words '.repeat(1800) + how + '[out 600]', { max_tokens: 4000 }); return r.status === 200 ? (await r.text(), 'ok') : (await errorOf(r)).error_code; };
  assert.ok((await Promise.all(all.slice(0, 40).map(t => say(t, '[slow]')))).every(x => x === 'ok')); for (const t of all.slice(40)) assert.equal(await say(t), 'ok'); // one long chat answer for everybody
});

test('headers that anybody can send do not change the address', async () => {
  const s = await up({ FREE_GUESTS_PER_IP: '1' }); await s.guest();
  for (const h of ['x-forwarded-for', 'x-real-ip', 'true-client-ip', 'cf-connecting-ipv6', 'cf-pseudo-ipv4', 'forwarded']) await refused(s.post('/guest', {}, { headers: { [h]: '198.51.100.77' } }), 429, 'too_many_guests');
});

test('a crash in the middle of an answer: what was set aside survives and stays spent', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'leafmind-')), s = await up({}, dir), t = await s.guest(), r = await s.ask(t, 'Hi [slow] [out 900]'), used = (await s.left(t)).used_usd; assert.ok(used > .0005); r.text().catch(() => {}); await s.crash();
  const s2 = await up({}, dir); assert.equal((await s2.left(t)).used_usd, used); assert.equal((await s2.rows()).hold.length, 1); await s2.clock(16 * 60_000); await (await s2.ask(await s2.guest('198.51.100.1'), 'Hi', { ip: '198.51.100.1' })).text();
  const rows = await s2.rows(); assert.equal(rows.hold.length, 0); assert.ok(rows.spent.every(x => x.held === 0)); assert.ok(rows.spent.find(x => x.k.startsWith('g:') && x.used / 1e9 >= used));
});
