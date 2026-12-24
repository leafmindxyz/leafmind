// The filter. Without JavaScript the whole list is shown and the filter stays hidden.
const bar = document.querySelector('.fx-bar'), items = [...document.querySelectorAll('.grp li')], n = document.getElementById('n'); bar.hidden = false;
bar.addEventListener('click', e => {
  const b = e.target.closest('[data-f]'); if (!b) return; const f = b.dataset.f;
  for (const x of bar.querySelectorAll('[data-f]')) x.setAttribute('aria-pressed', x === b);
  for (const i of items) i.hidden = !!f && !i.dataset.k.split(' ').includes(f);
  for (const g of document.querySelectorAll('.grp')) g.hidden = !g.querySelector('li:not([hidden])');
  n.textContent = `${items.filter(i => !i.hidden).length} features`;
});
