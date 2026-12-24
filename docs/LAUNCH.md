# Launch guide

How to put Leafmind online on Vercel, Netlify, Cloudflare Pages or GitHub Pages. Back to the [README](../README.md).

## Put it online

You need a web address and [Node.js](https://nodejs.org) version 20 or newer on your computer. Node is only for the two helper commands below, which install nothing. Visitors do not need it.

1. **Fill in your details.** Open `site/config.js` in a text editor. Keep the quotes and commas. An empty value is fine.

   | Value | What it is | While it is empty |
   |---|---|---|
   | `domain` | Your web address, like `example.com` | Link previews on X have no picture |
   | `x` | Full link to your X profile | The X buttons are hidden |
   | `github` | Full link to your code | The GitHub buttons are hidden |
   | `ca` | Token contract address | The front page says it will be posted at launch, and the token page says that there is no token yet |
   | `api` | Address of the server that gives visitors free AI, from [server/](../server/README.md) | Visitors need their own Claude key, and the site says so. See [free AI](#free-ai-for-visitors) |
   | `privy` | App ID of your Privy app: 25 characters that start with c. It is public. Never put the app secret here | Leafmind shows its own list of wallets, without email and WalletConnect |
   | `operator` | Who runs the site | Privacy and Terms say that no name is published |
   | `email` | Public contact address | Help says that no address is published, and points to `github` or `x` if one is set |

2. **Write your address into the site.** Open a terminal in this folder and run:

   ```bash
   node tools/launch.mjs
   ```

   It uses the domain in `site/config.js`. To change the domain in the same step, add it to the command: `--domain example.com`. It checks every value, and writes your address into all pages, `sitemap.xml`, `robots.txt` and the security files. If you gave a contract address, it asks Base for the token name so you can see that it is yours. At the end it lists what is still empty. If a value is wrong, it says why and changes nothing.

3. **Check the folder.**

   ```bash
   node tools/check.mjs
   ```

   It looks for broken links, missing files, wrong values and things that should not go online. Upload only when it says "No mistakes found".

4. **Read `site/legal/privacy.html` and `site/legal/terms.html`.** They describe what the code does and have not been reviewed by a lawyer.

5. **Upload** the folder `site/`, including the files that start with a dot or an underscore. On a Mac, press Cmd+Shift+. to see them.

   | Host | How |
   |---|---|
   | Vercel | Import the repository. Framework: Other. Leave the build command empty. `vercel.json` does the rest. |
   | Netlify | Import the repository, or drop the folder on the Deploys page. No build command. Publish directory: `site` |
   | Cloudflare Pages | Import the repository. Framework: None. No build command. Output directory: `/` |
   | GitHub Pages | Settings, Pages, Source: GitHub Actions. The workflow in `.github/workflows/deploy.yml` puts `site/` online after every push to `main`. Without your own domain, use `--domain yourname.github.io/repository`. |

6. **Connect your domain** in the settings of the host, and wait until the address opens with https.

7. **Set up Privy**, so that Connect wallet works on your address. The steps are [below](#set-up-privy).

8. **Try it yourself**: open the site on a computer and a phone, add your AI key in the app or use the free AI, run one tool, build one page, connect a wallet, and open an address that does not exist.

### Free AI for visitors

Without this step, everybody needs an own Claude key. With it, visitors open the site and use the AI at once, and you pay up to budgets that you set.

1. **Set up the server** in `server/`. The [server guide](../server/README.md) explains every step: putting it on Cloudflare, making a Claude key with a spending limit, and giving the key to the server. The key belongs only there, never in `site/config.js` or anywhere else in this folder.
2. **Check it.** Open the address of the server with `/health` at the end. It has to say `"state":"live"` and `"open":true`.
3. **Read the texts for it** in `site/legal/privacy.html` (Free AI and our server) and `site/legal/terms.html` (Free AI, Token). They describe the server as it is in this folder. If you change what it stores, change them too.
4. **Switch it on.** Put the address into `api` in `site/config.js`, with `https://` and without a slash at the end. Run `node tools/launch.mjs` and `node tools/check.mjs`, then upload.
5. **Try it** in a private window without a key: run one Studio tool, and look at Settings to see what is left of the day.

`launch.mjs` does two things with `api`. It allows the address in the security rules, only on the pages that use it. And it switches the texts: a part marked `data-when="key"` shows while `api` is empty, a part marked `data-when="free"` once it is set. If you edit such a sentence, edit both. Never change `hidden` on these parts by hand.

To stop, set `FREE` or `ENABLED` to `off` on the server. New requests stop within seconds, and visitors read that the free AI is switched off. To go back to own keys for good, empty `api`, run both commands and upload.

When the token exists, add its address and the minimum to the server too, as the server guide says, and the same address as `ca` in `site/config.js`. Compare both letter by letter.

### Set up Privy

Privy provides the window behind **Connect wallet**. You set it up once, at [dashboard.privy.io](https://dashboard.privy.io). Choose the app **Leafmind** in the list at the left first.

1. **Compare the app ID.** Open Configuration, App settings, Basics. The app ID there must be the value of `privy` in `site/config.js`. The same page has app secrets. The site does not need one. If a secret ever ends up in a file or a message, delete it there.

2. **Allow your address.** Open Configuration, App settings, Domains. Under Allowed origins, choose Web & mobile web and enter both lines, with `https://` and without a slash at the end:

   ```text
   https://leafmind.xyz
   https://www.leafmind.xyz
   ```

   On any other address, Privy does not open. Visitors see the list of wallets in their browser instead, without email. That is normal on `localhost` and on preview addresses of your host. Do not allow a general address such as `https://*.vercel.app`, because anyone can publish there.

3. **Choose the ways to connect.** Open Authentication. Turn on **Email** and external wallets for Ethereum. Leave the others off. Leafmind offers only these two, so another one would not appear in the window.

4. **Leave embedded wallets as they are.** An embedded wallet is the one Privy makes for an email address. Leafmind asks for it itself, so automatic creation may stay off in the dashboard. Leafmind does not use the smart wallets of Privy, so leave them off too.

5. **Leave these two off**, because each needs a change in the code first:
   - **CAPTCHA**, in App settings, Advanced. The security rules of the site block the CAPTCHA server.
   - **HttpOnly cookies**, in App settings, Domains. Privy would then use a server address under your domain that the security rules do not allow, and the app would work on one exact domain only.

6. **Protect your Privy login.** Click the profile icon, open Account preferences, and choose Enroll to add an authenticator app or a passkey.

7. **Test it on your own address.** Connect a browser wallet and a phone wallet. Then use your own email address: look at the wallet address in Settings, send it a little ETH on Base, seal one receipt, export the key and disconnect.

**Optional: your own WalletConnect project ID.** Phone wallets work without it, through an ID that comes with Privy. For more than a small number of visitors, use your own. The licence of WalletConnect asks for a commercial agreement above 500 monthly active users or 2,500,000 calls a month.

1. Create a project at [dashboard.reown.com](https://dashboard.reown.com) and copy its project ID. If you limit its domains, add leafmind.xyz and www.leafmind.xyz.
2. Look for the WalletConnect project ID among the wallet settings in the Privy dashboard and enter it there. Privy's guides do not say on which page it is, so ask support@privy.io if you cannot find it.
3. Or put it in the code: in `tools/privy/main.js`, add `walletConnectCloudProjectId: 'your ID',` next to `loginMethods`, and run `node tools/privy/build.mjs`.

**When somebody asks you to delete their email wallet.** On the Users page of the dashboard you can find a person by email address. Remind them to export the key or move what is in the wallet first. Then [delete the user](https://docs.privy.io/user-management/users/managing-users/deleting-users) through Privy's API. This is the one task that needs an app secret: use it only on your own computer, and delete it afterwards. To have Privy remove the data it still keeps, write to privacy@privy.io with your app ID and the user ID.

Privy's own guides: [allowed domains](https://docs.privy.io/recipes/dashboard/allowed-domains), [login methods](https://docs.privy.io/basics/get-started/dashboard/configure-login-methods), [security checklist](https://docs.privy.io/security/implementation-guide/security-checklist).

### When you change something later

After any change to `site/config.js` or to a page, run both commands again and upload. Running them twice does no harm. If `email` or `github` is filled in, the site also has a `security.txt` with an end date about a year ahead. When fewer than 60 days are left, `check.mjs` calls the file out of date, and `launch.mjs` renews it.

If you replace a picture, give the new file a new name. Browsers may keep pictures and fonts for a week. Pages, scripts and styles are checked for a new version on every visit.

### GitHub Pages is a little weaker

GitHub Pages does not let a site set its own headers. The main security rules are also written inside every page, so they work there too. The rest of the headers in `site/_headers` are missing. In practice, another site could show yours inside a frame, and for up to ten minutes after an upload a visitor may get a mix of old and new files. The other three hosts use the full set of rules.

### The security rules

`site/_headers` (Netlify and Cloudflare Pages) and `vercel.json` tell the browser what the site may do. `launch.mjs` writes them from `tools/pages.mjs`, so change them there.

- Only script files of the site run. No script written inside a page is allowed, except the short one in `app.html` that sets the theme, which is known by its fingerprint.
- The browser may call only the Claude API and the public Base servers listed in `tools/pages.mjs`. If you add a server to the code, add it there too. The address in `api` is allowed only on the pages in `API_PAGES`: the app, Study Cards, Document Compare and the token page. While `privy` is filled in, `app.html` and `features/file-stamp.html` may also reach `auth.privy.io` and three servers of WalletConnect. No other page may. Connected apps are reached by Anthropic, not by the browser.
- Style attributes are allowed, because the app sets sizes and positions with them. Style blocks are not, except two fixed ones of Privy on those two pages, which are known by their fingerprints.
- Pages written by the AI are shown by `preview.html`, a closed frame. Their own code runs there, without network, storage or access to Leafmind.
