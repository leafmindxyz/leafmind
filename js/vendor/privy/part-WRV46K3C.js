import{a as j,b as k}from"./part-CFZOPWCV.js";import{a as F}from"./part-VK34MNQU.js";import{q as I}from"./part-INGO4GIJ.js";import{f as z}from"./part-JC5MD2HU.js";import{a as P}from"./part-4PFW3XQW.js";import"./part-WWKDK4QW.js";import"./part-OPGSEOH4.js";import{b as d}from"./part-4NQKNXXP.js";import{y as x,z as E}from"./part-4UDP5TKF.js";import"./part-2BZSIEI4.js";import"./part-XBWHBP7K.js";import"./part-KGQQPPSC.js";import"./part-BVQUXFTF.js";import{Da as U,G as A,J as N,L as f,Wa as M,Ya as O,b as R}from"./part-OROGSCGF.js";import{a as Q,b as B}from"./part-GUCVXVOU.js";import"./part-6OSGGB6V.js";import"./part-PC3UVPAU.js";import"./part-57M3I7BI.js";import"./part-G5GR4SCT.js";import{h as D,t as L}from"./part-PGAAKNGB.js";import"./part-NLYN2FXZ.js";import{e as _,g as v}from"./part-QCTMBZXS.js";v();var t=_(B(),1);var a=_(Q(),1);var X=d.img`
  && {
    height: ${e=>e.size==="sm"?"65px":"140px"};
    width: ${e=>e.size==="sm"?"65px":"140px"};
    border-radius: 16px;
    margin-bottom: 12px;
  }
`,Y=e=>{if(!D(e))return e;try{let i=L(e);return i.includes("�")?e:i}catch{return e}},Z=e=>{try{let i=R.decode(e),o=new TextDecoder().decode(i);return o.includes("�")?e:o}catch{return e}},ee=e=>{let{types:i,primaryType:o,...l}=e.typedData;return(0,t.jsxs)(t.Fragment,{children:[(0,t.jsx)(oe,{data:l}),(0,t.jsx)(F,{text:(s=e.typedData,JSON.stringify(s,null,2)),itemName:"full payload to clipboard"})," "]});var s},te=({method:e,messageData:i,copy:o,iconUrl:l,isLoading:s,success:p,walletProxyIsLoading:g,errorMessage:u,isCancellable:h,onSign:c,onCancel:C,onClose:m})=>(0,t.jsx)(P,{title:o.title,subtitle:o.description,showClose:!0,onClose:m,icon:I,iconVariant:"subtle",helpText:u?(0,t.jsx)(ie,{children:u}):void 0,primaryCta:{label:o.buttonText,onClick:c,disabled:s||p||g,loading:s},secondaryCta:h?{label:"Not now",onClick:C,disabled:s||p||g}:void 0,watermark:!0,children:(0,t.jsxs)(z,{children:[l?(0,t.jsx)(X,{style:{alignSelf:"center"},size:"sm",src:l,alt:"app image"}):null,(0,t.jsxs)(re,{children:[e==="personal_sign"&&(0,t.jsx)(q,{children:Y(i)}),e==="eth_signTypedData_v4"&&(0,t.jsx)(ee,{typedData:i}),e==="solana_signMessage"&&(0,t.jsx)(q,{children:Z(i)})]})]})}),Se={component:()=>{let{authenticated:e}=O(),{initializeWalletProxy:i,closePrivyModal:o}=U(),{navigate:l,data:s,onUserCloseViaDialogOrKeybindRef:p}=M(),[g,u]=(0,a.useState)(!0),[h,c]=(0,a.useState)(""),[C,m]=(0,a.useState)(),[S,w]=(0,a.useState)(null),[V,b]=(0,a.useState)(!1);(0,a.useEffect)((()=>{e||l("LandingScreen")}),[e]),(0,a.useEffect)((()=>{i(3e4).then((r=>{u(!1),r||(c("An error has occurred, please try again."),m(new E(new x(h,f.E32603_DEFAULT_INTERNAL_ERROR.eipCode))))}))}),[]);let{method:J,data:W,confirmAndSign:$,onSuccess:G,onFailure:H,uiOptions:n}=s.signMessage,K={title:n?.title||"Sign message",description:n?.description||"Signing this message will not cost you any fees.",buttonText:n?.buttonText||"Sign and continue"},y=r=>{r?G(r):H(C||new E(new x("The user rejected the request.",f.E4001_USER_REJECTED_REQUEST.eipCode))),o({shouldCallAuthOnSuccess:!1}),setTimeout((()=>{w(null),c(""),m(void 0)}),200)};return p.current=()=>{y(S)},(0,t.jsx)(te,{method:J,messageData:W,copy:K,iconUrl:n?.iconUrl&&typeof n.iconUrl=="string"?n.iconUrl:void 0,isLoading:V,success:S!==null,walletProxyIsLoading:g,errorMessage:h,isCancellable:n?.isCancellable,onSign:async()=>{b(!0),c("");try{let r=await $();w(r),b(!1),setTimeout((()=>{y(r)}),1400)}catch(r){console.error(r);let T=r instanceof N&&r.code===A.MISSING_MFA_ENROLLMENT?r.message:"An error has occurred, please try again.";c(T),m(new E(new x(T,f.E32603_DEFAULT_INTERNAL_ERROR.eipCode))),b(!1)}},onCancel:()=>y(null),onClose:()=>y(S)})}},re=d.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 16px;
`,ie=d.p`
  && {
    margin: 0;
    width: 100%;
    text-align: center;
    color: var(--privy-color-error-dark);
    font-size: 14px;
    line-height: 22px;
  }
`,oe=d(k)`
  margin-top: 0;
`,q=d(j)`
  margin-top: 0;
`;export{Se as SignRequestScreen,te as SignRequestView,Se as default};
