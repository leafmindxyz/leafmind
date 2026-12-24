// Search over the help topics and the feature pages, and the contact block. The list below is the whole index.
import { h } from '../ui.js';

const FREE = !!window.SITE?.api; // free AI through our server, see config.js
const P = '../product/', F = '../features/', T = [ // title, page, address, what it answers, other words people use
  ['Open the app for the first time', 'Getting started', 'start.html#open', 'The desk, the screens and the wallet window you can skip.', 'begin first install sign up account login'],
  ['Add your key in Settings', 'Getting started', 'start.html#add-key', 'Paste the key, press Save and test, and decide whether this browser remembers it.', 'api save connect setup remember'],
  ['Run your first tool', 'Getting started', 'start.html#run', 'Use "Is this a scam?" in Studio as a first job.', 'studio begin try example'],
  ['Accept, fix or reject an answer', 'Getting started', 'start.html#judge', 'What each button under an answer does.', 'judge correct lesson not right edit wrong'],
  ['Find a receipt', 'Getting started', 'start.html#receipt', 'Where accepted answers go, and how to download the proof file.', 'proof download'],
  ['Use Leafmind without a key', 'Getting started', 'start.html#no-key', FREE ? 'A table of what the free AI does and what needs your own key.' : 'A table of what works now and what waits for a key.', 'free offline no api trial'],
  ...(FREE ? [['The free AI and its limits', 'Your AI key', 'key.html#free', 'What you get each day without a key, and when it starts again.', 'free without key limit used up allowance daily reset server cost'],
    ['What our server sees', 'Privacy', '../legal/privacy.html#allowance', 'What passes through with the free AI, what is kept and for how long.', 'privacy data stored prompts log cloudflare free ai']] : []),
  ['Back up your work', 'Getting started', 'start.html#backup', 'Download one file with your work, and what is not in it.', 'backup export save copy data lost missing download'],
  ['Move to another browser or device', 'Getting started', 'start.html#move', 'Six steps to carry your work across.', 'sync phone laptop restore import transfer computer'],
  ['Get a Claude API key', 'Your AI key', 'key.html#get', 'The steps in the Claude Console, and which scope to choose.', 'create anthropic console workspace'],
  ['Add credits to your account', 'Your AI key', 'key.html#credits', 'Buying credits, when they expire, and what a Claude plan covers.', 'billing pay prepaid balance out of credits subscription reload'],
  ['30-day data retention', 'Your AI key', 'key.html#retention', 'What Opus 5.6 needs, and which accounts cannot be used from a browser.', 'zdr hipaa cors privacy organization opus refuse'],
  ['Choose a model', 'Your AI key', 'key.html#model', 'The three Claude models with their list prices.', 'opus sonnet haiku price cheap fast change'],
  ['What a job costs', 'Your AI key', 'key.html#cost', 'A small calculator, and what makes a job more expensive.', 'price tokens money bill estimate expensive'],
  ['Set a spending limit', 'Your AI key', 'key.html#limit', 'Cap the month in the Claude Console.', 'budget cap maximum bill'],
  ['Remove or revoke a key', 'Your AI key', 'key.html#remove', 'Take it out of this browser, or switch it off everywhere.', 'delete disable stolen lost device leaked'],
  ['Error messages', 'Your AI key', 'key.html#errors', 'Every message about the AI, its usual cause and what to do.', 'rejected busy credits failed problem not working declined cut off could not accept request reach answering stopped 20 steps too much text long picture connection broke browser blocked organization workspace model'],
  ['What an MCP app is', 'Connect apps', 'apps.html', 'How a connected app, the Claude API and your browser work together.', 'integration plugin connector tools model context protocol'],
  ['Connect an app', 'Connect apps', 'apps.html#connect', 'Name, address, token and the box you have to tick.', 'mcp add settings token github calendar notion slack'],
  ['Permissions and approvals', 'Connect apps', 'apps.html#permission', 'What the assistant does by itself, and what waits for your yes.', 'mcp ask allow safety may i do this approve'],
  ['Disconnect an app', 'Connect apps', 'apps.html#remove', 'Remove its address and token from this browser.', 'mcp delete revoke token'],
  ['A connected app does not answer', 'Connect apps', 'apps.html#trouble', 'One broken app can stop every message to the assistant.', 'mcp error fail not working sign in oauth'],
  ['Security', 'Security', 'security.html', 'Where your key and work are kept, and what leaves the browser.', 'safe privacy encrypted hack key storage'],
  ['Is there a token?', 'Questions', 'faq.html#is-token', 'Where to see its current state, and what to ignore.', 'coin crypto launch airdrop contract'],
  ['What the token does', 'Product', P + 'token.html', 'One use: a daily AI allowance for wallets that hold enough. Also checks an address.', 'holder allowance free ai without key minimum balance staking utility coin'],
  ['Where the contract address is posted', 'Questions', 'faq.html#address', 'On the front page, the token page and our X profile.', 'ca token scam fake buy'],
  ['Never share a seed phrase', 'Questions', 'faq.html#seed', 'No part of Leafmind has a use for it.', 'private key recovery wallet scam stolen'],
  ['Use an email address as a wallet', 'Questions', 'faq.html#privy', 'What Privy is, what it receives and how to fund the wallet.', 'privy connect wallet login sign in embedded walletconnect phone export key'],
  ['What a seal costs', 'Questions', 'faq.html#seal-cost', 'The network fee on Base, shown by your wallet before you confirm.', 'gas fee eth price transaction'],
  ['Which network Leafmind uses', 'Questions', 'faq.html#network', 'Base, and Base Sepolia for practice.', 'chain testnet ethereum l2'],
  ['A seal is still waiting', 'Questions', 'faq.html#seal-stuck', 'Finish checking later, or send it again.', 'pending stuck transaction confirm'],
  ['A routine did not run on time', 'Questions', 'faq.html#routine-late', FREE ? 'Routines need an open tab, and a key or some free AI left.' : 'Routines need an open tab and a working key.', 'schedule late missed time utc'],
  ['A PDF has no text in it', 'Questions', 'faq.html#scanned', 'Scans are pictures. What to do instead.', 'document file ocr upload scan size'],
  ['Does Leafmind train the AI?', 'Questions', 'faq.html#train', 'It rewrites instructions, not the model.', 'privacy learn data model'],
  ['Assistant', 'Product', P + 'assistant.html', 'Give it a whole task. It uses tools, your documents and the web.', 'chat ask search'],
  ['Studio', 'Product', P + 'studio.html', 'Eleven tools with one job each, and your own.', 'tools letter email meeting table make'],
  ['Build', 'Product', P + 'build.html', 'Describe a page and get working code.', 'website html code design landing'],
  ['Sorting', 'Product', P + 'sorting.html', 'Turns a pile of messages into now, later and never.', 'inbox notifications quiet messages'],
  ['Routines', 'Product', P + 'routines.html', 'Jobs that run at a set time in UTC.', 'schedule automatic daily'],
  ['Memory', 'Product', P + 'memory.html', 'Ask your documents and see the source.', 'files pdf notes search cite'],
  ['Journal', 'Product', P + 'journal.html', 'One page a day, with a question and a photo.', 'diary write'],
  ['How it learns', 'Product', P + 'learning.html', 'Lessons, versions and the exam a new version has to win.', 'evolve improve correct version undo'],
  ['Proof', 'Product', P + 'proof.html', 'Receipts, seals on Base and how anyone can check them.', 'receipt chain verify seal'],
  ['Privacy Shield', 'Feature', F + 'privacy-shield.html', 'Hide emails, numbers and keys before any AI reads them.', 'redact anonymous personal'],
  ['Prompt Library', 'Feature', F + 'prompt-library.html', 'Save your best prompts with blanks to fill.', 'template'],
  ['Model Compare', 'Feature', F + 'model-compare.html', 'Ask two Claude models at once.', 'opus sonnet haiku'],
  ['Document Compare', 'Feature', F + 'document-compare.html', 'See what changed between two versions.', 'diff contract'],
  ['Study Cards', 'Feature', F + 'study-cards.html', 'Make cards and review them at the right time.', 'flashcards learn exam'],
  ['Focus Timer', 'Feature', F + 'focus-timer.html', 'Work in quiet blocks.', 'pomodoro time'],
  ['Insights', 'Feature', F + 'insights.html', 'Your cost, corrections and progress.', 'statistics numbers csv'],
  ['Cost Planner', 'Feature', F + 'cost-planner.html', 'Estimate a month on each model.', 'price budget tokens'],
  ['Base Check', 'Feature', F + 'base-check.html', 'Read the plain facts about any address or token on Base.', 'contract wallet scam'],
  ['File Stamp', 'Feature', F + 'file-stamp.html', 'Put the fingerprint of any file on Base.', 'hash timestamp proof'],
].map(([title, page, href, text, more]) => ({ title, page, href, text, low: title.toLowerCase(), all: `${title} ${page} ${text} ${more}`.toLowerCase() }));

const $ = s => document.querySelector(s), box = $('#q'), SKIP = new Set('a an and are can do does for how i in is it my of on or the to what where why with'.split(' '));
function find(q) {
  const all = q.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? [], some = all.filter(w => !SKIP.has(w)), words = some.length ? some : all;
  // Every word has to appear at the start of some word. A trailing s is ignored, so "limits" finds "limit".
  const starts = (t, w) => (' ' + t.replace(/[^\p{L}\p{N}]+/gu, ' ')).includes(' ' + (w.length > 3 ? w.replace(/s$/, '') : w));
  const every = T.filter(t => words.every(w => starts(t.all, w))), pool = every.length ? every : T.filter(t => words.some(w => starts(t.all, w))); // no page has every word: show those with one of them
  return !words.length ? [] : pool.map(t => ({ t, n: words.filter(w => starts(t.low, w)).length * 3 + words.filter(w => starts(t.text.toLowerCase(), w)).length })).sort((a, b) => b.n - a.n).map(x => x.t);
}
function draw() {
  const q = box.value.trim(), hits = find(q); $('#found').hidden = !q; $('#browse').hidden = !!q; if (!q) return;
  $('#count').textContent = hits.length ? `${hits.length} ${hits.length === 1 ? 'result' : 'results'} for "${q}"` : `Nothing found for "${q}". Try one shorter word, such as key, cost, backup or wallet.`;
  $('#hits').innerHTML = hits.map(t => `<li><a href="${h(t.href)}"><small>${h(t.page)}</small><b>${h(t.title)}</b><span>${h(t.text)}</span></a></li>`).join('');
}
const keep = () => { const q = box.value.trim(); history.replaceState(null, '', q ? '?q=' + encodeURIComponent(q) : location.pathname); };
box.addEventListener('input', () => { draw(); keep(); });
$('#find').addEventListener('submit', e => { e.preventDefault(); draw(); if (box.value.trim()) $('#found').scrollIntoView(); });
$('#clear').addEventListener('click', () => { box.value = ''; draw(); keep(); box.focus(); });
box.value = new URLSearchParams(location.search).get('q') ?? ''; draw();

const { email = '', x = '' } = window.SITE ?? {}, mail = /^[^\s@]+@[^\s@]+$/.test(email), link = /^https:\/\//.test(x);
if (mail || link) $('#contact h2').innerHTML = 'Still stuck? <em>Write to us.</em>', $('#reach').innerHTML = `<p>Say what you did, what you expected and the exact words of any message you saw.</p><ul>${mail ? `<li><small>Email</small><a href="mailto:${h(email)}">${h(email)}</a></li>` : ''}${link ? `<li><small>X</small><a href="${h(x)}" target="_blank" rel="noopener">${h(x.replace(/^https:\/\/(www\.)?/, '').replace(/\/$/, ''))}</a></li>` : ''}</ul>`;
