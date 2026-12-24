# Launch guide

How to put Leafmind online on Vercel, Netlify, Cloudflare Pages or GitHub Pages. Back to the [README](../README.md).

## Put it online

You need a web address and [Node.js](https://nodejs.org) version 20 or newer on your computer. Node is only for the two helper commands below, which install nothing. Visitors do not need it.

1. **Fill in your details.** Open `config.js` in a text editor. Keep the quotes and commas. An empty value is fine.

   | Value | What it is | While it is empty |
   |---|---|---|
   | `domain` | Your web address, like `example.com` | Link previews on X have no picture |
   | `x` | Full link to your X profile | The X buttons are hidden |
   | `github` | Full link to your code | The GitHub buttons are hidden |
   | `ca` | Token contract address | The front page says it will be posted at launch |
   | `operator` | Who runs the site | Privacy and Terms say that no name is published |
   | `email` | Public contact address | Help says that no address is published, and points to `github` or `x` if one is set |

2. **Write your address into the site.** Open a terminal in this folder and run:

   ```bash
   node tools/launch.mjs
   ```

   It uses the domain in `config.js`. To change the domain in the same step, add it to the command: `--domain example.com`. It checks every value, and writes your address into all pages, `sitemap.xml`, `robots.txt` and the security files. If you gave a contract address, it asks Base for the token name so you can see that it is yours. At the end it lists what is still empty. If a value is wrong, it says why and changes nothing.

3. **Check the folder.**

   ```bash
   node tools/check.mjs
   ```

   It looks for broken links, missing files, wrong values and things that should not go online. Upload only when it says "No mistakes found".

4. **Read `legal/privacy.html` and `legal/terms.html`.** They describe what the code does and have not been reviewed by a lawyer.

5. **Upload** the whole folder, including the files that start with a dot or an underscore. On a Mac, press Cmd+Shift+. to see them.

   | Host | How |
   |---|---|
   | Vercel | Import the repository. Framework: Other. Leave the build command empty. `vercel.json` does the rest. |
   | Netlify | Import the repository, or drop the folder on the Deploys page. No build command. Publish directory: `.` |
   | Cloudflare Pages | Import the repository. Framework: None. No build command. Output directory: `/` |
   | GitHub Pages | Settings, Pages, Deploy from a branch, folder `/ (root)`. Without your own domain, use `--domain yourname.github.io/repository`. |

6. **Connect your domain** in the settings of the host, and wait until the address opens with https.

7. **Try it yourself**: open the site on a computer and a phone, add your AI key in the app, run one tool, build one page, and open an address that does not exist.

### When you change something later

After any change to `config.js` or to a page, run both commands again and upload. Running them twice does no harm. If `email` or `github` is filled in, the site also has a `security.txt` with an end date about a year ahead. When fewer than 60 days are left, `check.mjs` calls the file out of date, and `launch.mjs` renews it.

If you replace a picture, give the new file a new name. Browsers may keep pictures and fonts for a week. Pages, scripts and styles are checked for a new version on every visit.

### GitHub Pages is a little weaker

GitHub Pages does not let a site set its own headers. The main security rules are also written inside every page, so they work there too. The rest of the headers in `_headers` are missing. In practice, another site could show yours inside a frame, and for up to ten minutes after an upload a visitor may get a mix of old and new files. The other three hosts use the full set of rules.

### The security rules

`_headers` (Netlify and Cloudflare Pages) and `vercel.json` tell the browser what the site may do. `launch.mjs` writes them from `tools/pages.mjs`, so change them there.

- Only script files of the site run. No script written inside a page is allowed, except the short one in `app.html` that sets the theme, which is known by its fingerprint.
- The browser may call only the Claude API and the public Base servers listed in `tools/pages.mjs`. If you add a server to the code, add it there too. Connected apps are reached by Anthropic, not by the browser.
- Style attributes are allowed, because the app sets sizes and positions with them. Style blocks are not.
- Pages written by the AI are shown by `preview.html`, a closed frame. Their own code runs there, without network, storage or access to Leafmind.
