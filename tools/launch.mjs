// Gets the site ready to go online: node tools/launch.mjs --domain example.com
// Reads config.js and writes your address into every page, sitemap.xml, robots.txt, security.txt and the header files.
// Safe to run again after any change. Works without a domain too: then the pages stay neutral.
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { address, config, has, headersFile, PAGES, policy, PREVIEW, read, REDIRECTS, ROOT, urlOf, vercelFile } from './pages.mjs';

const args = process.argv.slice(2), stop = (...l) => { console.error(['', ...l, '', 'Nothing was changed.'].join('\n')); process.exit(1); };
if (args.includes('--help')) { console.log('node tools/launch.mjs --domain example.com   save the domain in config.js and write it everywhere\nnode tools/launch.mjs                        use the domain that is in config.js\nnode tools/launch.mjs --domain ""            take the domain out again\n\nFill in the other values in config.js.'); process.exit(); }
let domain; const dry = args.includes('--check'); // used by check.mjs: says which files are out of date, writes nothing
for (let i = 0; i < args.length; i++) { if (args[i] === '--check') continue; const m = /^--domain(?:=(.*))?$/.exec(args[i]); if (!m) stop(`Unknown option: ${args[i]}`, 'Use: node tools/launch.mjs --domain example.com'); domain = m[1] ?? args[++i]; if (domain === undefined) stop('Write the domain after --domain, like: --domain example.com'); }

/* 1. Check everything before anything is written. */
let first; try { first = config(); } catch (e) { stop(`config.js cannot be read: ${e.message}`, 'Each line needs quotes around the value and a comma at the end.'); }
const { site, wrong } = first; let settings = read('config.js');
if (domain !== undefined) {
  for (let i = wrong.length; i--;) if (wrong[i].startsWith('domain:')) wrong.splice(i, 1);
  site.domain = site.base = ''; if (domain.trim()) try { site.base = address(domain.trim()); site.domain = site.base.replace(/^https:\/\/|\/$/g, ''); } catch (e) { wrong.push(`domain: ${e.message}`); }
  if (!/^\s*domain:\s*'[^']*'/m.test(settings)) wrong.push("domain: config.js has no line that starts with domain: '' any more. Put it back.");
}
if (wrong.length) stop('Please correct this first:', ...wrong.map(w => `  - ${w}`));
const notes = [];

/* 2. Pages. */
const esc = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;'), out = new Map();
const OURS = /^[ \t]*<(?:link rel="canonical"|meta property="og:(?:url|image|image:width|image:height|image:alt|site_name)"|meta name="twitter:(?:card|site|image)"|meta http-equiv="Content-Security-Policy")[^>]*>\r?\n/gm;
const guard = p => `<meta http-equiv="Content-Security-Policy" content="${p}">`, after = (t, re, add) => { if (!re.test(t)) stop('A page has lost its <meta charset>, <title> or og:description line, so its address cannot be written.', 'The page starts with:', t.slice(0, 200)); return t.replace(re, m => m + add); };
const rules = policy(), handle = site.x.split('/').filter(Boolean)[2];
for (const p of PAGES) {
  let t = read(p).replace(OURS, '').replace(/ data-when="(key|free)"(?: hidden)?/g, (_, w) => ` data-when="${w}"${(w === 'free') === !!site.api ? '' : ' hidden'}`); const up = '../'.repeat(p.split('/').length - 1), full = site.base && urlOf(site.base, p), find = re => re.exec(t)?.[1] ?? '';
  if (!/property="og:title"/.test(t)) t = after(t, /<title>.*<\/title>\r?\n/, `<meta property="og:type" content="website">\n<meta property="og:title" content="${find(/<title>(.*?)<\/title>/)}">\n<meta property="og:description" content="${find(/name="description" content="([^"]*)"/)}">\n`);
  t = after(t, /<meta charset="utf-8">\r?\n/i, `${guard(policy(p))}\n`);
  t = after(t, /<meta property="og:description"[^>]*>\r?\n/, [
    '<meta property="og:site_name" content="Leafmind">', ...(full ? [`<meta property="og:url" content="${full}">`] : []), `<meta property="og:image" content="${site.base || up}img/share.jpg">`,
    '<meta property="og:image:width" content="1200">', '<meta property="og:image:height" content="630">', '<meta property="og:image:alt" content="Leafmind, AI tools that learn from your corrections">',
    '<meta name="twitter:card" content="summary_large_image">', ...(handle ? [`<meta name="twitter:site" content="@${esc(handle)}">`] : []), ...(full ? [`<link rel="canonical" href="${full}">`] : []), ''].join('\n'));
  out.set(p, t);
}
/* The "not found" page can appear at any address, so its links start at the top of the site. */
out.set('404.html', after(read('404.html').replace(OURS, '').replace(/<base href="[^"]*">/, `<base href="${site.base ? new URL(site.base).pathname : '/'}">`), /<meta charset="utf-8">\r?\n/i, `${guard(rules)}\n`));
out.set('preview.html', after(read('preview.html').replace(OURS, ''), /<meta charset="utf-8">\r?\n/i, `${guard(PREVIEW)}\n`));

/* 3. Files for the host and for search engines. */
out.set('_headers', headersFile()); out.set('_redirects', REDIRECTS); out.set('../vercel.json', vercelFile()); out.set('LICENSE.txt', read('../LICENSE.txt')); out.set('.nojekyll', '');
out.set('robots.txt', `User-agent: *\nAllow: /\n${site.base ? `\nSitemap: ${site.base}sitemap.xml\n` : ''}`);
out.set('sitemap.xml', site.base ? `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${PAGES.map(p => `  <url><loc>${urlOf(site.base, p)}</loc></url>`).join('\n')}\n</urlset>\n` : null);
const SEC = '.well-known/security.txt', contact = site.email ? `mailto:${site.email}` : site.github, old = has(SEC) ? /^Expires: (.*)$/m.exec(read(SEC))?.[1] : '', days = (Date.parse(old) - Date.now()) / 864e5;
const expires = days > 60 && days < 366 ? old : new Date(Date.now() + 360 * 864e5).toISOString().slice(0, 10) + 'T00:00:00Z';
out.set(SEC, contact ? `Contact: ${contact}\nExpires: ${expires}\nPreferred-Languages: en\n${site.base ? `Canonical: ${site.base}${SEC}\nPolicy: ${site.base}help/security.html\n` : ''}` : null);
if (domain !== undefined) out.set('config.js', settings.replace(/^(\s*domain:\s*)'[^']*'/m, (_, a) => `${a}'${site.domain}'`));

if (dry) { console.log([...out].filter(([f, t]) => t === null ? has(f) : !has(f) || read(f) !== t).map(([f]) => f).join('\n')); process.exit(); }
let n = 0; for (const [f, t] of out) {
  if (t === null) { if (has(f)) { rmSync(join(ROOT, f)); n++; } continue; } if (has(f) && read(f) === t) continue;
  if (f === SEC) mkdirSync(join(ROOT, '.well-known'), { recursive: true }); writeFileSync(join(ROOT, f), t); n++;
}

/* 4. A typing mistake in a contract address costs people money, so ask Base what is there. */
if (site.ca) {
  const call = async (method, params) => (await (await fetch('https://mainnet.base.org', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ jsonrpc: '2.0', id: 1, method, params }), signal: AbortSignal.timeout(8000) })).json()).result;
  const word = h => { const b = Buffer.from((h ?? '0x').slice(2), 'hex'); return b.length < 96 ? '' : b.subarray(64, 64 + b.readUInt32BE(60)).toString('utf8').replace(/[^\x20-\x7e]/g, '').slice(0, 60); };
  try {
    const code = await call('eth_getCode', [site.ca, 'latest']); if (code === undefined) throw new Error();
    if (code === '0x') notes.push(`ca: there is NO contract at ${site.ca} on Base. Check every character before you upload.`);
    else { const [name, symbol] = await Promise.all(['0x06fdde03', '0x95d89b41'].map(data => call('eth_call', [{ to: site.ca, data }, 'latest']).then(word))); console.log(`\nBase says ${site.ca} is ${name ? `"${name}" (${symbol || 'no symbol'})` : 'a contract without a token name'}. Make sure that is yours.`); }
  } catch { notes.push('ca: Base could not be reached, so nobody checked that this contract exists. Open it on basescan.org.'); }
}

/* 5. What is still empty. */
const row = (k, ok, no) => console.log(`  [${site[k] ? 'x' : ' '}] ${k.padEnd(9)} ${site[k] ? `${site[k]}. ${ok}` : no}`);
console.log(`\n${n ? `${n} files updated.` : 'Everything was already up to date.'}\n\nYour details (config.js):`);
row('domain', `Written into ${PAGES.length} pages, sitemap.xml and robots.txt.`, 'Empty. Link previews on X need it. Run: node tools/launch.mjs --domain example.com');
row('x', 'Shown on the front page, Help and Contact.', 'Empty. The X buttons stay hidden.'); row('github', 'Shown on the front page and in Contact.', 'Empty. The GitHub buttons stay hidden.');
row('ca', 'Shown on the front page.', 'Empty. The front page says it will be posted at launch.');
row('api', 'Free AI for visitors runs through this server. Allowed only on the pages that use it.', 'Empty. Visitors need their own Claude key.'); row('privy', 'Opens the wallet window in the app and in File Stamp.', 'Empty. The app shows its own list of wallets, without email. Take Privy out of Privacy, Terms and Help as well.');
row('operator', 'Shown in Privacy and Terms.', 'Empty. Privacy and Terms say that no name is published. Some countries require one.'); row('email', 'Shown on Help, Security, Privacy and Terms.', 'Empty. Visitors cannot write to you.');
if (!contact) console.log('\nThere is no security.txt, because there is no contact to put in it.');
if (site.base && new URL(site.base).pathname !== '/') notes.push('The site sits in a folder of the domain. Search engines read robots.txt only at the top of a domain, so submit sitemap.xml to them by hand.');
if (notes.length) console.log(`\nLook at this:\n${notes.map(x => `  - ${x}`).join('\n')}`);
console.log('\nNext: node tools/check.mjs');
