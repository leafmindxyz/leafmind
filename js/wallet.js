// Connecting a wallet and sending one transaction. With a Privy app id in config.js, Privy shows the window where people
// choose a wallet or use an email address. Without one, or when Privy cannot be reached, Leafmind shows its own list of
// the wallets in this browser (EIP-6963, then window.ethereum).
import { ls } from './store.js';
import { CHAINS, rpc } from './proof.js';
import { h } from './ui.js';

let redraw = null;
const asset = f => new URL('../' + f, import.meta.url).href; // works from every folder
const found = new Map();
addEventListener('eip6963:announceProvider', e => { const { info, provider } = e.detail ?? {}; if (info?.uuid) { found.set(info.rdns ?? info.uuid, { id: info.rdns ?? info.uuid, name: info.name, icon: /^data:image\//.test(info.icon) ? info.icon : asset('logo.svg'), provider }); redraw?.(); } });
addEventListener('ethereum#initialized', () => redraw?.()); // some wallet apps arrive after the page
dispatchEvent(new Event('eip6963:requestProvider'));
const here = () => found.size || !window.ethereum ? [...found.values()] : [{ id: 'injected', name: 'Browser wallet', icon: asset('logo.svg'), provider: window.ethereum }];

const q = encodeURIComponent;
const KNOWN = [
  ['coinbase', 'Coinbase Wallet', 'https://www.coinbase.com/wallet/downloads', u => `https://go.cb-w.com/dapp?cb_url=${q(u)}`],
  ['metamask', 'MetaMask', 'https://metamask.com/download', u => `https://link.metamask.io/dapp/${u.replace(/^https?:\/\//, '')}`],
  ['rabby', 'Rabby', 'https://rabby.io'],
  ['trust', 'Trust Wallet', 'https://trustwallet.com/download', u => `https://link.trustwallet.com/open_url?coin_id=60&url=${q(u)}`],
  ['okx', 'OKX Wallet', 'https://web3.okx.com/download', u => `https://web3.okx.com/download?deeplink=${q('okx://wallet/dapp/url?dappUrl=' + q(u))}`],
  ['phantom', 'Phantom', 'https://phantom.com/download', u => `https://phantom.app/ul/browse/${q(u)}?ref=${q(location.origin)}`],
  ['binance', 'Binance Wallet', 'https://www.binance.com/en/binancewallet'],
  ['bitget', 'Bitget Wallet', 'https://web3.bitget.com/en/wallet-download'],
  ['rainbow', 'Rainbow', 'https://rainbow.me/download'],
  ['uniswap', 'Uniswap Wallet', 'https://wallet.uniswap.org'],
  ['zerion', 'Zerion', 'https://zerion.io/download'],
  ['brave', 'Brave Wallet', 'https://brave.com/wallet/'],
  ['tokenpocket', 'TokenPocket', 'https://www.tokenpocket.pro/en/download/app'],
  ['robinhood', 'Robinhood Wallet', 'https://robinhood.com/us/en/crypto/wallet/'],
];
const plain = s => s.toLowerCase().replace(/wallet|[^a-z0-9]/g, '');

/** Opens the picker. Resolves with { from, provider, name }, or null when the person closes it. */
export function pick({ title = 'Choose your wallet', text = 'Connecting only shares your address. It costs nothing and sends nothing on chain.', skip = 'Cancel', note = '' } = {}) {
  return new Promise(done => {
    const box = document.createElement('dialog'); box.className = 'wallets'; box.setAttribute('aria-labelledby', 'wt'); let out = null, busy = '', error = '', turn = 0;
    redraw = () => {
      const all = here(), taken = new Set(all.map(w => plain(w.name))), phone = matchMedia('(pointer:coarse)').matches, url = location.href.split('#')[0];
      box.innerHTML = `<h2 id="wt">${h(title)}</h2><p>${h(text)}</p>${note && `<p class="small" role="status">${h(note)}</p>`}
        ${all.length ? `<h3>In this browser</h3><ul>${all.map(w => `<li><button type="button" data-w="${h(w.id)}"><img src="${h(w.icon)}" alt=""><b>${h(w.name)}</b><span>${busy === w.id ? 'Check your wallet' : 'Any EVM network'}</span></button></li>`).join('')}</ul>` : ''}
        <p class="bad" role="alert">${h(error)}</p>
        <h3>${all.length ? 'Other wallets' : phone ? 'Open Leafmind inside your wallet app' : 'No wallet found in this browser yet'}</h3>
        ${!all.length && !phone ? '<p class="small">Install one, then reload this page. Any wallet that works with Ethereum sites will show up here by itself.</p>' : ''}
        ${!all.length && phone ? '<p class="small">Your saved work stays in this browser. To seal it from the wallet app, download it in Settings here and restore it there.</p>' : ''}
        <ul class="more">${KNOWN.filter(k => !taken.has(plain(k[1]))).map(([i, n, get, app]) => `<li><a href="${h(phone && app ? app(url) : get)}" target="_blank" rel="noopener"><img src="${asset(`img/wallets/${i}.svg`)}" alt=""><b>${n}</b><span>${phone && app ? 'Open app' : 'Get it'}</span></a></li>`).join('')}</ul>
        <button class="btn" type="button" data-skip>${h(skip)}</button>`;
    };
    box.onclick = async e => {
      if (e.target.closest('[data-skip]')) return box.close();
      const w = here().find(x => x.id === e.target.closest('[data-w]')?.dataset.w); if (!w) return; const me = ++turn; busy = w.id; error = ''; redraw(); // a wallet that never answers must not block the others
      try { const a = await open(w); if (me !== turn || !box.open) return; out = a; ls.set('wallet', w.id); box.close(); } catch (x) { if (me !== turn || !box.open) return; error = x.message; busy = ''; redraw(); }
    };
    box.onclose = () => { redraw = null; box.remove(); done(out); };
    document.body.append(box); redraw(); box.showModal();
  });
}
/** Asks the wallet, and gives up when it stays silent, because a closed window often gives no answer at all. */
const ask = (p, method, params, ms = 3e5) => { let t; return Promise.race([p.request({ method, ...(params && { params }) }), new Promise((_, no) => { t = setTimeout(() => no(new Error('The wallet did not answer. Open it, look for a waiting request, then try again.')), ms); })]).finally(() => clearTimeout(t)); };
const no = e => e?.code === 4001 || /ACTION_REJECTED|(user|request).{0,12}(reject|den(y|ied)|cancel)/i.test(`${e?.code} ${e?.message ?? e}`);
const why = (e, net) => no(e) ? 'You cancelled in the wallet.' : e?.code === -32002 || /already (pending|processing)/i.test(e?.message) ? 'Your wallet already has an open request. Open the wallet, answer it, then try again.'
  : /insufficient funds|gas required exceeds allowance/i.test(`${e?.message} ${e?.data?.message}`) ? `This account does not have enough ETH${net ? ' on ' + net : ''} for the network fee. Nothing was sent.` : (typeof e === 'string' ? e : e?.message) || 'The wallet did not answer.';
async function open(w) {
  let list; try { list = await ask(w.provider, 'eth_requestAccounts'); } catch (e) { throw new Error(why(e)); }
  if (!list?.[0]) throw new Error('Unlock your wallet first.'); return { from: list[0], provider: w.provider, name: w.name, embedded: w.embedded };
}

/* ---------- Privy ---------- */
const AUTH = 'https://auth.privy.io', LATER = 'Privy could not be reached. An ad blocker, a strict network or an outage can cause this.';
export const appId = () => window.SITE?.privy ?? ''; // config.js
const key = () => ls.get('wallet')?.match(/^privy:(\w+:.*)$/)?.[1] ?? ''; // "injected:io.metamask", "embedded:io.privy.wallet", "wallet_connect_v2:rainbow"
/** Privy writes down the address of every wallet it sees, also when nobody connected here or after a disconnect. Then nothing of it may stay. */
const tidy = () => { setTimeout(() => { if (!key()) try { for (const n of Object.keys(localStorage)) if (/^privy:(connections$|.*:active-wallet)/.test(n)) localStorage.removeItem(n); } catch { /* private mode */ } }, 500); };
let live = null; // Privy is a large package from this site that talks to auth.privy.io, so it loads only when somebody connects or uses a wallet
const privy = () => live ??= (async () => {
  const id = appId(); if (!id) return null;
  const r = await fetch(`${AUTH}/api/v1/apps/${id}`, { headers: { 'privy-app-id': id }, signal: AbortSignal.timeout?.(8000) }).catch(() => null); if (!r?.ok) throw new Error(LATER); // a blocked address is known at once this way
  const own = (await r.json().catch(() => null))?.allowed_domains ?? []; if (own.length && !own.some(d => d === location.origin || d.includes('*'))) throw new Error('The wallet window is not set up for this address of the site.'); // the list is kept in the Privy dashboard. Without this check a preview address waits in vain
  const { start } = await import('./vendor/privy/privy.js').catch(() => { throw new Error(LATER); });
  return start({ id, logo: asset('logo.svg'), terms: asset('legal/terms.html'), privacy: asset('legal/privacy.html'), rpc: Object.fromEntries(Object.values(CHAINS).map(c => [c.id, c.rpc])), changed: tidy }).catch(() => { throw new Error(LATER); });
})().catch(e => { live = null; throw e; });

/** A small window of our own with one or two buttons. Resolves with true, or with false when the person closes it. */
const note = (title, text, skip, yes) => {
  const box = document.createElement('dialog'); box.className = 'wallets ask-first'; box.setAttribute('aria-labelledby', 'wn'); let ok = false;
  box.innerHTML = `<h2 id="wn">${h(title)}</h2><p>${h(text)}</p><div class="row">${yes ? `<button class="btn go" type="button" data-y>${h(yes)}</button>` : ''}<button class="btn" type="button">${h(skip)}</button></div>`;
  const gone = new Promise(done => { box.onclose = () => { box.remove(); done(ok); }; }); box.onclick = e => { const b = e.target.closest('button'); if (b) { ok = 'y' in b.dataset; box.close(); } };
  document.body.append(box); box.showModal(); return { gone, close: () => { ok = true; box.close(); } };
};
/** Asks for a wallet. `first` shows a question of our own before anything is loaded from or sent to Privy. */
export async function connect({ first, ...opt } = {}) {
  let a; const { skip = 'Cancel' } = opt;
  if (appId()) {
    if (first && !await note('Connect a wallet?', 'You need one only to seal receipts and stamp files. No wallet yet? An email address is enough to make one.', skip, 'Connect wallet').gone) return null;
    let p, failed, stop = false; const ready = privy().catch(e => { failed = e; });
    p = await Promise.race([ready, new Promise(r => { setTimeout(r, 150); })]);
    if (!p && !failed) { const box = note('Opening the wallet window', 'This can take a moment the first time.', 'Cancel'); p = await Promise.race([ready, box.gone.then(() => { stop = true; })]); if (stop) return null; box.close(); }
    if (p) { a = await p.connect(key().startsWith('embedded:')); if (a) ls.set('wallet', 'privy:' + a.id); else tidy(); }
    else a = await pick({ ...opt, note: `${failed?.message ?? LATER} You can still use a wallet that is in this browser. Email is not available now.` });
  } else a = await pick(opt);
  if (a) ls.set('address', a.from); return a;
}
/** The wallet that was connected before, ready to be asked. Null when there is none, or when it is gone. */
async function remembered() {
  const k = key(), kept = ls.get('wallet'), own = id => here().find(w => w.id === id); if (!k) return own(kept);
  try { const p = await privy(); const w = await p?.find(k, ls.get('address')); if (w) return w; } catch (e) { if (!k.startsWith('injected:')) throw new Error(`${e.message} Try again later. Nothing was sent.`); }
  return k.startsWith('injected:') ? own(k.slice(9)) ?? null : null; // an extension answers this page without Privy too. Privy also skips a locked one, which only has to be opened
}
export const byEmail = () => key().startsWith('embedded:');
/** Lets the owner of an email wallet copy its private key, in a frame of Privy that this page cannot read. */
export async function exportKey() { const p = await privy(); if (!p || !await p.exportKey()) throw new Error('Connect the wallet again, then try once more.'); }

const TRACES = /^(privy[:-]|wc@2:|WALLETCONNECT_|-walletlink:|cbwsdk|-CBWSDK)/i;
/** Forgets the wallet here, ends the session with Privy and the link to a phone wallet, and removes what they stored in this browser. */
export async function disconnect() {
  const k = key(); ls.del('address'); ls.del('wallet'); let error = '';
  if (live || k && !k.startsWith('injected:')) try { await Promise.race([privy().then(p => p?.leave()), new Promise((_, no) => { setTimeout(no, 12000); })]); } catch { if (k.startsWith('embedded:')) error = 'Privy could not be reached, so only this browser forgot the session.'; }
  for (const s of ['localStorage', 'sessionStorage']) try { for (const n of Object.keys(window[s])) if (TRACES.test(n)) window[s].removeItem(n); } catch { /* private mode */ }
  for (const c of document.cookie.split('; ')) if (c.startsWith('privy-')) document.cookie = `${c.split('=')[0]}=; path=/; max-age=0; secure`;
  try { for (const { name } of await indexedDB.databases()) if (/^WALLET_CONNECT/.test(name)) indexedDB.deleteDatabase(name); } catch { /* an old browser */ } return error;
}

/** The connected wallet, able to sign a plain text (personal_sign). Never a transaction. */
export async function signer() {
  const w = await remembered(); if (!w) throw new Error('Connect your wallet first.'); const { from, provider } = await open(w); ls.set('address', from);
  return { from, sign: async text => { let s; try { s = await ask(provider, 'personal_sign', ['0x' + Array.from(new TextEncoder().encode(text), b => b.toString(16).padStart(2, '0')).join(''), from]); } catch (e) { throw new Error(why(e)); } if (!/^0x([0-9a-f]{2}){64,}$/i.test(s)) throw new Error('Your wallet did not return a signature. Try again.'); return s; } };
}

/** Sends one transaction on the chosen network and returns its hash. `before` gets { from, since } just before the wallet asks, so a lost hash can be found again. */
export async function send(chain, tx, before) {
  const c = CHAINS[chain], hex = '0x' + chain.toString(16), usual = await remembered();
  const a = usual ? await open(usual) : await connect({ title: 'Choose a wallet to pay with', text: `This goes on ${c.name}. Your wallet shows the fee before anything is sent.` });
  if (!a) throw new Error('No wallet chosen. Nothing was sent.'); ls.set('address', a.from);
  const p = a.provider, on = async (tries = 5) => { for (let i = 0; i < tries; i++) { if (Number(await ask(p, 'eth_chainId', undefined, 15000)) === chain) return true; await new Promise(r => setTimeout(r, i * 150)); } return false; }; // some wallets report the switch a moment late
  const turn = () => ask(p, 'wallet_switchEthereumChain', [{ chainId: hex }]), quit = e => { if (no(e) || e?.code === -32002) throw new Error(why(e) + (no(e) ? ' Nothing was sent.' : '')); };
  if (!await on(1)) try { await turn(); } catch (e) {
    quit(e); // wallets report an unknown network in many ways, so any other error leads to adding it
    try { await ask(p, 'wallet_addEthereumChain', [{ chainId: hex, chainName: c.name, rpcUrls: c.rpc, blockExplorerUrls: [c.explorer], nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 } }]); if (!await on()) await turn(); } catch (x) { quit(x); throw new Error(`Switch your wallet to ${c.name} first. Nothing was sent.`); }
  }
  if (!await on()) throw new Error(`Your wallet is not on ${c.name}. Nothing was sent.`);
  const [code, block] = await Promise.all([rpc(chain, 'eth_getCode', [a.from, 'latest']), rpc(chain, 'eth_blockNumber', [])].map(x => x.catch(() => null)));
  if (code?.length > 2 && !/^0xef0100/i.test(code)) throw new Error('This account is a smart contract wallet. Its transactions go through another contract, so the seal could not be checked. Use an ordinary account. Nothing was sent.');
  if (a.embedded) { // a new email wallet is empty, and Privy only says that after it asked
    const [has, price] = await Promise.all([rpc(chain, 'eth_getBalance', [a.from, 'latest']), rpc(chain, 'eth_gasPrice', [])].map(x => x.catch(() => null)));
    if (has && price && BigInt(has) < BigInt(price) * 23000n) throw new Error(`Your wallet needs a little ETH on ${c.name} for the network fee. Send some to ${a.from}, then try again. Nothing was sent.`);
  }
  await before?.({ from: a.from, since: block && Number(block) });
  let out; try { out = await ask(p, 'eth_sendTransaction', [{ from: a.from, value: '0x0', chainId: hex, ...tx }]); } catch (e) { throw new Error(why(e, c.name) + (no(e) ? ' Nothing was sent.' : '')); }
  if (!/^0x[0-9a-f]{64}$/i.test(out)) throw new Error('Your wallet did not return a transaction hash. Look at its activity before you try again.'); return out.toLowerCase();
}
