// Privacy Shield: finds personal details with patterns, swaps them for labels, and puts them back. Text stays in this page and is never saved.
import { $, copy, h, root, start, toast } from './kit.js';
import { plural, sure } from '../ui.js';

const MAX = 200000;
/** type: [name in the list, label in the clean text]. A detail of an earlier type wins over a later one. */
const TYPES = { link: ['Links with a password', 'LINK'], key: ['Passwords, API keys and tokens', 'KEY'], secret: ['Private keys and hashes', 'SECRET'], wallet: ['Wallet addresses', 'WALLET'], iban: ['Bank accounts (IBAN)', 'IBAN'], card: ['Payment cards', 'CARD'], email: ['Email addresses', 'EMAIL'], birth: ['Dates of birth', 'BIRTH DATE'], ip: ['IP addresses', 'IP'], phone: ['Phone numbers', 'PHONE'], word: ['Your own words', 'PRIVATE'] };
const LABEL = { ...Object.fromEntries(Object.entries(TYPES).map(([k, v]) => [k, v[1]])), seed: 'RECOVERY PHRASE' }, ORDER = ['seed', ...Object.keys(TYPES)];

/* ---------- Finding ---------- */
const digits = s => s.replace(/\D/g, '');
const luhn = d => [...d].reverse().reduce((n, c, i) => { let x = +c; if (i % 2 && (x *= 2) > 9) x -= 9; return n + x; }, 0) % 10 === 0;
const IBAN = Object.fromEntries('AD24AE23AL28AT20AZ28BA20BE16BG22BH22BR29BY28CH21CR22CY28CZ24DE22DK18DO28EE20EG29ES24FI18FO18FR27GB22GE22GI23GL18GR27GT28HR21HU28IE22IL23IQ23IS26IT27JO30KW30KZ20LB28LC32LI21LT20LU20LV21LY25MC27MD24ME22MK19MR27MT31MU30NL18NO15PK24PL28PS29PT25QA29RO24RS22SA24SC31SD18SE24SI19SK24SM27ST25SV28TL23TN24TR26UA29VA22VG24XK20'.match(/.{4}/g).map(x => [x.slice(0, 2), +x.slice(2)]));
const mod97 = s => [...(s.slice(4) + s.slice(0, 4))].reduce((n, c) => { const v = parseInt(c, 36); return (n * (v > 9 ? 100 : 10) + v) % 97; }, 0) === 1;
const B58 = '123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz';
/** How many bytes a base58 text holds: 32 for a Solana address, 25 for an older Bitcoin one. */
const b58 = s => { let n = 0n; for (const c of s) n = n * 58n + BigInt(B58.indexOf(c)); let len = s.match(/^1*/)[0].length; for (; n; n >>= 8n) len++; return len; };
const mixed = s => /[a-z]/.test(s) && /[A-Z]/.test(s) && /\d/.test(s);
const isDate = s => /^(?:\d{1,2}[-./ ]\d{1,2}[-./ ](?:19|20)\d\d|(?:19|20)\d\d[-./ ]\d{1,2}[-./ ]\d{1,2})(?!\d)/.test(s);
const isPhone = s => { const d = digits(s); return d.length > 6 && d.length < 16 && new Set(d).size > 2 && !isDate(s); };
const MONTH = '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*', DAY = '\\d{1,2}(?:st|nd|rd|th)?';

/** [type, pattern, test]. A group named v marks the part to hide. */
const RULES = [
  ['link', /\b[a-z][a-z0-9+.-]{1,20}:\/\/[^\s\/<>"']{1,300}@[^\s<>"')\]]*[^\s<>"')\].,;:!?]/gi],
  ['key', /-----BEGIN [A-Z ]*PRIVATE KEY-----[\s\S]*?-----END [A-Z ]*PRIVATE KEY-----/g],
  ['key', /(?<![\w-])(?:sk-[\w-]{16,}|[spr]k_(?:live|test)_\w{10,}|gh[pousr]_[A-Za-z0-9]{20,}|github_pat_\w{20,}|glpat-[\w-]{16,}|xox[abeprs]-[\w-]{10,}|(?:AKIA|ASIA)[0-9A-Z]{16}(?!\w)|AIza[\w-]{35}|eyJ[\w-]{8,}\.[\w-]{8,}\.[\w-]*)/g],
  ['key', /\bbearer\s+(?<v>[\w.~+\/=-]{16,})/gi],
  ['secret', /(?<![0-9a-z])(?:0x)?[0-9a-f]{64}(?![0-9a-z])/gi],
  ['secret', /(?<![0-9A-Za-z])[1-9A-HJ-NP-Za-km-z]{86,88}(?![0-9A-Za-z])/g, s => mixed(s) && b58(s) === 64],
  ['wallet', /(?<![0-9a-z])0x[0-9a-f]{40}(?![0-9a-z])/gi],
  ['wallet', /(?<![0-9A-Za-z])[1-9A-HJ-NP-Za-km-z]{26,44}(?![0-9A-Za-z])/g, s => mixed(s) && (s.length > 31 ? b58(s) === 32 : false) || /^[13]/.test(s) && s.length < 36 && mixed(s) && b58(s) === 25],
  ['wallet', /(?<![0-9A-Za-z])bc1[ac-hj-np-z02-9]{25,62}(?![0-9A-Za-z])/g],
  ['email', /[\p{L}\p{N}][\p{L}\p{N}._%+'-]{0,63}@(?:[\p{L}\p{N}](?:[\p{L}\p{N}-]{0,61}[\p{L}\p{N}])?\.){1,8}\p{L}{2,24}/gu],
  ['birth', new RegExp(`(?:\\bdate of birth|\\bbirth ?dates?|\\bbirthday|\\bborn(?: on(?: the)?)?|\\bd\\.?o\\.?b\\.?)(?: is)?["']?[\\s:=–-]{1,4}["']?(?<v>\\d{1,4}[-/. ]\\d{1,2}[-/. ]\\d{2,4}|${DAY}(?: of)?[ -]${MONTH}\\.?,?[ -]\\d{4}|${MONTH}\\.? ${DAY},? \\d{4})(?!\\d)`, 'gi')],
  ['ip', /(?<![\w.])(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|1?\d?\d)(?!\w|\.\d)/g],
  ['phone', /(?<![\w+])\+(?:1(?:[ .()\u00a0-]{0,2}\d){10}|[2-9](?:[ .()\/\u00a0-]{0,2}\d){6,14})(?!\d|[-.\/]\d)/g, isPhone],
  ['phone', /(?<![\w.,\/]|\w-)00[1-9](?:[ .()\u00a0-]{0,2}\d){8,13}(?!\d|[-.\/]\d)/g, isPhone],
  ['phone', /(?<![\w.,\/]|\w-)(?:1[ .-])?(?:\([2-9]\d\d\) ?|[2-9]\d\d[ .-])\d{3}[ .-]\d{4}(?!\w|[-.]\d)/g, isPhone],
  ['phone', /(?<![\w.,\/]|\w-)(?!0\.)\(?0(?:[ .()\u00a0-]{0,2}\d){8,12}(?!\w|[-.\/:]\d)/g, isPhone],
  ['phone', /(?<![\w.,\/]|\w-)\(?0\d{2,4}\)? ?\/ ?\d(?:[ -]?\d){4,8}(?!\w|[-.\/:]\d)/g, isPhone],
  ['phone', /\b(?:phone|telephone|tel|mobile|cell|whatsapp|fax|call me (?:at|on)|call)\b[^\d\n+(]{0,15}(?<v>[+(]?\d(?:[ .()\u00a0-]{0,2}\d){6,14})(?!\w|[-.\/:]\d)/gi, isPhone],
];
const NAMED = /(?:password|passwd|pwd|passphrase|secret|token|api[_-]?key|access[_-]?key|private[_-]?key)["']?\s*(?<sep>=>|[:=])\s*["']?(?<v>[^\s"',;&<>]{6,})/gi;

function find(text, words) {
  const hits = [], add = (type, s, value, soft) => hits.push({ type, s, e: s + value.length, value, soft });
  const each = (type, re, ok, soft) => { for (const m of text.matchAll(re)) { const v = m.groups?.v ?? m[0]; if (!ok || ok(v, m)) add(type, m.index + (m.groups?.v ? m[0].lastIndexOf(v) : 0), v, soft); } };
  for (const [type, re, ok] of RULES) each(type, re, ok);
  each('key', NAMED, (v, m) => m.groups.sep !== ':' || /\d|[^\w.]/.test(v), true);
  for (const m of text.matchAll(/(?<!\w)\d(?:[ -]?\d){12,}(?!\w)/g)) { // a card can sit next to its expiry date, so each group of digits may start or end one
    const at = [...m[0]].flatMap((c, i) => c >= '0' && c <= '9' ? [i] : []), edge = i => i === at.length || at[i] !== at[i - 1] + 1;
    for (let i = 0; i + 13 <= at.length; i++) {
      if (i && !edge(i)) continue;
      const n = [16, 15, 14, 19, 18, 17, 13].find(n => i + n <= at.length && edge(i + n) && (d => (n === 16 ? /^[2-6]/ : n < 16 && n > 13 ? /^3/ : /^[456]/).test(d) && new Set(d).size > 1 && luhn(d))(digits(m[0].slice(at[i], at[i + n - 1] + 1))));
      if (n) { add('card', m.index + at[i], m[0].slice(at[i], at[i + n - 1] + 1)); i += n - 1; }
    }
  }
  for (const m of text.matchAll(/(?<![0-9a-z])(?=(([a-z]{2})\d\d(?:[ -]?[0-9a-z]){11,30}))/gi)) {
    let n = IBAN[m[2].toUpperCase()], i = 0; if (!n) continue;
    for (; i < m[1].length && n; i++) if (/[0-9a-z]/i.test(m[1][i])) n--;
    const v = m[1].slice(0, i); if (!n && !/[0-9a-z]/i.test(text[m.index + i] ?? '') && mod97(v.replace(/[ -]/g, '').toUpperCase())) add('iban', m.index, v);
  }
  if (words.length) each('word', new RegExp(`(?<![\\p{L}\\p{N}])(?:${words.map(w => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+')).join('|')})(?![\\p{L}\\p{N}])`, 'giu'), null, true);
  return hits;
}
/** Lines or paragraphs that are nothing but 12 or 24 plain lowercase words, numbered or not. */
const seeds = text => { const found = new Map(); for (const re of [/[^\n]+/g, /[^\n]+(?:\n[^\n]+)+/g]) for (const m of text.matchAll(re)) { const v = m[0].trim(), w = v.replace(/(^|\s)\d{1,2}[.):]?\s+(?=[a-z])/g, '$1'), n = /^[a-z]{3,8}(?:\s+[a-z]{3,8})+$/.test(w) && w.split(/\s+/).length; if (n === 12 || n === 24) found.set(w.replace(/\s+/g, ' '), { s: m.index + m[0].indexOf(v), v }); } return found; };
const same = (type, v) => type === 'phone' || type === 'card' ? digits(v) : type === 'iban' ? v.replace(/[ -]/g, '').toUpperCase() : type === 'email' || type === 'word' || /^0x/i.test(v) ? v.toLowerCase().replace(/\s+/g, ' ') : v;

/** Every detail to mark, in reading order, without overlaps. */
export function scan(text, { off = new Set(), words = [], phrases = new Set() } = {}) {
  const taken = [], hits = find(text, words), found = seeds(text);
  for (const [k, { s, v }] of found) if (phrases.has(k)) hits.push({ type: 'seed', s, e: s + v.length, value: v });
  hits.sort((a, b) => !!a.soft - !!b.soft || ORDER.indexOf(a.type) - ORDER.indexOf(b.type) || b.e - b.s - (a.e - a.s) || a.s - b.s);
  const free = new Uint8Array(text.length + 1); // 0 free, 1 marked, 2 a type that is switched off
  for (const x of hits) {
    const blocked = i => free[i] === 1 || free[i] === 2 && x.type !== 'word';
    let clash = false; for (let i = x.s; i < x.e && !clash; i++) clash = blocked(i);
    if (clash && !x.soft) continue;
    for (let i = x.s; i < x.e;) { // a soft match keeps the parts that nothing else has hidden
      if (blocked(i)) { i++; continue; } let e = i; while (e < x.e && !blocked(e)) e++;
      const raw = text.slice(i, e), v = clash ? raw.trim() : raw, s = i + raw.indexOf(v); i = e;
      if (!v || clash && !/[\p{L}\p{N}]/u.test(v)) continue; free.fill(off.has(x.type) ? 2 : 1, s, s + v.length); if (!off.has(x.type)) taken.push({ type: x.type, s, e: s + v.length, value: v, key: x.type + '|' + same(x.type, v) });
    }
  }
  return { hits: taken.sort((a, b) => a.s - b.s), phrases: [...found.keys()].filter(k => !phrases.has(k)) };
}

/* ---------- The page ---------- */
const T = { text: '', words: '', answer: '', off: new Set(), keep: new Set(), phrases: new Set() };
let pins = new Map(), R = { hits: [], labels: new Map(), phrases: [] }; // pins: labels that were already handed out keep their meaning
const LABELS = /\\?\[\s*([a-z]+(?: [a-z]+)?)\s+(\d{1,5})\s*\\?\]/gi, tidy = (a, n) => `[${a.toUpperCase()} ${+n}]`;
function look() {
  const words = [...new Set(T.words.split(',').map(w => w.trim()).filter(Boolean))].sort((a, b) => b.length - a.length);
  const r = T.text.length > MAX ? { hits: [], phrases: [] } : scan(T.text, { ...T, words }), used = new Set([...pins.values()].map(p => p.label)), next = {}, labels = new Map();
  for (const m of T.text.matchAll(LABELS)) used.add(tidy(m[1], m[2])); // a label typed by the person is not reused
  for (const x of r.hits) {
    if (labels.has(x.key)) { labels.get(x.key).n++; continue; }
    let label = pins.get(x.key)?.label; if (!label) { do label = `[${LABEL[x.type]} ${next[x.type] = (next[x.type] ?? 0) + 1}]`; while (used.has(label)); used.add(label); }
    labels.set(x.key, { label, value: x.value, type: x.type, n: 1 });
  }
  R = { ...r, labels };
}
const pieces = (plain, mark) => { let at = 0, out = ''; for (const x of R.hits) { out += plain(T.text.slice(at, x.s)) + mark(x); at = x.e; } return out + plain(T.text.slice(at)); };
const clean = () => { clearTimeout(wait); draw(); for (const [k, v] of R.labels) pins.set(k, { label: v.label, value: pins.get(k)?.value ?? v.value }); return pieces(s => s, x => T.keep.has(x.key) ? x.value : R.labels.get(x.key).label); };
const known = () => new Map([...R.labels.values(), ...pins.values()].map(x => [x.label, x.value]));
const back = (plain, real) => { const map = known(); let at = 0, out = ''; for (const m of T.answer.matchAll(LABELS)) { const v = map.get(tidy(m[1], m[2])); out += plain(T.answer.slice(at, m.index)) + (v == null ? plain(m[0]) : real(v)); at = m.index + m[0].length; } return out + plain(T.answer.slice(at)); };

const summary = () => {
  if (!T.text.trim()) return ''; if (T.text.length > MAX) return `<span class="bad">This text has ${T.text.length.toLocaleString('en')} characters. The limit is ${MAX.toLocaleString('en')}, so split it into parts.</span>`;
  const kept = [...R.labels.keys()].filter(k => T.keep.has(k)).length, n = R.labels.size;
  return n ? `${plural(n - kept, 'detail')} hidden${kept ? `, ${kept} kept` : ''}. Read the copy before you share it.` : 'No details found. Names are not found by pattern, so add them to your own words.';
};
const marked = () => !T.text.trim() ? '<span class="small">Paste a text or load the example. The clean copy appears here.</span>' : T.text.length > MAX ? '' : pieces(h, x => { const { label } = R.labels.get(x.key), kept = T.keep.has(x.key); return `<button type="button" class="hit" data-free data-act="flip" data-v="${h(x.key)}" id="hit-${x.s}" aria-pressed="${!kept}" title="${h(kept ? 'Kept as written. Click to hide it.' : x.value.slice(0, 200))}">${h(kept ? x.value : label)}</button>`; });
const rows = () => [...R.labels].map(([k, x], i) => `<li><span><b>${h(x.label)}</b> <span class="mono">${h(x.value.length > 160 ? x.value.slice(0, 160) + '…' : x.value)}</span>${x.n > 1 ? ` <span class="small">${x.n} times</span>` : ''}</span><button type="button" class="btn" data-free data-act="flip" data-v="${h(k)}" id="row-${i}" aria-label="${T.keep.has(k) ? 'Hide' : 'Keep'} ${h(x.label)}">${T.keep.has(k) ? 'Hide' : 'Keep'}</button></li>`).join('');
const warning = () => R.phrases.map((p, i) => `<div class="judge warn"><p><b>This looks like a wallet recovery phrase.</b> ${p.split(' ').length} words stand alone, starting with “${h(p.split(' ').slice(0, 2).join(' '))}”. It is not hidden yet. Anyone who reads such a phrase can take the wallet.</p><div class="row"><button type="button" class="btn" data-free data-act="phrase" data-v="${h(p)}" id="phrase-${i}">Hide the phrase</button></div></div>`).join('');

const count = t => R.hits.filter(x => x.type === t).length;
let wait;
function draw() {
  look(); const on = document.activeElement?.id, ready = !!T.text.trim() && T.text.length <= MAX, put = (i, html) => { const e = $(i); if (e.innerHTML !== html) e.innerHTML = html; };
  $('#preview').innerHTML = marked(); put('#sum', summary()); put('#warn', warning()); $('#rows').innerHTML = rows(); $('#found').hidden = !R.labels.size;
  for (const t in TYPES) $('#n-' + t).textContent = T.off.has(t) ? 'off' : count(t) || '';
  for (const b of ['#copy', '#send']) $(b).disabled = !ready;
  if (on && !document.activeElement?.id) (document.getElementById(on) ?? $('#preview')).focus({ preventScroll: true }); drawBack();
}
function drawBack() {
  const map = known(), all = [...T.answer.matchAll(LABELS)].map(m => tidy(m[1], m[2])), hit = all.filter(l => map.has(l)).length, lost = [...new Set(all.filter(l => !map.has(l) && Object.values(LABEL).includes(l.slice(1).replace(/ \d+\]$/, ''))))];
  $('#restored').innerHTML = T.answer.trim() ? back(h, v => `<mark>${h(v)}</mark>`) : `<span class="small">${map.size ? 'Paste an answer that holds the labels. The full text appears here.' : 'Clean a text above first. Then paste the answer you got.'}</span>`;
  $('#backsum').innerHTML = !T.answer.trim() ? '' : (hit ? `${plural(hit, 'label')} replaced.` : 'No label from this page is in the answer.') + (lost.length ? ` <span class="bad">${h(lost.slice(0, 5).join(', '))} ${lost.length > 1 ? 'do' : 'does'} not belong to a text cleaned on this page.</span>` : '');
  $('#copyback').disabled = !T.answer.trim();
}

const EXAMPLE = { words: 'Dana Whitfield, Harbor Lane', text: `Hi team,

please help Dana Whitfield with her refund. She wrote from dana.whitfield@example.com and can be reached at +1 202-555-0143. Date of birth: 14 March 1988. She lives at 12 Harbor Lane.

She paid with card 4242 4242 4242 4242 and wants the money on GB82 WEST 1234 5698 7654 32. Her second payment came from 0x1111222233334444555566667777888899990000.

Log: login from 203.0.113.24, Authorization: Bearer example0000token1111value
Dana Whitfield asked us to confirm to dana.whitfield@example.com by Friday 2030-01-18.` };
const label = (i, t) => `<label for="${i}">${t}</label>`;
start({
  view: () => `<div class="two shield"><div>${label('text', 'Your text')}<textarea id="text" spellcheck="false" autocomplete="off" placeholder="Paste a message, contract or log">${h(T.text)}</textarea><div class="row"><button type="button" class="link" data-act="example" id="example">Load an example</button><button type="button" class="link" data-act="clear" id="clear">Clear everything</button></div>
    ${label('words', 'Your own words to hide')}<input type="text" id="words" autocomplete="off" spellcheck="false" aria-describedby="wordsnote" placeholder="Names, places, a project" value="${h(T.words)}"><p class="small" id="wordsnote">Separate them with commas. Whole words only, in any letter case.</p>
    <fieldset><legend>What to hide</legend><div class="types">${Object.entries(TYPES).map(([t, [n]]) => `<label class="switch"><input type="checkbox" id="t-${t}" ${T.off.has(t) ? '' : 'checked'}><span>${n}</span><b id="n-${t}"></b></label>`).join('')}</div></fieldset></div>
  <div><h3 id="ptitle">Clean copy</h3><p class="small" id="sum" role="status"></p><div id="preview" class="paper" data-scroll tabindex="0" role="region" aria-labelledby="ptitle"></div><p class="small">Click a marked detail to keep it. Click again to hide it.</p><div id="warn"></div>
    <div class="row act"><button type="button" class="btn go" data-act="copy" id="copy">Copy the clean text</button><button type="button" class="btn" data-act="send" id="send">Send to assistant</button></div><p class="small">The assistant opens in a new tab, so this page can still put the details back.</p>
    <details class="ver" id="found" hidden><summary>List of what was found</summary><ul class="list" id="rows"></ul></details></div></div>
  <div class="pad back-in"><h3>Put the details back</h3><p class="small">Keep this page open. The real details are not saved, so they are gone when you close it.</p><div class="cols2"><div>${label('answer', 'Answer with labels')}<textarea id="answer" spellcheck="false" autocomplete="off" placeholder="Paste the answer here">${h(T.answer)}</textarea></div><div><h4 id="rtitle">Answer with the real details</h4><div id="restored" class="paper" data-scroll tabindex="0" role="region" aria-labelledby="rtitle"></div></div></div>
    <div class="row act"><button type="button" class="btn" data-act="copyBack" id="copyback">Copy the full answer</button><p class="small" id="backsum" role="status"></p></div><p class="small">A label brings back the detail as it was first written.</p></div>`,
  painted: draw,
  input: e => { const { id, value } = e.target; if (id === 'answer') { T.answer = value; drawBack(); } else if (id === 'text' || id === 'words') { T[id] = value; clearTimeout(wait); wait = setTimeout(draw, T.text.length > 20000 ? 250 : 40); } },
  change: e => { const t = e.target.id.match(/^t-(.+)/)?.[1]; if (t) { T.off[e.target.checked ? 'delete' : 'add'](t); draw(); } },
  acts: {
    flip: k => { T.keep[T.keep.has(k) ? 'delete' : 'add'](k); draw(); },
    phrase: p => { T.phrases.add(p); draw(); },
    copy: () => copy(clean()),
    copyBack: () => copy(back(s => s, v => v)),
    send: () => {
      const text = clean(); let tab = null;
      try { sessionStorage.setItem('leafmind-draft', text); tab = window.open('../app.html#assistant', '_blank'); if (tab) sessionStorage.removeItem('leafmind-draft'); } catch { /* handled below */ } // the new tab gets its own copy of the draft
      if (!tab) toast('The browser blocked the new tab. Copy the clean text and paste it into the assistant.');
    },
    example: async () => { if (T.text.trim() && !await sure('Replace your text with the example?', 'Replace it')) return; reset(EXAMPLE); },
    clear: async () => { if ((T.text || T.answer || T.words) && !await sure('Clear both texts? The real details behind the labels are forgotten too.', 'Clear everything')) return; reset(); $('#text').focus(); },
  },
});
function reset({ text = '', words = '' } = {}) { clearTimeout(wait); Object.assign(T, { text, words, answer: '' }); T.keep.clear(); T.phrases.clear(); pins = new Map(); for (const i of ['text', 'words', 'answer']) $('#' + i, root).value = T[i]; draw(); }
