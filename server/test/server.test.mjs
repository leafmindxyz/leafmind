import { test, before, after, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:net';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { setTimeout as wait } from 'node:timers/promises';
import { runInThisContext } from 'node:vm';
import { build } from 'esbuild';
import { Miniflare, convertV4MiniflareOptions } from 'miniflare';
import { createPublicClient, createTestClient, createWalletClient, http, parseEther, parseAbi, erc20Abi } from 'viem';
import { base } from 'viem/chains';
import { generatePrivateKey, privateKeyToAccount } from 'viem/accounts';
import { toCoinbaseSmartAccount } from 'viem/account-abstraction';
import { fakeClaude, KEY } from './fake-claude.mjs';

const HOST = '127.0.0.1', SITE = 'https://leafmind.xyz', WETH = '0x4200000000000000000000000000000000000006'; // a real ERC-20 on Base that anybody can mint by paying in ETH
const REAL = 'https://mainnet.base.org https://base-rpc.publicnode.com https://1rpc.io/base https://base-public.nodies.app';
globalThis.window = globalThis; runInThisContext(readFileSync(new URL('./anthropic.min.js', import.meta.url), 'utf8')); // the SDK the site itself uses
const { Anthropic } = globalThis, HOLD = 180;
let claude, anvil = { exitCode: 1, kill() {} }, rpc, script, chain, bank, tools; const running = [];
const freePort = () => new Promise(ok => { const s = createServer().listen(0, HOST, () => { const { port } = s.address(); s.close(() => ok(port)); }); });

before(async () => {
  claude = await fakeClaude();
  const port = await freePort(); rpc = `http://${HOST}:${port}`;
  const bin = join(dirname(createRequire(import.meta.url).resolve('@foundry-rs/anvil/package.json')), '..', `anvil-${process.platform}-${process.arch === 'x64' ? 'amd64' : process.arch}`, 'bin', 'anvil');
  chain = createPublicClient({ chain: base, transport: http(rpc) }); tools = createTestClient({ chain: base, mode: 'anvil', transport: http(rpc) });
  const from = process.env.BASE_RPC ?? 'https://mainnet.base.org', tip = async () => parseInt((await (await fetch(from, { method: 'POST', headers: { 'content-type': 'application/json' }, body: '{"jsonrpc":"2.0","id":1,"method":"eth_blockNumber","params":[]}' })).json()).result, 16);
  for (let i = 0; i < 4 && anvil?.exitCode !== null; i++) { // a few blocks behind the newest one, which not every public server has yet
    anvil = spawn(bin, ['--fork-url', from, '--fork-block-number', String(await tip() - 50), '--chain-id', '8453', '--port', String(port), '--silent'], { stdio: 'inherit' });
    while (anvil.exitCode === null) try { await chain.getBlockNumber(); break; } catch { await wait(300); }
  }
  bank = createWalletClient({ account: privateKeyToAccount(generatePrivateKey()), chain: base, transport: http(rpc) }); await tools.setBalance({ address: bank.account.address, value: parseEther('100000') });
  await done(bank.sendTransaction({ to: WETH, value: parseEther('50000') }));
  script = (await build({ entryPoints: [new URL('./entry.js', import.meta.url).pathname], bundle: true, format: 'esm', write: false, external: ['cloudflare:workers'] })).outputFiles[0].text;
}, { timeout: 60_000 });
process.on('exit', () => anvil.kill()); for (const s of ['SIGINT', 'SIGTERM']) process.on(s, () => process.exit(1));
after(() => { anvil?.kill(); claude?.close(); });

afterEach(async () => { await Promise.all(running.splice(0).map(m => m.stop())); });

const done = async hash => chain.waitForTransactionReceipt({ hash: await hash, pollingInterval: 50 });
const give = (to, n) => done(bank.writeContract({ address: WETH, abi: erc20Abi, functionName: 'transfer', args: [to, parseEther(String(n))] }));
let ahead = 0; const pass = async s => { await tools.mine({ blocks: Math.ceil(s / 10), interval: 10 }); await sync(); }; // seconds
/** Mining moves the clock of the chain ahead, and the servers follow it. */
const sync = async () => { ahead = Number((await chain.getBlock()).timestamp) * 1000 - Date.now(); await Promise.all(running.map(m => m.clock())); };
/** A wallet that has held `n` tokens for long enough. */
async function holder(n = 100, old = true) { const a = privateKeyToAccount(generatePrivateKey()); if (n) await give(a.address, n); if (old) await pass(HOLD + 5); return a; }
async function up(more = {}) {
  const mf = new Miniflare(convertV4MiniflareOptions({ modules: [{ type: 'ESModule', path: 'index.js', contents: script }], compatibilityDate: '2026-12-17', durableObjects: { LEDGER: { className: 'Ledger', useSQLite: true }, RELAY: { className: 'Relay', useSQLite: true } }, bindings: { ANTHROPIC_API_KEY: KEY, FAKE_CLAUDE: `http://${HOST}:${claude.port}`, TOKEN_ADDRESS: WETH, MIN_TOKENS: '100', HOLD_HOURS: String(HOLD / 3600), RPC_URLS: rpc, REQUESTS_PER_MINUTE: '600', ...more } }));
  const url = (await mf.ready).origin, call = (path, o = {}) => fetch(url + path, { ...o, headers: { origin: SITE, ...(o.body && { 'content-type': 'application/json' }), ...o.headers } });
  const post = (path, body, headers) => call(path, { method: 'POST', body: JSON.stringify(body), headers });
  const signIn = async (a, headers) => { const { message } = await (await post('/session', { address: a.address }, headers)).json(), r = await post('/session', { message, signature: await a.signMessage({ message }) }, headers), j = await r.json(); assert.equal(r.status, 200, JSON.stringify(j)); return j.token; };
  const sdk = (token, o) => new Anthropic({ apiKey: token, baseURL: url, dangerouslyAllowBrowser: true, defaultHeaders: { origin: SITE }, ...o });
  let own = 0; const s = { url, call, post, signIn, sdk, stop: () => mf.dispose(), clock: (ms = own) => { own = ms; return call(`/__clock?shift=${ahead + ms}`); }, left: async t => (await call('/allowance', { headers: { authorization: `Bearer ${t}` } })).json() };
  running.push(s); await s.clock(0); return s;
}
const ask = (text, more = {}) => ({ model: 'claude-haiku-5-5', max_tokens: 1000, messages: [{ role: 'user', content: text }], ...more });
const raw = (text, more) => ({ stream: true, ...ask(text, more) }), auth = t => ({ authorization: `Bearer ${t}` });
const codeOf = async r => (await r.json()).error?.details?.error_code, sdkCode = e => e.error?.error?.details?.error_code;
const refused = async (p, status, code) => { const r = await p; assert.equal(r.status, status); assert.equal(await codeOf(r), code); return r; };
const settled = async (s, t) => { for (let i = 0; i < 200; i++) { const j = await s.left(t); if (!claude.open()) return j; await wait(100); } };
const near = (a, b) => assert.ok(Math.abs(a - b) < 2e-6, `${a} is not ${b}`);

test('with FREE=off and no token every route says "not live yet"', async () => {
  for (const [more, state] of [[{ TOKEN_ADDRESS: '' }, 'not_live'], [{ MIN_TOKENS: '' }, 'not_live'], [{ ENABLED: 'off' }, 'off'], [{ ENABLED: 'OFF', TOKEN_ADDRESS: '' }, 'off'], [{ ALLOWANCE_USD: 'lots' }, 'setup'], [{ ANTHROPIC_API_KEY: '' }, 'setup'], [{ MODELS: 'claude-opus-9' }, 'setup'], [{ TOKEN_ADDRESS: '0x12' }, 'setup']]) {
    const s = await up({ FREE: 'off', ...more }), h = await (await s.call('/health')).json(); assert.equal(h.state, state); assert.equal(h.live, false); assert.equal(h.token, null); assert.deepEqual(h.tiers, []);
    for (const r of [s.post('/session', { address: WETH }), s.call('/allowance'), s.post('/v1/messages', raw('hi'))]) { const x = await refused(r, 503, state); assert.equal(x.headers.get('x-should-retry'), 'false'); }
    if (state === 'setup') assert.ok(h.to_fix.length); assert.ok(!JSON.stringify(h).includes(KEY));
  }
  assert.equal(claude.log.length, 0);
});

test('a holder signs in and uses the AI with the SDK of the site', async () => {
  const s = await up(), a = await holder(), t = await s.signIn(a), before = await s.left(t);
  assert.deepEqual([before.holds_enough, before.allowance_usd, before.left_usd, before.open, before.address], [true, .05, .05, true, a.address]);
  assert.match(before.resets_at, /T00:00:00\.000Z$/); assert.equal(before.limits.max_output_tokens, 16000);
  for (const o of [{}, { apiKey: null, authToken: t }]) {
    let seen = ''; const st = s.sdk(t, o).beta.messages.stream({ ...ask('Hello [out 500]'), system: 'Be brief.', cache_control: { type: 'ephemeral' }, output_config: { effort: 'low' }, thinking: { type: 'adaptive', block_binding: { prefix_mismatch_behavior: 'drop_block' } }, betas: ['thinking-binding-controls-2026-08-01'], tools: [{ name: 'note', description: 'Save', input_schema: { type: 'object', properties: {} } }] });
    st.on('text', x => { seen += x; }); const m = await st.finalMessage();
    assert.match(seen, /^Leaves grow in \u201csoil\u201d\. \u{1F331}/u); assert.equal(m.stop_reason, 'end_turn'); assert.equal(m.usage.output_tokens, 500);
  }
  const l = claude.log.slice(-2), now = await s.left(t); near(now.used_usd, (l[0].nano + l[1].nano) / 1e9); near(now.left_usd, .05 - now.used_usd);
  assert.match(l[0].body.metadata.user_id, /^[0-9a-f]{32}$/); assert.ok(!JSON.stringify(l[0].body).toLowerCase().includes(a.address.slice(2).toLowerCase()));
  const r = await s.post('/v1/messages', raw('Hi'), auth(t)); assert.equal(r.headers.get('anthropic-organization-id'), null); assert.equal(r.headers.get('access-control-allow-origin'), SITE); assert.equal(r.headers.get('cache-control'), 'no-store'); assert.match(await r.text(), /event: message_stop/);
});

test('structured answers, refusals and errors of the API arrive as the SDK expects, and errors cost nothing', async () => {
  const s = await up(), t = await s.signIn(await holder()), c = s.sdk(t, { maxRetries: 0 });
  const f = await c.beta.messages.stream(ask('[form]', { output_config: { format: { type: 'json_schema', schema: { type: 'object', properties: { ok: { type: 'boolean' } }, required: ['ok'], additionalProperties: false } } } })).finalMessage(); assert.deepEqual(JSON.parse(f.content.at(-1).text), { ok: true });
  assert.equal((await c.beta.messages.stream(ask('[refuse]')).finalMessage()).stop_reason, 'refusal');
  const was = (await s.left(t)).used_usd;
  for (const [n, status, code] of [[529, 529, 'ai_busy'], [429, 529, 'ai_busy'], [500, 502, 'ai_down'], [402, 503, 'setup'], [401, 503, 'setup']]) { const e = await c.beta.messages.stream(ask(`[status ${n}]`)).finalMessage().catch(x => x); assert.equal(e.status, status); assert.equal(sdkCode(e), code); assert.doesNotMatch(e.message, /secret-org|credit|api-key/i); }
  assert.equal((await s.left(t)).used_usd, was);
});

test('too few tokens, tokens that just arrived, and tiers', async () => {
  const s = await up({ TIERS: '1,000=0.20 5000=0.5' }), little = await holder(99.999, false), some = await holder(100, false), more = await holder(1000, false), none = await holder(0, false);
  await pass(HOLD + 5); const fresh = await holder(500, false);
  for (const [a, usd] of [[little, 0], [none, 0], [fresh, 0], [some, .05], [more, .2]]) { const t = await s.signIn(a), v = await s.left(t); assert.equal(v.allowance_usd, usd); assert.equal(v.holds_enough, usd > 0); if (!usd) await refused(s.post('/v1/messages', raw('Hi'), auth(t)), 403, 'not_enough'); }
});

test('tokens passed from wallet to wallet do not give a second allowance', async () => {
  const s = await up({ RECHECK_MINUTES: '1' }), a = await holder(100), b = privateKeyToAccount(generatePrivateKey()), ta = await s.signIn(a), tb = await s.signIn(b);
  assert.equal((await s.left(ta)).holds_enough, true);
  await tools.setBalance({ address: a.address, value: parseEther('1') }); const send = createWalletClient({ account: a, chain: base, transport: http(rpc) });
  await done(send.writeContract({ address: WETH, abi: erc20Abi, functionName: 'transfer', args: [b.address, parseEther('100')] }));
  assert.equal((await s.left(tb)).holds_enough, false); // has them now, but not for long enough
  await s.clock(61_000); assert.equal((await s.left(ta)).holds_enough, false); await refused(s.post('/v1/messages', raw('Hi'), auth(ta)), 403, 'not_enough'); // the first wallet lost its allowance at the next check
  // Tokens that go around in a circle: there at the start and at the end, gone in between.
  await tools.setBalance({ address: b.address, value: parseEther('1') }); await pass(HOLD - 30); const back = createWalletClient({ account: b, chain: base, transport: http(rpc) });
  await done(back.writeContract({ address: WETH, abi: erc20Abi, functionName: 'transfer', args: [a.address, parseEther('100')] })); await pass(20);
  const n = await chain.getBlockNumber(), at = async k => chain.readContract({ address: WETH, abi: erc20Abi, functionName: 'balanceOf', args: [a.address], blockNumber: n - BigInt(k) }); assert.equal(await at(0), parseEther('100'));
  await s.clock(61_000); assert.equal((await s.left(ta)).holds_enough, false); // the check in between saw too few, and that counts for the whole holding time
  await pass(HOLD + 5); assert.equal((await s.left(ta)).holds_enough, true); // held without a break: back in
});

test('forged, replayed, changed and expired sign-ins', async () => {
  const s = await up(), a = await holder(100), thief = privateKeyToAccount(generatePrivateKey()), get = async (origin = SITE) => (await (await s.post('/session', { address: a.address }, { origin })).json()).message;
  const m = await get(); assert.ok(m.startsWith(`leafmind.xyz wants you to sign in with your Ethereum account:\n${a.address}\n`)); assert.match(m, /Chain ID: 8453/);
  await refused(s.post('/session', { message: m, signature: await thief.signMessage({ message: m }) }), 401, 'signature');
  await refused(s.post('/session', { message: m, signature: '0x1234' }), 401, 'signature');
  await refused(s.post('/session', { message: m, signature: '0x' + '00'.repeat(65) }), 401, 'signature');
  const sig = await a.signMessage({ message: m }), good = await s.post('/session', { message: m, signature: sig }); assert.equal(good.status, 200); const { token } = await good.json();
  await refused(s.post('/session', { message: m, signature: sig }), 401, 'used_signature');
  for (const change of [x => x.replaceAll('leafmind.xyz', 'evil.example'), x => x.replace('8453', '1'), x => x.replace(/Nonce: ./, 'Nonce: 0').replace(/Nonce: 00/, 'Nonce: 01'), x => x.replace(a.address, thief.address), x => x.replace(/Expiration Time: 2/, 'Expiration Time: 3'), x => x + '\n']) { const x = change(await get()); await refused(s.post('/session', { message: x, signature: await a.signMessage({ message: x }) }), 401, 'signature'); }
  const old = await get(), oldSig = await a.signMessage({ message: old }); await s.clock(11 * 60_000); await refused(s.post('/session', { message: old, signature: oldSig }), 401, 'signature'); await s.clock(0);
  const both = await get(), bothSig = await a.signMessage({ message: both }), r = await Promise.all(Array.from({ length: 4 }, () => s.post('/session', { message: both, signature: bothSig }))); assert.equal(r.filter(x => x.status === 200).length, 1);
  const parts = token.split('.'), body = JSON.parse(Buffer.from(parts[1], 'base64url')); body.w = thief.address.toLowerCase();
  for (const t of ['', 'lm1.x.y', token.slice(0, -2) + 'AA', `lm1.${Buffer.from(JSON.stringify(body)).toString('base64url')}.${parts[2]}`, KEY]) await refused(s.call('/allowance', { headers: auth(t) }), 401, 'session');
  assert.equal((await s.call('/allowance', { headers: auth(token) })).status, 200);
  await s.clock(12 * 3600_000 + 1000); await refused(s.call('/allowance', { headers: auth(token) }), 401, 'session');
});

test('a smart wallet that is not deployed yet signs in (EIP-6492)', async () => {
  const s = await up(), owner = privateKeyToAccount(generatePrivateKey()), other = privateKeyToAccount(generatePrivateKey());
  const w = await toCoinbaseSmartAccount({ client: chain, owners: [owner], version: '1.1' }), wrong = await toCoinbaseSmartAccount({ client: chain, owners: [other], version: '1.1' }); assert.equal(await chain.getCode({ address: w.address }), undefined);
  const { message } = await (await s.post('/session', { address: w.address })).json();
  await refused(s.post('/session', { message, signature: await wrong.signMessage({ message }) }), 401, 'signature');
  await give(w.address, 100); await pass(HOLD + 5); assert.equal((await s.left(await s.signIn(w))).holds_enough, true);
});

test('50 requests at once cannot spend more than the allowance', async () => {
  const s = await up({ ALLOWANCE_USD: '0.004' }), t = await s.signIn(await holder()), n = claude.log.length; await s.left(t);
  const r = await Promise.all(Array.from({ length: 50 }, () => s.post('/v1/messages', raw('Hi [slow] [out 1000]'), auth(t)))), ok = r.filter(x => x.status === 200), no = r.filter(x => x.status !== 200);
  for (const x of no) { assert.equal(x.status, 429); assert.equal(await codeOf(x), 'busy'); assert.equal(x.headers.get('x-should-retry'), 'true'); }
  await Promise.all(ok.map(x => x.text())); assert.ok(ok.length >= 2 && ok.length < 10, String(ok.length)); assert.equal(claude.log.length - n, ok.length);
  let spent = claude.log.slice(n).reduce((x, l) => x + l.nano, 0); near((await s.left(t)).used_usd, spent / 1e9);
  let last; for (let i = 0; i < 30; i++) { last = await s.post('/v1/messages', raw('Hi [out 1000]'), auth(t)); if (last.status !== 200) break; await last.text(); }
  assert.equal(await codeOf(last), 'allowance_used'); assert.equal(last.headers.get('x-should-retry'), 'false'); spent = claude.log.slice(n).reduce((x, l) => x + l.nano, 0); assert.ok(spent <= 4e6, String(spent));
});

test('a visitor who leaves, and a stream that breaks, are still counted', async () => {
  const s = await up(), t = await s.signIn(await holder()), stopper = new AbortController(), r = await s.post('/v1/messages', raw('Hi'), auth(t)); await r.text(); const base1 = (await s.left(t)).used_usd;
  const x = await s.call('/v1/messages', { method: 'POST', body: JSON.stringify(raw('Bye [slow] [out 700]')), headers: { ...auth(t), 'content-type': 'application/json' }, signal: stopper.signal }), rd = x.body.getReader(); await rd.read(); stopper.abort(); await rd.read().catch(() => {});
  await wait(1500); const l = claude.log.at(-1); assert.equal(l.done, true); const two = (await settled(s, t)).used_usd; near(two - base1, l.nano / 1e9);
  const early = new AbortController(), p = s.call('/v1/messages', { method: 'POST', body: JSON.stringify(raw('Gone [slow] [out 600]')), headers: { ...auth(t), 'content-type': 'application/json' }, signal: early.signal }).catch(() => {}); const n = claude.log.length; while (claude.log.length === n) await wait(5); early.abort(); await p;
  await wait(1500); const three = (await settled(s, t)).used_usd; near(three - two, claude.log.at(-1).nano / 1e9);
  const e = await s.sdk(t, { maxRetries: 0 }).beta.messages.stream(ask('[drop]')).finalMessage().catch(y => y); assert.ok(e instanceof Error);
  const four = (await settled(s, t)).used_usd, input = Math.ceil(JSON.stringify([undefined, claude.log.at(-1).body.messages, undefined]).length / 4); near(four - three, (input * 100 + 1000 * 500) / 1e9); // the end is unknown: the longest answer is assumed
});

test('a new UTC day brings a new allowance, and a late answer counts on the day it began', async () => {
  const s = await up({ ALLOWANCE_USD: '0.0012' }), a = await holder(), day = 86_400_000, eve = Math.ceil((Date.now() + ahead) / day) * day - 6000;
  await tools.setNextBlockTimestamp({ timestamp: BigInt(eve / 1000) }); await tools.mine({ blocks: 1 }); await sync();
  const t = await s.signIn(a), v = await s.left(t), end = Date.parse(v.resets_at); assert.equal(v.holds_enough, true); assert.ok(end - eve <= 6000);
  const late = await s.post('/v1/messages', raw('Late [slow] [out 1000]'), auth(t)); assert.equal(late.status, 200); await refused(s.post('/v1/messages', raw('Hi'), auth(t)), 429, 'busy');
  await s.clock(7000); await late.text(); const next = await s.left(t); assert.equal(next.used_usd, 0); assert.equal(Date.parse(next.resets_at) - end, day);
  const r = await s.post('/v1/messages', raw('Hi [out 1000]'), auth(t)); assert.equal(r.status, 200); await r.text();
  await s.clock(-3000); near((await s.left(t)).used_usd, claude.log.at(-2).nano / 1e9);
});

test('the budgets for everybody stop everything', async () => {
  for (const [more, code] of [[{ DAY_BUDGET_USD: '0.0012' }, 'closed_today'], [{ MONTH_BUDGET_USD: '0.0012' }, 'closed_month'], [{ DAY_BUDGET_USD: '0' }, 'closed_today']]) {
    const s = await up(more), a = await holder(100, false), b = await holder(100), ta = await s.signIn(a), tb = await s.signIn(b);
    if (more.DAY_BUDGET_USD !== '0') { const r = await s.post('/v1/messages', raw('Hi [out 1000]'), auth(ta)); assert.equal(r.status, 200); await r.text(); }
    const e = await s.sdk(tb).beta.messages.stream(ask('Hi')).finalMessage().catch(x => x); assert.equal(e.status, 429); assert.equal(sdkCode(e), code); assert.match(e.error.error.details.resets_at, code === 'closed_month' ? /-01T00:00/ : /T00:00/);
  }
});

test('visitors and holders side by side: visitors empty their share, a holder goes on, FREE=off leaves holders alone', async () => {
  const s = await up({ FREE_USD: '0.02', FREE_DAY_BUDGET_USD: '0.02', DAY_BUDGET_USD: '0.05' }), t = await s.signIn(await holder()), { token: g } = await (await s.post('/guest', {})).json(), go = (x, n = 8000) => s.post('/v1/messages', raw(`Hi [out ${n}]`, { max_tokens: n }), auth(x));
  const h = await (await s.call('/health')).json(); assert.deepEqual([h.state, h.holders, h.token, h.free], ['live', 'live', WETH, { open: true, allowance_usd: .02 }]); assert.equal((await s.left(t)).kind, 'holder'); assert.equal((await s.left(g)).kind, 'guest');
  for (let i = 0; i < 4; i++) { const r = await go(g); assert.equal(r.status, 200); await r.text(); } const { token: g2 } = await (await s.post('/guest', {})).json(); await refused(go(g2), 429, 'closed_today'); assert.equal((await s.left(g2)).open, false);
  const was = await s.left(t); assert.deepEqual([was.used_usd, was.open], [0, true]); for (let i = 0; i < 6; i++) { const r = await go(t); assert.equal(r.status, 200, String(i)); await r.text(); } assert.ok((await s.left(t)).used_usd > .02);
  const off = await up({ FREE: 'off' }), x = await off.signIn(await holder()); await refused(off.post('/guest', {}), 503, 'free_off'); await refused(off.call('/allowance', { headers: auth(g) }), 503, 'free_off'); const r = await off.post('/v1/messages', raw('Hi'), auth(x)); assert.equal(r.status, 200); await r.text(); assert.equal((await (await off.call('/health')).json()).free, null);
});

test('when Base cannot be reached: the next server, then a clear error, never free AI', async () => {
  const dead = `http://${HOST}:9`, s = await up({ RPC_URLS: `${dead} ${rpc}` }), a = await holder(), t = await s.signIn(a); assert.equal((await s.left(t)).holds_enough, true);
  const d = await up({ RPC_URLS: `${dead} ${dead}/2` }), td = await d.signIn(a), n = claude.log.length; await refused(d.call('/allowance', { headers: auth(td) }), 503, 'chain'); await refused(d.post('/v1/messages', raw('Hi'), auth(td)), 503, 'chain'); assert.equal(claude.log.length, n);
  await s.clock(20 * 60_000); assert.equal((await s.left(t)).holds_enough, true); // the chain now looks 20 minutes old, which counts as unreachable: the reading from before still counts
  await s.clock(7 * 3600_000); await refused(s.call('/allowance', { headers: auth(t) }), 503, 'chain'); await refused(s.post('/v1/messages', raw('Hi'), auth(t)), 503, 'chain');
});

test('everything that is not on the list is refused before it costs anything', async () => {
  const s = await up(), t = await s.signIn(await holder()), n = claude.log.length, u = c => [{ role: 'user', content: c }];
  for (const more of [{ model: 'claude-opus-5-6' }, { model: undefined }, { stream: false }, { max_tokens: 16001 }, { max_tokens: 0 }, { max_tokens: 1.5 }, { mcp_servers: [] }, { container: 'x' }, { fallbacks: 'default' }, { speed: 'fast' }, { service_tier: 'auto' }, { inference_geo: 'us' }, { context_management: {} }, { betas: ['x'] }, { temperature: 1 },
    { tools: [{ type: 'web_search_20260318', name: 'web_search', max_uses: 1 }] }, { tools: [{ type: 'web_fetch_20260318', name: 'web_fetch' }] }, { tools: [{ type: 'code_execution_20260521', name: 'code_execution' }] }, { tools: [{ type: 'mcp_toolset', mcp_server_name: 'x' }] }, { tools: [{ name: 'x', input_schema: {}, allowed_callers: ['code_execution_20260120'] }] }, { tools: {} }, { tools: [null] },
    { messages: [] }, { messages: [{ role: 'system', content: 'x' }] }, { messages: u([{ type: 'image', source: { type: 'url', url: 'https://example.com/a.png' } }]) }, { messages: u([{ type: 'document', source: { type: 'file', file_id: 'x' } }]) }, { messages: u([{ type: 'document', source: { type: 'base64', data: 'x' } }]) }, { messages: u([{ type: 'server_tool_use' }]) }, { messages: u([{ type: 'tool_result', tool_use_id: 'x', content: [{ type: 'image', source: { type: 'url' } }] }]) }, { messages: u([null]) }, { messages: u(5) },
    { cache_control: { type: 'ephemeral', ttl: '1h' } }, { system: [{ type: 'text', text: 'x', cache_control: { type: 'ephemeral', ttl: '1h' } }] }, { output_config: { task_budget: { total: 1 } } }, { thinking: { type: 'enabled', budget_tokens: 5000 } }]) { const r = await s.post('/v1/messages', raw('Hi', more), auth(t)); assert.equal(r.status, 400, JSON.stringify(more)); assert.equal(await codeOf(r), 'bad_request'); }
  await refused(s.post('/v1/messages', raw('Hi'), { ...auth(t), 'anthropic-beta': 'fast-mode-2026-02-01' }), 400, 'bad_request');
  await refused(s.call('/v1/messages', { method: 'POST', body: '{', headers: auth(t) }), 400, 'bad_request');
  const big = async send => { for (let i = 0; ; i++) try { return await refused(send(), 413, 'too_long'); } catch (e) { if (e.cause?.code !== 'EPIPE' || i > 5) throw e; } }; // the answer can come while the test is still sending
  await big(() => s.post('/v1/messages', raw('x'.repeat(1.1e6)), auth(t)));
  await big(() => s.call('/v1/messages', { method: 'POST', duplex: 'half', body: new ReadableStream({ start(c) { for (let i = 0; i < 20; i++) c.enqueue(new Uint8Array(1e5).fill(97)); c.close(); } }), headers: auth(t) }));
  await refused(s.call('/v1/models/claude-haiku-5-5', { headers: auth(t) }), 404, 'not_found'); await refused(s.call('/v1/messages', { headers: auth(t) }), 404, 'not_found');
  await refused(s.post('/v1/messages', raw('x'.repeat(5e5)), auth(t)), 413, 'too_long'); assert.equal(claude.counts.length, 1); // counted by the API: too long
  assert.equal(claude.log.length, n); assert.equal((await s.left(t)).used_usd, 0);
  const r = await s.post('/v1/messages', raw('x'.repeat(1.5e5)), auth(t)); assert.equal(r.status, 200); await r.text(); // many letters, but few enough tokens
  const small = await up({ ALLOWANCE_USD: '0.0001' }), ts = await small.signIn(await holder()); await refused(small.post('/v1/messages', raw('Hi'), auth(ts)), 413, 'too_costly');
});

test('web search works only when the owner turns it on, and is paid from the allowance', async () => {
  const s = await up({ WEB_SEARCHES: '2', ALLOWANCE_USD: '0.5' }), t = await s.signIn(await holder()), tool = max_uses => ({ tools: [{ type: 'web_search_20260318', name: 'web_search', max_uses }] });
  await refused(s.post('/v1/messages', raw('Hi', tool(3)), auth(t)), 400, 'bad_request'); await refused(s.post('/v1/messages', raw('Hi', { tools: [...tool(2).tools, ...tool(2).tools] }), auth(t)), 400, 'bad_request');
  const r = await s.post('/v1/messages', raw('Hi [slow]', tool(2)), auth(t)); assert.equal(r.status, 200); assert.ok((await s.left(t)).used_usd > .02); await r.text(); assert.ok((await s.left(t)).used_usd < .001);
});

test('other sites, preflight and rate limits', async () => {
  const s = await up({ REQUESTS_PER_MINUTE: '3' }), a = await holder();
  for (const origin of ['https://evil.example', 'http://leafmind.xyz', 'https://leafmind.xyz.evil.example', 'null']) { const r = await refused(s.post('/session', { address: a.address }, { origin }), 403, 'origin'); assert.equal(r.headers.get('access-control-allow-origin'), null); }
  const pre = o => s.call('/v1/messages?beta=true', { method: 'OPTIONS', headers: { origin: o, 'access-control-request-method': 'POST', 'access-control-request-headers': 'authorization, x-api-key, User-Agent,anthropic-beta,x-stainless-lang, cookie' } });
  const ok = await pre(SITE); assert.equal(ok.status, 204); assert.equal(ok.headers.get('access-control-allow-headers'), 'authorization, x-api-key, user-agent, anthropic-beta, x-stainless-lang', 'Firefox and Safari ask for user-agent, which the SDK sets'); assert.equal((await pre('https://evil.example')).status, 403);
  const t = await s.signIn(a), all = await Promise.all(Array.from({ length: 6 }, () => s.post('/v1/messages', raw('Hi'), auth(t)))); assert.ok(all.filter(r => r.status === 429).length >= 2); assert.equal(await codeOf(all.find(r => r.status === 429)), 'rate');
  let last; for (let i = 0; i < 45; i++) last = await s.post('/session', { address: a.address }); await refused(Promise.resolve(last), 429, 'rate');
});

test('attacks: letters that grow, citations, doubled keys, broken bytes and hidden text', async () => {
  const s = await up(), t = await s.signIn(await holder()), u = c => [{ role: 'user', content: c }], send = (body, h) => s.call('/v1/messages', { method: 'POST', body, headers: { ...auth(t), 'content-type': 'application/json', ...h } }), counts = () => claude.counts.length;
  let n = counts(); await (await s.post('/v1/messages', raw('\ufdfa'.repeat(3000)), auth(t))).text(); assert.equal(counts(), n + 1); // 9,000 bytes, but up to 99,000 when taken apart, so the API is asked
  n = counts(); await (await send(JSON.stringify(raw('Hi', { messages: [...u('Hi'), { role: 'assistant', content: [{ type: 'tool_use', id: 'a', name: 'x', input: { type: 'base64', data: '\ufdfa'.repeat(3000) } }] }, ...u([{ type: 'tool_result', tool_use_id: 'a', content: 'ok' }])] })))).text(); assert.equal(counts(), n + 1); // dressed up as a picture
  n = counts(); await (await s.post('/v1/messages', raw('Hi', { messages: u([{ type: 'document', source: { type: 'text', media_type: 'text/plain', data: 'a. b. ' }, citations: { enabled: true } }, { type: 'text', text: 'What?' }]) }), auth(t))).text(); assert.equal(counts(), n + 1);
  n = counts(); const pic = { type: 'image', source: { type: 'base64', media_type: 'image/png', data: 'A'.repeat(3e5) } }; await (await s.post('/v1/messages', raw('Hi', { messages: u([pic, { type: 'text', text: 'What is this?' }]) }), auth(t))).text(); assert.equal(counts(), n); // a picture costs by its size on the screen, not by its bytes
  const one = JSON.stringify(raw('Hi')), log = claude.log.length;
  for (const b of [one.replace(/}$/, ',"model":"claude-opus-5-6"}'), one.replace('{', '{"__proto__":{"speed":"fast"},'), one.replace(/}$/, ',"max_tokens":64000}'), one.replace(/}$/, ',"stream":false}'), Buffer.concat([Buffer.from(one.slice(0, -4)), Buffer.from([255, 254]), Buffer.from(one.slice(-4))]), '[' + one + ']', 'null', one + one]) await refused(send(b), 400, 'bad_request');
  assert.equal(claude.log.length, log); const twice = await send(one.replace('{', '{"model":"claude-opus-5-6","max_tokens":64000,')); assert.equal(twice.status, 200); await twice.text(); assert.deepEqual([claude.log.at(-1).body.model, claude.log.at(-1).body.max_tokens], ['claude-haiku-5-5', 1000]); // Claude gets what was checked, not the bytes that came
  await refused(send('{"model":"claude-haiku-5-5","max_tokens":10,"stream":true,"messages":[{"role":"user","content":' + '[{"type":"tool_result","content":'.repeat(20000) + '"x"' + '}]'.repeat(20000) + '}]}'), 400, 'bad_request');
  await refused(send(one.replace('{', '{"tools":[{"name":"x","input_schema":' + '{"a":'.repeat(50000) + '1' + '}'.repeat(50000) + '}],')), 400, 'bad_request'); assert.equal(claude.log.length, log + 1);
  for (const m of ['claude-haiku-5-5 ', 'Claude-Haiku-5-5', 'claude-haiku-5-5-20260901', 'claude-haiku-latest', ['claude-haiku-5-5']]) await refused(s.post('/v1/messages', raw('Hi', { model: m }), auth(t)), 400, 'bad_request');
  for (const b of ['thinking-binding-controls-2026-08-01,context-1m-2025-08-07', 'server-side-fallback-2026-07-01']) await refused(s.post('/v1/messages', raw('Hi'), { ...auth(t), 'anthropic-beta': b }), 400, 'bad_request');
});

test('attacks: cache writes, errors in the middle, a visitor who never reads, and a counter that fails', async () => {
  const s = await up({ ALLOWANCE_USD: '0.02' }), t = await s.signIn(await holder()), go = async (text, more) => s.post('/v1/messages', raw(text, more), auth(t)); let was = (await s.left(t)).used_usd; const step = async () => { const now = (await settled(s, t)).used_usd, d = now - was; was = now; return d; };
  await (await go('[write] [out 300]')).text(); near(await step(), claude.log.at(-1).nano / 1e9);
  await (await go('[error]')).text(); near(await step(), claude.log.at(-1).nano / 1e9); // no end, so the longest answer is assumed
  const r = await go('[stall]'); assert.equal(r.status, 200); await wait(300); assert.ok((await s.left(t)).used_usd > was); await r.body.cancel(); await wait(1500); const d = await step(); assert.ok(d > 0); assert.ok(d < .0025);
  await s.call('/__break?what=reserve'); const n = claude.log.length; await refused(go('Hi'), 503, 'setup'); assert.equal(claude.log.length, n); near(await step(), 0);
  await s.call('/__break?what=after'); await refused(go('Hi'), 503, 'setup'); assert.equal(claude.log.length, n);
  await s.call('/__break?what=settle'); const x = await go('Hi [out 10]'); assert.equal(x.status, 200); await x.text(); await s.call('/__break'); const held = await step(); assert.ok(held >= .0005, String(held)); // the real cost was lost: what was set aside stays spent
  await s.clock(16 * 60_000); await sync(); await (await go('Hi')).text(); assert.ok((await s.left(t)).used_usd >= was);
});

test('attacks: stolen and borrowed tokens, and addresses of one network', async () => {
  const s = await up({ SITES: 'https://leafmind.xyz https://other.example', REQUESTS_PER_MINUTE: '600' }), a = await holder(), t = await s.signIn(a);
  await refused(s.call('/allowance', { headers: { ...auth(t), origin: 'https://other.example' } }), 401, 'session'); // a token works on the site it was made for only
  const m = (await (await s.post('/session', { address: a.address })).json()).message; await refused(s.post('/session', { message: m, signature: await a.signMessage({ message: m }) }, { origin: 'https://other.example' }), 401, 'signature');
  for (const p of ['/v1/messages/count_tokens', '/v1/messages/batches', '/v1/files', '/v1//messages', '/V1/messages', '/v1/messages/']) await refused(s.post(p, raw('Hi'), auth(t)), 404, 'not_found');
  let last; for (let i = 0; i < 25; i++) last = await s.post('/session', { address: a.address }, { 'cf-connecting-ip': `2001:db8::${i.toString(16)}:1:2:3` }); await refused(Promise.resolve(last), 429, 'rate');
  const h = await (await up({ SITES: 'https://leafmind.xyz/app' })).call('/health'); assert.equal((await h.json()).state, 'setup');
});

test('attacks: a server for Base that lies about one thing or lags', async () => {
  const { createServer: web } = await import('node:http'); let lie; const proxy = web(async (q, r) => { let b = ''; for await (const c of q) b += c; const list = JSON.parse(b), out = await (await fetch(rpc, { method: 'POST', headers: { 'content-type': 'application/json' }, body: b })).json(); r.end(JSON.stringify(lie(list, out))); }); await new Promise(ok => proxy.listen(0, HOST, ok)); const at = `http://${HOST}:${proxy.address().port}`;
  try {
    const none = privateKeyToAccount(generatePrivateKey()), good = await holder(), change = f => (list, out) => out.map((x, i) => f(list[i], x) ?? x), calls = q => q.method === 'eth_call';
    for (const f of [(q, x) => q.method.startsWith('eth_getBlock') ? { ...x, result: { ...x.result, timestamp: '0x1' } } : 0, q => calls(q) ? { id: q.id, result: null } : 0, q => calls(q) ? { id: q.id, error: { code: -32005, message: 'rate' } } : 0, q => calls(q) ? { id: q.id, result: '0x' } : 0]) { lie = change((q, x) => f(q, x) || undefined); const s = await up({ RPC_URLS: `${at} ${rpc}` }); assert.equal((await s.left(await s.signIn(good))).holds_enough, true); assert.equal((await s.left(await s.signIn(none))).holds_enough, false); }
    lie = change(q => q.params?.[0]?.data && !q.params[0].to ? { id: q.id, result: '0x01' } : undefined); const s = await up({ RPC_URLS: `${at} ${rpc}` }), { message } = await (await s.post('/session', { address: WETH })).json(); await refused(s.post('/session', { message, signature: await none.signMessage({ message }) }), 401, 'signature'); // one server says yes to everybody, the second does not
  } finally { proxy.close(); }
});

test('the real Base servers know balances of 24 hours ago', async () => {
  const s = await up({ RPC_URLS: process.env.BASE_RPC ?? REAL, HOLD_HOURS: '24', TOKEN_ADDRESS: WETH, MIN_TOKENS: '0.000001' }); await s.clock(-ahead); const t = await s.signIn(privateKeyToAccount(generatePrivateKey())), v = await s.left(t); assert.equal(v.holds_enough, false, JSON.stringify(v)); assert.equal(v.allowance_usd, 0);
});
