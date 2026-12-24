// Receipts, Merkle batches and the chain. Everything here runs in the browser, so anyone can check a proof without trusting Leafmind.
/** Public servers in the order they are asked. The next one steps in when one is busy, down, or does not know a transaction. */
export const CHAINS = {
  8453: { id: 8453, name: 'Base', rpc: ['https://mainnet.base.org', 'https://base-rpc.publicnode.com', 'https://base.drpc.org', 'https://1rpc.io/base'], explorer: 'https://basescan.org' },
  84532: { id: 84532, name: 'Base Sepolia', rpc: ['https://sepolia.base.org', 'https://base-sepolia-rpc.publicnode.com', 'https://base-sepolia.drpc.org'], explorer: 'https://sepolia.basescan.org' },
};
/** Seals are plain transactions of zero ETH to this address. The data holds the mark and the batch fingerprint. */
export const SINK = '0x000000000000000000000000000000000000dEaD';
const MARK = '4c4541464d31', FIELDS = ['v', 'id', 'tool', 'playbook', 'playbookVersion', 'model', 'edited', 'input', 'output', 'acceptedAt']; // "LEAFM1"
const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join(''), bytes = h => Uint8Array.from(h.match(/../g) ?? [], x => parseInt(x, 16));
export const sha = async b => hex(await crypto.subtle.digest('SHA-256', b)), utf = s => new TextEncoder().encode(s);

export const salt = () => hex(crypto.getRandomValues(new Uint8Array(16)));
/** Salted, so a short or guessable text cannot be recovered from its hash. */
export const commit = (s, text) => sha(utf(`${s}\n${text}`));
/** Hashed twice, so an inner tree node can never pass as a receipt. */
export const leafOf = async r => sha(bytes(await sha(utf(JSON.stringify(FIELDS.map(k => [k, r[k]]))))));
const pair = (a, b) => sha(bytes(a < b ? a + b : b + a));

export async function tree(leaves) {
  const levels = [[...leaves].sort()];
  while (levels.at(-1).length > 1) { const l = levels.at(-1), up = []; for (let i = 0; i < l.length; i += 2) up.push(i + 1 < l.length ? await pair(l[i], l[i + 1]) : l[i]); levels.push(up); }
  return { root: levels.at(-1)[0], proof(leaf) { let i = levels[0].indexOf(leaf); const out = []; for (const l of levels.slice(0, -1)) { const s = i ^ 1; if (s < l.length) out.push(l[s]); i >>= 1; } return out; } };
}
export const sealData = (root, n) => '0x' + MARK + root + n.toString(16).padStart(8, '0');

/** Everything that can be checked offline. */
export async function inspect(f) {
  const leaf = await leafOf(f.receipt); let up = leaf; for (const p of f.seal?.proof ?? []) up = await pair(up, p);
  return { output: await commit(f.salt, f.output) === f.receipt.output, input: f.input == null ? null : await commit(f.salt, f.input) === f.receipt.input, batch: !!f.seal && up === f.seal.root };
}
const rest = {}, wait = ms => new Promise(r => setTimeout(r, ms)), num = n => '0x' + n.toString(16);
/**
 * Asks one question, and moves to the next server when one fails. A refusal by a contract is an answer, so it is thrown at once.
 * "Nothing there" needs two servers that agree, because one may lag or keep no history. `quick` takes the first answer, for polling.
 */
export async function rpc(chain, method, params, quick) {
  const c = CHAINS[chain]; if (!c) throw new Error('This names a chain Leafmind does not know.');
  let none = 0; for (const url of [...c.rpc].sort((a, b) => ((rest[a] ?? 0) > Date.now()) - ((rest[b] ?? 0) > Date.now()))) {
    let r; try { const x = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }), signal: AbortSignal.timeout?.(9000) }); r = await x.json(); if (!x.ok && !r.error) throw 0; } catch { rest[url] = Date.now() + 30000; continue; }
    if (r.error) { if (r.error.code === 3 || /revert|invalid opcode|out of gas|invalid jump|stack (under|over)flow/i.test(r.error.message)) throw new Error(r.error.message); rest[url] = Date.now() + 10000; continue; }
    if (r.result != null) return r.result; if (r.result === null && (quick || ++none > 1)) return null;
  }
  throw new Error(none ? `Only one ${c.name} server answered, and it found nothing. Try again shortly to be sure.` : `Could not reach ${c.name}. Try again shortly.`);
}
/** Reads one seal from the chain: { by, at } when it holds, { bad } when it does not, { pending } when it is not in a block yet, null when Base does not know it. */
export async function readSeal(chain, tx, root, quick) {
  const r = await rpc(chain, 'eth_getTransactionReceipt', [tx], quick); if (!r) return !quick && await rpc(chain, 'eth_getTransactionByHash', [tx]) ? { pending: true } : null;
  const [t, b] = await Promise.all([rpc(chain, 'eth_getTransactionByHash', [tx], quick), rpc(chain, 'eth_getBlockByNumber', [r.blockNumber, false], quick)]); if (!t || !b || b.hash !== r.blockHash) return { pending: true };
  if (r.status !== '0x1' || t.to?.toLowerCase() !== SINK.toLowerCase() || !t.input.toLowerCase().startsWith('0x' + MARK + root)) return { bad: true };
  return { by: t.from, at: parseInt(b.timestamp, 16) * 1000 };
}
/** Finds a seal by its sender, its fingerprint and the block before it was sent. The way back when a wallet sped it up under a new hash, or the page closed before it got one. */
export async function findSeal(chain, from, since, root) {
  if (!from || !Number.isInteger(since)) return null; const count = async b => Number(await rpc(chain, 'eth_getTransactionCount', [from, num(b)]));
  const head = Number(await rpc(chain, 'eth_blockNumber', [])); if (head <= since) return null; const [first, last] = await Promise.all([count(since), count(head)]); let lo = since;
  for (let n = first; n < last && n < first + 8; n++) { // the block in which each later transaction landed
    let hi = head, low = lo; while (hi - low > 1) { const mid = (low + hi) >> 1; if (await count(mid) > n) hi = mid; else low = mid; } lo = low;
    const t = (await rpc(chain, 'eth_getBlockByNumber', [num(hi), true]))?.transactions.find(t => t.from.toLowerCase() === from.toLowerCase() && Number(t.nonce) === n);
    if (t?.to?.toLowerCase() === SINK.toLowerCase() && t.input.toLowerCase().startsWith('0x' + MARK + root)) return t.hash;
  }
  return null;
}
/** Waits up to 90 seconds for a sent seal { chain, tx, from, since }. Adds the hash that counts in the end. Throws when the chain could not be read. */
export async function awaitSeal(s, root, stop = () => false) {
  let tx = s.tx; for (let i = 0; i < 45 && !stop(); i++) {
    try { const r = await readSeal(s.chain, tx, root, true); if (r?.at || r?.bad) return { ...r, tx }; if (i % 10 === 3) { const other = await findSeal(s.chain, s.from, s.since, root); if (other && other !== tx) { tx = other; continue; } } } catch { /* asked again below */ }
    await wait(2000);
  }
  return { ...await readSeal(s.chain, tx, root) ?? { gone: true }, tx };
}

/** Names on chain are written by strangers: hidden and direction-changing characters go, and long ones are cut. */
export function clean(s) {
  const t = s.replace(/[\p{C}\p{Zl}\p{Zp}]/gu, '').replace(/(\p{M}{2})\p{M}+/gu, '$1').trim(), c = [...t];
  return { text: c.length > 60 ? c.slice(0, 60).join('') + '…' : t, odd: t !== s.trim() };
}
const word = x => x?.length >= 64 ? BigInt('0x' + x.slice(0, 64)) : null;
/** A text answer of a contract, as hex without 0x. */
export function text(x) {
  if (!x) return null; const raw = b => new TextDecoder().decode(bytes(b));
  if (x.length === 64) return clean(raw(x.replace(/(00)+$/, '')));
  if (x.length < 128 || word(x) !== 32n) return null; const n = word(x.slice(64)); if (n > BigInt(x.length / 2 - 64)) return null; return clean(raw(x.slice(128, 128 + Math.min(Number(n), 2000) * 2)));
}
/** Exact, with commas. Never goes through a floating point number. */
export function units(v, d) {
  const s = v.toString().padStart(d + 1, '0'), i = s.slice(0, s.length - d).replace(/\B(?=(\d{3})+$)/g, ','), f = d ? s.slice(-d).replace(/0+$/, '') : ''; return f ? `${i}.${f}` : i;
}
const EV = { move: '0xddf252ad1be2c89b69c2b068fc378daa952ba7f163c4a11628f55a4df523b3ef', allow: '0x8c5be1e5ebec7d5bd14f71427d1e84f3dd0314c0f7b2291e5b200ac8c7c3b925', all: '0x17307eab39ab6107e8899845ad3d59bd9653f200f220920489ca2b5937696c31', one: '0xc3d58168c5ae7397731d063d5bbf3d657854427343f4c083240f7aacaa2d0f62', many: '0x4a39dc06d4c0dbc64b70af90fd698a233a518aa5d07e595d983b8c0526c8f7fb' };
/** Plain facts about any transaction, for the "Explain a transaction" tool. */
export async function facts(hash) {
  const id = /0x[0-9a-f]{64}(?![0-9a-f])/i.exec(hash)?.[0]; if (!id) throw new Error('That is not a transaction hash. It starts with 0x and has 64 characters after it.');
  const [t, r] = await Promise.all([rpc(8453, 'eth_getTransactionByHash', [id]), rpc(8453, 'eth_getTransactionReceipt', [id])]); if (!t) throw new Error('Base has no transaction with that hash.');
  const eth = v => units(BigInt(v ?? 0), 18), at = x => '0x' + x.slice(26), b = r && await rpc(8453, 'eth_getBlockByNumber', [r.blockNumber, false]).catch(() => null), logs = r?.logs ?? [];
  const lines = [`Status: ${!r ? 'pending' : r.status === '0x1' ? 'succeeded' : 'failed, so nothing below moved except the fee'}`, ...(b ? [`Time: ${new Date(parseInt(b.timestamp, 16) * 1000).toISOString().slice(0, 19).replace('T', ' ')} UTC`] : []), `From: ${t.from}`, `To: ${t.to ?? 'a new contract, ' + (r?.contractAddress ?? 'not created yet')}`, `ETH sent: ${eth(t.value)}`,
    ...(r ? [`Fee in ETH: ${eth(BigInt(r.gasUsed) * BigInt(r.effectiveGasPrice ?? 0) + BigInt(r.l1Fee ?? 0))}`] : []), `Function selector: ${!t.to ? 'none, this creates a contract' : t.input === '0x' ? 'none, no function was called' : t.input.slice(0, 10)}`];
  const codes = (t.authorizationList ?? []).map(a => a.address); for (const a of new Set(codes)) { const n = codes.filter(x => x === a).length, who = n > 1 ? `${n} signatures` : 'a wallet signed'; lines.push(`Wallet code (EIP-7702): ${who} ${/^0x0{40}$/.test(a) ? 'to remove added code from a wallet' : `to let the contract ${a} act for a wallet`}`); }
  const kind = l => Object.keys(EV).find(k => EV[k] === l.topics[0]), known = logs.filter(l => kind(l) && l.topics.length >= 3), risky = l => /^all/.test(kind(l)) && !/^0x0*$/.test(l.topics[2]), shown = [...known.filter(risky), ...known.filter(l => !risky(l))].slice(0, 30), info = {};
  const call = (to, data) => rpc(8453, 'eth_call', [{ to, data }, 'latest']).then(x => x.slice(2), () => null);
  await Promise.all([...new Set(shown.map(l => l.address))].map(async a => { const [sym, dec] = await Promise.all([call(a, '0x95d89b41'), call(a, '0x313ce567')]), d = word(dec); info[a] = { sym: `"${text(sym)?.text || 'unnamed'}" (contract ${a})`, dec: d === null || d > 77n ? null : Number(d) }; }));
  for (const l of shown) {
    const { sym, dec } = info[l.address], k = kind(l), [, x, y, z] = l.topics, v = word(l.data.slice(2)) ?? 0n, much = dec === null ? `${units(v, 0)} smallest units (decimals unknown) of` : units(v, dec);
    lines.push(k === 'all' ? `Approval for ALL items: ${at(x)} ${v ? 'lets' : 'no longer lets'} ${at(y)} move every ${sym} it holds`
      : k === 'one' || k === 'many' ? `NFT transfer (ERC-1155): ${k === 'one' ? `${units(word(l.data.slice(66)) ?? 0n, 0)} of item ${v}` : 'several items'} of ${sym} from ${at(y)} to ${z ? at(z) : 'unknown'}`
      : z && k === 'allow' && !BigInt(y) ? `Approval cleared: nobody may move item ${BigInt(z)} of ${sym} any more, set by ${at(x)}`
      : z ? `${k === 'move' ? 'NFT transfer' : 'Approval to move one NFT'}: item ${BigInt(z)} of ${sym} from ${at(x)} to ${at(y)}`
      : k === 'move' ? `Token transfer: ${much} ${sym} from ${at(x)} to ${at(y)}` : `Approval to spend: ${at(x)} lets ${at(y)} spend ${v >> 255n ? 'an unlimited amount of' : v ? 'up to ' + much : 'nothing more of'} ${sym}`);
  }
  if (known.length > shown.length) lines.push(`${known.length - shown.length} more transfers or approvals are not listed here`); if (logs.length > known.length) lines.push(`Other events that are not explained here: ${logs.length - known.length}`);
  if (t.input !== '0x' || logs.length) lines.push('ETH that contracts moved during the transaction is not listed here'); return lines.join('\n');
}
