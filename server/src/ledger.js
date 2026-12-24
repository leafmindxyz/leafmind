// One object that counts. Everything here runs without a pause between reading and writing, so requests that arrive together cannot spend the same money twice.
import { DurableObject } from 'cloudflare:workers';
import { secp256k1 } from '@noble/curves/secp256k1.js';
import { keccak_256 } from '@noble/hashes/sha3.js';
import { hexToBytes } from '@noble/hashes/utils.js';
import { toHex } from './session.js';

const MINUTE = 60_000, DAY = 86_400_000, GRACE = 6 * 3600_000, LOST = 15 * MINUTE, TIDY = 20 * MINUTE; // TIDY: when after 00:00 UTC the last request of the day before is surely over
export const dayOf = t => new Date(t).toISOString().slice(0, 10);
export const midnight = () => new Date(Date.parse(dayOf(Date.now())) + 86_400_000).toISOString(), nextMonth = () => { const d = new Date(Date.now()); return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1)).toISOString(); };

/** Amounts are nano-dollars. `held` is money set aside for requests that still run; it counts as spent until the real cost is known. */
export class Ledger extends DurableObject {
  constructor(ctx, env) {
    super(ctx, env); this.sql = ctx.storage.sql; this.hits = new Map();
    this.sql.exec(`CREATE TABLE IF NOT EXISTS spent (k TEXT PRIMARY KEY, day TEXT, used INTEGER, held INTEGER) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS hold (id TEXT PRIMARY KEY, ks TEXT, day TEXT, amount INTEGER, at INTEGER) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS holder (w TEXT PRIMARY KEY, cap INTEGER, at INTEGER, short TEXT, till INTEGER) WITHOUT ROWID;
      CREATE TABLE IF NOT EXISTS nonce (n TEXT PRIMARY KEY, until INTEGER) WITHOUT ROWID;`);
  }
  one(q, ...a) { return this.sql.exec(q, ...a).toArray()[0]; }
  spent(k) { return this.one('SELECT used, held FROM spent WHERE k = ?', k) ?? { used: 0, held: 0 }; }
  add(k, day, used, held) { this.sql.exec('INSERT INTO spent VALUES (?, ?, ?, ?) ON CONFLICT (k) DO UPDATE SET used = used + excluded.used, held = held + excluded.held', k, day, used, held); }
  /** Counts in memory only. True: too many in this minute. */
  tooMany(k, most) {
    const m = Math.floor(Date.now() / MINUTE); if (this.minute !== m) { this.minute = m; this.hits.clear(); }
    const n = (this.hits.get(k) ?? 0) + 1; this.hits.set(k, n); return n > most;
  }

  limit(k, most) { return this.tooMany(k, most); }
  /** Counts a new guest of a network address. False: too many today. */
  guest(a, most) { const day = dayOf(Date.now()), k = `n:${a}:${day}`; if (this.spent(k).used >= most) return false; this.add(k, day, 1, 0); this.later(); return true; }
  /** An ordinary wallet: the signature names the address by itself. This runs here because a Worker on the free plan has little computing time. */
  signed(wallet, hash, signature) {
    if (signature.length !== 132) return false;
    try { const b = hexToBytes(signature.slice(2)), v = b[64] % 27; if (v > 1) return false; const key = secp256k1.Point.fromBytes(secp256k1.recoverPublicKey(Uint8Array.from([v, ...b.subarray(0, 64)]), hexToBytes(hash.slice(2)), { prehash: false })).toBytes(false); return '0x' + toHex(keccak_256(key.subarray(1))).slice(24) === wallet; } catch { return false; }
  }
  /** True only the first time. */
  use(nonce, until) {
    this.sql.exec('DELETE FROM nonce WHERE until < ?', Date.now()); return this.sql.exec('INSERT OR IGNORE INTO nonce VALUES (?, ?)', nonce, until).rowsWritten > 0;
  }

  /** Notes a reading of the balance. A wallet that once had too few tokens cannot count before the holding time has passed since then, whatever later readings find. So asking again and again does not help to slip through. */
  setHolder(w, tiers, hold) {
    const now = Date.now(), was = JSON.parse(this.one('SELECT short FROM holder WHERE w = ?', w)?.short ?? '{}'), short = {}; let cap = 0;
    for (const { key, cap: usd, ago } of tiers) { const till = Math.max(was[key] ?? 0, ago === null ? 0 : now - ago + hold); if (till > now) short[key] = till; if (till <= now && ago === null) cap = Math.max(cap, usd); }
    this.sql.exec('INSERT OR REPLACE INTO holder VALUES (?, ?, ?, ?, ?)', w, cap, now, JSON.stringify(short), Math.max(now, ...Object.values(short)));
  }
  /** The last known allowance of a wallet, or null when the balance must be read again. `late`: Base cannot be reached, so an older reading counts too. */
  holder(w, recheck, late) { const h = this.one('SELECT cap, at FROM holder WHERE w = ?', w); return h && Date.now() - h.at < (late ? GRACE : recheck) ? h.cap : null; }

  /** What a request counts against: the row, its limit, and what to say when it is full. */
  rows({ kind, w, a }, cap, s, day) {
    const all = [[`d:${day}`, s.day, 'closed_today'], [`m:${day.slice(0, 7)}`, s.month, 'closed_month']];
    return kind === 'guest' ? [[`g:${w}:${day}`, cap, 'allowance_used'], [`a:${a}:${day}`, s.free.ip, 'network_used'], [`f:${day}`, s.free.day, 'closed_today'], ...all] : [[`w:${w}:${day}`, cap, 'allowance_used'], ...all];
  }
  cap(who, s) { return who.kind === 'guest' ? s.free.own : this.holder(who.w, s.recheck, s.late); }
  /** Whether the budgets still cover an ordinary request. */
  open(who, s) { return this.rows(who, 0, s, dayOf(Date.now())).filter(r => r[2].startsWith('closed')).every(([k, max]) => this.spent(k).used + s.usual <= max); }
  view(who, s) {
    const cap = this.cap(who, s), own = this.rows(who, cap, s, dayOf(Date.now())).filter(r => r[2].endsWith('used')).map(([k, max]) => { const x = this.spent(k); return { max, spent: x.used + x.held }; });
    return { cap, spent: own[0].spent, left: Math.max(0, Math.min(...own.map(x => x.max - x.spent))), open: this.open(who, s) };
  }
  /** Sets the most a request can cost aside, or says why not. */
  reserve({ id, who, ip, need, again, ...s }) {
    if (!again && (this.tooMany('w' + who.w, s.perMinute) || this.tooMany('i' + ip, s.perMinute * (who.kind === 'guest' ? 10 : 2)))) return 'rate';
    const cap = this.cap(who, s); if (cap === null) return 'recheck'; if (!cap) return who.kind === 'guest' ? 'allowance_used' : 'not_enough'; if (need > cap) return 'too_costly';
    const now = Date.now(), day = dayOf(now); this.sweep(now, day); const rows = this.rows(who, cap, s, day);
    for (const [k, max, full] of rows) { const x = this.spent(k); if (x.used + need > max) return full; if (x.used + x.held + need > max) return 'busy'; }
    const ks = rows.map(r => r[0]); this.ctx.storage.transactionSync(() => { for (const k of ks) this.add(k, day, 0, need); this.sql.exec('INSERT INTO hold VALUES (?, ?, ?, ?, ?)', id, JSON.stringify(ks), day, need, now); }); this.later(); return 'ok'; // all or nothing, also when Cloudflare refuses to write
  }
  /** Replaces what was set aside with the real cost, on the day the request began. */
  settle(id, amount) {
    const h = this.one('SELECT ks, day, amount FROM hold WHERE id = ?', id); if (!h) return;
    this.ctx.storage.transactionSync(() => { this.sql.exec('DELETE FROM hold WHERE id = ?', id); for (const k of JSON.parse(h.ks)) this.add(k, h.day, Math.ceil(amount ?? h.amount), -h.amount); });
  }
  sweep(now, day) {
    for (const h of this.sql.exec('SELECT id FROM hold WHERE at < ?', now - LOST).toArray()) this.settle(h.id); // nobody reported the cost: the full amount stays spent
    if (this.swept === day) return; this.swept = day; this.forget(day);
    this.sql.exec("DELETE FROM spent WHERE day < ? AND k NOT LIKE 'm:%'", dayOf(now - 2 * DAY)); this.sql.exec('DELETE FROM holder WHERE at < ? AND till < ?', now - DAY, now);
  }
  /** Guests and network addresses are forgotten as soon as their day is over and nothing of it still runs. */
  forget(day) { this.sql.exec("DELETE FROM spent WHERE day < ? AND held = 0 AND substr(k, 1, 2) IN ('g:', 'a:', 'n:')", day); }
  /** Wakes this object up at the next 00:20 UTC, also when nobody comes any more. */
  later() { const at = Math.floor((Date.now() - TIDY) / DAY) * DAY + DAY + TIDY; if (this.wake !== at) { this.wake = at; this.ctx.storage.setAlarm(at).catch(() => { this.wake = 0; }); } }
  alarm() {
    const now = Date.now(), day = dayOf(now); this.wake = 0; this.sweep(now, day); this.forget(day);
    if (this.one("SELECT 1 FROM spent WHERE substr(k, 1, 2) IN ('g:', 'a:', 'n:') LIMIT 1")) this.later();
  }
}
