// The free AI of Leafmind: some for every visitor, more for wallets that hold the token. It keeps counters, never prompts or answers.
import { settings, limits, usd } from './settings.js';
import { answer, stop } from './errors.js';
import { challenge, readMessage, newToken, readToken, tokenOf, newGuest, readGuest, oldGuest, hidden, checksum } from './session.js';
import { look, smartWalletSigned } from './chain.js';
import { readBody, betasOf } from './request.js';
import { dayOf, midnight } from './ledger.js';
export { Ledger } from './ledger.js';
export { Relay } from './relay.js';

const ledger = env => env.LEDGER.get(env.LEDGER.idFromName('leafmind'));
const rules = s => ({ models: s.models, max_output_tokens: s.maxOut, max_input_tokens: s.maxIn, max_body_bytes: s.maxBody, web_searches: s.searches });
/** The network address of a visitor, as Cloudflare saw it. An IPv6 visitor owns a whole /64. */
const ipOf = r => { const ip = r.headers.get('cf-connecting-ip') ?? 'none'; if (!ip.includes(':')) return ip; const [a, b] = ip.split('::'), h = a.split(':'), t = b === undefined ? [] : b.split(':'); return [...h, ...Array(Math.max(0, 8 - h.length - t.length)).fill('0'), ...t].slice(0, 4).map(x => (parseInt(x, 16) || 0).toString(16)).join(':'); };
/** The code of a network address. It is another one every day. */
const placeOf = (s, request) => hidden(s.key, `${dayOf(Date.now())}|${ipOf(request)}`, 'network');
/** Whose token it is. A guest is never mistaken for a holder, or the other way round. */
async function whoIs(request, s, site) {
  const t = tokenOf(request);
  if (t.startsWith('lg1.') || (s.holders !== 'live' && s.free && !t.startsWith('lm1.'))) {
    if (!s.free) stop('free_off'); const name = await readGuest(s.key, site, t);
    return { kind: 'guest', w: await hidden(s.key, name, 'visitor'), a: await placeOf(s, request) };
  }
  if (s.holders !== 'live') stop(s.holders);
  const wallet = await readToken(s.key, site, t); return { kind: 'holder', wallet, w: await hidden(s.key, wallet) };
}

async function session(request, s, site, db) {
  if (s.holders !== 'live') stop(s.holders); if (await db.limit('s' + ipOf(request), 20)) stop('rate');
  const { body: b } = await readBody(request.body, 32_768);
  if (b.message === undefined && b.signature === undefined) return Response.json(await challenge(s.key, site, String(b.address ?? '')));
  if (typeof b.message !== 'string' || !/^0x([0-9a-fA-F]{2}){64,8000}$/.test(b.signature ?? '')) stop('signature');
  const m = await readMessage(s.key, site, b.message);
  if (!await db.signed(m.wallet, m.hash, b.signature) && !await smartWalletSigned(s, m.wallet, m.hash, b.signature)) stop('signature');
  if (!await db.use(m.nonce, m.until)) stop('used_signature');
  return Response.json(await newToken(s.key, site, m.wallet, s.session));
}

/** A token for a visitor without a wallet. An old one goes on under the same name, so that a new token does not bring a new allowance. */
async function guest(request, s, site, db) {
  if (!s.free) stop('free_off'); const a = await placeOf(s, request); if (await db.limit('n' + a, s.perMinute * 10)) stop('rate');
  const { body: b } = await readBody(request.body, 4096), name = typeof b.token === 'string' ? await oldGuest(s.key, site, b.token) : null;
  if (!name && !await db.guest(a, s.free.guests)) stop('too_many_guests', undefined, { resets_at: midnight() });
  return Response.json(await newGuest(s.key, site, name ?? undefined));
}

async function allowance(request, s, site, db) {
  const { wallet, ...who } = await whoIs(request, s, site), at = limits(s); if (await db.limit('l' + (who.a ?? ipOf(request)), s.perMinute * (wallet ? 2 : 10))) stop('rate');
  let v = await db.view(who, at);
  if (v.cap === null) { const ok = await look(s, wallet, who.w, db); v = await db.view(who, { ...at, late: !ok }); if (v.cap === null) stop('chain'); }
  return Response.json({ kind: who.kind, address: wallet ? checksum(wallet) : null, holds_enough: !!wallet && v.cap > 0, allowance_usd: usd(v.cap), used_usd: usd(Math.min(v.spent, v.cap)), left_usd: usd(v.left), open: v.open, resets_at: midnight(), limits: rules(s) });
}

/** The work is done in an object of its own for each visitor: a Worker on the free plan has 10 ms of computing time for a request, which a long answer needs many times over. What passes through here costs none. */
async function messages(request, s, site, db, ctx) {
  const { wallet, ...who } = await whoIs(request, s, site), betas = betasOf(request), length = Number(request.headers.get('content-length')); if (length > s.maxBody) stop('too_long');
  return ctx.env.RELAY.get(ctx.env.RELAY.idFromName(who.w)).ask({ s, who, wallet, betas, ip: who.a ?? ipOf(request), body: request.body });
}

/** For /health, which anybody may ask at any time: the ledger is asked every few seconds at most. */
let seen = { at: 0 };
async function freeOpen(env, s) {
  if (s.shut) return false;
  if (Math.abs(Date.now() - seen.at) > 10_000) seen = { at: Date.now(), open: await ledger(env).open({ kind: 'guest' }, limits(s)).catch(() => false) };
  return seen.open;
}
const ROUTES = { 'POST /guest': guest, 'POST /session': session, 'GET /allowance': allowance, 'POST /v1/messages': messages };
async function route(request, env, ctx, s, site) {
  const { pathname } = new URL(request.url);
  const open = !s.shut && s.holders === 'live';
  if (pathname === '/health' && request.method === 'GET') return Response.json({ ok: true, state: s.state, live: s.state === 'live', free: s.on && s.free ? { open: await freeOpen(env, s), allowance_usd: usd(s.free.own) } : null, holders: open ? 'live' : 'not_live', chain_id: 8453, token: open ? s.token : null, tiers: open ? s.tiers.map(t => ({ min_tokens: t.tokens, allowance_usd: usd(t.cap) })) : [], hold_hours: s.hold / 3600, limits: rules(s), to_fix: s.wrong });
  const run = ROUTES[`${request.method} ${pathname}`]; if (!run) stop('not_found');
  if (!site) stop('origin'); if (s.shut) stop(s.shut);
  return run(request, s, site, ledger(env), { env, waitUntil: p => ctx.waitUntil(p) });
}

export default {
  async fetch(request, env, ctx) {
    const s = settings(env), origin = request.headers.get('origin'), site = s.sites.includes(origin) ? origin : null; let r;
    if (request.method === 'OPTIONS') {
      const asked = (request.headers.get('access-control-request-headers') ?? '').toLowerCase().split(',').map(x => x.trim()).filter(x => /^(authorization|content-type|user-agent|x-api-key|anthropic-(version|beta|dangerous-direct-browser-access)|x-stainless-[a-z-]+)$/.test(x));
      r = new Response(null, { status: site ? 204 : 403, headers: site ? { 'access-control-allow-methods': 'GET, POST', 'access-control-allow-headers': asked.join(', '), 'access-control-max-age': '7200' } : {} });
    } else {
      const work = route(request, env, ctx, s, site).catch(e => answer(e)); ctx.waitUntil(work); r = await work; // goes on when the visitor leaves, so that the cost is still counted
    }
    r = new Response(r.body, r); const h = r.headers;
    h.set('cache-control', 'no-store'); h.set('x-content-type-options', 'nosniff'); h.set('vary', 'Origin');
    if (site) { h.set('access-control-allow-origin', site); h.set('access-control-expose-headers', 'request-id, retry-after, x-should-retry'); } else if (new URL(request.url).pathname === '/health') h.set('access-control-allow-origin', '*');
    return r;
  },
};
