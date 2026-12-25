// The only file you need to edit to launch. Leave a value empty until you have it.
// Keep the quotes and the comma. After each change, run: node tools/launch.mjs
window.SITE = {
  domain: 'leafmind.xyz',   // your web address, for example example.com
  x: 'https://x.com/leafmindxyz',  // full link to your X profile, for example https://x.com/yourname
  github: 'https://github.com/leafmindxyz/leafmind',   // full link to your repository, for example https://github.com/you/leafmind
  ca: '0x293d7F2a9B9281ACb91f131a65c65da07Aa2cccc',       // token contract address, 0x followed by 40 characters
  api: 'https://leafmind.leafmindxyz.workers.dev',      // address of the server that gives visitors free AI (server/), for example https://leafmind.your-name.workers.dev. No slash at the end. Empty: everybody needs an own Claude key
  privy: 'cmy14elze02gs0hldbzczo8qk', // app ID of Privy, which opens the wallet window. It is public. Empty: Leafmind shows its own list of wallets. Never put the app secret here
  operator: '', // the person or company that runs this site, shown in Privacy and Terms
  email: '',    // public contact address, shown on Help, Privacy and Terms
};
