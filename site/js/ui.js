// Small helpers every screen uses.
export const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
export const plural = (n, w) => `${n} ${n === 1 ? w : w.endsWith('try') ? w.slice(0, -1) + 'ies' : w + 's'}`;
export const when = t => new Date(t).toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'UTC' }) + ' UTC';
export const short = a => `${a.slice(0, 6)}…${a.slice(-4)}`;
let hooked = false; const PLAIN = { USE_PROFILES: { html: true }, ALLOW_DATA_ATTR: false, ALLOW_ARIA_ATTR: false, FORBID_TAGS: ['img', 'picture', 'source', 'video', 'audio', 'track', 'map', 'area', 'style', 'form', 'input', 'button', 'select', 'textarea', 'dialog'], FORBID_ATTR: ['style', 'class', 'id', 'name', 'src', 'srcset', 'background', 'poster', 'role', 'tabindex', 'popover', 'target'] };
/** Markdown from a model or a file as safe HTML: nothing loads by itself, nothing can press the app's buttons, and web links open in a new tab. */
export const md = s => {
  if (!hooked) { hooked = true; DOMPurify.addHook('afterSanitizeAttributes', e => { if (e.nodeName !== 'A') return; if (/^(https?|mailto):/i.test(e.getAttribute('href') ?? '')) { e.setAttribute('target', '_blank'); e.setAttribute('rel', 'noopener noreferrer'); } else e.removeAttribute('href'); }); }
  let t; try { t = marked.parse(String(s ?? '')); } catch { t = `<p>${h(s)}</p>`; } return DOMPurify.sanitize(t, PLAIN);
};
export const title = (a, b, lead) => `<h1>${a} <em>${b}</em></h1><p class="lead">${lead}</p>`;

let off; export function toast(t) { const e = document.getElementById('toast'); e.textContent = t; e.classList.add('on'); clearTimeout(off); off = setTimeout(() => e.classList.remove('on'), 3200); }
export function download(name, data, type = 'application/json') { const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([data], { type })), download: name }); document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 60000); }
/** A question with a yes and a no, inside the page. */
export const sure = (text, yes, more = '') => new Promise(done => {
  const d = document.createElement('dialog'); d.className = 'wallets ask-first'; d.setAttribute('aria-labelledby', 'sure-h'); let ok = false;
  d.innerHTML = `<h2 id="sure-h">${h(text)}</h2>${more && `<p class="small" style="margin-top:10px">${h(more)}</p>`}<div class="row"><button class="btn go" type="button" data-y>${h(yes)}</button><button class="btn" type="button" autofocus>Cancel</button></div>`;
  d.onclick = e => { const b = e.target.closest('button'); if (b) { ok = 'y' in b.dataset; d.close(); } }; d.onclose = () => { d.remove(); done(ok); }; document.body.append(d); d.showModal();
});
/** Shrinks a picture and returns it as base64 JPEG. */
export async function jpeg(f, max) {
  const b = await createImageBitmap(f).catch(() => { throw new Error('This browser cannot open that picture. Try a JPEG or PNG file.'); }), k = Math.min(1, max / Math.max(b.width, b.height)), c = Object.assign(document.createElement('canvas'), { width: b.width * k, height: b.height * k }), x = c.getContext('2d');
  x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.drawImage(b, 0, 0, c.width, c.height); return c.toDataURL('image/jpeg', .88).split(',')[1];
}
