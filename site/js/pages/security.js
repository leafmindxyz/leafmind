// The data map, and a look at what this browser holds. Nothing here sends anything.
import './contact.js';
import { h } from '../ui.js';
import { load, S } from '../store.js';

const FREE = !!window.SITE?.api; // free AI through our server, see config.js
const ACTS = [
  ['Everything', 'This is everything each side can receive, over all of Leafmind.'],
  ['Write or save something', 'Journal entries, documents, prompts, cards and focus sessions stay here. Nothing leaves.', {}],
  ['Run a Studio tool', 'The tool sends what you typed. The answer is saved here.', { ai: 'Your key' + (FREE ? ', if you use one' : '') + ', your text and the instructions of the tool. In Build, also your picture and the current page.', base: 'Only for “Explain a transaction”: the transaction hash and the contracts in it.' }],
  ['Accept an answer', 'Unchanged, nothing leaves. If you edited it, the AI compares the two versions to learn from it.', { ai: 'Only after an edit: the first answer and your version.' }],
  ['Ask Memory', 'Your documents are kept here, but the AI has to read them to answer.', { ai: 'Your question and all your documents. Over 120,000 characters in total' + (FREE ? ', or 40,000 with the free AI' : '') + ': up to 24 matching passages, the names of up to 20 documents and a short sample.' }],
  ['Message the assistant', 'Each message sends the chat so far, so the AI can follow it. Routines work the same way.', { ai: 'The whole chat, passages found in your documents, and' + (FREE ? ', with your own key,' : '') + ' the address and token of every connected app.', apps: (FREE ? 'Only with your own key. ' : '') + 'Search words, page addresses, and whatever Claude passes to an app to do the task.' }],
  ['Connect a wallet', 'Before you press Connect wallet, nothing of Privy is loaded. Connecting sends nothing on chain.', { privy: 'Your internet address, browser type and usage events. If you use an email address: that address and the wallet Privy makes for it.', wallet: 'A request to share your address. Nothing goes on the chain.' }],
  ...(FREE ? [['Sign in as a token holder', 'Only once the holder allowance is open. You sign a message, which costs nothing and moves nothing.', { own: 'Your wallet address and the signed message. It keeps a code for the wallet, not the address.', base: 'Our server asks for the balance of your address.', wallet: 'A message to sign. Nothing goes on the chain.' }]] : []),
  ['Seal receipts', 'The texts stay here. A fingerprint goes on the chain and stays there.', { base: 'Your address and the transaction hash, to find the transaction and see whether it was confirmed.', privy: 'Your internet address and usage events. With an email wallet also the transaction, which Privy signs after you approve it.', wallet: 'Your address, 0 ETH, one fingerprint and the number of receipts. The chain is public.' }],
  ['Use Base Check', 'The address you look up is public already. Your question about it goes to the server.', { base: 'The address you typed, and read-only questions about it.' }],
];
const box = document.getElementById('acts'), list = [...document.querySelectorAll('#to li:not([hidden])')], line = l => l.querySelector('span:not([hidden])'), all = list.map(l => line(l).textContent), now = document.getElementById('now');
if (FREE) for (const [, , to] of ACTS) if (to?.ai) to.own = 'With the free AI, the same on its way to Anthropic. With your own key, nothing.';
box.hidden = false; box.innerHTML = ACTS.map(([t], i) => `<button type="button" data-i="${i}" aria-pressed="${!i}">${h(t)}</button>`).join('');
box.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return; const [, text, to] = ACTS[b.dataset.i]; for (const x of box.children) x.ariaPressed = String(x === b); now.textContent = text;
  list.forEach((l, i) => { const got = !to ? all[i] : to[l.dataset.d]; l.className = !to ? '' : got ? 'on' : 'off'; line(l).textContent = got ?? (l.dataset.d === 'host' ? 'Page files only, nothing about this.' : 'Gets nothing.'); });
});

const NAMES = { docs: 'Documents', chats: 'Chats', runs: 'Results and receipts', lessons: 'Lessons', books: 'Playbooks', tools: 'Your own tools', auto: 'Automatic learning', pages: 'Built pages', journal: 'Journal days', routines: 'Routines', apps: 'Connected apps', seals: 'Seals', stamps: 'File stamps', prompts: 'Prompts', duels: 'Model comparisons', decks: 'Card decks', usage: 'Days with a cost' };
const size = n => n < 1000 ? `${n} bytes` : n < 1e6 ? `${(n / 1e3).toFixed(1)} KB` : `${(n / 1e6).toFixed(1)} MB`, bytes = x => new Blob([JSON.stringify(x)]).size, has = (s, k) => { try { return !!window[s].getItem(k); } catch { return false; } };
document.getElementById('look').addEventListener('click', async () => {
  const out = document.getElementById('found'), ok = await load(() => {});
  let small = []; try { small = Object.keys(localStorage).filter(k => k.startsWith('leafmind-')); } catch { /* storage is off */ }
  const rows = Object.entries(NAMES).map(([k, n]) => [n, k, Array.isArray(S[k]) ? S[k].length : Object.keys(S[k]).length, bytes(S[k])]).filter(r => r[2]);
  const f = S.focus.tasks.length + S.focus.log.length; if (f) rows.push(['Focus tasks and sessions', 'focus', f, bytes(S.focus)]); rows.sort((a, b) => b[3] - a[3]);
  const key = has('localStorage', 'leafmind-key') ? 'Remembered' : has('sessionStorage', 'leafmind-key') ? 'This tab only' : 'None';
  out.innerHTML = `<div class="stats"><div><b>${size(rows.reduce((n, r) => n + r[3], 0))}</b><span>of saved work</span></div><div><b>${key}</b><span>API key</span></div><div><b>${small.length}</b><span>${small.length === 1 ? 'entry' : 'entries'} in localStorage</span></div></div>
    ${!ok ? '<p class="bad">This browser does not allow the database here, so no work is saved.</p>' : rows.length ? `<table class="tab"><thead><tr><th scope="col">What</th><th scope="col" class="num">Items</th><th scope="col" class="num">Size</th></tr></thead><tbody>${rows.map(r => `<tr><td>${r[0]}</td><td class="num">${r[2]}</td><td class="num">${size(r[3])}</td></tr>`).join('')}</tbody></table>` : '<p>There is no saved work in this browser.</p>'}
    ${small.length ? `<p class="small">localStorage names: <span class="mono">${small.sort().map(h).join(', ')}</span></p>` : ''}<p><a href="../app.html#settings">Download or delete it in Settings</a></p>`;
});
