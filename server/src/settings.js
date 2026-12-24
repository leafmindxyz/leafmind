// Every number and switch of the server. Each one can be set in the Cloudflare dashboard under the same name; these are the values used until then.
export const DEFAULTS = {
  ENABLED: 'on',                      // off: nobody gets AI from this server
  FREE: 'on',                         // off: only holders get AI from this server
  FREE_USD: '0.03',                   // what one visitor can use per UTC day without a wallet, in USD of Claude usage
  FREE_IP_USD: '0.30',                // what all such visitors at one network address can use per UTC day. Many phones share one address
  FREE_GUESTS_PER_IP: '100',          // new visitors from one network address per UTC day
  FREE_DAY_BUDGET_USD: '1.5',         // all such visitors together per UTC day. The rest of DAY_BUDGET_USD is left to holders
  TOKEN_ADDRESS: '',                  // the token on Base. Empty: the allowance for holders is "not live yet"
  MIN_TOKENS: '',                     // whole tokens a wallet needs. Empty: "not live yet"
  ALLOWANCE_USD: '0.05',              // what one holder can use per UTC day
  TIERS: '',                          // more for bigger holders, for example 1000000=0.10 5000000=0.20
  DAY_BUDGET_USD: '2',                // everybody together per UTC day
  MONTH_BUDGET_USD: '60',             // everybody together per UTC month
  MODELS: 'claude-haiku-5-5',         // the first one is the default
  MAX_OUTPUT_TOKENS: '16000',         // for one answer
  MAX_INPUT_TOKENS: '60000',          // for one request
  MAX_BODY_KB: '1024',
  WEB_SEARCHES: '0',                  // searches allowed in one request. Each costs $0.01 on top
  HOLD_HOURS: '24',                   // how long the tokens must have been in the wallet
  RECHECK_MINUTES: '10',              // how often the balance is read again
  SESSION_HOURS: '12',                // how long a signature counts
  REQUESTS_PER_MINUTE: '30',          // for one visitor or wallet
  SITES: 'https://leafmind.xyz',      // the sites that may use this server
  RPC_URLS: 'https://mainnet.base.org https://base-rpc.publicnode.com https://1rpc.io/base https://base-public.nodies.app https://base-mainnet.public.blastapi.io',
};

/** Nano-dollars for one token: input, cache write (5 minutes, 1 hour), cache read, output. From platform.claude.com/docs/en/about-claude/pricing, December 2026. `over` is for prompts above that many tokens. */
const PRICES = {
  'claude-haiku-5-5': { in: 100, w5: 125, w1: 200, r: 10, out: 500, over: 100_000, long: { in: 500, w5: 625, w1: 1000, r: 50, out: 2500 } },
  'claude-sonnet-5-6': { in: 2000, w5: 2500, w1: 4000, r: 100, out: 10_000 },
  'claude-opus-5-6': { in: 4000, w5: 5000, w1: 8000, r: 200, out: 20_000 },
};
export const SEARCH = 10_000_000; // one web search
const SEARCH_READS = 25_000;      // tokens one search may add to the prompt, a cautious guess

const rate = (model, prompt) => { const p = PRICES[model]; return p.over && prompt > p.over ? p.long : p; };
/** The most a request can cost, in nano-dollars. */
export function worst(model, input, output, searches = 0) {
  const all = input + searches * SEARCH_READS, p = rate(model, all);
  return all * p.w5 * (searches + 1) + output * p.out + searches * SEARCH;
}
/** What a request did cost, from the usage block of the API. */
export function cost(model, u) {
  const read = u.cache_read_input_tokens ?? 0, wrote = u.cache_creation_input_tokens ?? 0, hour = Math.min(wrote, u.cache_creation?.ephemeral_1h_input_tokens ?? 0), fresh = u.input_tokens ?? 0, p = rate(model, read + wrote + fresh);
  return fresh * p.in + (wrote - hour) * p.w5 + hour * p.w1 + read * p.r + (u.output_tokens ?? 0) * p.out + (u.server_tool_use?.web_search_requests ?? 0) * SEARCH;
}

/** What the ledger needs to know. `usual` is the most an ordinary request costs: about 8,000 tokens and the longest answer. */
export const limits = s => ({ day: s.day, month: s.month, free: s.free, recheck: s.recheck, perMinute: s.perMinute, usual: worst(s.models[0], Math.min(8000, s.maxIn), s.maxOut) });

export const nano = usd => Math.round(usd * 1e9), usd = n => Math.floor(n / 1e3) / 1e6;
const tokens = s => { const t = String(s).replace(/[_,\s]/g, ''); return /^\d+(\.\d+)?$/.test(t) && +t > 0 ? t : null; };

/** Reads the settings. A value that makes no sense is named in /health and closes the server, or only the allowance for holders if nothing else needs it. It is never guessed. */
export function settings(env) {
  const raw = k => { const v = env[k]; return v == null || String(v).trim() === '' ? DEFAULTS[k] : String(v).trim(); }, wrong = [], theirs = []; // `theirs`: mistakes that only concern holders
  const num = (k, min, max, whole, to = wrong) => { const s = raw(k), v = Number(s); if (!/^\d+(\.\d+)?$/.test(s) || v < min || v > max || (whole && v % 1)) to.push(`${k} must be a ${whole ? 'whole ' : ''}number from ${min} to ${max}`); return v; };
  const list = k => raw(k).split(/[\s,]+/).filter(Boolean), sw = k => { const v = raw(k).toLowerCase(); if (!['on', 'off'].includes(v)) wrong.push(`${k} must be on or off`); return v === 'on'; };
  const free = { own: nano(num('FREE_USD', 0, 1000)), ip: nano(num('FREE_IP_USD', 0, 10_000)), guests: num('FREE_GUESTS_PER_IP', 0, 100_000, true), day: nano(num('FREE_DAY_BUDGET_USD', 0, 10_000)) };
  const s = {
    on: sw('ENABLED'), free: sw('FREE') ? free : null, key: env.ANTHROPIC_API_KEY?.trim() ?? '', token: raw('TOKEN_ADDRESS').toLowerCase(), models: list('MODELS'), sites: list('SITES').map(x => x.replace(/\/+$/, '')), rpcs: list('RPC_URLS'),
    day: nano(num('DAY_BUDGET_USD', 0, 10_000)), month: nano(num('MONTH_BUDGET_USD', 0, 100_000)), maxOut: num('MAX_OUTPUT_TOKENS', 256, 64_000, true), maxIn: num('MAX_INPUT_TOKENS', 1000, 900_000, true), maxBody: num('MAX_BODY_KB', 16, 8192, true) * 1024,
    searches: num('WEB_SEARCHES', 0, 10, true), hold: num('HOLD_HOURS', 0, 168, false, theirs) * 3600, recheck: num('RECHECK_MINUTES', 1, 240, false, theirs) * 60_000, session: num('SESSION_HOURS', 1, 24, false, theirs) * 3600_000, perMinute: num('REQUESTS_PER_MINUTE', 1, 600, true),
  };
  const first = nano(num('ALLOWANCE_USD', 0, 1000, false, theirs));
  if (s.token && !/^0x[0-9a-f]{40}$/.test(s.token)) theirs.push('TOKEN_ADDRESS must be 0x followed by 40 characters');
  const min = raw('MIN_TOKENS'); s.tiers = [];
  if (min) { const t = tokens(min); if (t) s.tiers.push({ tokens: t, cap: first }); else theirs.push('MIN_TOKENS must be a number above 0'); }
  for (const x of raw('TIERS').split(/[\s;]+/).filter(Boolean)) { const m = /^([\d_,.]+)=\$?(\d+(?:\.\d+)?)$/.exec(x), t = m && tokens(m[1]); if (t && +m[2] <= 1000) s.tiers.push({ tokens: t, cap: nano(+m[2]) }); else theirs.push('TIERS must look like 1000000=0.10 5000000=0.20'); }
  if (s.token && !min && !s.tiers.length) theirs.push('MIN_TOKENS is empty');
  s.tiers.sort((a, b) => a.tokens - b.tokens);
  for (const m of s.models) if (!PRICES[m]) wrong.push(`MODELS may contain ${Object.keys(PRICES).join(', ')}`);
  if (!s.models.length) wrong.push('MODELS is empty');
  for (const u of [...s.sites, ...s.rpcs]) if (!URL.canParse(u)) wrong.push('SITES and RPC_URLS must be full web addresses');
  for (const u of s.sites) if (URL.canParse(u) && new URL(u).origin !== u) wrong.push('SITES must look like https://leafmind.xyz, without a path');
  if (!/^sk-ant-[\w-]{10,}$/.test(s.key)) wrong.push('ANTHROPIC_API_KEY is missing');
  s.wrong = [...new Set([...wrong, ...theirs])];
  s.holders = !s.token || !s.tiers.length ? 'not_live' : theirs.length ? 'setup' : 'live';
  s.shut = !s.on ? 'off' : wrong.length ? 'setup' : ''; // closed for everybody
  s.state = s.shut || (s.free ? 'live' : s.holders);
  return s;
}
