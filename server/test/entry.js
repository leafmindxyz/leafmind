// The real server with two things replaced for the tests: the clock, and the address of the Claude API. The counter can be told to fail, to tidy up at once and to show its rows.
import worker from '../src/index.js';
import { Ledger as Real } from '../src/index.js';
export { Relay } from '../src/index.js';
let broken = ''; // the name of a method of the ledger that fails
export class Ledger extends Real { constructor(ctx, env) { super(ctx, env); const set = ctx.storage.setAlarm.bind(ctx.storage); ctx.storage.setAlarm = at => { this.set = at; return set(at - shift); }; } reserve(a) { if (broken === 'reserve') throw new Error('storage'); const r = super.reserve(a); if (broken === 'after') throw new Error('storage'); return r; } settle(...a) { if (broken === 'settle') throw new Error('storage'); return super.settle(...a); } tidy() { this.alarm(); return this.rowsNow(); } rowsNow() { return { spent: this.sql.exec('SELECT * FROM spent').toArray(), hold: this.sql.exec('SELECT * FROM hold').toArray(), alarm: this.set }; } }
let shift = 0; const now = Date.now.bind(Date), real = globalThis.fetch.bind(globalThis);
Date.now = () => now() + shift;
export default {
  fetch(request, env, ctx) {
    globalThis.fetch = (url, init) => real(String(url).replace('https://api.anthropic.com', env.FAKE_CLAUDE), init);
    const u = new URL(request.url); if (u.pathname === '/__clock') { shift = Number(u.searchParams.get('shift')); return new Response('ok'); }
    if (u.pathname === '/__break') { broken = u.searchParams.get('what') ?? ''; return new Response('ok'); }
    const db = env.LEDGER.get(env.LEDGER.idFromName('leafmind')); if (u.pathname === '/__tidy') return db.tidy().then(x => Response.json(x)); if (u.pathname === '/__rows') return db.rowsNow().then(x => Response.json(x));
    return worker.fetch(request, env, ctx);
  },
};
