// Reads Base through public servers, one after the other until one gives a complete answer.
import { stop } from './errors.js';
import { seal } from './session.js';
import { dayOf } from './ledger.js';
import { VALIDATOR } from './validator.js';

const hex = n => '0x' + n.toString(16), word = a => a.slice(2).toLowerCase().padStart(64, '0'), balanceOf = '0x70a08231', decimals = '0x313ce567';
async function rpc(url, calls) {
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(calls.map(([method, ...params], id) => ({ jsonrpc: '2.0', id, method, params }))), signal: AbortSignal.timeout(6000) });
  const list = r.ok ? await r.json() : null; if (!Array.isArray(list)) throw new Error('no answer');
  return calls.map((_, id) => { const x = list.find(y => y.id === id); if (!x || x.error || x.result == null) throw Object.assign(new Error('incomplete'), { reverted: x?.error?.code === 3 || /revert/i.test(x?.error?.message) }); return x.result; });
}
const uint = x => { if (!/^0x[0-9a-f]{64}$/i.test(x)) throw new Error('not a number'); return BigInt(x); };
const units = (s, d) => { const [a, b = ''] = s.split('.'); return BigInt(a + b.slice(0, d).padEnd(d, '0')); };

let pace = .2; // seconds per block. Base changed it once and may again, so it is measured, never assumed
/** Balances with their time: now, at the start of the holding time and at a few moments in between that nobody can predict. */
async function readings(url, s, wallet, seed) {
  const [top] = await rpc(url, [['eth_getBlockByNumber', 'latest', false]]), n = parseInt(top.number, 16), now = parseInt(top.timestamp, 16);
  if (!(Math.abs(Date.now() / 1000 - now) < 600)) throw new Error('behind');
  const read = at => ['eth_call', { to: s.token, data: balanceOf + word(wallet) }, at];
  if (!s.hold) { const [b, d] = await rpc(url, [read('latest'), ['eth_call', { to: s.token, data: decimals }, 'latest']]); return { seen: [{ ago: 0, has: uint(b) }], decimals: Number(uint(d)) }; }
  let near = 0, nearSpan = 0, far = 0, farSpan = 0, back = Math.round(s.hold / pace);
  for (let tries = 0; tries < 24; tries++) { // normally one or two: the block at the start of the holding time is searched by its clock
    back = Math.min(n - 1, Math.max(1, back)); const spots = seed.map(x => n - Math.floor(back * x));
    const [old, d, ...seen] = await rpc(url, [['eth_getBlockByNumber', hex(n - back), false], ['eth_call', { to: s.token, data: decimals }, 'latest'], read('latest'), read(hex(n - back)), ...spots.map(b => read(hex(b)))]);
    const span = now - parseInt(old.timestamp, 16); if (!(span >= 0)) throw new Error('no clock');
    if (Math.abs(span - s.hold) <= Math.max(5, s.hold * .02) || (far && far - near < 2 && span > s.hold)) { if (span) pace = span / back; return { seen: seen.map((x, i) => ({ ago: span * [0, back, ...spots.map(b => n - b)][i] / back, has: x === '0x' ? 0n : uint(x) })), decimals: Number(uint(d)) }; } // '0x': the token did not exist yet
    if (span < s.hold) { near = back; nearSpan = span; } else { far = back; farSpan = span; }
    back = !far ? Math.ceil(back * Math.min(20, s.hold / Math.max(1, span))) : far - near < 2 ? far : tries > 3 ? Math.round((near + far) / 2) : Math.min(far - 1, Math.max(near + 1, Math.round(near + (far - near) * (s.hold - nearSpan) / (farSpan - nearSpan))));
  }
  throw new Error('no pace');
}
/** For each number of tokens asked for: how many milliseconds ago the wallet last had fewer, or null if every reading was high enough. */
export async function shortages(s, wallet, seed) {
  for (const url of s.rpcs) try { const { seen, decimals: d } = await readings(url, s, wallet, seed); return s.tiers.map(t => { const low = seen.filter(x => x.has < units(t.tokens, d)).map(x => Math.round(x.ago * 1000)); return { key: `${s.token} ${t.tokens}`, cap: t.cap, ago: low.length ? Math.min(...low) : null }; }); } catch { /* next server */ }
  stop('chain');
}
/** Moments between 0 and 1 at which the balance is also read. They change daily and cannot be guessed. */
const moments = async (s, wallet) => { const b = await seal(s.key, 'moments', `${wallet}|${dayOf(Date.now())}`); return [0, 4, 8].map(i => (b[i] * 16_777_216 + b[i + 1] * 65_536 + b[i + 2] * 256 + b[i + 3]) / 4_294_967_296); };
/** Reads the balance and notes the result. False: Base cannot be reached, so the last reading may count for a while. */
export async function look(s, wallet, w, db) {
  let found; try { found = await shortages(s, wallet, await moments(s, wallet)); } catch (e) { if (e.code === 'chain') return false; throw e; }
  await db.setHolder(w, found, s.hold * 1000); return true;
}
/** Smart wallets (EIP-1271, and EIP-6492 before their first use) can only be asked on Base. Two servers must agree. */
export async function smartWalletSigned(s, wallet, hash, signature) {
  const sig = signature.slice(2), data = VALIDATOR + word(wallet) + hash.slice(2) + '60'.padStart(64, '0') + (sig.length / 2).toString(16).padStart(64, '0') + sig.padEnd(Math.ceil(sig.length / 64) * 64, '0'); let yes = 0;
  for (const url of s.rpcs) {
    const [r] = await rpc(url, [['eth_call', { data }, 'latest']]).catch(e => [e.reverted ? '0x' : null]); if (r === null) continue; // a revert is an answer too: no
    if (!/^0x(0{62})?01$/.test(r)) return false; if (++yes >= Math.min(2, s.rpcs.length)) return true;
  }
  stop('chain');
}
