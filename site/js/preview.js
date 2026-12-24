// Shows a page written by the AI in its closed frame. Write <iframe sandbox="allow-scripts allow-forms" data-page="...the HTML..."> and this does the rest.
// The frame loads preview.html, which has rules of its own: the page may run its own code there, while the rest of the site runs only code from its files.
const Q = 'iframe[data-page]', url = new URL('../preview.html', import.meta.url).href;
addEventListener('message', e => { if (e.data?.leafmind === 'ready') for (const f of document.querySelectorAll(Q)) if (f.contentWindow === e.source) e.source.postMessage({ page: f.dataset.page }, '*'); }); // a closed frame has no origin to name
const load = list => { for (const f of new Set(list)) f.src = url; };
new MutationObserver(l => load(l.flatMap(m => m.type === 'attributes' ? [m.target] : [...m.addedNodes].flatMap(n => n.nodeType !== 1 ? [] : n.matches(Q) ? [n] : [...n.querySelectorAll(Q)])))).observe(document, { subtree: true, childList: true, attributeFilter: ['data-page'] });
load(document.querySelectorAll(Q));
