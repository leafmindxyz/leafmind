// One object for each visitor that checks a request, has its cost set aside and passes the answer on. It stores nothing.
import { DurableObject } from 'cloudflare:workers';
import { limits, worst } from './settings.js';
import { answer, stop } from './errors.js';
import { look } from './chain.js';
import { readBody, check } from './request.js';
import { count, relay } from './claude.js';
import { midnight, nextMonth } from './ledger.js';

export class Relay extends DurableObject {
  ledger() { return this.env.LEDGER.get(this.env.LEDGER.idFromName('leafmind')); }
  /** `s`: the settings as the Worker sees them, because an object that is in use may keep old ones for some minutes after a change. */
  async ask(q) { try { return await this.run(q); } catch (e) { return answer(e); } }
  async run({ s, who, wallet, betas, ip, body: stream }) {
    const { body, bytes } = await readBody(stream, s.maxBody), { bound, searches } = check(body, bytes, s);
    const id = crypto.randomUUID(), need = worst(body.model, Math.min(bound, s.maxIn), body.max_tokens, searches), db = this.ledger();
    const ask = { id, who, ip, need, ...limits(s) };
    let said = await db.reserve(ask);
    if (said === 'recheck') { const ok = await look(s, wallet, who.w, db); said = await db.reserve({ ...ask, again: true, late: !ok }); if (said === 'recheck') said = 'chain'; }
    if (said === 'network_used') stop('allowance_used', 'What is left of the free AI for your network today does not cover this request. It starts again at 00:00 UTC. Your own Claude key works as always.', { resets_at: midnight() });
    if (said !== 'ok') stop(said, undefined, /used|closed/.test(said) ? { resets_at: said === 'closed_month' ? nextMonth() : midnight() } : undefined);
    const settle = async amount => { for (let i = 0; i < 3; i++) try { return await this.ledger().settle(id, amount); } catch { await new Promise(ok => setTimeout(ok, 200 << i)); } }; // if this never works, the full amount stays spent
    if (bound > s.maxIn) { // a long request: ask for its exact length before it costs anything
      try { if (await count(s, body, betas) * 1.02 + 100 > s.maxIn) stop('too_long'); } catch (e) { await settle(0); throw e; }
    }
    return relay(s, { ...body, metadata: { user_id: who.w } }, betas, p => this.ctx.waitUntil(p), settle);
  }
}
