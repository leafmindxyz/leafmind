// Questions: a filter by word and by group, and links that open one answer.
const $ = s => document.querySelector(s), box = $('#fq'), rows = [...document.querySelectorAll('#qa details')].map(el => ({ el, text: [...el.children].flatMap(x => x.matches('[hidden]') ? [] : [...x.childNodes].filter(n => !n.hidden)).map(n => n.textContent).join(' ').toLowerCase(), group: el.closest('[data-group]').dataset.group })), tabs = [...document.querySelectorAll('.seg [data-g]')];
let group = '';
function draw() {
  const words = box.value.toLowerCase().split(/\s+/).filter(Boolean); let n = 0;
  for (const r of rows) { const on = (!group || r.group === group) && words.every(w => r.text.includes(w)); r.el.hidden = !on; n += on; }
  for (const s of document.querySelectorAll('#qa section')) s.hidden = !s.querySelector('details:not([hidden])');
  for (const t of tabs) t.setAttribute('aria-pressed', t.dataset.g === group);
  $('#none').hidden = n > 0; $('#n').textContent = `${n} ${n === 1 ? 'question' : 'questions'}`;
}
function reset() { group = ''; box.value = ''; draw(); }
/** Opens the answer named in the address, for example faq.html#seal-cost. */
function jump() { const el = document.getElementById(location.hash.slice(1)); if (!el?.matches('#qa details, #qa section')) return; reset(); if (el.matches('details')) el.open = true; el.scrollIntoView(); }
box.addEventListener('input', draw); for (const t of tabs) t.addEventListener('click', () => { group = t.dataset.g; draw(); });
$('#reset').addEventListener('click', () => { reset(); box.focus(); }); addEventListener('hashchange', jump); draw(); jump();
