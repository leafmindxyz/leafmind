// The approval step, with a prepared chat. It follows the same rules as the real one: every step needs a yes or a no.
import { h, toast } from '../ui.js';
const root = document.getElementById('demo');
const HAVE = [['Lease, 14 Quay Street', '1 page']], ASK = [
  { id: 'n1', name: 'Lease notice deadline', text: 'Written notice must reach the landlord by 30 April 2027. The lease ends on 30 June 2027.' },
  { id: 'n2', name: 'Landlord contact', text: 'Ines Duarte, ines@example.com. Prefers letters by post.' },
];
let yes = {}, done = false;
const say = () => { const kept = ASK.filter(a => yes[a.id]).map(a => a.name), left = ASK.filter(a => !yes[a.id]).map(a => a.name); return !kept.length ? 'I saved nothing. The dates are still in this chat if you need them.' : `Saved: ${kept.join(' and ')}.${left.length ? ` I did not save ${left.join(' and ')}.` : ''}`; };
function paint(focus) {
  root.innerHTML = `<div class="chat"><p class="me">Find my notice deadline and the landlord's details, and save both.</p><p class="did">Searching your documents for "lease notice landlord contact"</p>
    <p>Your lease ends on 30 June 2027, and written notice is due two months before. I found the landlord's details on the same page.</p>
    ${done ? `${ASK.map(a => `<p class="did ${yes[a.id] ? '' : 'no'}">Save "${h(a.name)}" to your documents${yes[a.id] ? '' : ' (you said no)'}</p>`).join('')}<p id="said" tabindex="-1">${h(say())}</p><p><button class="btn" type="button" data-again>Start again</button></p>`
    : `<form class="judge"><b id="q" tabindex="-1">May I do this?</b>${ASK.map(a => `<fieldset><legend>Save "${h(a.name)}" to your documents</legend><p>${h(a.text)}</p><div class="row">${[['1', 'Yes'], ['0', 'No']].map(([v, t]) => `<label class="switch"><input type="radio" name="${a.id}" value="${v}">${t}</label>`).join('')}</div></fieldset>`).join('')}<div class="row"><button class="btn go">Continue</button></div></form>`}</div>
    <div class="docs"><h3>Your documents</h3><p class="small">${done ? 'After your answer' : 'Nothing is added while it waits'}</p><ul class="list">${[...HAVE, ...(done ? ASK.filter(a => yes[a.id]).map(a => [a.name, 'New note']) : [])].map(([n, s]) => `<li class="${s === 'New note' ? 'new' : ''}"><span><b>${h(n)}</b><br><span class="small">${s}</span></span></li>`).join('')}</ul></div>`;
  if (focus) root.querySelector(done ? '#said' : '#q').focus({ preventScroll: true });
}
root.addEventListener('change', e => { yes[e.target.name] = e.target.value === '1'; });
root.addEventListener('submit', e => { e.preventDefault(); if (ASK.some(a => !(a.id in yes))) return toast('Choose yes or no for each step.'); done = true; paint(true); });
root.addEventListener('click', e => { if (e.target.closest('[data-again]')) { yes = {}; done = false; paint(true); } });
paint();
