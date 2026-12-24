// Reads one address from Base and turns the answers into plain facts. No page code here, so it can be tested on its own.
import { CHAINS, rpc, text, units } from '../proof.js';

/* Storage slots where proxies publish their code and their admin: EIP-1967, then the older ZeppelinOS pair that USDC uses. */
const SLOT = {
  code: '0x360894a13ba1a3210667c828492db98dca3e2076cc3735a920a3ca505d382bbc', admin: '0xb53127684a568b3173ae13b9f8a6016e243e63b6e8ee1178d6a717850b5d6103', beacon: '0xa3f0ad74e5423aebfd80d3ef4346578335a9a72aeaee59ff6cb3582b35133d50',
  oldCode: '0x7050c9e0f4ca769c69bd3a8ef740bc37934f8e2c036e5a723fd8ee048ed3f8c3', oldAdmin: '0x10d6a54a4754c8869d6886b5f5d7fbfa5b4522237ea5c60d11bc4e7a1ff9390b',
};
const ASK = { name: '06fdde03', symbol: '95d89b41', decimals: '313ce567', supply: '18160ddd', owner: '8da5cb5b', paused: '5c975abb' }, BALANCE = '70a08231', TARGET = '5c60da1b';
const supports = i => '01ffc9a7' + i.padEnd(64, '0');
const MANY = '0xca11bde05977b3631167028862be2a173976ca11'; // Multicall3, the same address on both networks: many questions in one request
const pad = (v, n = 64) => v.toString(16).padStart(n, '0'), wait = ms => new Promise(r => setTimeout(r, ms));
const busy = m => /rate.?limit|too many|429|capacity|could not reach|only one/i.test(m);

/** One request, with one more try after a pause when every public server is busy. */
async function ask(chain, method, params) {
  try { return await rpc(chain, method, params); } catch (e) {
    if (!busy(e.message)) throw e; await wait(2500);
    try { return await rpc(chain, method, params); } catch (x) { throw busy(x.message) ? new Error(`The public ${CHAINS[chain].name} servers are busy or cannot be reached. Wait ten seconds, then check again.`) : x; }
  }
}
/** Asks several contracts in one call. Each answer is hex without 0x, or null when that contract refused. Returns null when nothing could be read. */
async function askMany(chain, list) {
  const parts = list.map(([to, data]) => to.slice(2).toLowerCase().padStart(64, '0') + pad(1) + pad(96) + pad(data.length / 2) + data.padEnd(Math.ceil(data.length / 64) * 64, '0'));
  let at = list.length * 32; const heads = parts.map(p => { const o = pad(at); at += p.length / 2; return o; });
  let r; try { r = await ask(chain, 'eth_call', [{ to: MANY, data: '0x82ad56cb' + pad(32) + pad(list.length) + heads.join('') + parts.join('') }, 'latest']); } catch (e) { if (/servers are busy/.test(e.message)) throw e; return null; }
  const x = r?.slice(2) ?? '', num = i => parseInt(x.slice(i * 2, i * 2 + 64), 16); if (num(32) !== list.length) return null;
  return list.map((_, i) => { const o = 64 + num(64 + i * 32), n = num(o + 64); return num(o) === 1 && n ? x.slice((o + 96) * 2, (o + 96 + n) * 2) : null; });
}

const word = x => x?.length >= 64 ? BigInt('0x' + x.slice(0, 64)) : null;
const addr = x => { const w = word(x?.replace(/^0x/, '')); return w === null || w >> 160n ? null : '0x' + pad(w, 40); };
const ZERO = '0x' + '0'.repeat(40), slot = x => { const a = addr(x); return a === ZERO ? null : a; };
const share = (v, all) => { const b = v * 10000n / all; return v && !b ? 'less than 0.01%' : `${units(b, 2)}%`; };
/** Whether the code itself can run code from another address. Walks the instructions, so data inside PUSH does not count. */
export function delegates(code) {
  const b = Uint8Array.from(code.slice(2).match(/../g) ?? [], v => parseInt(v, 16)), meta = b.length > 2 ? b[b.length - 2] * 256 + b[b.length - 1] + 2 : 0, end = meta > 32 && meta < 120 && meta < b.length ? b.length - meta : b.length;
  for (let i = 0; i < end; i++) { if (b[i] === 0xf4) return true; if (b[i] >= 0x60 && b[i] <= 0x7f) i += b[i] - 0x5f; } return false;
}
const CLONE = /^0x(?:363d3d373d3d3d363d73([0-9a-f]{40})5af43d82803e903d91602b57fd5bf3|365f5f375f5f365f73([0-9a-f]{40})5af43d5f5f3e5f3d91602a57fd5bf3)/;

/** A fact: what, value, what it means. `look` asks the person to look closer, `addr` makes the value a link. */
const fact = (what, value, means, more) => ({ what, value, means, ...more });

export async function read(chain, a) {
  const net = CHAINS[chain].name, eth = chain === 8453 ? 'ETH' : 'test ETH', me = a.toLowerCase();
  const [raw, bal, sent] = await Promise.all([ask(chain, 'eth_getCode', [me, 'latest']), ask(chain, 'eth_getBalance', [me, 'latest']), ask(chain, 'eth_getTransactionCount', [me, 'latest'])]);
  const code = (raw ?? '0x').toLowerCase(), n = BigInt(sent), size = code.length / 2 - 1, hand = /^0xef0100([0-9a-f]{40})$/.exec(code)?.[1], held = fact('ETH balance', `${units(BigInt(bal), 18)} ${eth}`, `What this address holds in ${eth} on ${net}. Tokens are not counted here.`);
  if (code === '0x' || hand) {
    const rows = [held, fact('Transactions sent', units(n, 0), n ? `How many transactions this address has sent on ${net}. It does not show what they were for.` : `This address has never sent a transaction on ${net}. It may be new, only used to receive, or used on another network.`)];
    rows.push(hand ? fact('Code', '0x' + hand, 'This wallet has handed its behaviour to the contract shown here (EIP-7702). It is still controlled by its key, but that contract can act for it. If this is your wallet and you did not set this up, find out what that contract does.', { addr: true, look: true }) : fact('Code', 'None', 'There is no program at this address, so it is an ordinary wallet or an address nobody has used yet.'));
    return { kind: hand ? 'A wallet with added code' : n ? 'A wallet' : 'A wallet, or an unused address', groups: [{ name: 'Wallet', rows }] };
  }

  const clone = CLONE.exec(code), copyOf = clone && '0x' + (clone[1] ?? clone[2]), at = s => ask(chain, 'eth_getStorageAt', [me, s, 'latest']).then(slot), rows = [held, fact('Code size', `${units(BigInt(size), 0)} bytes`, 'There is a program at this address, so it is a contract. Its code decides what happens to anything sent here.')];
  let impl = null, beacon = null, admin = null, old = null;
  if (!copyOf) { [impl, beacon, old] = await Promise.all([at(SLOT.code), at(SLOT.beacon), at(SLOT.oldCode)]); if (impl || old) admin = await at(impl ? SLOT.admin : SLOT.oldAdmin); impl ??= old; }
  const keys = Object.keys(ASK), got = await askMany(chain, [...keys.map(k => [me, ASK[k]]), ...['80ac58cd', 'd9b67a26', 'ffffffff'].map(i => [me, supports(i)]), ...(beacon ? [[beacon, TARGET], [beacon, ASK.owner]] : [])]);
  const r = Object.fromEntries(keys.map((k, i) => [k, got?.[i] ?? null])), yes = i => word(got?.[i]) === 1n, honest = !yes(8), nft = !honest ? '' : yes(6) ? 'ERC-721' : yes(7) ? 'ERC-1155' : '';
  const owner = addr(r.owner), nobody = owner === ZERO || owner === '0x000000000000000000000000000000000000dead', real = owner && !nobody;

  if (copyOf) rows.push(fact('Upgradeable', 'Copy of another contract', 'This is a small copy (a minimal proxy) that always runs the code at the address below. The copy cannot be pointed somewhere else, but check whether that contract is upgradeable.'), fact('Runs code from', copyOf, 'The contract that holds the real code. Check this address too.', { addr: true, look: true }));
  else if (beacon) {
    rows.push(fact('Upgradeable', 'Yes, through a beacon', 'The code can be replaced later without the address changing. Whoever controls the beacon can change every contract that uses it.', { look: true }), fact('Beacon', beacon, 'The contract that says which code to run.', { addr: true, look: true }));
    const to = addr(got?.[9]), who = addr(got?.[10]); if (to) rows.push(fact('Runs code from', to, 'The code in use right now, according to the beacon.', { addr: true })); if (who && who !== ZERO) rows.push(fact('Beacon owner', who, 'This address owns the beacon, and in the usual design can change the code.', { addr: true, look: true }));
  } else if (impl) {
    rows.push(fact('Upgradeable', 'Yes', 'The code can be replaced later without the address changing. What you read today may not be what runs tomorrow.', { look: true }), fact('Runs code from', impl, 'The contract that holds the code in use right now.', { addr: true }));
    rows.push(admin ? fact('Upgrade admin', admin, 'This address is recorded as the one that can replace the code. It may be a person, a shared wallet or another contract.', { addr: true, look: true }) : fact('Upgrade admin', 'Not published', 'The usual place for an admin is empty. The upgrade rule is then usually inside the code itself, often tied to the owner.', { look: true }));
  } else if (delegates(code)) rows.push(fact('Upgradeable', 'Unknown', 'No standard upgrade address was found, but the code can run code from other contracts. Some wallets, libraries and custom proxies do this. Read the code on BaseScan to see whether it can change.', { look: true }));
  else rows.push(fact('Upgradeable', 'No upgrade pattern found', 'No standard upgrade address was found, and the code does not appear to run code from other contracts. Settings inside it can still change.'));

  if (!got) rows.push(fact('Standard questions', 'No answer', 'The contract did not answer the usual questions about owner, pause and token details in a way that could be read. Try again, or read it on BaseScan.', { look: true }));
  const isToken = !nft && word(r.supply) !== null && (r.name || r.symbol || r.decimals), supply = word(r.supply), dec = word(r.decimals), odd = dec === null || dec > 36n, d = odd ? 0 : Number(dec);
  const [ownCode, bals] = await Promise.all([real && ask(chain, 'eth_getCode', [owner, 'latest']), (isToken || nft === 'ERC-721') && askMany(chain, [[me, BALANCE + me.slice(2).padStart(64, '0')], ...(real ? [[me, BALANCE + owner.slice(2).padStart(64, '0')]] : [])])]);
  if (got) {
    const plain = !ownCode || ownCode === '0x' || /^0xef0100/i.test(ownCode);
    rows.push(!owner ? fact('Owner', 'Unknown', 'The contract does not publish an owner in the standard way. Unknown is not the same as nobody.', { look: true })
      : nobody ? fact('Owner', owner, 'Ownership was given to an address nobody controls, so functions kept for the owner should not work any more. Other roles may still exist.', { addr: true })
      : fact('Owner', owner, `This address has special rights in the contract. ${owner === me ? 'It is the contract itself.' : plain ? 'It is an ordinary wallet, so one key may be enough to use them.' : 'It is itself a contract, for example a shared wallet or a timelock.'} The code decides what those rights are.`, { addr: true, look: true }));
    const p = word(r.paused); rows.push(p === 1n ? fact('Paused', 'Yes', 'The contract says it is paused. Transfers or other actions may be blocked right now.', { look: true }) : p === 0n ? fact('Paused', 'No', 'It is not paused, but it has a pause switch, so somebody may be able to stop it later.') : fact('Paused', 'Unknown', 'The contract does not publish a standard pause switch. It may still have another way to block actions.'));
  }
  const groups = [{ name: 'Contract', rows }];
  if (isToken || nft) {
    const t = [], name = text(r.name), sym = text(r.symbol), label = sym?.text && !odd ? ' ' + sym.text : ''; const own = word(bals?.[0]), his = word(bals?.[1]);
    const named = (what, v) => { const link = v?.text && /https?:|www\.|t\.me|\b[\w-]+\.(com|net|org|io|xyz|app|gg|vip|top|site|link|claim)\b/i.test(v.text); t.push(!v?.text ? fact(what, 'Not given', `The contract does not answer with a readable ${what.toLowerCase()}.`) : fact(what, v.text, (link ? 'It contains a web address. That is a common way to lead people to a scam site, so do not visit it. ' : 'Anyone can create a token with this same text. Compare the address, not the name. ') + (v.odd ? 'Hidden characters were removed.' : ''), { look: link || v.odd })); };
    named('Name', name); named('Symbol', sym);
    if (nft) t.push(fact('Type', `NFT (${nft})`, nft === 'ERC-721' ? 'Each item is unique and has its own number.' : 'It can hold many kinds of items, and each kind has its own supply.'));
    if (isToken) t.push(odd ? fact('Decimals', dec === null ? 'Not given' : dec > 255n ? 'Not a valid number' : String(dec), 'Without a usual number of decimals, amounts are shown below in the smallest unit.', { look: true }) : fact('Decimals', String(d), d ? `One whole token is divided into ${units(10n ** dec, 0)} parts.` : 'This token cannot be divided.'));
    if (supply !== null) t.push(fact('Total supply', units(supply, d) + label, nft ? 'How many items exist now, as the contract reports it.' : 'How many tokens exist now, as the contract reports it. It can still grow or shrink if the code allows it.'));
    if (his !== null && real && owner !== me) { const big = supply ? his * 10n >= supply : false; t.push(fact('Held by the owner', units(his, d) + label + (supply ? ` (${share(his, supply)})` : ''), big ? 'The owner holds a tenth of the supply or more, and could move or sell it.' : 'What the owner address holds itself. The same people may hold more at other addresses.', { look: big })); }
    if (own !== null) t.push(fact('Held by the contract', units(own, d) + label + (supply ? ` (${share(own, supply)})` : ''), own ? 'Tokens at the token contract’s own address. Some are there by design, others were sent there by mistake and may be stuck.' : 'No tokens sit at the token contract’s own address.'));
    groups.unshift({ name: nft ? 'NFT collection' : 'Token', rows: t });
  }
  return { kind: nft ? 'An NFT collection' : isToken ? 'A token contract' : 'A contract', groups };
}
