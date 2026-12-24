// Looks for mistakes before you upload: node tools/check.mjs
// Checks every link, picture, script and style, the values in config.js, the security rules, and things that should not go online.
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, posix, relative } from 'node:path';
import { API_PAGES, config, HOME, HOSTS, PRIVY, PAGES, read, ROOT } from './pages.mjs';

const bad = [], warn = [], files = [], folders = new Set(['']);
(function walk(d) { for (const f of readdirSync(join(ROOT, d), { withFileTypes: true })) { const p = d ? `${d}/${f.name}` : f.name; if (['.git', 'node_modules', '.vercel', '.netlify', '.wrangler'].includes(f.name)) { if (f.name === 'node_modules') bad.push('node_modules is not needed and must not go online. Delete it.'); continue; } if (f.isDirectory()) { folders.add(p); walk(p); } else files.push(p); } })('');
const there = new Set(files), text = files.filter(f => /\.(html|css|js|mjs|json|svg|txt|xml|webmanifest|md)$/.test(f) && !f.startsWith('js/vendor/') && !f.startsWith('LICENSE')), pages = [...PAGES, '404.html', 'preview.html'];

/* Links. Names are compared letter by letter, because hosts treat Img and img as different. */
let links = 0; const ids = Object.fromEntries(pages.map(p => [p, new Set([...read(p).matchAll(/\sid="?([^"\s>]+)/g)].map(m => m[1]))]));
const plain = s => s.replace(/&amp;/g, '&').replace(/&#39;/g, "'");
const look = (from, link, base = dirname(from)) => {
  if (!link || /^(https?:|mailto:|data:|blob:|#$|\$\{)/.test(link)) return; links++;
  let [path, hash] = plain(link).split('#'); path = path.split('?')[0]; let to = path ? posix.normalize(path.startsWith('/') ? path.slice(1) || '.' : `${base === '.' ? '' : base + '/'}${path}`) : from; if (to === '.' || to.endsWith('/') || folders.has(to)) to = posix.join(to, 'index.html');
  if (to.startsWith('..')) bad.push(`${from}: the link "${link}" leaves the site.`); else if (!there.has(to)) bad.push(`${from}: "${link}" does not exist.`);
  else if (hash && to !== 'app.html' && ids[to] && !ids[to].has(decodeURIComponent(hash))) bad.push(`${from}: "${link}" points to a part of the page that does not exist.`);
};
for (const p of pages) {
  const t = read(p).replace(/<!--[\s\S]*?-->/g, ''), base = /<base href=/.test(t) ? '.' : undefined;
  for (const m of t.matchAll(/<([a-z]+)([^>]*)>/gi)) { if (m[1] === 'base') continue; for (const a of m[2].matchAll(/\s(?:href|src)="([^"]*)"/g)) look(p, a[1], base); for (const a of m[2].matchAll(/\s(?:srcset|imagesrcset)="([^"]*)"/gi)) for (const s of a[1].split(',')) look(p, s.trim().split(/\s/)[0], base); }
  if (p !== 'preview.html') { if (/<style[\s>]/i.test(t)) bad.push(`${p}: a <style> block is stopped by the security rules. Put it in a file in css/.`); if (/<[^>]+\son[a-z]+="/i.test(t)) bad.push(`${p}: an on...="" script is stopped by the security rules. Put it in a file in js/.`); }
  if (!/<title>[^<]+<\/title>/.test(t)) bad.push(`${p}: has no title.`); if (p !== '404.html' && p !== 'preview.html' && !/name="description" content="[^"]+/.test(t)) bad.push(`${p}: has no description.`);
}
for (const f of text.filter(f => f.endsWith('.css'))) for (const m of read(f).matchAll(/url\((["']?)([^)"']+)\1\)/g)) if (!m[2].startsWith('#')) look(f, m[2]);
for (const f of text.filter(f => /^js\/.*\.js$/.test(f))) {
  const t = read(f); for (const m of t.matchAll(/(?:\bfrom\s*|\bimport\s*\(?\s*)'(\.[^']+)'/g)) look(f, m[1]); for (const m of t.matchAll(/new URL\('(\.[^']*[a-z0-9])', import\.meta\.url\)/g)) look(f, m[1]);
  for (const m of t.matchAll(/["'`(]((?:\.\.\/)?img\/[\w/-]+\.\w+)/g)) look(f, m[1].replace('../', ''), '.');
  if (/\.srcdoc\s*=|\ssrcdoc="/.test(t)) bad.push(`${f}: uses srcdoc. The security rules stop scripts in such a frame, so the Build preview would be dead. Write data-page instead of srcdoc and import js/preview.js.`);
  for (const m of t.matchAll(/https:\/\/[a-z0-9.-]*(?:\brpc\b|rpc\.|\.base\.org|drpc|api\.)[a-z0-9.-]*/g)) if (![...HOSTS, ...PRIVY.connect].includes(m[0]) && !/api-|basescan/.test(m[0])) bad.push(`${f}: calls ${m[0]}, which the security rules do not allow. Add it to HOSTS in tools/pages.mjs and run tools/launch.mjs.`);
}

/* Values. */
try { const { site, wrong } = config(); wrong.forEach(w => bad.push(`config.js, ${w}`)); for (const [k, say] of [['domain', 'Link previews on X will have no picture.'], ['x', 'The X buttons stay hidden.'], ['github', 'The GitHub buttons stay hidden.'], ['ca', 'The front page says the contract address follows at launch.'], ['api', 'There is no free AI. Visitors need their own Claude key.'], ['privy', 'The app shows its own list of wallets, without email.'], ['operator', 'Privacy and Terms name nobody.'], ['email', 'Visitors cannot write to you, and there is no security.txt.']]) if (!site[k]) warn.push(`config.js, ${k} is empty. ${say}`); }
catch (e) { bad.push(`config.js cannot be read: ${e.message}`); }
try { const old = execFileSync(process.execPath, [join(HOME, 'tools/launch.mjs'), '--check'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim(); if (old) bad.push(`Out of date: ${old.split('\n').join(', ')}. Run: node tools/launch.mjs`); } catch { bad.push('tools/launch.mjs stopped with a message. Run it to see why.'); }

/* The server for free AI. */
const { api } = config().site;
for (const p of pages) { const m = /connect-src ([^;"]*)/.exec(read(p))?.[1].split(' ') ?? []; if (api && m.includes(api) !== API_PAGES.includes(p)) bad.push(`${p}: ${m.includes(api) ? 'may reach the server for free AI, but does not need it' : 'may not reach the server for free AI'}. Run: node tools/launch.mjs`); }
if (api) for (const p of API_PAGES) if (!/<script src="(\.\.\/)?config\.js"/.test(read(p))) bad.push(`${p}: does not load config.js, so it does not know the address of the server for free AI.`);
if (api && !/id="?allowance"?/.test(read('legal/privacy.html'))) bad.push('config.js, api is set, but legal/privacy.html has no part with id="allowance" that says what the server receives and keeps.');

/* Leftovers, in the site and in the rest of the project. */
for (const d of ['docs', 'server', 'tools', '.github']) if (existsSync(join(HOME, d))) for (const f of readdirSync(join(HOME, d), { recursive: true, withFileTypes: true })) { const p = `../${relative(HOME, join(f.parentPath, f.name))}`; if (!f.isFile() || /\/(node_modules|\.wrangler)\//.test(p)) continue; files.push(p); if (/\.(js|mjs|json|jsonc|md|yml)$/.test(p) && !p.endsWith('package-lock.json')) text.push(p); }
text.push('../README.md');
for (const p of ['../README.md', '../docs/LAUNCH.md', '../server/README.md']) for (const m of read(p).matchAll(/\]\((?!https?:|mailto:|#)([^)#\s]+)|<(?:img|a)[^>]*(?:src|href)="(?!https?:|#)([^"#]+)/g)) { links++; if (!existsSync(join(ROOT, dirname(p), m[1] ?? m[2]))) bad.push(`${p.slice(3)}: "${m[1] ?? m[2]}" does not exist.`); }

/* Privy. */
if (config().site.privy && !there.has('js/vendor/privy/privy.js')) bad.push('config.js, privy is set, but js/vendor/privy/ is missing. Run: node tools/privy/build.mjs');
if (/privy[^\n]*secret["']?\s*[:=]\s*["'][^"']/i.test(read('config.js')) || text.some(f => !/^\.\.\/(tools|server\/test)\//.test(f) && /privy_app_secret_|\bprivy_[A-Za-z0-9]{40,}/i.test(read(f)))) bad.push('An app secret of Privy is in the files. Remove it, and make a new one in the Privy dashboard. The site needs only the app ID.');

/* Things that should not be there. */
for (const f of files) {
  if (/(^|\/)(\.env.*|\.DS_Store|Thumbs\.db|.*\.(log|bak|orig|swp|pem|key|zip))$/i.test(f)) bad.push(`${f}: should not go online. Delete it.`);
  if (statSync(join(ROOT, f)).size > 25 * 1024 * 1024) bad.push(`${f}: is over 25 MB. Cloudflare Pages refuses it.`);
}
for (const f of text) {
  const t = read(f); if (/sk-ant-(?!\.\.\.|…|xxx)[\w-]{20,}/.test(t)) bad.push(`${f}: contains what looks like a real Claude API key. Remove it, and delete that key in the Claude Console.`);
  if (/(private.?key|secret|mnemonic)["']?\s*[:=]\s*["'](0x)?[0-9a-f]{64}/i.test(t)) bad.push(`${f}: contains what looks like a private key.`);
  if (/^\.\.\/(tools|server\/test)\//.test(f)) continue; const m = /\b(TODO|FIXME|[Ll]orem ipsum)\b|https?:\/\/(localhost|127\.0\.0\.1)/.exec(t); if (m && !f.endsWith('.md')) bad.push(`${f}: leftover "${m[0]}".`);
}
if (!/Copyright \(c\) 2026 Grove/.test(read('LICENSE.txt'))) bad.push('LICENSE.txt: the line "Copyright (c) 2026 Grove" is missing. The licence requires it.');

console.log(`Checked ${pages.length} pages, ${files.length} files and ${links} links.`);
if (warn.length) console.log(`\nStill empty (allowed, but read this):\n${warn.map(x => `  - ${x}`).join('\n')}`);
if (bad.length) { console.log(`\nFix this before you upload:\n${[...new Set(bad)].map(x => `  - ${x}`).join('\n')}`); process.exit(1); }
console.log('\nNo mistakes found. The folder can go online.');
