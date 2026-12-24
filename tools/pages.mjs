// Shared by launch.mjs and check.mjs: the list of pages and the rules a browser gets with them. No packages needed.
import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

/** The folder of the project, and the folder that goes online. */
export const HOME = join(dirname(fileURLToPath(import.meta.url)), '..'), ROOT = join(HOME, 'site');
export const read = f => readFileSync(join(ROOT, f), 'utf8'), has = f => existsSync(join(ROOT, f));
export const FOLDERS = ['product', 'features', 'help', 'legal'];
/** Every page a visitor can open. 404.html and preview.html are handled apart. */
export const PAGES = ['index.html', 'app.html', ...FOLDERS.flatMap(d => readdirSync(join(ROOT, d)).filter(f => f.endsWith('.html')).sort().map(f => `${d}/${f}`))];

/** The only servers the site may call. A new address in the code has to be added here as well. */
export const HOSTS = ['https://api.anthropic.com', 'https://mainnet.base.org', 'https://sepolia.base.org', 'https://base-rpc.publicnode.com', 'https://base-sepolia-rpc.publicnode.com', 'https://1rpc.io', 'https://base.drpc.org', 'https://base-sepolia.drpc.org'];
/** The two pages that open wallets, and what Privy needs there while config.js has its app ID. No other page may reach these servers. */
export const WALLET_PAGES = ['app.html', 'features/file-stamp.html'];
export const PRIVY = {
  connect: ['https://auth.privy.io', 'https://explorer-api.walletconnect.com', 'wss://relay.walletconnect.org'],
  frame: ['https://auth.privy.io', 'https://verify.walletconnect.org'], img: ['https://explorer-api.walletconnect.com'],
  style: ["'sha256-47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU='", "'sha256-QlwpTd7Ve6xx/zCJuRcdEKxpvG41xq7uvysQt5tkwaY='"], // an empty style element, which Privy fills through the CSSOM, and one fixed rule of its buttons. No other style block may appear
};
/** The pages that talk to the server for free AI, once config.js has its address. No other page may reach it. */
export const API_PAGES = ['app.html', 'features/document-compare.html', 'features/study-cards.html', 'product/token.html'];
const wide = page => WALLET_PAGES.includes(page) && !!config().site.privy;
/** Fingerprints of the short scripts written inside a page (app.html sets the theme before it draws). Nothing else may run inline. */
const inline = () => [...new Set([...PAGES, '404.html'].flatMap(p => [...read(p).replace(/<!--[\s\S]*?-->/g, '').matchAll(/<script(?![^>]*\ssrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`)))];

/** The policy of every normal page. Styles in attributes are allowed because the app sets sizes and positions that way; style blocks and inline scripts are not. */
export const policy = page => { const w = wide(page) ? PRIVY : null, add = k => w?.[k].length ? ' ' + w[k].join(' ') : ''; return [
  "default-src 'self'", ['script-src', "'self'", ...inline()].join(' '), `style-src 'self'${add('style')}`, "style-src-attr 'unsafe-inline'", `img-src 'self' data: blob:${add('img')}`,
  `connect-src 'self' ${[...HOSTS, ...(API_PAGES.includes(page) && config().site.api ? [config().site.api] : [])].join(' ')}${add('connect')}`, `frame-src 'self'${add('frame')}`, "object-src 'none'", "base-uri 'self'", "form-action 'self'",
].join('; '); };
/** The policy of preview.html, the closed frame for pages written by the AI: own code, no network, no access to the site. */
export const PREVIEW = "default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; img-src data: blob:; font-src data:; media-src data: blob:; form-action 'none'; base-uri 'none'";

const ALL = [
  ['X-Content-Type-Options', 'nosniff'], ['Referrer-Policy', 'strict-origin-when-cross-origin'], ['Strict-Transport-Security', 'max-age=31536000'],
  ['Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=(), usb=()'],
];
const main = page => ['Content-Security-Policy', `${policy(page)}; frame-ancestors 'none'`], frame = ['Content-Security-Policy', `${PREVIEW}; sandbox allow-scripts allow-forms; frame-ancestors 'self'`];
const FRESH = ['Cache-Control', 'public, max-age=0, must-revalidate'], KEEP = ['Cache-Control', 'public, max-age=604800'];

/** The pages with rules of their own. Each gets its own entry in the header files. */
const special = () => [...WALLET_PAGES, ...(config().site.api ? API_PAGES.filter(p => !WALLET_PAGES.includes(p)) : [])];
/** _headers, read by Netlify and Cloudflare Pages. Both join a header that two rules set, so no path may match two rules with the same header. */
export function headersFile() {
  const block = (path, list) => `${path}\n${list.map(([k, v]) => `  ${k}: ${v}`).join('\n')}\n`, apart = special(), own = [...new Set(apart.map(p => dirname(p)))]; // a folder with such a page is written page by page, because /features/* would match that page too
  const pages = ['/', '/index.html', '/404.html', ...FOLDERS.filter(d => !own.includes(d)).map(d => `/${d}/*`), ...own.filter(d => d !== '.').flatMap(d => [`/${d}/`, ...PAGES.filter(p => dirname(p) === d && !apart.includes(p)).flatMap(p => [`/${p.replace(/\.html$/, '')}`, `/${p}`])]), '/js/*'];
  return `# Written by tools/launch.mjs. Read by Netlify and Cloudflare Pages.\n${[block('/*', ALL), ...pages.map(p => block(p, [main(), FRESH])), ...apart.flatMap(p => [`/${p.replace(/\.html$/, '')}`, `/${p}`].map(x => block(x, [main(p), FRESH]))), ...['/preview', '/preview.html'].map(p => block(p, [frame, FRESH])),
    ...['/css/*', '/config.js'].map(p => block(p, [FRESH])), ...['/img/*', '/fonts/*'].map(p => block(p, [KEEP]))].join('\n')}`;
}
/** vercel.json. A visit to /help without the last slash would break the links of that page, so it is sent on. */
export function vercelFile() {
  const apart = special(), rule = (source, list) => ({ source, headers: list.map(([key, value]) => ({ key, value })) });
  return JSON.stringify({
    $schema: 'https://openapi.vercel.sh/vercel.json', framework: null, buildCommand: null, installCommand: null, outputDirectory: 'site',
    redirects: [...FOLDERS.filter(d => d !== 'legal').map(d => ({ source: `/${d}`, destination: `/${d}/index.html`, permanent: false })), { source: '/legal', destination: '/legal/privacy.html', permanent: false }, { source: '/app', destination: '/app.html', permanent: false }],
    headers: [rule('/(.*)', [...ALL]), rule(`/((?!preview|${apart.map(p => p.replace('.', '\\.')).join('|')}).*)`, [main()]), ...apart.map(p => rule(`/${p.replace('.', '\\.')}`, [main(p)])), rule('/preview.html', [frame]), rule('/((?!img/|fonts/).*)', [FRESH]), rule('/(img|fonts)/(.*)', [KEEP])],
  }, null, 2) + '\n';
}
export const REDIRECTS = '# Read by Netlify and Cloudflare Pages.\n/legal /legal/privacy.html 302\n/legal/ /legal/privacy.html 302\n';

/** The values of config.js, checked. Returns { site, wrong } where wrong lists what cannot be used. */
export function config() {
  const window = {}; new Function('window', read('config.js'))(window); const site = Object.fromEntries(['domain', 'x', 'github', 'ca', 'api', 'privy', 'operator', 'email'].map(k => [k, String(window.SITE?.[k] ?? '').trim()])), wrong = [], raw = window.SITE ?? {};
  for (const [k, v] of Object.entries(site)) if (v !== (raw[k] ?? '')) wrong.push(`${k}: remove the spaces around the value.`);
  const test = (k, ok, say) => { if (site[k] && !ok(site[k])) wrong.push(`${k}: ${say} Found "${site[k]}".`); };
  test('x', v => /^https:\/\/(www\.)?(x|twitter)\.com\/[A-Za-z0-9_]{1,15}\/?$/.test(v), 'use the full link to your profile, like https://x.com/yourname.');
  test('github', v => /^https:\/\/github\.com\/[\w.-]+(\/[\w.-]+)?\/?$/.test(v), 'use the full link, like https://github.com/you/leafmind.');
  test('ca', v => /^0x[0-9a-fA-F]{40}$/.test(v) && !/^0x0+$/.test(v), 'a contract address is 0x followed by 40 characters (0 to 9, a to f).');
  test('api', v => /^https:\/\/([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(v), 'use the https address of the server in small letters, without a slash at the end.');
  test('privy', v => /^c[a-z0-9]{24}$/.test(v), 'use the app ID from the Privy dashboard, 25 characters that start with c. Never the app secret.');
  test('email', v => /^[^\s@<>"',;:]+@[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i.test(v), 'use one address, like hello@example.com.');
  test('operator', v => v.length <= 120 && !/[<>]/.test(v), 'use a plain name without < or >.');
  if (site.domain) try { site.base = address(site.domain); } catch (e) { wrong.push(`domain: ${e.message}`); }
  return { site, wrong };
}
/** "Example.com" or "https://you.github.io/leafmind" becomes a full address with a slash at the end. */
export function address(v) {
  let u; try { u = new URL(/^[a-z]+:\/\//i.test(v) ? v : `https://${v}`); } catch { throw new Error(`"${v}" is not a web address. Use example.com.`); }
  if (u.protocol !== 'https:') throw new Error('the site has to be on https.');
  if (u.port || u.username || u.search || u.hash || /\.html?$/.test(u.pathname)) throw new Error('give only the domain, like example.com.');
  if (!/^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+([a-z]{2,}|xn--[a-z0-9-]+)$/.test(u.hostname)) throw new Error(`"${v}" is not a public domain. Use example.com.`);
  return u.origin + u.pathname.replace(/\/*$/, '/');
}
/** The address of one page. The start page and the feature and help lists end in a slash. */
export const urlOf = (base, page) => base + page.replace(/(^|\/)index\.html$/, '$1');
