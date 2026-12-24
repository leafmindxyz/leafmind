import{b as W}from"./part-CDCUQ2VZ.js";import{e as E}from"./part-JC5MD2HU.js";import{b as l}from"./part-4NQKNXXP.js";import{j as Q,s as O}from"./part-XBWHBP7K.js";import{Da as m,Sa as D,s as C}from"./part-OROGSCGF.js";import{a as F,b as z}from"./part-GUCVXVOU.js";import{ka as T}from"./part-PGAAKNGB.js";import{e as k,g as c}from"./part-QCTMBZXS.js";c();var v=k(F(),1);c();var g=k(F(),1);var H=({enabled:e=!0}={})=>{let{showFiatPrices:t,getUsdPriceForSol:i}=m(),[n,o]=(0,g.useState)(!0),[d,h]=(0,g.useState)(void 0),[p,y]=(0,g.useState)(void 0);return(0,g.useEffect)((()=>{(async()=>{if(t&&e)try{o(!0);let f=await i();f?y(f):h(Error("Unable to fetch SOL price"))}catch(f){h(f)}finally{o(!1)}else o(!1)})()}),[]),{solPrice:p,isSolPriceLoading:n,solPriceError:d}};function Be(e){let{tokenPrice:t,isTokenPriceLoading:i,tokenPriceError:n}=(p=>{let{showFiatPrices:y,getUsdTokenPrice:f,chains:M}=m(),[X,b]=(0,v.useState)(!0),[Y,$]=(0,v.useState)(void 0),[Z,ee]=(0,v.useState)(void 0);return(0,v.useEffect)((()=>{p||=1;let I=C(M).find((u=>u.id===Number(p)));(async()=>{if(y){if(!I)return b(!1),void $(Error(`Unable to fetch token price on chain id ${p}`));try{b(!0);let u=await f(I);u?ee(u):$(Error(`Unable to fetch token price on chain id ${I.id}`))}catch(u){$(u)}finally{b(!1)}}else b(!1)})()}),[p]),{tokenPrice:Z,isTokenPriceLoading:X,tokenPriceError:Y}})(e==="solana"?-1:e),{solPrice:o,isSolPriceLoading:d,solPriceError:h}=H({enabled:e==="solana"});return e==="solana"?{tokenPrice:o,isTokenPriceLoading:d,tokenPriceError:h}:{tokenPrice:t,isTokenPriceLoading:i,tokenPriceError:n}}c();var re=new Intl.NumberFormat(void 0,{style:"currency",currency:"USD",maximumFractionDigits:2}),ie=e=>re.format(e);var L=(e,t)=>{let i=ie(t*parseFloat(T(e)));return i==="$0.00"?"<$0.01":i},x=(e,t,i=6,n=!1)=>`${te(e,i,n)} ${t}`,te=(e,t=6,i=!1)=>{let n=parseFloat(T(e)).toFixed(t).replace(/0+$/,"").replace(/\.$/,"");return i?n:`${n==="0"?"<0.001":n}`},j=e=>e.reduce(((t,i)=>t+i),0n),N=(e,t)=>{let{chains:i}=m(),n=`https://etherscan.io/address/${t}`,o=`${O(e,i)}/address/${t}`;if(!o)return n;try{new URL(o)}catch{return n}return o};c();var r=k(z(),1);c();var s=k(z(),1);var q=({weiQuantities:e,tokenPrice:t,tokenSymbol:i})=>{let n=j(e),o=t?L(n,t):void 0,d=x(n,i);return(0,s.jsx)(R,{children:o||d})},A=({weiQuantities:e,tokenPrice:t,tokenSymbol:i})=>{let n=j(e),o=t?L(n,t):void 0,d=x(n,i);return(0,s.jsx)(R,{children:o?(0,s.jsxs)(s.Fragment,{children:[(0,s.jsx)(ne,{children:"USD"}),o==="<$0.01"?(0,s.jsxs)(le,{children:[(0,s.jsx)(oe,{children:"<"}),"$0.01"]}):o]}):d})};var R=l.span`
  font-size: 14px;
  line-height: 140%;
  display: flex;
  gap: 4px;
  align-items: center;
`,ne=l.span`
  font-size: 12px;
  line-height: 12px;
  color: var(--privy-color-foreground-3);
`,oe=l.span`
  font-size: 10px;
`,le=l.span`
  display: flex;
  align-items: center;
`;function ae(e,t){return`https://explorer.solana.com/account/${e}?chain=${t}`}var B=e=>(0,s.jsx)(de,{href:e.chainType==="ethereum"?N(e.chainId,e.walletAddress):ae(e.walletAddress,e.chainId),target:"_blank",children:Q(e.walletAddress)}),de=l.a`
  &:hover {
    text-decoration: underline;
  }
`;var a=k(F(),1);var U=({label:e,children:t,valueStyles:i})=>(0,r.jsxs)(se,{children:[(0,r.jsx)("div",{children:e}),(0,r.jsx)(ce,{style:{...i},children:t})]}),se=l.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;

  > :first-child {
    color: var(--privy-color-foreground-3);
    text-align: left;
  }

  > :last-child {
    color: var(--privy-color-foreground-2);
    text-align: right;
  }
`,ce=l.div`
  font-size: 14px;
  line-height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: var(--privy-border-radius-full);
  background-color: var(--privy-color-background-2);
  padding: 4px 8px;
`,he=({gas:e,tokenPrice:t,tokenSymbol:i})=>(0,r.jsxs)(E,{style:{paddingBottom:"12px"},children:[(0,r.jsxs)(_,{children:[(0,r.jsx)(J,{children:"Est. Fees"}),(0,r.jsx)("div",{children:(0,r.jsx)(A,{weiQuantities:[BigInt(e)],tokenPrice:t,tokenSymbol:i})})]}),t&&(0,r.jsx)(G,{children:`${x(BigInt(e),i)}`})]}),pe=({value:e,gas:t,tokenPrice:i,tokenSymbol:n})=>{let o=BigInt(e??0)+BigInt(t);return(0,r.jsxs)(E,{children:[(0,r.jsxs)(_,{children:[(0,r.jsx)(J,{children:"Total (including fees)"}),(0,r.jsx)("div",{children:(0,r.jsx)(A,{weiQuantities:[BigInt(e||0),BigInt(t)],tokenPrice:i,tokenSymbol:n})})]}),i&&(0,r.jsx)(G,{children:x(o,n)})]})},_=l.div`
  display: flex;
  flex-direction: row;
  justify-content: space-between;
  align-items: center;
  padding-top: 4px;
`,G=l.div`
  display: flex;
  flex-direction: row;
  height: 12px;

  font-size: 12px;
  line-height: 12px;
  color: var(--privy-color-foreground-3);
  font-weight: 400;
`,J=l.div`
  font-size: 14px;
  line-height: 22.4px;
  font-weight: 400;
`,P=(0,a.createContext)(void 0),S=(0,a.createContext)(void 0),fe=({defaultValue:e,children:t})=>{let[i,n]=(0,a.useState)(e||null);return(0,r.jsx)(P.Provider,{value:{activePanel:i,togglePanel:o=>{n(i===o?null:o)}},children:(0,r.jsx)(xe,{children:t})})},ue=({value:e,children:t})=>{let{activePanel:i,togglePanel:n}=(0,a.useContext)(P),o=i===e;return(0,r.jsx)(S.Provider,{value:{onToggle:()=>n(e),value:e},children:(0,r.jsx)(be,{isActive:o?"true":"false","data-open":String(o),children:t})})},me=({children:e})=>{let{activePanel:t}=(0,a.useContext)(P),{onToggle:i,value:n}=(0,a.useContext)(S),o=t===n;return(0,r.jsxs)(r.Fragment,{children:[(0,r.jsxs)(ye,{onClick:i,"data-open":String(o),children:[(0,r.jsx)(Pe,{children:e}),(0,r.jsx)(Se,{isactive:o?"true":"false",children:(0,r.jsx)(W,{height:"16px",width:"16px",strokeWidth:"2"})})]}),(0,r.jsx)(ke,{})]})},ge=({children:e})=>{let{activePanel:t}=(0,a.useContext)(P),{value:i}=(0,a.useContext)(S);return(0,r.jsx)(we,{"data-open":String(t===i),children:(0,r.jsx)(K,{children:e})})},ve=({children:e})=>{let{activePanel:t}=(0,a.useContext)(P),{value:i}=(0,a.useContext)(S);return(0,r.jsx)(K,{children:typeof e=="function"?e({isActive:t===i}):e})},xe=l.div`
  display: flex;
  flex-direction: column;
  width: 100%;
  gap: 8px;
`,ye=l.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  width: 100%;
  cursor: pointer;
  padding-bottom: 8px;
`,ke=l.div`
  width: 100%;

  && {
    border-top: 1px solid;
    border-color: var(--privy-color-foreground-4);
  }
  padding-bottom: 12px;
`,Pe=l.div`
  font-size: 14px;
  font-weight: 500;
  line-height: 19.6px;
  width: 100%;
  padding-right: 8px;
`,be=l.div`
  display: flex;
  flex-direction: column;
  width: 100%;
  overflow: hidden;
  padding: 12px;

  && {
    border: 1px solid;
    border-color: var(--privy-color-foreground-4);
    border-radius: var(--privy-border-radius-md);
  }
`,we=l.div`
  position: relative;
  overflow: hidden;
  transition: max-height 25ms ease-out;

  &[data-open='true'] {
    max-height: 700px;
  }

  &[data-open='false'] {
    max-height: 0;
  }
`,K=l.div`
  display: flex;
  flex-direction: column;
  gap: 12px;
  flex: 1 1 auto;
  min-height: 1px;
`,Se=l.div`
  transform: ${e=>e.isactive==="true"?"rotate(180deg)":"rotate(0deg)"};
`,Ye=({from:e,to:t,txn:i,transactionInfo:n,tokenPrice:o,gas:d,tokenSymbol:h})=>{let p=BigInt(i?.value||0);return(0,r.jsx)(fe,{...D().render.standalone?{defaultValue:"details"}:{},children:(0,r.jsxs)(ue,{value:"details",children:[(0,r.jsx)(me,{children:(0,r.jsxs)($e,{children:[(0,r.jsx)("div",{children:n?.title||"Details"}),(0,r.jsx)(Ie,{children:(0,r.jsx)(q,{weiQuantities:[p],tokenPrice:o,tokenSymbol:h})})]})}),(0,r.jsxs)(ge,{children:[(0,r.jsx)(U,{label:"From",children:(0,r.jsx)(B,{walletAddress:e,chainId:i.chainId||1,chainType:"ethereum"})}),(0,r.jsx)(U,{label:"To",children:(0,r.jsx)(B,{walletAddress:t,chainId:i.chainId||1,chainType:"ethereum"})}),n&&n.action&&(0,r.jsx)(U,{label:"Action",children:n.action}),d&&(0,r.jsx)(he,{value:i.value,gas:d,tokenPrice:o,tokenSymbol:h})]}),(0,r.jsx)(ve,{children:({isActive:y})=>(0,r.jsx)(pe,{value:i.value,displayFee:y,gas:d||"0x0",tokenPrice:o,tokenSymbol:h})})]})})},$e=l.div`
  display: flex;
  flex-direction: row;
  justify-content: space-between;
`,Ie=l.div`
  flex-shrink: 0;
  padding-left: 8px;
`;export{Be as a,L as b,x as c,te as d,Ye as e};
