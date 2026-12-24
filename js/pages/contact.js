// Shows the operator and the contact address from config.js, or a plain sentence when they are empty.
import { h } from '../ui.js';
const s = window.SITE ?? {}, mail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.email ?? '') ? s.email : '', web = /^https:\/\//.test(s.github ?? '') ? s.github : '', x = /^https:\/\//.test(s.x ?? '') ? s.x : '';
for (const e of document.querySelectorAll('[data-contact]')) {
  e.innerHTML = mail ? `Write to <a href="mailto:${h(mail)}?subject=${encodeURIComponent(e.dataset.contact)}">${h(mail)}</a>.` : web ? `No contact address is published on this site at the moment. You can reach the project through its <a href="${h(web)}" target="_blank" rel="noopener">public repository</a>. It is public, so leave out details that could put others at risk.` : x ? `No email address is published on this site at the moment. You can reach the project <a href="${h(x)}" target="_blank" rel="noopener">on X</a>. Posts are public, so leave out details that could put others at risk.` : 'No contact address is published on this site at the moment.';
}
for (const e of document.querySelectorAll('[data-operator]')) e.textContent = s.operator ? `This site is run by ${s.operator}.` : 'The operator of this site has not published a name here.';
