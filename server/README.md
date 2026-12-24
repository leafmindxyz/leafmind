# Free AI for visitors

A small server that lets every visitor of Leafmind use the AI for free, without a Claude key, an account or a wallet. You pay, up to budgets that cannot be passed. People who hold the Leafmind token can get more later. People with their own Claude key never touch this server.

It works as soon as it has your Claude key. Until then it answers "not available" and nothing can be spent, so it is safe to put it online first and add the key afterwards.

## 1. Put the server online

You need a browser, on a phone too. If a button is missing on a small screen, turn the phone sideways or ask the browser for the desktop site.

In [Cloudflare](https://dash.cloudflare.com/?to=/:account/workers-and-pages) open **Workers & Pages**, press **Create application** and choose **GitHub**. The first time, GitHub asks whether the app "Cloudflare Workers & Pages" may read your repositories: allow it. If the list stays empty, press **Add GitHub account** and choose `leafmindxyz`. Then choose the repository `leafmind` and fill in the form like this:

| Field | Value |
|---|---|
| Project name | `leafmind-ai` |
| Build command | leave empty |
| Deploy command | `npx wrangler deploy` |
| Enable Preview Builds | off |
| Preview command | leave as it is. It is not used |
| **Advanced settings**, then **Path** (also called Root directory) | `server` |
| Build variables | leave empty. Never put the Claude key here |

Press **Save and Deploy** and wait until the build is green.

- The project name must be the `name` in [wrangler.jsonc](wrangler.jsonc), letter by letter. Otherwise the build can fail.
- The path matters most: without `server`, Cloudflare finds the website instead of the server.
- Cloudflare installs what the server needs by itself, from `package-lock.json` in this folder.
- Preview builds stay off because a preview does not get your key and would count with a budget of its own.
- If Cloudflare asks for a `workers.dev` name, choose any. It becomes part of the server's address.

If you made the project before with other values: open it, then **Settings**, **Build** (some pages of Cloudflare call it **Builds**), set the root directory to `server`, save, and choose **Retry build** on the last build. With another project name it is easiest to delete the project and make it again.

## 2. Make a Claude key with a limit

1. Open [Billing](https://platform.claude.com/spending/billing) in the Claude Console and buy your credit. Leave auto-reload off: then the credit itself is a hard stop. If a button there says **Manage auto-reload**, it is on: press it, then **Turn off**. Bought credit expires after a year.
2. Open [Workspaces](https://platform.claude.com/settings/workspaces), press **Create workspace**, and name it, for example "Leafmind free AI". Use it for nothing else.
3. Open [Spend limits](https://platform.claude.com/spending/spend-limits). Under **Workspace limits** choose the new workspace, press **Set limit** next to **Monthly spend limit**, and enter `60`.
4. Open [API keys](https://platform.claude.com/keys/api-keys) and press **Create key**. If it first offers other ways to connect, press **Somewhere else**. Then choose:
   - **Expires:** **Never**. With any other choice the free AI stops on that day, and the date cannot be changed later.
   - **Linked account:** your own name.
   - **Scope:** the new workspace, not **Organization**. A key for the whole organization does not work here.
5. Copy the key. It is shown only once and begins with `sk-ant-`. Never send it to anybody and never put it in a file on GitHub.

The limit in the Claude Console is your safety net. It works even if this server has a mistake.

## 3. Give the key to the server

1. In Cloudflare open **Workers & Pages**, `leafmind-ai`, **Settings**.
2. Under **Variables and Secrets** press **Add**. This is not the list **Build variables and secrets** in the part **Build**: what stands there never reaches the running server.
3. Choose the type **Secret**, enter the name `ANTHROPIC_API_KEY`, paste the key as the value, and press **Deploy**.

Later builds keep the key and all settings you type there.

## 4. Check it

Your server has an address like `https://leafmind-ai.your-name.workers.dev`. It stands on the overview of the Worker. Open it with `/health` at the end:

- `"state":"live"` and `"free":{"open":true,...}`: visitors can use the AI.
- `"state":"setup"`: something is missing or mistyped. `to_fix` names it.

If Cloudflare shows an error page instead, wait a minute and load it again.

Then put the address, without `/health` and without a slash at the end, into `config.js` of the website as `api`. When the website is online again, ask one short question there without a key of your own.

`/health` cannot see whether Claude accepts the key. If it says `live` but the question is answered with "The free AI is not available right now", then the credit is empty, the key has expired, or its scope is wrong. Put a new key in the same place as before.

## 5. Build only when the server changes

By default each change of the website builds the server again. In Cloudflare open `leafmind-ai`, **Settings**, **Build**, **Build watch paths**, and enter `server/*` under **Include paths** in place of `*`. Leave **Exclude paths** empty. A push with 20 or more commits is still built, which does no harm.

## Turn it off

Add a variable of the type **Text** under **Variables and Secrets** and press **Deploy**. New requests stop within seconds. Answers that are being written get up to five minutes to finish.

- `FREE` with the value `off`: no free AI without a wallet. Holders keep theirs.
- `ENABLED` with the value `off`: no AI for anybody.

To turn it on again, set the value to `on`. In an emergency, delete the key in the Claude Console. That stops everything at once.

## When the token exists

Add both of these in the same place, type **Text**, then press **Deploy**:

| Name | Value |
|---|---|
| `TOKEN_ADDRESS` | The contract address of the token on Base |
| `MIN_TOKENS` | How many tokens a wallet needs, for example `100000` |

Open `/health` again. It should say `"holders":"live"` and show the address, the number of tokens and the allowance. Compare the address letter by letter.

## Settings

All of them are optional. If a value makes no sense, the server closes and `/health` names it under `to_fix`. A mistake that only concerns holders closes only their allowance.

| Name | Starts as | What it does |
|---|---|---|
| `FREE_USD` | `0.03` | What one visitor without a wallet can use per day |
| `FREE_IP_USD` | `0.30` | What all visitors at one network address can use per day |
| `FREE_GUESTS_PER_IP` | `100` | New visitors from one network address per day |
| `FREE_DAY_BUDGET_USD` | `1.5` | What all visitors without a wallet together can use per day |
| `DAY_BUDGET_USD` | `2` | What everybody together can use per day, holders included |
| `MONTH_BUDGET_USD` | `60` | What everybody together can use per month |
| `ALLOWANCE_USD` | `0.05` | What one holder can use per day |
| `TIERS` | empty | More for bigger holders, for example `1000000=0.10 5000000=0.20` |
| `MODELS` | `claude-haiku-5-5` | Also possible: `claude-sonnet-5-6`, `claude-opus-5-6`. They cost 20 and 40 times as much, so the free amounts are too small for them |
| `MAX_OUTPUT_TOKENS` | `16000` | The longest answer |
| `MAX_INPUT_TOKENS` | `60000` | The longest question, with everything that is sent along |
| `MAX_BODY_KB` | `1024` | The largest request, pictures included |
| `WEB_SEARCHES` | `0` | Web searches in one request. Each costs $0.01 on top of the text it reads, so the default allowance is too small for them |
| `HOLD_HOURS` | `24` | How long the tokens must have been in the wallet. With `0` the same tokens can be passed on and used again |
| `RECHECK_MINUTES` | `10` | How often the balance is read again |
| `SESSION_HOURS` | `12` | How long people stay signed in, 24 at most |
| `REQUESTS_PER_MINUTE` | `30` | For one visitor or wallet |
| `SITES` | `https://leafmind.xyz` | The sites that may use the server |
| `RPC_URLS` | five public servers | Servers that read Base, tried from left to right. Add one of your own in front if the public ones are too busy |

Days and months begin at 00:00 UTC. Money is counted in USD of Claude usage, at the prices of the Claude API in December 2026. If prices change, `src/settings.js` must be updated.

## What it costs

- **Cloudflare:** nothing on the free plan. It includes 100,000 requests a day. Above that the server stops until 00:00 UTC, without a bill. Its database allows 100,000 changes a day, enough for about 8,000 AI requests. Both limits count for your whole Cloudflare account.
- **Claude:** what people use, up to the budgets above. $2 a day and $60 a month at most, so $100 lasts at least seven weeks.

What $0.03 a day is enough for, with Claude Haiku 5.5:

| Request | Set aside at the start | Real cost, about |
|---|---|---|
| Chat with 5,000 tokens of text before the question, answer of 600 tokens | up to $0.011 | $0.001 |
| A page from Build, 10,000 tokens | up to $0.011 | $0.006 |
| The longest answer, 16,000 tokens | up to $0.011 | $0.009 |
| The largest request of all: 60,000 tokens in, 16,000 out | $0.0155 | $0.0155 |

So one visitor gets about 20 to 25 such chat answers or three full pages a day. The most a request can cost is set aside before it starts and corrected when the real cost is known. That is why the budgets cannot be passed by many requests at the same moment, and why a long request is refused when less than about $0.011 is left. If the connection to Claude breaks and the real cost stays unknown, the highest one is counted. If a visitor closes the page, the answer is still read to its end, so the real cost is counted.

$1.5 a day covers 50 visitors who use everything, or about 300 who use a fifth of it. The other $0.5 stays for holders. Without a token you can raise `FREE_DAY_BUDGET_USD` to `2`. For holders to keep a share of the month too, `FREE_DAY_BUDGET_USD` times 31 should stay below `MONTH_BUDGET_USD`.

## Who counts as a visitor

A browser gets a pass with a random name when somebody first uses the AI. The pass lasts 7 days and is renewed under the same name, so renewing does not bring a new allowance. Somebody who clears the browser gets a new one, but the network address has limits too: 100 new passes and $0.30 a day. They are that high because many phones, above all on mobile networks, share one address. In a test, 79 visitors behind one address each got three long chat answers, and every fourth a page too, before the $0.30 were gone. For IPv6 the first half of the address counts.

Somebody who changes the network address again and again can use more than one allowance. The budget for all visitors is the hard stop for that: it can be empty early on such a day, but it cannot cost you more. With the starting values, five network addresses are enough for that. In a test of 34 days in which somebody drained the server all day with new addresses, the real cost was $1.49 a day and $50.74 in all.

Somebody can also send so many empty requests that the free plan of Cloudflare is used up. That costs you nothing, but the free AI is closed until 00:00 UTC. People with their own key notice none of this.

## Who counts as a holder

The balance is read now, at the start of the last 24 hours, and at three moments in between that change every day and cannot be guessed. The smallest one counts, and a reading that was too low keeps the wallet out until 24 hours after that moment. So it does not pay to pass the same tokens from wallet to wallet, and somebody who just bought tokens waits 24 hours. If all servers for Base are unreachable, the last reading counts for up to six hours. Without one, the answer is "try again".

Smart wallets, such as the Base app, work too.

One balance comes from one server. A server that lies could let wallets in that hold nothing, but never past the budgets above. Keep only servers you trust in `RPC_URLS`.

## What it knows about people

- Prompts and answers pass through to Claude and are never stored or logged.
- For visitors without a wallet it stores how much a pass and a network address used today, both under a code. The code of an address is another one every day. These entries are deleted at about 00:20 UTC when the day is over. Cloudflare can restore the state of the database for up to 30 days.
- It stores whether a wallet holds enough, since when it did not, how much it used on a day, and the totals. Entries of a wallet are deleted about two days after its last use, or after the holding time if that is longer, when the server is next used. Wallets are stored under a code that does not lead back to the address without your key.
- Network addresses themselves are only used in memory, for limits per minute.
- The public servers for Base see the wallet address whose balance they read.
- Claude receives the code of the pass or the wallet with each request, never an address.

All other secrets are made from the Claude key. If you change the key, everybody gets a new pass or signs in again, and the count for the current day starts again for each of them. The budgets for everybody keep counting.

## For developers

`src/index.js` answers all requests. The free plan gives a Worker 10 ms of computing time for each, so the work of an AI request is done in Durable Objects, which have 30 seconds: `src/relay.js`, one object for each visitor, checks the request and passes the answer on, and `src/ledger.js`, one object for all, counts.

`node server/test/run.mjs` runs all tests: the real server in the Cloudflare runtime, a strict stand-in for the Claude API, and a copy of Base with a real token. It needs Node 22 and the internet, installs everything in a temporary folder, and spends nothing.

| Route | What it does |
|---|---|
| `GET /health` | State, free AI, token, tiers, limits, settings to fix |
| `POST /guest` | `{}` returns a pass for a visitor. `{"token"}` renews one |
| `POST /session` | `{"address"}` returns a message to sign. `{"message","signature"}` returns a token |
| `GET /allowance` | What the visitor or wallet has left today |
| `POST /v1/messages` | The Messages API of Claude, streaming only |

Errors have the shape of the Claude API, with the reason in `error.details.error_code`.
