// The example page shown on product/build.html: one made-up barbershop in three versions, all working code.
const tile = c => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><path fill="#fff" d="M0 0h64v64H0z"/><g fill="none" stroke="${c}" stroke-width="3"><circle cx="0" cy="0" r="20"/><circle cx="64" cy="0" r="20"/><circle cx="0" cy="64" r="20"/><circle cx="64" cy="64" r="20"/></g><path fill="${c}" d="M32 12c5 10 10 15 20 20-10 5-15 10-20 20-5-10-10-15-20-20 10-5 15-10 20-20z"/><circle cx="32" cy="32" r="5" fill="#fff"/><path fill="${c}" d="M0 0h9L0 9zM64 0v9l-9-9zM0 64v-9l9 9zM64 64h-9l9-9z"/></svg>`)}")`;
const page = ({ c, big, hours }) => `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Rua Clara Barbers</title><meta name="viewport" content="width=device-width,initial-scale=1">
<style>
*{box-sizing:border-box;margin:0}body{font:17px/1.5 ui-sans-serif,system-ui,sans-serif;color:#1c1a17;background:#fbf8f1}
.t{height:64px;background:${tile(c)} 0 0/64px;border-bottom:6px solid ${c}}
main{max-width:1040px;margin:auto;padding:36px 24px 56px}
h1{font:600 ${big ? 'clamp(54px,12vw,118px)/.92' : 'clamp(34px,5vw,46px)/1.05'} Georgia,serif;letter-spacing:-.03em;color:${c};margin-bottom:16px}
.g{display:grid;grid-template-columns:repeat(auto-fit,minmax(270px,1fr));gap:40px 56px;margin-top:36px}
h2{font:600 24px Georgia,serif;margin-bottom:12px}
li{display:flex;gap:10px;align-items:baseline;padding:9px 0}ul{list-style:none;padding:0}li::before{content:"";order:1;flex:1;border-bottom:2px dotted #b9b0a0}li b{order:2;font-variant-numeric:tabular-nums}
.s{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin:4px 0 16px}
button{font:inherit;min-height:46px;border:2px solid ${c};background:none;color:${c};border-radius:4px;cursor:pointer}button:hover{background:${c}14}button[aria-pressed=true],.go{background:${c};color:#fff}.go{width:100%;font-weight:600}.go:hover{background:${c}e0}button:disabled{opacity:.35;cursor:default}:focus-visible{outline:3px solid #d9822b;outline-offset:2px}
p{max-width:46ch}#m{margin-top:12px;min-height:26px;font-weight:600}
</style></head><body><div class="t"></div><main>
<h1>Rua Clara Barbers</h1><p>Three chairs, no music louder than the clippers. Walk in, or pick a time below.</p>
<div class="g"><section><h2>Services</h2><ul><li>Haircut<b>€18</b></li><li>Beard trim<b>€12</b></li><li>Haircut and beard<b>€27</b></li><li>Under twelve<b>€13</b></li></ul>${hours ? '<h2 style="margin-top:26px">Opening hours</h2><ul><li>Tuesday to Friday<b>10 to 19</b></li><li>Saturday<b>9 to 16</b></li><li>Sunday, Monday<b>Closed</b></li></ul>' : ''}</section>
<section><h2>Pick a time on Saturday</h2><div class="s">${['9:00', '9:40', '10:20', '11:00', '11:40', '12:20', '14:00', '14:40', '15:20'].map((t, i) => `<button type="button" aria-pressed="false"${[1, 4, 6].includes(i) ? ' disabled' : ''}>${t}</button>`).join('')}</div><button type="button" class="go">Book this time</button><p id="m" role="status"></p></section></div></main>
<script>
let t='';const s=[...document.querySelectorAll('.s button')],m=document.getElementById('m');
for(const b of s)b.onclick=()=>{t=b.textContent;for(const x of s)x.setAttribute('aria-pressed',x===b);m.textContent=''};
document.querySelector('.go').onclick=()=>{m.textContent=t?'Held for you: Saturday at '+t+'.':'Pick a time first.'};
</script></body></html>`;
export const NAME = 'Rua Clara Barbers', BRIEF = 'A booking page for a small barbershop in Lisbon. Services, prices, and buttons to pick a time.';
export const VERSIONS = [
  { v: 1, change: '', html: page({ c: '#1f4fa3' }) },
  { v: 2, change: 'Make the title much bigger and add opening hours', html: page({ c: '#1f4fa3', big: true, hours: true }) },
  { v: 3, change: 'Use a deep green instead of the blue', html: page({ c: '#1d5c45', big: true, hours: true }) },
];
