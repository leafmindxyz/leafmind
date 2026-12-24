import{a as v,b as l}from"./part-4NQKNXXP.js";import{e as s}from"./part-2BZSIEI4.js";import{q as x,w,y as i}from"./part-XBWHBP7K.js";import{Da as m,Ea as d,Sa as y,Xa as c}from"./part-OROGSCGF.js";import{a as z,b as I}from"./part-GUCVXVOU.js";import{u as h}from"./part-PGAAKNGB.js";import{e as f,g}from"./part-QCTMBZXS.js";g();var r=f(z(),1);var k=f(I(),1);var D=e=>{let[t,o]=(0,r.useState)("auto");return(0,r.useEffect)((()=>{let n=new ResizeObserver((a=>{o(a[0]?.contentRect.height??"auto")}));return e.current&&n.observe(e.current),()=>{e.current&&n.unobserve(e.current)}}),[e.current]),t},F=l.div`
  text-align: left;
  flex-grow: 1;
`,G=l.div`
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  flex-grow: 1;
`,W=l.div`
  display: flex;
  flex-direction: column;
  gap: 8px;

  /* for Internet Explorer, Edge */
  -ms-overflow-style: none;

  /* for Firefox */
  scrollbar-width: none;

  /* for Chrome, Safari, and Opera */
  &::-webkit-scrollbar {
    display: none;
  }
`,L=l(W)`
  ${e=>e.$colorScheme==="light"?"background: linear-gradient(var(--privy-color-background), var(--privy-color-background) 70%) bottom, linear-gradient(rgba(0, 0, 0, 0) 20%, rgba(0, 0, 0, 0.06)) bottom;":e.$colorScheme==="dark"?"background: linear-gradient(var(--privy-color-background), var(--privy-color-background) 70%) bottom, linear-gradient(rgba(255, 255, 255, 0) 20%, rgba(255, 255, 255, 0.06)) bottom;":void 0}

  background-repeat: no-repeat;
  background-size:
    100% 32px,
    100% 16px;
  background-attachment: local, scroll;
  max-height: 400px;
  overflow-y: auto;
  scrollbar-width: none;
  padding: 3px;
`,$=v`
  && {
    width: 100%;
    font-size: 16px;
    line-height: 24px;
    min-height: 56px;

    /* Tablet and Up */
    @media (min-width: 440px) {
      font-size: 14px;
    }

    display: flex;
    gap: 12px;
    align-items: center;
    color: var(--privy-color-foreground);

    padding: 10px 12px;
    border: 1px solid var(--privy-color-foreground-4) !important;
    border-radius: var(--privy-border-radius-md);
    transition: background-color 200ms ease;

    cursor: pointer;

    &:hover {
      background-color: var(--privy-color-background-2);
    }

    &:disabled {
      cursor: pointer;
      background-color: var(--privy-color-background-2);
    }
  }
`,q=l.div`
  text-align: center;
  font-size: 14px;
  margin-bottom: 24px;
`,B=l.button.attrs({className:"login-method-button"})`
  ${$}
`;l.a`
  ${$}
`;var J=l.div`
  width: 32px;
  height: 32px;
  border-radius: ${e=>e.$fullSize?"0":"4px"};
  background: ${e=>e.$fullSize?"transparent":"var(--privy-color-background-2)"};
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;

  svg {
    width: ${e=>e.$fullSize?"32px":"18px"};
    height: ${e=>e.$fullSize?"32px":"18px"};
    color: ${e=>e.$fullSize?"inherit":"var(--privy-color-icon-muted)"};
  }
`,K=l.div`
  width: 100%;
  height: 100%;
  min-height: inherit;
  display: flex;
  flex-direction: column;
  ${e=>e.$if?"display: none;":""}
`,Q=l.div`
  width: 100%;
  height: 100%;
  padding: ${e=>e.$withPadding?"64px 0px":"0px"};
`,V=l.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  margin-bottom: 32px;
  gap: 12px;
  & h3 {
    font-size: 18px;
    font-style: normal;
    font-weight: 600;
    line-height: 24px;
  }
  & p {
    max-width: 300px;
    font-size: 14px;
    font-style: normal;
    font-weight: 400;
    line-height: 20px;
  }
`;async function X(e,t,o){if(!t.shouldEnforceDefaultChainOnConnect)return;let n=Number(e.chainId.replace("eip155:",""));if(!t.chains.find((a=>a.id===n))&&(e.connectorType!=="wallet_connect_v2"||e.walletClientType!=="metamask")){o?.();try{await e.switchChain(t.defaultChain.id),e.chainId=x(h(t.defaultChain.id))}catch{w.warn("Unable to switch to default chain after connect",{chainId:t.defaultChain.id})}}}var S=(0,r.createContext)({}),Y=({children:e})=>{let t=y(),[o,n]=(0,r.useState)({});return s("login",{onComplete:({loginAccount:a})=>{a&&a.type!=="passkey"&&a.type!=="cross_app"&&(a.type!=="wallet"||a.walletClientType!=="privy")&&(i.put(b(t.id),a.type),a.type==="wallet"?(i.put(p(t.id),a.walletClientType),i.put(u(t.id),a.chainType),n({accountType:a.type,walletClientType:a.walletClientType,chainType:a.chainType})):(i.del(p(t.id)),i.del(u(t.id)),n({accountType:a.type})))}}),(0,r.useEffect)((()=>{if(!t.id)return;let a=i.get(b(t.id)),C=i.get(p(t.id)),T=i.get(u(t.id));a&&n(a==="wallet"?{accountType:a,walletClientType:C,chainType:T}:{accountType:a})}),[t.id]),(0,k.jsx)(S.Provider,{value:o,children:e})},b=e=>`privy:${e}:recent-login-method`,p=e=>`privy:${e}:recent-login-wallet-client`,u=e=>`privy:${e}:recent-login-chain-type`,Z=()=>(0,r.useContext)(S),ee=e=>{s("fundWallet",e);let{fundWallet:t}=m();return{fundWallet:({address:o,options:n})=>t(o,n)}};function te(e){let{logout:t}=(0,r.useContext)(c);return s("logout",e),{logout:t}}function ae(e){let{connectWallet:t}=(0,r.useContext)(c);return s("connectWallet",e),{connectWallet:t}}var j=d((()=>({isModalOpen:!1,resolvers:null}))),re=d((()=>({})));var ne=({address:e,client:t,appId:o})=>{let n=`${t}:${e}`;o&&i.put(O(o),n),j.setState({wallet:n})};var O=e=>`privy:${e}:active-wallet-connection`;export{D as a,F as b,G as c,L as d,q as e,B as f,J as g,K as h,Q as i,V as j,X as k,Y as l,Z as m,ee as n,te as o,ae as p,ne as q};
