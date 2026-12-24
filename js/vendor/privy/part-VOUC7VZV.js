import{a as nt,b as Kt}from"./part-CFZOPWCV.js";import{a as Ht,b as $e,c as tt,d as Gt,e as Jt}from"./part-LFDH6VMS.js";import{a as zt,b as Wt}from"./part-PROQJBCV.js";import{a as qt}from"./part-7P5LUFYX.js";import{a as Ut}from"./part-JNU6CEHP.js";import{a as Vt}from"./part-FDG4QWP3.js";import{a as et}from"./part-KUYEPZYP.js";import{a as Bt}from"./part-3PTF75ZP.js";import{b as Lt}from"./part-CICVW374.js";import{a as O}from"./part-DSTGFTXA.js";import{a as ye}from"./part-DOULDB4B.js";import"./part-QCBE4QNZ.js";import{a as Ot,b as Pt}from"./part-VZOYPME3.js";import"./part-5ES4DZ2R.js";import"./part-7TU6NPGP.js";import"./part-AGQUC2ZI.js";import{b as _t}from"./part-CDCUQ2VZ.js";import"./part-4VEJI2YI.js";import"./part-NLINKUMF.js";import"./part-2SEJUEKY.js";import"./part-IY3W3QML.js";import{a as Ne}from"./part-KT4OR63P.js";import{b as Dt}from"./part-MZFVWO5O.js";import"./part-OLS3ALO7.js";import"./part-7OEWW6VN.js";import"./part-VG3FVLQF.js";import{a as Ze}from"./part-YBBK474Y.js";import"./part-INGO4GIJ.js";import{i as Rt}from"./part-JC5MD2HU.js";import"./part-4PFW3XQW.js";import"./part-P2XTSQNC.js";import"./part-MHVNNQI7.js";import"./part-WWKDK4QW.js";import{b as he,e as Ft,g as fe,h as Nt,i as $t,k as oe}from"./part-OPGSEOH4.js";import{a as Fn}from"./part-KBJ36UQ3.js";import"./part-3I2M5NTL.js";import"./part-WDIFFCW5.js";import"./part-J3SGO2XQ.js";import"./part-NZFRMAXP.js";import{b as Fe}from"./part-KJZYS5IC.js";import"./part-L5VNQZ2G.js";import{b as l}from"./part-4NQKNXXP.js";import"./part-X6JPEDTV.js";import{aa as At,y as Xe,z as je}from"./part-4UDP5TKF.js";import"./part-2BZSIEI4.js";import{j as Et}from"./part-XBWHBP7K.js";import{a as It,b as wt,c as Ct,d as Mt,e as St,f as Ae}from"./part-KGQQPPSC.js";import"./part-BVQUXFTF.js";import{A as ie,Da as J,G as Qe,J as vt,L as Ye,M as Tt,Sa as Ee,Wa as kt,Ya as xt,ca as Se,z as re}from"./part-OROGSCGF.js";import{a as Je,b as Ke}from"./part-GUCVXVOU.js";import"./part-6OSGGB6V.js";import"./part-PC3UVPAU.js";import"./part-57M3I7BI.js";import"./part-G5GR4SCT.js";import{E as ht,Z as ft,ba as yt,ka as gt,u as mt,za as bt}from"./part-PGAAKNGB.js";import"./part-NLYN2FXZ.js";import{e as Z,g as M}from"./part-QCTMBZXS.js";M();var y=Z(Ke(),1),d=Z(Je(),1);M();var U=Z(Je(),1);function Qt({rpcConfig:t,appId:r,address:a,chain:c}){let{chains:n}=J(),[s,o]=(0,U.useState)(0n),[m,v]=(0,U.useState)(!1),g=(0,U.useMemo)((()=>{let p=c||n[0];if(p)return re({chain:c,transport:ie(Ae(p,t,r))})}),[c,t,r]),f=(0,U.useCallback)((async()=>{if(!a||!g)return;v(!0);let p=await g.getBalance({address:a}).catch(console.error);return p?(o(p),v(!1),p):void 0}),[g,a,o]);return(0,U.useEffect)((()=>{f().catch(console.error)}),[]),{balance:s,isLoading:m,reloadBalance:f}}M();var Xt=async({address:t,chain:r,rpcConfig:a,privyAppId:c})=>{try{let n=re({chain:r,transport:ie(Ae(r,a,c))}),[s,o]=await Promise.all([n.readContract({abi:Yt,address:t,functionName:"symbol"}),n.readContract({abi:Yt,address:t,functionName:"decimals"})]);return{decimals:o,symbol:s}}catch(n){return console.log(n),null}},Yt=[{inputs:[],name:"decimals",outputs:[{internalType:"uint8",name:"",type:"uint8"}],stateMutability:"view",type:"function"},{inputs:[],name:"symbol",outputs:[{internalType:"string",name:"",type:"string"}],stateMutability:"view",type:"function"}];M();var Nn=2n**256n-1n,jt=({amount:t,decimals:r})=>t===Nn?"Maximum":Intl.NumberFormat(void 0,{maximumFractionDigits:r}).format(Number(t)/10**r);M();var e=Z(Ke(),1);var _e=Z(Je(),1);M();M();var b=l.span`
  color: var(--privy-color-foreground-3);
  font-size: 0.875rem;
  font-weight: 400;
  line-height: 1.375rem; /* 157.143% */
`,Zt=l(b)`
  color: var(--privy-color-accent);
`,E=l.span`
  color: var(--privy-color-foreground);
  font-size: 0.875rem;
  font-weight: 500;
  line-height: 1.375rem; /* 157.143% */
  word-break: break-all;
  text-align: right;

  ${ye}
`;var at=l(b)`
  cursor: pointer;
  display: inline-flex;
  gap: 8px;
  align-items: center;
  color: var(--privy-color-accent);
  svg {
    fill: var(--privy-color-accent);
  }
`;M();var Oe=l.span`
  display: flex;
  flex-direction: column;
  gap: 0.35rem;
  width: 100%;
`,I=l.span`
  display: flex;
  width: 100%;
  justify-content: space-between;
  gap: 0.5rem;
`;M();var ge=Z(Ke(),1);var en=({children:t,theme:r,className:a})=>(0,ge.jsxs)($n,{$theme:r,className:a,children:[(0,ge.jsx)(Ne,{width:"16px",height:"16px",color:"var(--privy-color-icon-error)",strokeWidth:2,style:{flexShrink:0}}),(0,ge.jsx)(On,{$theme:r,children:t})]}),$n=l.div`
  display: flex;
  gap: 0.5rem;
  background-color: var(--privy-color-error-bg);
  border: 1px solid var(--privy-color-border-error);
  align-items: flex-start;
  padding: 0.75rem;
  border-radius: 0.5rem;
  overflow: clip;
  width: 100%;
`,On=l.div`
  color: ${t=>t.$theme==="dark"?"var(--privy-color-foreground-2)":"var(--privy-color-foreground)"};
  font-size: 0.75rem;
  font-weight: 400;
  line-height: 1.125rem;
  flex: 1;
  text-align: left;
  font-feature-settings:
    'calt' 0,
    'kern' 0;
`;var _n=Z(Fn(),1);var tn=({iconUrl:t,value:r,symbol:a,usdValue:c,nftName:n,nftCount:s,decimals:o,$isLoading:m})=>{if(m)return(0,e.jsx)(nn,{$isLoading:m});let v=r&&c&&o?(function(g,f,p){let T=parseFloat(g),k=parseFloat(p);if(T===0||k===0||Number.isNaN(T)||Number.isNaN(k))return g;let A=Math.ceil(-Math.log10(.01/(k/T))),u=Math.pow(10,A=Math.max(A=Math.min(A,f),1)),_=+(Math.floor(T*u)/u).toFixed(A).replace(/\.?0+$/,"");return Intl.NumberFormat(void 0,{maximumFractionDigits:f}).format(_)})(r,o,c):r;return(0,e.jsxs)("div",{children:[(0,e.jsxs)(nn,{$isLoading:m,children:[t&&(0,e.jsx)(Pn,{src:t,alt:"Token icon"}),s&&s>1?s+"x":void 0," ",n,v," ",a]}),c&&(0,e.jsxs)(Dn,{$isLoading:m,children:["$",c]})]})},nn=l.span`
  color: var(--privy-color-foreground);
  font-size: 0.875rem;
  font-weight: 500;
  line-height: 1.375rem;
  word-break: break-all;
  text-align: right;
  display: flex;
  justify-content: flex-end;

  /**
   * @NOTE This is a code smell anti-pattern for styling components.
   * We are mixing JSX definitions with styled-components CSS definitions.
   * This is not ideal and should be refactored in the future to separate concerns.
   * This is also hard to read, as it makes it difficult to understand the structure
   * of the component and its styles by viewing the JSX.
   */

  ${ye}
`,Dn=l.span`
  color: var(--privy-color-foreground-2);
  font-size: 12px;
  font-weight: 400;
  line-height: 18px;
  word-break: break-all;
  text-align: right;
  display: flex;
  justify-content: flex-end;

  ${ye}
`,Pn=l.img`
  height: 14px;
  width: 14px;
  margin-right: 4px;
  object-fit: contain;
`,Rn=t=>{let{chain:r,transactionDetails:a,isTokenContractInfoLoading:c,symbol:n}=t,{action:s,functionName:o}=a;return(0,e.jsx)(Lt,{children:(0,e.jsxs)(Oe,{children:[s!=="transaction"&&(0,e.jsxs)(I,{children:[(0,e.jsx)(b,{children:"Action"}),(0,e.jsx)(E,{children:o})]}),o==="mint"&&"args"in a&&a.args.filter((m=>m)).map(((m,v)=>(0,e.jsxs)(I,{children:[(0,e.jsx)(b,{children:`Param ${v}`}),(0,e.jsx)(E,{children:typeof m=="string"&&ht(m)?(0,e.jsx)(O,{address:m,url:r?.blockExplorers?.default?.url,showCopyIcon:!1}):m?.toString()})]},v))),o==="setApprovalForAll"&&a.operator&&(0,e.jsxs)(I,{children:[(0,e.jsx)(b,{children:"Operator"}),(0,e.jsx)(E,{children:(0,e.jsx)(O,{address:a.operator,url:r?.blockExplorers?.default?.url,showCopyIcon:!1})})]}),o==="setApprovalForAll"&&a.approved!==void 0&&(0,e.jsxs)(I,{children:[(0,e.jsx)(b,{children:"Set approval to"}),(0,e.jsx)(E,{children:a.approved?"true":"false"})]}),o==="transfer"||o==="transferWithMemo"||o==="transferFrom"||o==="safeTransferFrom"||o==="approve"?(0,e.jsxs)(e.Fragment,{children:["formattedAmount"in a&&a.formattedAmount&&(0,e.jsxs)(I,{children:[(0,e.jsx)(b,{children:"Amount"}),(0,e.jsxs)(E,{$isLoading:c,children:[a.formattedAmount," ",n]})]}),"tokenId"in a&&a.tokenId&&(0,e.jsxs)(I,{children:[(0,e.jsx)(b,{children:"Token ID"}),(0,e.jsx)(E,{children:a.tokenId.toString()})]})]}):null,o==="safeBatchTransferFrom"&&(0,e.jsxs)(e.Fragment,{children:["amounts"in a&&a.amounts&&(0,e.jsxs)(I,{children:[(0,e.jsx)(b,{children:"Amounts"}),(0,e.jsx)(E,{children:a.amounts.join(", ")})]}),"tokenIds"in a&&a.tokenIds&&(0,e.jsxs)(I,{children:[(0,e.jsx)(b,{children:"Token IDs"}),(0,e.jsx)(E,{children:a.tokenIds.join(", ")})]})]}),o==="approve"&&a.spender&&(0,e.jsxs)(I,{children:[(0,e.jsx)(b,{children:"Spender"}),(0,e.jsx)(E,{children:(0,e.jsx)(O,{address:a.spender,url:r?.blockExplorers?.default?.url,showCopyIcon:!1})})]}),(o==="transferFrom"||o==="safeTransferFrom"||o==="safeBatchTransferFrom")&&a.transferFrom&&(0,e.jsxs)(I,{children:[(0,e.jsx)(b,{children:"Transferring from"}),(0,e.jsx)(E,{children:(0,e.jsx)(O,{address:a.transferFrom,url:r?.blockExplorers?.default?.url,showCopyIcon:!1})})]}),(o==="transferFrom"||o==="safeTransferFrom"||o==="safeBatchTransferFrom")&&a.transferTo&&(0,e.jsxs)(I,{children:[(0,e.jsx)(b,{children:"Transferring to"}),(0,e.jsx)(E,{children:(0,e.jsx)(O,{address:a.transferTo,url:r?.blockExplorers?.default?.url,showCopyIcon:!1})})]})]})})},Ln=({variant:t,setPreventMaliciousTransaction:r,colorScheme:a="light",preventMaliciousTransaction:c})=>t==="warn"?(0,e.jsx)(rt,{children:(0,e.jsxs)(et,{theme:a,children:[(0,e.jsx)("span",{style:{fontWeight:"500"},children:"Warning: Suspicious transaction"}),(0,e.jsx)("br",{}),"This has been flagged as a potentially deceptive request. Approving could put your assets or funds at risk."]})}):t==="error"?(0,e.jsx)(e.Fragment,{children:(0,e.jsxs)(rt,{children:[(0,e.jsx)(en,{theme:a,children:(0,e.jsxs)("div",{children:[(0,e.jsx)("strong",{children:"This is a malicious transaction"}),(0,e.jsx)("br",{}),"This transaction transfers tokens to a known malicious address. Proceeding may result in the loss of valuable assets."]})}),(0,e.jsxs)(Bn,{children:[(0,e.jsx)(qt,{color:"var(--privy-color-error)",checked:!c,readOnly:!0,onClick:()=>r(!c)}),(0,e.jsx)("span",{children:"I understand and want to proceed anyways."})]})]})}):t==="unavailable"?(0,e.jsx)(rt,{children:(0,e.jsxs)(et,{theme:a,children:[(0,e.jsx)("span",{style:{fontWeight:"500"},children:"Transaction could not be verified"}),(0,e.jsx)("br",{}),"Security scanning is unavailable for this transaction. Review the details carefully before approving."]})}):null,rt=l.div`
  margin-top: 1.5rem;
`,Bn=l.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-top: 0.75rem;
`;var Mr=l(nt)`
  && {
    margin-top: 1rem;
  }

  min-width: 0;
  max-width: 100%;
  overflow: auto;
  overflow-wrap: anywhere;
`,qn=({transactionRequest:t})=>(0,e.jsx)(Un,{as:"pre","aria-label":"Raw transaction data",tabIndex:0,children:JSON.stringify(t,((r,a)=>typeof a=="bigint"?a.toString():a),2)}),Un=l(nt)`
  && {
    margin-top: 1rem;
  }

  min-width: 0;
  max-width: 100%;
  overflow: auto;
  overflow-wrap: anywhere;
`,Vn=({transactionIndex:t,maxIndex:r})=>typeof t!="number"||r===0?"":` (${t+1} / ${r+1})`,ln=({img:t,submitError:r,prepareError:a,onClose:c,action:n,title:s,subtitle:o,txValue:m,rawTransaction:v,to:g,tokenAddress:f,network:p,missingFunds:T,fee:k,from:A,cta:u,disabled:_,chain:w,isSubmitting:P,isPreparing:z,isTokenPriceLoading:K,isTokenContractInfoLoading:se,isSponsored:le,symbol:de,balance:be,onClick:ce,transactionDetails:q,transactionIndex:pe,maxIndex:De,onBack:Q,chainName:ve,validation:W,hasScanDetails:Te,setIsScanDetailsOpen:Pe,preventMaliciousTransaction:ee,setPreventMaliciousTransaction:Re,tokensSent:te,tokensReceived:ne,isScanning:ke,isCancellable:Le,functionName:H})=>{let[ue,Be]=(0,_e.useState)(!1),{showTransactionDetails:G,setShowTransactionDetails:me,hasMoreDetails:qe,isErc20Ish:xe}=(h=>{let[C,R]=(0,_e.useState)(!1),D=!0,Ie=!1;return(!h||h.isErc20Ish||h.action==="transaction")&&(D=!1),D&&(Ie=Object.entries(h||{}).some((([ae,Ue])=>Ue&&!["action","isErc20Ish","isNFTIsh"].includes(ae)))),{showTransactionDetails:C,setShowTransactionDetails:R,hasMoreDetails:D&&Ie,isErc20Ish:h?.isErc20Ish}})(q),Y=Ee(),$=xe&&se||z||K||ke;return(0,e.jsxs)(e.Fragment,{children:[(0,e.jsx)(oe,{onClose:c,backFn:Q}),t&&(0,e.jsx)(Hn,{children:t}),(0,e.jsxs)(Wt,{style:{marginTop:t?"1.5rem":0},children:[s,(0,e.jsx)(Vn,{maxIndex:De,transactionIndex:pe})]}),(0,e.jsx)(zt,{children:o}),ue&&v&&(0,e.jsx)(qn,{transactionRequest:v}),(0,e.jsxs)(Oe,{style:{marginTop:"1rem",display:ue?"none":void 0},children:[m!==void 0&&BigInt(m)!==0n&&(0,e.jsxs)(I,{children:[(0,e.jsx)(b,{children:"Value"}),(0,e.jsxs)(E,{children:[Se({amount:BigInt(m),decimals:w?.nativeCurrency.decimals??18})," ",w?.nativeCurrency.symbol??"ETH"]})]}),(!!te[0]||$)&&(0,e.jsxs)(I,{children:[ne.length>0?(0,e.jsx)(b,{children:"Send"}):(0,e.jsx)(b,{children:n==="approve"?"Approval amount":"Amount"}),(0,e.jsxs)("div",{className:"flex flex-col",children:[te.length===0&&(0,e.jsx)(E,{children:"--"}),te.map(((h,C)=>(0,e.jsx)(tn,{iconUrl:h.iconUrl,value:H==="setApprovalForAll"?"All":h.value,usdValue:h.usdValue,symbol:h.symbol,nftName:h.nftName,nftCount:h.nftCount,decimals:h.decimals},C)))]})]}),ne.length>0&&(0,e.jsxs)(I,{children:[(0,e.jsx)(b,{children:"Receive"}),(0,e.jsx)("div",{className:"flex flex-col",children:ne.map(((h,C)=>(0,e.jsx)(tn,{iconUrl:h.iconUrl,value:h.value,usdValue:h.usdValue,symbol:h.symbol,nftName:h.nftName,nftCount:h.nftCount,decimals:h.decimals},C)))})]}),q&&"spender"in q&&q?.spender?(0,e.jsxs)(I,{children:[(0,e.jsx)(b,{children:"Spender"}),(0,e.jsx)(E,{children:(0,e.jsx)(O,{address:q.spender,url:w?.blockExplorers?.default?.url})})]}):null,g&&(0,e.jsxs)(I,{children:[(0,e.jsx)(b,{children:"To"}),(0,e.jsx)(E,{children:(0,e.jsx)(O,{address:g,url:w?.blockExplorers?.default?.url,showCopyIcon:!0})})]}),f&&(0,e.jsxs)(I,{children:[(0,e.jsx)(b,{children:"Token address"}),(0,e.jsx)(E,{children:(0,e.jsx)(O,{address:f,url:w?.blockExplorers?.default?.url})})]}),(0,e.jsxs)(I,{children:[(0,e.jsx)(b,{children:"Network"}),(0,e.jsx)(E,{children:p})]}),(0,e.jsxs)(I,{children:[(0,e.jsx)(b,{children:"Estimated fee"}),(0,e.jsx)(E,{$isLoading:z||K||le===void 0,children:le?(0,e.jsxs)(Gn,{children:[(0,e.jsxs)(Jn,{children:["Sponsored by ",Y.name]}),(0,e.jsx)(Ot,{height:16,width:16})]}):k})]}),qe&&!Te&&(0,e.jsxs)(e.Fragment,{children:[(0,e.jsx)(I,{className:"cursor-pointer",onClick:()=>me(!G),children:(0,e.jsxs)(Zt,{className:"flex items-center gap-x-1",children:["Details"," ",(0,e.jsx)(_t,{style:{width:"0.75rem",marginLeft:"0.25rem",transform:G?"rotate(180deg)":void 0}})]})}),G&&q&&(0,e.jsx)(Rn,{action:n,chain:w,transactionDetails:q,isTokenContractInfoLoading:se,symbol:de})]}),Te&&(0,e.jsx)(I,{children:(0,e.jsxs)(at,{onClick:()=>Pe(!0),children:[(0,e.jsx)("span",{className:"text-color-primary",children:"Details"}),(0,e.jsx)($t,{height:"14px",width:"14px",strokeWidth:"2"})]})})]}),v&&(0,e.jsx)(I,{style:{marginTop:"0.5rem"},children:(0,e.jsx)(at,{as:"button",type:"button",onClick:()=>Be((h=>!h)),children:ue?"View formatted":"View raw"})}),(0,e.jsx)(Fe,{}),r?(0,e.jsx)(Ze,{style:{marginTop:"2rem"},children:r.message}):a&&pe===0?(0,e.jsx)(Ze,{style:{marginTop:"2rem"},children:a.shortMessage??Wn}):null,(0,e.jsx)(Ln,{variant:W,preventMaliciousTransaction:ee,setPreventMaliciousTransaction:Re}),(0,e.jsx)(zn,{$useSmallMargins:!(!a&&!r&&W!=="warn"&&W!=="error"&&W!=="unavailable"),address:A,balance:be,errMsg:z||a||r||!T?void 0:`Add funds on ${w?.name??ve} to complete transaction.`}),(0,e.jsx)(he,{style:{marginTop:"1rem"},loading:P,disabled:_||z,onClick:ce,children:u}),Le&&(0,e.jsx)(Ft,{style:{marginTop:"1rem"},onClick:c,isSubmitting:!1,children:"Not now"}),(0,e.jsx)(fe,{})]})};var zn=l(Bt)`
  ${t=>t.$useSmallMargins?"margin-top: 0.5rem;":"margin-top: 2rem;"}
`,Sr=l(Oe)`
  margin-top: 0.5rem;
  border: 1px solid var(--privy-color-foreground-4);
  border-radius: var(--privy-border-radius-sm);
  padding: 0.5rem;
`,Wn="There was an error preparing your transaction. Your transaction request will likely fail.",Hn=l.div`
  display: flex;
  width: 100%;
  justify-content: center;
  max-height: 40px;

  > img {
    object-fit: contain;
    border-radius: var(--privy-border-radius-sm);
  }
`,Gn=l.span`
  display: inline-flex;
  align-items: center;
  gap: 0.3rem;
`,Jn=l.span`
  font-size: 14px;
  font-weight: 500;
  color: var(--privy-color-foreground);
`,an=t=>t?.code===Qe.COMPLIANCE_BLOCKED,Kn=()=>(0,e.jsxs)(jn,{children:[(0,e.jsx)(ea,{}),(0,e.jsx)(Zn,{})]}),dn=({transactionError:t,chainId:r,onClose:a,onRetry:c,chainType:n,transactionHash:s})=>{let{chains:o}=J(),[m,v]=(0,_e.useState)(!1),{errorCode:g,errorMessage:f}=((k,A)=>{if(k instanceof vt&&k.code===Qe.MISSING_MFA_ENROLLMENT)return{errorCode:"MFA enrollment required",errorMessage:k.message};if(A==="ethereum")return an(k)?{errorCode:"Transaction blocked",errorMessage:k.message}:{errorCode:k.details??k.message,errorMessage:k.shortMessage};let u=k.txSignature,_=k?.transactionMessage||"Something went wrong.";if(Array.isArray(k.logs)){let w=k.logs.find((P=>/insufficient (lamports|funds)/gi.test(P)));w&&(_=w)}return{transactionHash:u,errorMessage:_}})(t,n),p=an(t),T=(({chains:k,chainId:A,chainType:u,transactionHash:_})=>u==="ethereum"?k.find((w=>w.id===A))?.blockExplorers?.default.url??"https://etherscan.io":(function(w,P){return`https://explorer.solana.com/tx/${w}?chain=${P}`})(_||"",A))({chains:o,chainId:r,chainType:n,transactionHash:s});return(0,e.jsxs)(e.Fragment,{children:[(0,e.jsx)(oe,{onClose:a}),(0,e.jsxs)(Qn,{children:[(0,e.jsx)(Kn,{}),(0,e.jsx)(Yn,{children:g}),(0,e.jsx)(Xn,{children:p?"This transaction cannot be completed.":"Please try again."}),(0,e.jsxs)(on,{children:[(0,e.jsx)(rn,{children:"Error message"}),(0,e.jsx)(sn,{$clickable:!1,children:f})]}),s&&(0,e.jsxs)(on,{children:[(0,e.jsx)(rn,{children:"Transaction hash"}),(0,e.jsxs)(na,{children:["Copy this hash to view details about the transaction on a"," ",(0,e.jsx)("u",{children:(0,e.jsx)("a",{href:T,children:"block explorer"})}),"."]}),(0,e.jsxs)(sn,{$clickable:!0,onClick:async()=>{await navigator.clipboard.writeText(s),v(!0)},children:[s,(0,e.jsx)(ia,{clicked:m})]})]}),!p&&(0,e.jsx)(ta,{onClick:()=>c({resetNonce:!!s}),children:"Retry transaction"})]}),(0,e.jsx)(Nt,{})]})},Qn=l.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
`,Yn=l.span`
  color: var(--privy-color-foreground);
  font-size: 1.125rem;
  font-weight: 500;
  line-height: 1.25rem; /* 111.111% */
  text-align: center;
  margin: 10px;
`,Xn=l.span`
  margin-top: 4px;
  margin-bottom: 10px;
  color: var(--privy-color-foreground-3);
  text-align: center;

  font-size: 0.875rem;
  font-style: normal;
  font-weight: 400;
  line-height: 20px; /* 142.857% */
  letter-spacing: -0.008px;
`,jn=l.div`
  position: relative;
  width: 60px;
  height: 60px;
  margin: 10px;
  display: flex;
  justify-content: center;
  align-items: center;
`,Zn=l(Ne)`
  position: absolute;
  width: 35px;
  height: 35px;
  color: var(--privy-color-error);
`,ea=l.div`
  position: absolute;
  width: 60px;
  height: 60px;
  border-radius: 50%;
  background-color: var(--privy-color-error);
  opacity: 0.1;
`,ta=l(he)`
  && {
    margin-top: 24px;
  }
  transition:
    color 350ms ease,
    background-color 350ms ease;
`,rn=l.span`
  width: 100%;
  text-align: left;
  font-size: 0.825rem;
  color: var(--privy-color-foreground);
  padding: 4px;
`,on=l.div`
  width: 100%;
  margin: 5px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
`,na=l.text`
  position: relative;
  width: 100%;
  padding: 5px;
  font-size: 0.8rem;
  color: var(--privy-color-foreground-3);
  text-align: left;
  overflow-wrap: break-word;
`,sn=l.span`
  position: relative;
  width: 100%;
  background-color: var(--privy-color-background-2);
  padding: 8px 12px;
  border-radius: 10px;
  margin-top: 5px;
  font-size: 14px;
  color: var(--privy-color-foreground-3);
  text-align: left;
  overflow-wrap: break-word;
  ${t=>t.$clickable&&`cursor: pointer;
  transition: background-color 0.3s;
  padding-right: 45px;

  &:hover {
    background-color: var(--privy-color-foreground-4);
  }`}
`,aa=l(Pt)`
  position: absolute;
  top: 13px;
  right: 13px;
  width: 24px;
  height: 24px;
`,ra=l(Dt)`
  position: absolute;
  top: 13px;
  right: 13px;
  width: 24px;
  height: 24px;
`,ia=({clicked:t})=>(0,e.jsx)(t?ra:aa,{});M();var cn=[{constant:!1,inputs:[{name:"_to",type:"address"},{name:"_value",type:"uint256"}],name:"transfer",outputs:[{name:"",type:"bool"}],payable:!1,stateMutability:"nonpayable",type:"function"}];var oa=[{constant:!0,inputs:[{name:"_owner",type:"address"}],name:"balanceOf",outputs:[{name:"balance",type:"uint256"}],payable:!1,stateMutability:"view",type:"function"}],sa=l.div`
  display: flex;
  flex-direction: column;
  min-height: 72px;
`,la=({onBack:t,details:r})=>(0,y.jsxs)(sa,{children:[(0,y.jsx)(oe,{backFn:t}),(0,y.jsx)(Kt,{data:r}),(0,y.jsx)(fe,{})]}),da=({gasUsed:t,effectiveGasPrice:r})=>{if(t&&r)try{return mt(t*r)}catch{return}},ca=({txn:t,receipt:r,transactionInfo:a,onClose:c,tokenPrice:n,tokenSymbol:s,receiptHeader:o,receiptDescription:m})=>(0,y.jsxs)(y.Fragment,{children:[(0,y.jsx)(oe,{onClose:c}),(0,y.jsx)(Ut,{title:o??"Transaction complete!",description:m??"You're all set."}),(0,y.jsx)(Jt,{tokenPrice:n,from:r.from,to:r.to,gas:da(r),txn:t,transactionInfo:a,tokenSymbol:s}),(0,y.jsx)(Fe,{}),(0,y.jsx)(pa,{loading:!1,onClick:c,children:"All Done"}),(0,y.jsx)(Rt,{}),(0,y.jsx)(fe,{})]}),pa=l(he)`
  && {
    margin-top: 24px;
  }
  transition:
    color 350ms ease,
    background-color 350ms ease;
`,ua=[{constant:!1,inputs:[{name:"_salt",type:"bytes32"},{name:"_initializer",type:"bytes"}],name:"deployAccount",outputs:[{name:"",type:"bool"}],payable:!1,stateMutability:"nonpayable",type:"function"}],ma=[{name:"from",type:"address"},{name:"param2",type:"address"},{name:"param3",type:"bytes"},{name:"param4",type:"tuple",components:[]},{type:"tuple",components:[{name:"param5",type:"address"},{name:"param6",type:"uint256"},{name:"param7",type:"uint256"},{name:"encodedInitData",type:"bytes"}]}],ha=[{constant:!1,inputs:[{name:"spender",type:"address"},{name:"value",type:"uint256"}],name:"approve",outputs:[{name:"",type:"bool"}],payable:!1,stateMutability:"nonpayable",type:"function"}],fa=[{inputs:[{name:"to",type:"address"},{name:"amount",type:"uint256"},{name:"memo",type:"bytes32"}],name:"transferWithMemo",outputs:[{name:"",type:"bool"}],stateMutability:"nonpayable",type:"function"}],ya=[{inputs:[{internalType:"address",name:"to",type:"address"},{internalType:"uint256",name:"amount",type:"uint256"}],name:"mint",outputs:[],stateMutability:"nonpayable",type:"function"},{inputs:[{internalType:"address",name:"to",type:"address"},{internalType:"uint256",name:"amount",type:"uint256"}],name:"mint",outputs:[],stateMutability:"payable",type:"function"},{inputs:[{internalType:"address",name:"to",type:"address"}],name:"mint",outputs:[],stateMutability:"nonpayable",type:"function"},{inputs:[{internalType:"address",name:"to",type:"address"}],name:"mint",outputs:[],stateMutability:"payable",type:"function"},{inputs:[{internalType:"address",name:"to",type:"address"},{internalType:"uint256",name:"tokenId",type:"uint256"},{internalType:"uint256",name:"quantity",type:"uint256"},{internalType:"bytes",name:"data",type:"bytes"}],name:"mint",outputs:[{internalType:"bool",name:"",type:"bool"}],stateMutability:"nonpayable",type:"function"},{inputs:[{internalType:"address",name:"to",type:"address"},{internalType:"uint256",name:"tokenId",type:"uint256"},{internalType:"uint256",name:"quantity",type:"uint256"},{internalType:"bytes",name:"data",type:"bytes"}],name:"mint",outputs:[{internalType:"bool",name:"",type:"bool"}],stateMutability:"payable",type:"function"},{inputs:[{internalType:"address",name:"to",type:"address"},{internalType:"uint256[]",name:"tokenIds",type:"uint256[]"},{internalType:"uint256[]",name:"quantities",type:"uint256[]"},{internalType:"bytes",name:"data",type:"bytes"}],name:"mintBatch",outputs:[{internalType:"bool",name:"",type:"bool"}],stateMutability:"nonpayable",type:"function"},{inputs:[{internalType:"address",name:"to",type:"address"},{internalType:"uint256[]",name:"tokenIds",type:"uint256[]"},{internalType:"uint256[]",name:"quantities",type:"uint256[]"},{internalType:"bytes",name:"data",type:"bytes"}],name:"mintBatch",outputs:[{internalType:"bool",name:"",type:"bool"}],stateMutability:"payable",type:"function"},{inputs:[{internalType:"uint256",name:"quantity",type:"uint256"}],name:"mint",outputs:[{internalType:"bool",name:"",type:"bool"}],stateMutability:"nonpayable",type:"function"},{inputs:[{internalType:"uint256",name:"quantity",type:"uint256"}],name:"mint",outputs:[{internalType:"bool",name:"",type:"bool"}],stateMutability:"payable",type:"function"},{inputs:[{internalType:"address",name:"to",type:"address"}],name:"safeMint",outputs:[],stateMutability:"nonpayable",type:"function"},{inputs:[{internalType:"address",name:"to",type:"address"}],name:"safeMint",outputs:[],stateMutability:"payable",type:"function"},{inputs:[{internalType:"address",name:"to",type:"address"},{internalType:"string",name:"uri",type:"string"}],name:"safeMint",outputs:[],stateMutability:"nonpayable",type:"function"},{inputs:[{internalType:"address",name:"to",type:"address"},{internalType:"string",name:"uri",type:"string"}],name:"safeMint",outputs:[],stateMutability:"payable",type:"function"},{inputs:[{internalType:"address",name:"to",type:"address"},{internalType:"uint256",name:"tokenId",type:"uint256"}],name:"safeMint",outputs:[],stateMutability:"nonpayable",type:"function"},{inputs:[{internalType:"address",name:"to",type:"address"},{internalType:"uint256",name:"tokenId",type:"uint256"}],name:"safeMint",outputs:[],stateMutability:"payable",type:"function"},{inputs:[{internalType:"address",name:"to",type:"address"},{internalType:"uint256",name:"tokenId",type:"uint256"},{internalType:"string",name:"uri",type:"string"}],name:"safeMint",outputs:[],stateMutability:"nonpayable",type:"function"},{inputs:[{internalType:"address",name:"to",type:"address"},{internalType:"uint256",name:"tokenId",type:"uint256"},{internalType:"string",name:"uri",type:"string"}],name:"safeMint",outputs:[],stateMutability:"payable",type:"function"},{inputs:[{internalType:"address",name:"to",type:"address"},{internalType:"uint256",name:"amount",type:"uint256"}],name:"batchMint",outputs:[],stateMutability:"nonpayable",type:"function"},{inputs:[{internalType:"address",name:"to",type:"address"},{internalType:"uint256",name:"amount",type:"uint256"}],name:"batchMint",outputs:[],stateMutability:"payable",type:"function"}],ga=[{constant:!1,inputs:[{name:"_from",type:"address"},{name:"_to",type:"address"},{name:"_tokenId",type:"uint256"}],name:"safeTransferFrom",outputs:[{name:"",type:"bool"}],payable:!1,stateMutability:"nonpayable",type:"function"}],ba=[{constant:!1,inputs:[{name:"_operator",type:"address"},{name:"_approved",type:"bool"}],name:"setApprovalForAll",outputs:[{name:"",type:"bool"}],payable:!1,stateMutability:"nonpayable",type:"function"}],va=[{constant:!1,inputs:[{name:"_from",type:"address"},{name:"_to",type:"address"},{name:"_tokenId",type:"uint256"}],name:"transferFrom",outputs:[{name:"",type:"bool"}],payable:!1,stateMutability:"nonpayable",type:"function"}],Ta=[{constant:!1,inputs:[{name:"_from",type:"address"},{name:"_to",type:"address"},{name:"_tokenIds",type:"uint256[]"},{name:"_amounts",type:"uint256[]"},{name:"_data",type:"bytes"}],name:"safeBatchTransferFrom",outputs:[{name:"",type:"bool"}],payable:!1,stateMutability:"nonpayable",type:"function"}],ka=[{constant:!1,inputs:[{name:"_from",type:"address"},{name:"_to",type:"address"},{name:"_tokenId",type:"uint256"},{name:"_amount",type:"uint256"},{name:"_data",type:"bytes"}],name:"safeTransferFrom",outputs:[{name:"",type:"bool"}],payable:!1,stateMutability:"nonpayable",type:"function"}],mn=(t,r)=>{let a=B(ha,t);if(a)return{action:"approve",functionName:"approve",isErc20Ish:!0,isNFTIsh:!1,spender:a.args[0],amount:a.args[1]};let c=B(cn,t);if(c)return{action:"transfer",functionName:"transfer",isErc20Ish:!0,isNFTIsh:!1,transferTo:c.args[0],amount:c.args[1]};let n=B(fa,t);if(n)return{action:"transfer",functionName:"transferWithMemo",isErc20Ish:!0,isNFTIsh:!1,transferTo:n.args[0],amount:n.args[1]};if(!r)return{action:"transaction",functionName:"",isErc20Ish:!1,isNFTIsh:!1};let s=B(ua,t);if(s&&typeof s.args[1]=="string"){let T=xa(s.args[1]);if(T&&T[4].encodedInitData)return mn(T[4].encodedInitData,r)}let o=B(ba,t);if(o)return{action:"approve",functionName:"setApprovalForAll",isNFTIsh:!0,isErc20Ish:!1,operator:o.args[0],approved:o.args[1]};let m=B(va,t);if(m)return{action:"transfer",functionName:"transferFrom",isNFTIsh:!0,isErc20Ish:!1,transferFrom:m.args[0],transferTo:m.args[1],tokenId:m.args[2]};let v=B(ga,t);if(v)return{action:"transfer",functionName:"safeTransferFrom",isNFTIsh:!0,isErc20Ish:!1,transferFrom:v.args[0],transferTo:v.args[1],tokenId:v.args[2]};let g=B(ka,t);if(g)return{action:"transfer",functionName:"safeTransferFrom",isNFTIsh:!0,isErc20Ish:!1,transferFrom:g.args[0],transferTo:g.args[1],tokenId:g.args[2],amount:g.args[3]};let f=B(Ta,t);if(f)return{action:"batch transfer",functionName:"safeBatchTransferFrom",isNFTIsh:!0,isErc20Ish:!1,transferFrom:f.args[0],transferTo:f.args[1],tokenIds:f.args[2],amounts:f.args[3]};let p=B(ya,t);return p?{action:"mint",functionName:p.functionName,isNFTIsh:!0,isErc20Ish:!1,args:p.args}:{action:"transaction",isErc20Ish:!1,isNFTIsh:!1}},B=(t,r)=>{try{let a=yt({abi:t,data:r});return{functionName:a.functionName,args:a.args||[]}}catch{return null}},xa=t=>{try{if(typeof t=="string")return ft(ma,`0x${t.slice(10)}`)}catch{return null}},it=t=>`${parseFloat(t).toFixed(2)}`;function Ia(t,r){let a=[],c=new Map;if(t){for(let n of t)if(n.in[0]){let s;s=n.asset.type==="ERC721"||n.in[0].value==="approve_for_all"?{id:`nft:${n.asset.name}`,nftName:n.asset.name,nftCount:n.in.length}:{id:`token:${n.asset.type}:${n.asset.symbol}:${n.asset.name}`,iconUrl:n.asset.logo_url,value:n.in[0].value,symbol:n.asset.symbol,usdValue:n.in[0].usd_price?it(n.in[0].usd_price):void 0,decimals:n.asset.decimals},a.push(s)}else if(n.out[0]?.value){let s;s=n.asset.type==="ERC721"||n.out[0].value==="approve_for_all"?{id:`nft:${n.asset.name}`,nftName:n.asset.name}:{id:`token:${n.asset.type}:${n.asset.symbol}:${n.asset.name}`,iconUrl:n.asset.logo_url,value:n.out[0].value,symbol:n.asset.symbol,usdValue:n.out[0].usd_price?it(n.out[0].usd_price):void 0,decimals:n.asset.decimals},c.has(s.id)||c.set(s.id,s)}}for(let n of r)for(let s of Object.keys(n.spenders)){let o;o=n.asset.type==="ERC721"||n.spenders[s]?.value==="approve_for_all"?{id:`nft:${n.asset.name}`,nftName:n.asset.name}:{id:`token:${n.asset.type}:${n.asset.symbol}:${n.asset.name}`,iconUrl:n.asset.logo_url,value:n.spenders[s]?.value,symbol:n.asset.symbol,usdValue:n.spenders[s]?.usd_price?it(n.spenders[s]?.usd_price):void 0,decimals:n.asset.decimals},c.has(o.id)||c.set(o.id,o)}return{assetsIn:a,assetsOut:Array.from(c.values())}}var wa=(t,r,a,c)=>{let[n,s]=(0,d.useState)(null),{walletProxy:o}=J();return(0,d.useEffect)((()=>{n&&s(null),(async()=>{if(!o||!r||!a)return null;let m=[],v=!0,g=await At(t,a,r,c).catch((f=>(f.message&&f.message.includes("Insufficient balance for transaction")||f.message&&f.message.includes("Insufficient funds for gas * price + value")||f.details&&f.details.includes("insufficient funds")||f.details&&f.details.includes("gas required exceeds allowance")?v=!1:m.push(f),t)));return{tx:g,totalGasEstimate:g.gas,hasFunds:v,errors:m}})().then(s)}),[t,a===void 0]),n},pn=new je(new Xe("There was an issue preparing your transaction",Ye.E32603_DEFAULT_INTERNAL_ERROR.eipCode)),un=(t,r)=>t?.sendTransaction?"transactionRequest"in t.sendTransaction?t.sendTransaction.transactionRequest:t.sendTransaction.transactionRequests[r]:void 0,ri={component:()=>{let{data:t,onUserCloseViaDialogOrKeybindRef:r,setModalData:a,navigate:c}=kt(),{client:n,rpcConfig:s,chains:o,closePrivyModal:m,walletProxy:v,showFiatPrices:g}=J(),{user:f}=xt(),p=Ee(),[T,k]=(0,d.useState)(0),A=(i=>i?.sendTransaction?"transactionRequest"in i.sendTransaction?0:i.sendTransaction.transactionRequests.length-1:0)(t),[u,_]=(0,d.useState)(un(t,T)),[w,P]=(0,d.useState)(null),[z,K]=(0,d.useState)("idle"),[se,le]=(0,d.useState)(),[de,be]=(0,d.useState)(!1),[ce,q]=(0,d.useState)(null),[pe,De]=(0,d.useState)(null),[Q,ve]=(0,d.useState)(null),[W,Te]=(0,d.useState)(void 0),[Pe,ee]=(0,d.useState)(void 0),[Re,te]=(0,d.useState)(!1),[ne,ke]=(0,d.useState)(!1),[Le,H]=(0,d.useState)([]),[ue,Be]=(0,d.useState)([]),[G,me]=(0,d.useState)("uninitiated"),[qe,xe]=(0,d.useState)(void 0);if(!u||!t?.sendTransaction||!t?.sendTransaction)return(0,y.jsx)(Vt,{error:Error("Invalid transaction request"),allowlistConfig:p.allowlistConfig,onRetry:()=>{t?.sendTransaction?.onFailure(pn),m({shouldCallAuthOnSuccess:!1})}});let{transactingWalletAddress:Y}=t.sendTransaction,$=(0,d.useMemo)((()=>o.find((i=>Number(i.id)===Number(u.chainId)))),[u.chainId]),h=$?.nativeCurrency.symbol??"ETH",C=(0,d.useMemo)((()=>mn(u.data,!!p.embeddedWallets.extendedCalldataDecoding)),[u.data]),{action:R,isErc20Ish:D,isNFTIsh:Ie,functionName:ae}=C,{toAddress:Ue,tokenAddress:ot}=(0,d.useMemo)((()=>({toAddress:C.isErc20Ish?C.transferTo:u.to??void 0,tokenAddress:C.isErc20Ish?u.to:void 0})),[C]);(0,d.useEffect)((()=>{if(!u.to||!$||!D)return P(null),void K("idle");let i=!1;return P(null),K("loading"),Xt({address:u.to,chain:$,rpcConfig:p.rpcConfig,privyAppId:p.id}).then((x=>{i||(P(x),K(x?"loaded":"failed"))})).catch((x=>{i||(console.error(x),P(null),K("failed"))})),()=>{i=!0}}),[u.to,$,D]);let{tokenPrice:X,isTokenPriceLoading:hn}=Ht(u.chainId),{balance:st}=Qt({rpcConfig:p.rpcConfig,appId:p.id,address:Y,chain:$}),lt=(function({rpcConfig:i,appId:x,address:N,chain:F,tokenInfo:L}){let{chains:Sn}=J(),[He,En]=(0,d.useState)(null),[An,pt]=(0,d.useState)(!1),Ge=(0,d.useMemo)((()=>{let j=F||Sn[0];if(j)return re({chain:F,transport:ie(Tt(j,i,x))})}),[F,i,x]),ut=(0,d.useCallback)((async()=>{if(N&&Ge&&L.address)try{return pt(!0),await Ge.readContract({address:L.address,abi:oa,functionName:"balanceOf",args:[N]})}catch(j){console.error(j)}finally{pt(!1)}}),[Ge,N,L?.address,F]);return(0,d.useEffect)((()=>{ut().then((j=>j!=null&&En(j)))}),[ut]),{balance:He,isLoading:An&&He==null,formattedBalance:Se({amount:He??BigInt(0),decimals:L.decimals})}})({rpcConfig:p.rpcConfig,appId:p.id,address:Y,tokenInfo:{address:ot||"",decimals:w?.decimals??18},chain:$}),[fn,yn]=(0,d.useState)(wt),[we,gn]=(0,d.useState)(null),Ce=St(u.chainId)&&!fn;(0,d.useEffect)((()=>{Ce&&It().then((()=>yn(!0))).catch((i=>{console.error(i),gn(i instanceof Error?i:Error("Unable to load Tempo chains"))}))}),[Ce]);let dt=(0,d.useMemo)((()=>Ce?void 0:Ct(Number(u.chainId),o,s,{appId:p.id})),[u.chainId,s,Ce]),S=wa(u,Y,dt,t?.sendTransaction?.prepareTransactionRequest);(0,d.useEffect)((()=>{_(un(t,T))}),[T]),(0,d.useEffect)((()=>{t.sendTransaction?.getIsSponsored?t.sendTransaction.getIsSponsored().then(le).catch(console.error):le(!1)}),[t.sendTransaction.getIsSponsored]);let Me=()=>{if(!de)return ce?t?.sendTransaction?.onSuccess({hash:ce}):Q||we||S?.errors[0]?t?.sendTransaction?.onFailure(Q??we??S?.errors[0]??pn):t?.sendTransaction?.onFailure(new je(new Xe("The user rejected the request",Ye.E4001_USER_REJECTED_REQUEST.eipCode))),m({shouldCallAuthOnSuccess:!1})};r.current=Me;let Ve=!!(t.funding&&t.funding.supportedOptions.length>0),bn=tt(BigInt(S?.totalGasEstimate??0n),h),vn=g&&X?$e(BigInt(S?.totalGasEstimate??0n),X):void 0,Tn=tt(st??0n,h,void 0,!0),kn=g&&X?$e(st??0n,X):void 0,xn=w&&!lt.isLoading&&D&&R!=="approve"?`${lt.formattedBalance} ${w.symbol}`:void 0,ze=t.sendTransaction?.uiOptions?.transactionInfo?.title;ze||(ze=R==="approve"?D?"Confirm address":"Confirm action":`Approve ${R}`);let In=(0,d.useMemo)((()=>{if(t.sendTransaction?.uiOptions?.description)return t.sendTransaction?.uiOptions?.description;if(R==="approve"&&ae==="setApprovalForAll"&&C.approved){let i=(0,y.jsx)(O,{address:C.operator||"",url:$?.blockExplorers?.default?.url});return(0,y.jsxs)(y.Fragment,{children:[p.name," would like your permission for ",i," to transfer tokens on your behalf."]})}if(R==="approve"&&ae==="setApprovalForAll"&&!C.approved){let i=(0,y.jsx)(O,{address:C.operator||"",url:$?.blockExplorers?.default?.url});return(0,y.jsxs)(y.Fragment,{children:[p.name," would like your permission to revoke permissions of ",i," from transferring tokens on your behalf."]})}return D&&R==="approve"||D&&R==="approve"?`${p.name} would like your permission for ${Et(C.spender)} to spend tokens on your behalf.`:`${p.name} wants your permission to approve the following transaction.`}),[p.name,D,C,t.sendTransaction?.uiOptions.description,ae]),wn=t.sendTransaction?.uiOptions?.transactionInfo?.contractInfo?.imgUrl?(0,y.jsx)("img",{src:t.sendTransaction.uiOptions.transactionInfo.contractInfo.imgUrl,alt:t.sendTransaction.uiOptions.transactionInfo.contractInfo.imgAltText}):null,We=!(!S||S.errors[0]||S.hasFunds||se!==!1),ct=We&&Ve,Cn=ct?"Add funds":t.sendTransaction?.uiOptions?.buttonText||(T<A?"Continue":"Approve"),Mn=i=>{if(!i)throw Error("Transaction scan failed");if(i.validation.status==="Success"&&(i.validation.result_type==="Benign"?ee("safe"):i.validation.result_type==="Warning"?ee("warn"):i.validation.result_type==="Malicious"&&(ee("error"),ke(!0))),i.simulation.status!=="Success")throw Error("Simulation failed");{Te(i.simulation.params);let{assetsIn:x,assetsOut:N}=Ia(i.simulation.assets_diffs,i.simulation.exposures);if(N.length===0&&x.length===0)throw Error("No tokens found");H(N),Be(x)}};return(0,d.useEffect)((()=>{t.sendTransaction?.scanTransaction&&p.embeddedWallets.transactionScanning.enabled&&G==="uninitiated"&&(me("in progress"),t.sendTransaction.scanTransaction().then((i=>{Mn(i),me("completed")})).catch((()=>{ee((i=>i??"unavailable")),me("failed")})))}),[!!t.sendTransaction?.scanTransaction]),(0,d.useEffect)((()=>{t.sendTransaction?.scanTransaction&&G!=="failed"||((i,x,N)=>{if(x.isErc20Ish&&x.amount!==void 0)if(N){let F=jt({amount:x.amount,decimals:N.decimals});xe(F),H([{value:F,symbol:N.symbol,decimals:N.decimals}])}else if(z==="loading")H([]);else{let F=x.amount===bt?"Maximum":x.amount===0n?"0":"Unknown";xe(F),H([{value:F}])}else if(i.value){let F=BigInt(i.value),L=X?$e(F,X):void 0;H(g&&L?[{value:L}]:[{value:Gt(F),symbol:h,decimals:18,usdValue:L}])}else H(g?[{value:"$0"}]:[{value:"0",symbol:h,decimals:18}])})(S?.tx??u,C,w)}),[u,S?.tx,C,w,z,G]),pe?(0,y.jsx)(ca,{txn:S?.tx??u,onClose:Me,receipt:pe,transactionInfo:t.sendTransaction?.uiOptions.transactionInfo,tokenPrice:X,tokenSymbol:h,receiptHeader:t.sendTransaction?.uiOptions.successHeader,receiptDescription:t.sendTransaction?.uiOptions.successDescription}):Q?(0,y.jsx)(dn,{transactionError:Q,transactionHash:ce??void 0,chainType:"ethereum",chainId:S?.tx.chainId??u.chainId,onClose:Me,onRetry:({resetNonce:i})=>{ve(null);let x={...S?.tx??u};i&&(x.nonce=void 0),_(x)}}):Re&&W?(0,y.jsx)(la,{details:W,onBack:()=>te(!1)}):(0,y.jsx)(ln,{transactionIndex:T,onBack:A!==0&&typeof T=="number"&&T!==0?()=>{k(T-1)}:void 0,maxIndex:A,disabled:We&&!Ve||ne,isSubmitting:de,submitError:Q,isPreparing:!S&&!we,isTokenPriceLoading:hn,isTokenContractInfoLoading:!Ie&&z==="loading",prepareError:we??S?.errors[0],symbol:w?.symbol,chain:$,img:wn,title:ze,subtitle:In,txValue:u.value,rawTransaction:S?.tx??u,fee:vn??bn,isSponsored:se,from:Y??"",to:Ue,tokenAddress:ot??void 0,network:p.chains.find((i=>i.id===u.chainId))?.name??"",transactionDetails:{...C,formattedAmount:qe},cta:Cn,missingFunds:We,action:R,balance:xn??kn??Tn,onClose:Me,onClick:ct?async()=>{if(!Y)return;if(!Ve)throw Error("Funding wallet is not enabled");let i="FundingMethodSelectionScreen";a({...t,funding:{...t.funding,methodScreen:i,chainType:"ethereum",amount:gt(BigInt(S?.tx.value??0)+BigInt(S?.totalGasEstimate?.toString()??0)),chain:$},solanaFundingData:t?.solanaFundingData}),c(i)}:async()=>{if(T<A)k(T+1);else{be(!0);try{let i=await n.getAccessToken();if(de||!i||!v||!f)return;let x=await t.sendTransaction.onConfirm({transactionRequest:S?.tx??u});if(q(x),t.sendTransaction?.signOnly)return await new Promise((L=>setTimeout(L,1400))),t?.sendTransaction?.onSuccess({hash:x}),m({shouldCallAuthOnSuccess:!1});let N=dt??await Mt(Number(u.chainId),o,s,{appId:p.id}),F=await N.waitForTransactionReceipt({hash:x});if(F.status==="reverted")throw Error("Transaction failed");De(F)}catch(i){console.warn({transaction:S?.tx??u,error:i}),ve(i)}finally{be(!1)}}},validation:Pe,hasScanDetails:!!W,setIsScanDetailsOpen:te,preventMaliciousTransaction:ne,setPreventMaliciousTransaction:ke,tokensSent:Le,tokensReceived:ue,isScanning:G==="in progress",isCancellable:t.sendTransaction?.uiOptions?.isCancellable??!1,functionName:ae})}};export{ri as SendTransactionScreen,ri as default};
