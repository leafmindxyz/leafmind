// Who is asking. A holder signs in with a wallet: the server writes the message (EIP-4361), the wallet signs it, the server gives a short-lived token. A guest gets a token with a random name.
import { keccak_256 } from '@noble/hashes/sha3.js';
import { stop } from './errors.js';

const enc = new TextEncoder(), TTL = 10 * 60_000, GUEST = 7 * 86_400_000, RENEW = 30 * 86_400_000, bare = b => btoa(b).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const toHex = b => Array.from(new Uint8Array(b), x => x.toString(16).padStart(2, '0')).join('');

/* All secrets of the server come from the Claude key, so there is only one to look after. A new key signs everybody out. */
let made, madeFrom;
const keys = secret => { if (madeFrom !== secret) { madeFrom = secret; made = {}; } return made; };
const keyFor = (secret, use) => keys(secret)[use] ??= (async () => {
  const root = await crypto.subtle.importKey('raw', enc.encode(secret), 'HKDF', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'HKDF', hash: 'SHA-256', salt: enc.encode('leafmind-ai'), info: enc.encode(use) }, root, { name: 'HMAC', hash: 'SHA-256', length: 256 }, false, ['sign', 'verify']);
})();
export const seal = async (secret, use, text) => new Uint8Array(await crypto.subtle.sign('HMAC', await keyFor(secret, use), enc.encode(text)));
/** The name under which a wallet, a guest or a network address is counted. Without the secret it does not lead back to what it stands for. */
export const hidden = async (secret, text, use = 'wallet') => toHex(await seal(secret, use, text.toLowerCase())).slice(0, 32);

export function checksum(a) {
  const low = a.slice(2).toLowerCase(), h = toHex(keccak_256(enc.encode(low))); return '0x' + [...low].map((c, i) => parseInt(h[i], 16) > 7 ? c.toUpperCase() : c).join('');
}
const write = (site, wallet, nonce, at) => `${new URL(site).host} wants you to sign in with your Ethereum account:
${wallet}

Use the free daily AI of Leafmind. This signature is free and moves nothing.

URI: ${site}
Version: 1
Chain ID: 8453
Nonce: ${nonce}
Issued At: ${new Date(at).toISOString()}
Expiration Time: ${new Date(at + TTL).toISOString()}`;
const nonceFor = async (secret, site, wallet, at, salt) => salt + toHex(await seal(secret, 'nonce', [site, wallet, at, salt].join('|'))).slice(0, 32);

export async function challenge(secret, site, address) {
  if (!/^0x[0-9a-fA-F]{40}$/.test(address)) stop('bad_request', 'address must be 0x followed by 40 characters.');
  const wallet = checksum(address), at = Date.now(), salt = toHex(crypto.getRandomValues(new Uint8Array(16)));
  return { message: write(site, wallet, await nonceFor(secret, site, wallet, at, salt), at), expires_at: new Date(at + TTL).toISOString() };
}
/** Accepts only a message this server wrote for this site, letter by letter. */
export async function readMessage(secret, site, message) {
  const wallet = /^(0x[0-9a-fA-F]{40})$/m.exec(message)?.[1], nonce = /^Nonce: ([0-9a-f]{64})$/m.exec(message)?.[1], at = Date.parse(/^Issued At: (\S+)$/m.exec(message)?.[1]);
  if (!wallet || !nonce || !(at <= Date.now() + 60_000 && Date.now() < at + TTL)) stop('signature');
  if (nonce !== await nonceFor(secret, site, wallet, at, nonce.slice(0, 32)) || message !== write(site, wallet, nonce, at)) stop('signature');
  const text = enc.encode(message), head = enc.encode(`\x19Ethereum Signed Message:\n${text.length}`), all = new Uint8Array(head.length + text.length); all.set(head); all.set(text, head.length);
  return { wallet: wallet.toLowerCase(), nonce, until: at + TTL, hash: '0x' + toHex(keccak_256(all)) };
}

/* A token is a name, a site and an end, sealed. `lm1` stands for a wallet, `lg1` for a guest, each with a secret of its own. */
const plain = s => atob(s.replace(/-/g, '+').replace(/_/g, '/')), USE = { lm1: 'session', lg1: 'guest' };
async function pack(secret, kind, site, w, ms) {
  const exp = Date.now() + ms, body = bare(JSON.stringify({ w, s: site, e: exp }));
  return { token: `${kind}.${body}.${bare(String.fromCharCode(...await seal(secret, USE[kind], body)))}`, expires_at: new Date(exp).toISOString() };
}
/** The name in a token, or null. `late`: how long after its end it still counts. */
async function unpack(secret, kind, site, token, late = 0) {
  const m = /^(\w{3})\.([\w-]{20,400})\.([\w-]{43})$/.exec(token); if (m?.[1] !== kind) return null;
  if (!await crypto.subtle.verify('HMAC', await keyFor(secret, USE[kind]), Uint8Array.from(plain(m[3]), c => c.charCodeAt(0)), enc.encode(m[2]))) return null;
  const x = JSON.parse(plain(m[2])); return x.s === site && Date.now() < x.e + late ? x.w : null;
}
export const tokenOf = request => request.headers.get('authorization')?.replace(/^Bearer /i, '') || request.headers.get('x-api-key') || '';
export const newToken = async (secret, site, wallet, ms) => { const { token, expires_at } = await pack(secret, 'lm1', site, wallet, ms); return { token, address: checksum(wallet), expires_at }; };
export const readToken = async (secret, site, token) => await unpack(secret, 'lm1', site, token) ?? stop('session');
export const newGuest = (secret, site, name = toHex(crypto.getRandomValues(new Uint8Array(16)))) => pack(secret, 'lg1', site, name, GUEST);
export const readGuest = async (secret, site, token) => await unpack(secret, 'lg1', site, token) ?? stop('guest');
/** The name in an old token of a guest, so that a new token goes on with what was used today. */
export const oldGuest = (secret, site, token) => unpack(secret, 'lg1', site, token, RENEW);
