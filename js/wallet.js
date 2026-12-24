// Finds the wallets in this browser (EIP-6963, then window.ethereum) and asks which one to use.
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
export function pick({ title = 'Choose your wallet', text = 'Connecting only shares your address. It costs nothing and sends nothing on chain.', skip = 'Cancel' } = {}) {
  return new Promise(done => {
    const box = document.createElement('dialog'); box.className = 'wallets'; box.setAttribute('aria-labelledby', 'wt'); let out = null, busy = '', error = '', turn = 0;
    redraw = () => {
      const all = here(), taken = new Set(all.map(w => plain(w.name))), phone = matchMedia('(pointer:coarse)').matches, url = location.href.split('#')[0];
      box.innerHTML = `<h2 id="wt">${h(title)}</h2><p>${h(text)}</p>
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
  if (!list?.[0]) throw new Error('Unlock your wallet first.'); return { from: list[0], provider: w.provider, name: w.name };
}
export async function connect(opt) { const a = await pick(opt); if (a) ls.set('address', a.from); return a; }

/** Sends one transaction on the chosen network and returns its hash. `before` gets { from, since } just before the wallet asks, so a lost hash can be found again. */
export async function send(chain, tx, before) {
  const c = CHAINS[chain], hex = '0x' + chain.toString(16), usual = here().find(w => w.id === ls.get('wallet'));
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
  await before?.({ from: a.from, since: block && Number(block) });
  let out; try { out = await ask(p, 'eth_sendTransaction', [{ from: a.from, value: '0x0', chainId: hex, ...tx }]); } catch (e) { throw new Error(why(e, c.name) + (no(e) ? ' Nothing was sent.' : '')); }
  if (!/^0x[0-9a-f]{64}$/i.test(out)) throw new Error('Your wallet did not return a transaction hash. Look at its activity before you try again.'); return out.toLowerCase();
}
