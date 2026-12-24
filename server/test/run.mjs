// Runs all tests: node server/test/run.mjs
// Everything is installed and built in a temporary folder, so nothing is left in the project. Set LEAFMIND_TEST to keep that folder between runs, and LEAFMIND_PART=guest or server to run one half.
import { execFileSync, spawnSync } from 'node:child_process';
import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url)), sdk = join(here, '../../site/js/vendor/anthropic.min.js'), to = process.env.LEAFMIND_TEST || join(tmpdir(), 'leafmind-ai-test');
if (!existsSync(sdk)) { console.error('The tests need the whole Leafmind project, because they use the SDK in js/vendor/.'); process.exit(1); }
mkdirSync(to, { recursive: true }); for (const f of ['src', 'test']) rmSync(join(to, f), { recursive: true, force: true });
cpSync(join(here, '../src'), join(to, 'src'), { recursive: true }); cpSync(here, join(to, 'test'), { recursive: true }); cpSync(join(here, 'package.json'), join(to, 'package.json')); cpSync(join(here, 'package-lock.json'), join(to, 'package-lock.json')); cpSync(sdk, join(to, 'test/anthropic.min.js'));
if (!existsSync(join(to, 'node_modules/miniflare'))) execFileSync('npm', ['ci', '--no-audit', '--no-fund'], { cwd: to, stdio: 'inherit' });
process.exit(spawnSync(process.execPath, ['--test', '--test-reporter=spec', ...process.argv.slice(2), ...(process.env.LEAFMIND_PART ? [process.env.LEAFMIND_PART] : ['guest', 'server']).map(x => join(to, `test/${x}.test.mjs`))], { cwd: to, stdio: 'inherit' }).status ?? 1);
