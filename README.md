<p align="center">
  <a href="https://leafmind.xyz"><img src="docs/images/banner.webp" alt="Leafmind. Grow intelligence on your own soil." width="100%"></a>
</p>

<h1 align="center">Leafmind</h1>

<p align="center">
  <b>AI tools that learn from your corrections, with proof of your work on Base.</b><br>
  One desk for everyday work. No account. Your data in your own browser.
</p>

<p align="center">
  <a href="https://leafmind.xyz"><img src="https://img.shields.io/badge/Website-leafmind.xyz-0A1A33?style=flat-square" alt="Website"></a>
  <a href="https://x.com/leafmindxyz"><img src="https://img.shields.io/badge/X-@leafmindxyz-000000?style=flat-square&logo=x&logoColor=white" alt="X"></a>
  <img src="https://img.shields.io/badge/Built_on-Base-0052FF?style=flat-square" alt="Built on Base">
  <img src="https://img.shields.io/badge/AI-Claude-D92D10?style=flat-square" alt="Runs on Claude">
  <a href="LICENSE.txt"><img src="https://img.shields.io/badge/License-MIT-2E7D32?style=flat-square" alt="MIT License"></a>
</p>

<p align="center">
  <a href="#overview">Overview</a> ·
  <a href="#the-desk">The desk</a> ·
  <a href="#ten-focused-tools">Tools</a> ·
  <a href="#how-it-learns">Learning</a> ·
  <a href="#proof-on-base">Proof</a> ·
  <a href="#free-ai">Free AI</a> ·
  <a href="#token">Token</a> ·
  <a href="#architecture">Architecture</a> ·
  <a href="#quick-start">Quick start</a> ·
  <a href="#deployment">Deployment</a>
</p>

## Overview

Most AI tools forget what you told them yesterday. Leafmind keeps your corrections, turns them into better instructions, and tests those instructions before it uses them. When you accept an answer, you get a receipt that you can seal on Base.

| What | How it works |
|---|---|
| **Learns from you** | Correct an answer and it becomes a lesson. A new version of a tool must beat the old one on lessons it has not seen. |
| **Stays with you** | No Leafmind account, and no server that keeps your work. It is saved in your browser, and you can download all of it. |
| **Runs on Claude** | With your own key, requests go from your browser straight to the Claude API, and you see an estimate of what you spent each day. The site can also offer [free AI](#free-ai) to visitors without a key. |
| **Proves your work** | One transaction of 0 ETH on Base seals a whole batch of receipts. Anyone can check a proof file for free. |

<p align="center"><img src="docs/images/site-home.webp" alt="The Leafmind website" width="100%"></p>

## The desk

<p align="center"><img src="docs/images/desk.webp" alt="The Leafmind desk with ten screens" width="100%"></p>

| Screen | What you do there |
|---|---|
| **Assistant** | Hand over a task. It uses your tools and your documents. With your own key also the web and the apps you connect. |
| **Studio** | Eleven ready-made tools, from checking a suspicious message to turning meeting notes into actions. Add your own by describing the job. |
| **Build** | Describe a web page and get working code with a live preview and version history. |
| **Memory** | Add PDF and text files, then ask questions. Quoted sources open next to the answer. |
| **Journal** | One page a day with a question to start from. |
| **Routines** | Tasks that run on a schedule while the app is open. |
| **Evolve** | See the lessons, exams and versions of each tool. |
| **Proof** | Receipts, seals and proof files. |
| **Desk and Settings** | Themes, your AI key, connected apps, your wallet, backup and restore. |

<table>
  <tr>
    <td width="50%" valign="top"><img src="docs/images/assistant.webp" alt="The assistant asks before it saves a note"><br><b>Assistant.</b> Asks before it adds anything to your documents.</td>
    <td width="50%" valign="top"><img src="docs/images/studio.webp" alt="A Studio tool checks a suspicious message"><br><b>Studio.</b> Checks a suspicious message and lists the warning signs.</td>
  </tr>
  <tr>
    <td valign="top"><img src="docs/images/build.webp" alt="A page made in Build"><br><b>Build.</b> A page from a sentence, shown in a closed frame.</td>
    <td valign="top"><img src="docs/images/memory.webp" alt="An answer with its source in Memory"><br><b>Memory.</b> Answers from your own files, with the exact words.</td>
  </tr>
</table>

## Ten focused tools

Each one has its own page and does one job. Nine of them do their main job without an AI key. Model Compare needs one.

<table>
  <tr>
    <td align="center" valign="top" width="20%"><img src="site/img/features/privacy-shield.webp" width="96" alt=""><br><b>Privacy Shield</b><br><sub>Replaces personal details with labels, and puts them back</sub></td>
    <td align="center" valign="top" width="20%"><img src="site/img/features/prompt-library.webp" width="96" alt=""><br><b>Prompt Library</b><br><sub>Saves prompts with blanks to fill in</sub></td>
    <td align="center" valign="top" width="20%"><img src="site/img/features/model-compare.webp" width="96" alt=""><br><b>Model Compare</b><br><sub>Asks two Claude models the same question</sub></td>
    <td align="center" valign="top" width="20%"><img src="site/img/features/document-compare.webp" width="96" alt=""><br><b>Document Compare</b><br><sub>Marks every change between two versions</sub></td>
    <td align="center" valign="top" width="20%"><img src="site/img/features/study-cards.webp" width="96" alt=""><br><b>Study Cards</b><br><sub>Flashcards with a review schedule</sub></td>
  </tr>
  <tr>
    <td align="center" valign="top"><img src="site/img/features/focus-timer.webp" width="96" alt=""><br><b>Focus Timer</b><br><sub>Work sessions and a weekly record</sub></td>
    <td align="center" valign="top"><img src="site/img/features/insights.webp" width="96" alt=""><br><b>Insights</b><br><sub>Cost, corrections and progress</sub></td>
    <td align="center" valign="top"><img src="site/img/features/cost-planner.webp" width="96" alt=""><br><b>Cost Planner</b><br><sub>Estimates a job on each model</sub></td>
    <td align="center" valign="top"><img src="site/img/features/base-check.webp" width="96" alt=""><br><b>Base Check</b><br><sub>Reads the facts about an address on Base</sub></td>
    <td align="center" valign="top"><img src="site/img/features/file-stamp.webp" width="96" alt=""><br><b>File Stamp</b><br><sub>Puts the fingerprint of a file on Base</sub></td>
  </tr>
</table>

## How it learns

<p align="center"><img src="docs/images/learning.webp" alt="A tool that passed its exam" width="100%"></p>

```mermaid
flowchart TB
  A[You correct an answer] --> B[Lesson]
  B --> C{Four lessons?}
  C -- not yet --> A
  C -- yes, learn --> D[New instructions]
  D --> E[Exam on unseen lessons]
  E -- better --> F[New version goes live]
  E -- not better --> G[Old version stays]
```

- Learning starts when you press **Learn now**, or by itself after every four new lessons if you turn that on. The second way needs your own key.
- Lessons are split in two: up to six recent ones to study, and up to four recent ones kept for the exam.
- The grader does not know which version wrote an answer.
- A new version wins only if its average is higher and no exam question got worse.
- Every version stays in the list, and you can switch back at any time.

## Proof on Base

<p align="center"><img src="docs/images/proof.webp" alt="Receipts waiting to be sealed" width="100%"></p>

```mermaid
flowchart TB
  A[Accepted answers] --> B[Salted SHA-256 receipts]
  B --> C[Merkle tree]
  C --> D[0 ETH transaction on Base]
  D --> E[Proof file]
  E --> F[Anyone checks it in a browser]
```

| Part | Value |
|---|---|
| Network | Base (`8453`), with Base Sepolia (`84532`) for practice |
| Recipient | `0x000000000000000000000000000000000000dEaD` |
| Value | 0 ETH. The wallet pays only the network fee. |
| Data | `LEAFM1`, then the 32-byte Merkle root, then the number of receipts as 4 bytes |
| Contract | None |
| Wallets | A wallet in the browser, a wallet on the phone, or one made with an email address |

Only fingerprints go on chain, never your text. A proof shows that a wallet had an exact text no later than the time of the block. Checking one needs no key, no wallet and no account.

### Connecting a wallet

**Connect wallet** opens the window of [Privy](https://www.privy.io). Connecting only shares an address: there is no message to sign. Only the sign-in for the [token holder allowance](#token), once it is open, asks for one.

| Wallet | How it connects | Who holds the key |
|---|---|---|
| In the browser | Found by itself through EIP-6963 | The wallet |
| On the phone | WalletConnect | The wallet |
| Email address | A code by email, then Privy makes a wallet | Privy, in secure hardware. The owner can export it in Settings. |

- Privy loads only when somebody connects or uses a wallet, never on a plain visit.
- An email wallet starts empty and needs a little ETH on Base for the network fee.
- Smart contract wallets are refused, because their seals cannot be checked.
- If Privy is not set up or cannot be reached, Leafmind shows its own list of the wallets in the browser. Email wallets and WalletConnect need Privy.

## Free AI

A site can let everybody use the AI without a key, an account or a wallet. The server for that is in [`server/`](server/README.md), a small Cloudflare Worker, and `api` in [`config.js`](site/config.js) switches it on. While `api` is empty, visitors need their own Claude key, and the texts of the site say so. Once it is set, `tools/launch.mjs` shows the texts for free AI instead.

| | Own key | Free AI |
|---|---|---|
| Path | Browser to Claude API | Browser to the server to Claude API |
| Who pays | The visitor | Whoever runs the site |
| Limit | Set in the Claude Console | Per browser, per network, and a budget per day and month for everybody |
| Model | Chosen in Settings | Chosen by the server, Claude Haiku 5.5 at the start |
| Web, connected apps, Model Compare | Yes | No |

- The server stores no prompts and no answers. It counts use under codes, and deletes the entries of visitors soon after the day ends at 00:00 UTC.
- A saved key always comes first. Requests then do not touch the server.
- The limits, and how to switch it off, are in the [server guide](server/README.md).

## Token

| | |
|---|---|
| Name | LeafMind |
| Symbol | LMIND |
| Network | Base (`8453`) |
| Contract | [`0x293d7F2a9B9281ACb91f131a65c65da07Aa2cccc`](https://basescan.org/token/0x293d7F2a9B9281ACb91f131a65c65da07Aa2cccc) |

The token has one use: once the holder allowance is open, a wallet that holds enough of it gets a daily AI allowance, larger than the free one for everybody. It is optional, and nothing in the app is kept back for holders. The [token page](https://leafmind.xyz/product/token.html) shows the minimum, the allowance and whether it is open.

The address is the same in this file, on the website and on [X](https://x.com/leafmindxyz). A token with another address is not ours, whatever its name.

## Architecture

```mermaid
flowchart TB
  subgraph Browser["Your browser"]
    UI[Website and app] --> Store[(IndexedDB)]
    UI --> Frame[Closed preview frame]
    UI -- on Connect wallet --> Window[Wallet window by Privy]
    Window --> Wallet[Browser wallet]
  end
  UI -- your key --> Claude[Claude API]
  UI -. free AI, if switched on .-> Server[Leafmind server]
  Server -.-> Claude
  Claude --> MCP[Apps you connect over MCP]
  UI -- lookups --> RPC[Public Base servers]
  Window -- email sign-in and signing --> Privy[Privy]
  Window -- encrypted messages --> Relay[WalletConnect relay]
  Relay --> Phone[Phone wallet]
  Window -- signed seal of an email wallet --> RPC
  Wallet -- seal --> Base[(Base)]
  Phone -- seal --> Base
  RPC --- Base
```

- **Static.** Plain HTML, CSS and JavaScript modules. No build step. The only server part is the optional one for free AI. The one framework, React, comes inside the finished Privy bundle and loads only with the wallet window.
- **Strict by default.** A Content Security Policy limits scripts to the files of this site, and calls to the Claude API and the listed Base servers. The free AI server is allowed only on the pages that use it. Only `app.html` and `features/file-stamp.html` may also reach Privy and WalletConnect.
- **Isolated previews.** Pages written by AI run in a frame with no network, no storage and no access to the app.
- **Steady under load.** Several Base servers per network, saves that merge between tabs, and routines that run in one tab only.

<details>
<summary><b>Project structure</b></summary>

<br>

```text
leafmind/
├── site/                   Everything that goes online
│   ├── index.html          Website
│   ├── app.html            The app
│   ├── preview.html        Closed frame for pages made in Build
│   ├── config.js           Domain, links, contract address, free AI server, Privy app ID, contact
│   ├── product/            One page for each part of the product
│   ├── features/           The ten tools
│   ├── help/               Getting started, AI key, apps, questions, security
│   ├── legal/              Privacy and terms
│   ├── css/                Styles
│   ├── fonts/              Mona Sans and Source Serif 4
│   ├── img/                Artwork and screenshots
│   └── js/
│       ├── app.js          Screens
│       ├── engine.js       Running tools, lessons, exams, assistant, routines, seals
│       ├── tools.js        The built-in Studio tools and their instructions
│       ├── ai.js           Calls to the Claude API, models and prices
│       ├── proof.js        Receipts, Merkle tree and Base
│       ├── wallet.js       Connecting a wallet through Privy, and sending a seal
│       ├── store.js        Saving in the browser
│       ├── backup.js       Download and restore
│       ├── features/       Code of the ten tools
│       ├── pages/          Code of the product and help pages
│       └── vendor/         Libraries, with the finished Privy bundle
├── server/                 Server for free AI, a Cloudflare Worker
├── docs/                   Launch guide and README images
└── tools/                  launch.mjs, check.mjs and the rules they share
```

</details>

## Quick start

```bash
python3 -m http.server 8000 --directory site
```

Run it in the project folder and open http://localhost:8000. Any static file server works.

To use the AI with your own key:

1. Create an API key in the [Claude Console](https://platform.claude.com/).
2. Open the app, go to **Settings** and add the key. It is kept in your browser.
3. Open **Studio**, pick a tool and run it.

On `localhost`, **Connect wallet** normally shows the list of wallets in your browser, because the Privy app accepts only the addresses in its dashboard. See the [launch guide](docs/LAUNCH.md#set-up-privy).

Claude Opus 5.6, the default model, needs an API account with 30-day data retention. You can choose Sonnet or Haiku in Settings.

## Configuration

Everything you set is in [`config.js`](site/config.js).

| Value | Purpose |
|---|---|
| `domain` | Web address, used for link previews, canonical links and the sitemap |
| `x` | X profile |
| `github` | Repository |
| `ca` | Token contract address |
| `api` | Address of the server for free AI ([server/](server/)). Empty: every visitor needs an own Claude key |
| `privy` | App ID from the [Privy dashboard](https://dashboard.privy.io), which is public. Empty means the wallet list of Leafmind itself, without email and WalletConnect. |
| `operator` | Name shown in Privacy and Terms |
| `email` | Public contact address |

The Privy app secret is not needed and must never be in these files. The app ID in this repository works only on leafmind.xyz. For your own copy, create your own Privy app or leave `privy` empty.

Then write the values into the pages and check the result. Both commands need Node.js 20 or newer and install nothing.

```bash
node tools/launch.mjs
```

```bash
node tools/check.mjs
```

### The Privy bundle

Privy is published as a React package, so `site/js/vendor/privy/` holds a finished build of it: 2.75 MB in 170 files, of which about 0.46 MB compressed is loaded with the first press of **Connect wallet**. Rebuild it only after a change in `tools/privy/`. This needs npm and takes about 20 seconds.

```bash
node tools/privy/build.mjs
```

## Deployment

The folder `site/` is the website. There is no build command, and the output directory is `site`. Every push to `main` is checked and put online by [GitHub Actions](.github/workflows/deploy.yml).

| Host | Settings used |
|---|---|
| Vercel | `vercel.json` |
| Netlify | `_headers`, `_redirects` |
| Cloudflare Pages | `_headers`, `_redirects` |
| GitHub Pages | `.github/workflows/deploy.yml`, and the security policy inside each page |

The full steps are in the [launch guide](docs/LAUNCH.md).

## Technology

| Area | Used |
|---|---|
| AI | Claude Opus 5.6, Sonnet 5.6 and Haiku 5.5 through the Anthropic TypeScript SDK, with MCP for connected apps |
| Chain | Base, JSON-RPC, Merkle trees with SHA-256 |
| Wallets | Privy React SDK 3.54, WalletConnect, EIP-1193 and EIP-6963, bundled with esbuild |
| Storage | IndexedDB, with Web Locks and BroadcastChannel between tabs |
| Documents | PDF.js, Marked, DOMPurify |
| Type | Mona Sans and Source Serif 4 |

## Security

- The API key stays in the visitor's browser and is sent only to the Claude API.
- With free AI, prompts pass through the server in `server/`, which neither stores nor logs them. The site owner's key stays on that server.
- Only the app and File Stamp may contact Privy and WalletConnect: `auth.privy.io`, `explorer-api.walletconnect.com`, `relay.walletconnect.org` and `verify.walletconnect.org`. Every other page is closed to them.
- Privy receives the internet address, the browser type and usage events of people who connect a wallet, and the email address of those who use one.
- A seal sends 0 ETH. Leafmind never asks for a token approval or a seed phrase. The only message it can ask to sign is the sign-in for the token holder allowance.

The [security page](https://leafmind.xyz/help/security.html) lists what is stored, where data goes and how to remove it.

To report a problem, message [@leafmindxyz](https://x.com/leafmindxyz) on X and ask for a private channel. Please do not post details in public.

## License

[MIT](LICENSE.txt). Based on [Grove](https://github.com/charles-grove/grove). Libraries, fonts and logos are listed in [third-party notices](site/THIRD-PARTY-NOTICES.txt), and the packages inside the Privy bundle in [its own list](site/js/vendor/privy/LICENSES.txt). Portions © 2025 Reown, Inc. All Rights Reserved.
