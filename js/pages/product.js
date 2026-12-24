// Four steps as tabs. Without JavaScript all four are simply shown below each other.
const tabs = [...document.querySelectorAll('.lp-tabs [role=tab]')], panels = tabs.map(t => document.getElementById(t.getAttribute('aria-controls')));
const show = (n, focus) => { tabs.forEach((t, i) => { t.setAttribute('aria-selected', i === n); t.tabIndex = i === n ? 0 : -1; panels[i].hidden = i !== n; }); if (focus) tabs[n].focus(); };
tabs.forEach((t, i) => {
  t.addEventListener('click', () => show(i));
  t.addEventListener('keydown', e => { const n = { ArrowRight: (i + 1) % tabs.length, ArrowLeft: (i + tabs.length - 1) % tabs.length, Home: 0, End: tabs.length - 1 }[e.key]; if (n !== undefined) { e.preventDefault(); show(n, true); } });
});
show(0);
