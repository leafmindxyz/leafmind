// Builds js/vendor/privy/ from main.js. Only needed after a change in main.js or a new Privy version:
//   node tools/privy/build.mjs
// It installs the exact versions from package-lock.json in a temporary folder and removes it afterwards.
import { execFileSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { tmpdir } from 'node:os';
import { dirname, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gzipSync } from 'node:zlib';

const here = dirname(fileURLToPath(import.meta.url)), to = join(here, '../../site/js/vendor/privy'), dir = mkdtempSync(join(tmpdir(), 'leafmind-privy-'));
for (const f of ['main.js', 'package.json', 'package-lock.json']) cpSync(join(here, f), join(dir, f));
execFileSync('npm', ['ci', '--ignore-scripts', '--no-audit', '--no-fund', '--loglevel=error'], { cwd: dir, stdio: 'inherit', shell: process.platform === 'win32' });

/** Parts of Privy that Leafmind does not use: Solana, payments, bank transfers, cards, Farcaster, Telegram, passkeys and the Base Account. Each becomes an empty module. */
const DROP = /^(@coinbase\/|@solana\/|@solana-program\/|@farcaster\/|@stripe\/|@x402\/|@base-org\/account|@reown\/appkit|permissionless|@abstract-foundation\/)/;
const SCREENS = /\/(AddFunds|AwaitingEvmToSol|AwaitingSolToEvm|AwaitingExternalEthereum|CoinbaseOnramp|ConnectLedger|DepositAddress|Farcaster|FiatOnramp|FundSolWallet|FundWithBank|Funding|ManualTransfer|Moonpay|StandardSignAndSend|TelegramAuth|TmmfScreen|TransferFromWallet)[A-Za-z0-9]*-[\w-]+\.mjs$/;
const lean = { name: 'lean', setup(b) {
  b.onResolve({ filter: DROP }, a => ({ path: a.path.replace(/\.mjs$/, ''), namespace: 'none' })); b.onResolve({ filter: SCREENS }, a => a.kind === 'dynamic-import' ? { path: a.path.replace(/\.mjs$/, ''), namespace: 'none' } : undefined);
  b.onLoad({ filter: /.*/, namespace: 'none' }, () => ({ contents: 'module.exports = {};', loader: 'js' }));
} };
const { build } = createRequire(join(dir, 'x.js'))('esbuild');
rmSync(to, { recursive: true, force: true }); mkdirSync(to, { recursive: true });
const { metafile } = await build({
  absWorkingDir: dir, entryPoints: [join(dir, 'main.js')], outdir: to, bundle: true, splitting: true, format: 'esm', platform: 'browser', target: ['chrome110', 'firefox115', 'safari16'], minify: true, legalComments: 'none', metafile: true, plugins: [lean], charset: 'utf8',
  entryNames: 'privy', chunkNames: 'part-[hash]', define: { 'process.env.NODE_ENV': '"production"', 'process.env': '{}', global: 'globalThis' }, logLevel: 'warning', treeShaking: true,
});
writeFileSync(join(dir, 'meta.json'), JSON.stringify(metafile));

/* The licence of every package that ended up in the files. */
const used = new Map(); for (const o of Object.values(metafile.outputs)) for (const [f, { bytesInOutput: n }] of Object.entries(o.inputs)) { const m = /^(.*node_modules\/(@[^/]+\/[^/]+|[^/]+))\//.exec(f); if (n && m) used.set(m[1], m[2]); }
const seen = new Map(); for (const [path, name] of used) { let p = join(dir, path); const j = JSON.parse(readFileSync(join(p, 'package.json'), 'utf8')), file = readdirSync(p).find(f => /^(licen[cs]e|copying)/i.test(f) && statSync(join(p, f)).isFile()), key = `${name} ${j.version}`; if (!seen.has(key)) seen.set(key, { licence: typeof j.license === 'string' ? j.license : j.license?.type ?? '?', text: file ? readFileSync(join(p, file), 'utf8').trim() : '', by: j.author?.name ?? j.author ?? '', url: (j.repository?.url ?? j.repository ?? j.homepage ?? '').toString().replace(/^git\+|\.git$/g, '') }); }
const texts = new Map(); for (const [k, v] of [...seen].sort(([a], [b]) => a.localeCompare(b))) { const t = v.text || `Licence: ${v.licence}. The package comes without a licence file.${v.by ? ` Author: ${v.by}.` : ''} ${v.url}`; texts.set(t, [...texts.get(t) ?? [], `${k} (${v.licence})`]); }
writeFileSync(join(to, 'LICENSES.txt'), `Everything that is built into js/vendor/privy/, written by tools/privy/build.mjs.\nPortions © 2025 Reown, Inc. All Rights Reserved.\n\n${[...texts].map(([t, l]) => `==== ${l.join('\n==== ')}\n${t}`).join('\n\n')}\n`);

let all = 0, zip = 0; const files = readdirSync(to).filter(f => f.endsWith('.js')); for (const f of files) { const b = readFileSync(join(to, f)); all += b.length; zip += gzipSync(b).length; }
console.log(`${files.length} files, ${(all / 1e6).toFixed(2)} MB, ${(zip / 1e6).toFixed(2)} MB compressed, ${seen.size} packages. First load: ${load(metafile)}`);
function load(m) { const q = [Object.keys(m.outputs).find(k => k.endsWith('privy.js'))], s = new Set(q); let n = 0, z = 0; for (const f of q) { const b = readFileSync(join(dir, f)); n += b.length; z += gzipSync(b).length; for (const i of m.outputs[f].imports) if (i.kind === 'import-statement' && !i.external && !s.has(i.path)) { s.add(i.path); q.push(i.path); } } return `${s.size} files, ${(n / 1e6).toFixed(2)} MB, ${(z / 1e6).toFixed(2)} MB compressed`; }
if (process.env.KEEP) console.log(`Kept: ${relative(process.cwd(), dir) || dir}`); else rmSync(dir, { recursive: true, force: true });
if (!existsSync(join(to, 'privy.js'))) process.exit(1);
