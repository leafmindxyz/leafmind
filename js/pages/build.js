// The example and the sealed-frame test on product/build.html. sealed() is the app's own function.
import { sealed } from '../engine.js';
import { h } from '../ui.js';
import '../preview.js';
import { BRIEF, NAME, VERSIONS } from './build-example.js';

const $ = i => document.getElementById(i), SIZES = [['375px', 'Phone'], ['768px', 'Tablet'], ['100%', 'Desktop']]; let at = 1, size = '100%';
const frame = Object.assign(document.createElement('iframe'), { title: `Preview of ${NAME}` }); frame.setAttribute('sandbox', 'allow-scripts allow-forms'); $('view').append(frame);
const press = (box, fn) => { for (const b of box.children) b.ariaPressed = fn(b); };
$('vers').innerHTML = VERSIONS.map(v => `<button type="button" data-v="${v.v}">Version ${v.v}</button>`).join(''); $('sizes').innerHTML = SIZES.map(([w, n]) => `<button type="button" data-w="${w}">${n}</button>`).join('');
function show() { const v = VERSIONS[at - 1]; frame.dataset.page = sealed(v.html); $('said').innerHTML = `<b>${v.change ? 'Change something' : 'What should it be?'}</b> ${h(v.change || BRIEF)}`; press($('vers'), b => +b.dataset.v === at); }
function fit() { frame.style.width = size; press($('sizes'), b => b.dataset.w === size); }
$('vers').onclick = e => { const b = e.target.closest('button'); if (b) { at = +b.dataset.v; show(); } }; $('sizes').onclick = e => { const b = e.target.closest('button'); if (b) { size = b.dataset.w; fit(); } };
show(); fit();

/* Tries six things from inside the frame and reports what happened. Nothing leaves the browser: the frame's own policy stops it first. */
const PROBE = `<!doctype html><html><head></head><body><iframe name="out"></iframe><form action="https://example.com/" target="out"></form><script>
const r={js:true},tell=(k,p)=>Promise.race([p,new Promise(d=>setTimeout(d,2500,false))]).then(v=>{r[k]=v});
const safe=f=>{try{return !!f()}catch{return false}};
r.parent=safe(()=>parent.document.title);r.store=safe(()=>localStorage);
const sent=new Promise(d=>{document.addEventListener("securitypolicyviolation",e=>/form-action/.test(e.violatedDirective)&&d(false))});try{document.forms[0].submit()}catch{}
const im=new Image();Promise.all([tell("form",Promise.race([sent,new Promise(d=>setTimeout(d,1500,true))])),tell("net",fetch('https://example.com/',{mode:'no-cors'}).then(()=>true,()=>false)),tell('img',new Promise(d=>{im.onload=()=>d(true);im.onerror=()=>d(false);im.src='https://example.com/a.png'}))]).then(()=>parent.postMessage(r,'*'));
</script></body></html>`;
let probe = null, late = 0;
const end = t => { clearTimeout(late); $('test').disabled = false; $('tnote').textContent = t; probe?.remove(); probe = null; };
addEventListener('message', e => {
  if (!probe || e.source !== probe.contentWindow || e.data?.leafmind) return; const r = e.data; let odd = 0;
  for (const tr of $('tries').rows) { const k = tr.dataset.k, got = r[k] === true, td = tr.cells[1]; td.textContent = got ? 'Allowed' : 'Blocked'; td.className = 'live'; if (got !== (k === 'js')) odd++; }
  end(odd ? 'Your browser let something through that we expected it to block. Treat previews with care here.' : 'Tested just now in your browser. Its scripts ran and the other five attempts were stopped.');
});
$('test').onclick = () => { $('test').disabled = true; $('tnote').textContent = 'Trying'; probe = document.createElement('iframe'); probe.title = 'Test frame'; probe.ariaHidden = 'true'; probe.tabIndex = -1; probe.setAttribute('sandbox', 'allow-scripts allow-forms'); probe.dataset.page = sealed(PROBE); $('box').append(probe); late = setTimeout(() => end('The test gave no answer in this browser.'), 5000); };
