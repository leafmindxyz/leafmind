// The bridge between Leafmind (js/wallet.js) and Privy, which only comes as a React component.
// Built into js/vendor/privy/ by build.mjs. Change this file, not the built one.
import { createElement as e, useEffect } from 'react';
import { createRoot } from 'react-dom/client';
import { addRpcUrlOverrideToChain, PrivyProvider, useConnectOrCreateWallet, useConnectWallet, useExportWallet, usePrivy, useWallets } from '@privy-io/react-auth';
import { base, baseSepolia } from 'viem/chains';

/** Base Account and the Base app are left out: they are smart contract wallets, and a seal sent through a contract cannot be checked.
 *  Coinbase Wallet has no line of its own: that would load its SDK, a second relay server and inline styles. Its extension still shows up as a detected wallet. */
const WALLETS = ['detected_ethereum_wallets', 'metamask', 'rainbow', 'zerion', 'wallet_connect'];
const LONG = new Proxy({}, { get: (_, k) => typeof k === 'string' ? 31e4 : undefined }); // every wallet gets five minutes. js/wallet.js gives up just before, with its own words
const wait = (ok, ms) => new Promise(done => { const end = Date.now() + ms, t = setInterval(() => { const v = ok(); if (v || Date.now() > end) { clearInterval(t); done(v); } }, 60); });

let now = {}, ask = null; // `now` holds what Privy says at this moment, `ask` the open question
const answer = v => { const a = ask; ask = null; a?.(v); };
const inside = w => w.walletClientType === 'privy', kindOf = w => inside(w) ? 'embedded' : w.connectorType, mine = () => now.wallets?.find(inside);
const out = async w => w && { from: w.address, name: inside(w) ? 'Leafmind wallet' : w.meta?.name ?? 'Wallet', id: `${kindOf(w)}:${w.meta?.id ?? w.walletClientType}`, embedded: inside(w), provider: await w.getEthereumProvider() };

function Bridge() {
  const p = usePrivy(), w = useWallets(), end = { onSuccess: () => answer(true), onError: c => { if (/exited|closed/.test(c)) answer(false); } }; // other errors are shown by Privy, and the person can try again there
  const { connectOrCreateWallet } = useConnectOrCreateWallet(end), { connectWallet } = useConnectWallet(end), { exportWallet } = useExportWallet();
  Object.assign(now, { ready: p.ready && w.ready, authenticated: p.authenticated, wallets: w.wallets, open: p.isModalOpen, logout: p.logout, connectOrCreateWallet, connectWallet, exportWallet });
  useEffect(() => { if (p.ready && !p.isModalOpen && ask) { const t = setTimeout(() => answer(false), 1500); return () => clearTimeout(t); } }, [p.isModalOpen, p.ready]);
  useEffect(() => { now.changed?.(); }, [w.wallets]);
  return null;
}

/** Starts Privy once. Rejects when it cannot be reached. `changed` is called whenever a wallet comes, goes or changes, because Privy then writes the addresses it sees to this browser. */
export async function start({ id, logo, terms, privacy, rpc, changed, ms = 20000 }) {
  now.changed = changed;
  const chains = [base, baseSepolia].map(c => addRpcUrlOverrideToChain({ ...c, rpcUrls: { ...c.rpcUrls, default: { http: rpc[c.id] } } }, rpc[c.id][0])); // the same public servers as the rest of the site
  const box = document.createElement('div'); box.id = 'privy'; document.body.append(box);
  const root = createRoot(box); root.render(e(PrivyProvider, { appId: id, config: {
    loginMethods: ['email', 'wallet'], supportedChains: chains, // the first one is where an email wallet starts. No defaultChain: with it Privy asks every wallet to switch while connecting
    appearance: { theme: 'light', accentColor: '#d92d10', logo: e('img', { src: logo, width: 90, height: 69 }), landingHeader: 'Connect a wallet', showWalletLoginFirst: true, walletChainType: 'ethereum-only', walletList: WALLETS },
    embeddedWallets: { ethereum: { createOnLogin: 'users-without-wallets' }, showWalletUIs: true, priceDisplay: { primary: 'native-token', secondary: null } },
    externalWallets: { signatureRequestTimeouts: LONG },
    legal: { termsAndConditionsUrl: terms, privacyPolicyUrl: privacy },
  } }, e(Bridge)));
  const look = () => { if (!window.ethereum) dispatchEvent(new Event('ethereum#initialized')); return now.ready; }; // without it Privy waits three seconds before it lists the wallets that only announce themselves (EIP-6963)
  if (!await wait(look, ms)) { root.unmount(); box.remove(); now = {}; throw new Error('Privy did not start.'); }
  return {
    /** Opens the window of Privy. Gives the chosen wallet, or null when the person closes it. */
    async connect(keep) {
      if (ask) answer(false); if (now.authenticated && !keep) await now.logout(); const t = Date.now(), had = now.authenticated; // `keep`: the email wallet is in use, and stays so when the person changes their mind
      const ok = new Promise(done => { ask = done; }); if (had) now.connectWallet({ description: 'To use another email address, disconnect first.' }); else now.connectOrCreateWallet(); // no message to sign: a wallet only shares its address
      await ok; if (!had && await wait(() => now.authenticated, 100)) {
        const w = await wait(mine, 8000); if (w) return out(w); // Privy makes it right after the code. When that failed, a new sign in tries again
        await now.logout().catch(() => {}); throw new Error('Privy could not make your wallet. Try again in a moment.');
      }
      const w = now.wallets.filter(w => !inside(w) && w.connectedAt >= t).sort((a, b) => b.connectedAt - a.connectedAt)[0]; // Privy also calls it a success when a wallet from before is still there
      if (w && had) await now.logout(); return out(w ?? null);
    },
    /** The wallet that was connected before, or null. An extension may need a moment to show up. */
    async find(key, address) { const same = w => `${kindOf(w)}:${w.meta?.id ?? w.walletClientType}` === key; await wait(() => now.wallets.some(same), 3000); const l = now.wallets.filter(same); return out(l.find(w => w.address.toLowerCase() === address?.toLowerCase()) ?? l[0] ?? null); },
    async exportKey() { await wait(mine, 4000); const w = mine(); if (w) await now.exportWallet({ address: w.address }); return !!w; },
    async leave() { for (const w of now.wallets) if (w.connectorType === 'wallet_connect_v2') try { await w.disconnect(); } catch { /* gone already */ } if (now.authenticated) await now.logout(); },
  };
}
