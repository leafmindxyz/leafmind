import{d as U,f as W,k as E,m as H,n as N}from"./part-ZFHH7NYH.js";import{a as _}from"./part-IY3W3QML.js";import"./part-OLS3ALO7.js";import{g as R}from"./part-JC5MD2HU.js";import{a as o}from"./part-WWKDK4QW.js";import{b as T}from"./part-OPGSEOH4.js";import{i as O}from"./part-3I2M5NTL.js";import"./part-WDIFFCW5.js";import"./part-J3SGO2XQ.js";import"./part-NZFRMAXP.js";import"./part-KJZYS5IC.js";import"./part-L5VNQZ2G.js";import{a as I,b as n}from"./part-4NQKNXXP.js";import"./part-X6JPEDTV.js";import"./part-4UDP5TKF.js";import"./part-2BZSIEI4.js";import"./part-XBWHBP7K.js";import"./part-KGQQPPSC.js";import{l as S}from"./part-BVQUXFTF.js";import{Da as A,La as C,Wa as k,Ya as P}from"./part-OROGSCGF.js";import{a as q,b as G}from"./part-GUCVXVOU.js";import"./part-6OSGGB6V.js";import"./part-PC3UVPAU.js";import"./part-57M3I7BI.js";import"./part-G5GR4SCT.js";import"./part-PGAAKNGB.js";import"./part-NLYN2FXZ.js";import{e as b,g as x}from"./part-QCTMBZXS.js";x();var e=b(G(),1);var a=b(q(),1);var de={component:()=>{let[s,m]=(0,a.useState)(!0),{authenticated:p,user:V}=P(),{walletProxy:u,closePrivyModal:y,createAnalyticsEvent:v,client:$}=A(),{navigate:j,data:F,onUserCloseViaDialogOrKeybindRef:z}=k(),[l,B]=(0,a.useState)(void 0),[f,d]=(0,a.useState)(""),[c,w]=(0,a.useState)(!1),{entropyId:h,entropyIdVerifier:D,onCompleteNavigateTo:g,onSuccess:K,onFailure:M}=F.recoverWallet,i=(r="User exited before their wallet could be recovered")=>{y({shouldCallAuthOnSuccess:!1}),M(typeof r=="string"?new S(r):r)};return z.current=i,(0,a.useEffect)((()=>{if(!p)return i("User must be authenticated and have a Privy wallet before it can be recovered")}),[p]),(0,e.jsxs)(o,{children:[(0,e.jsx)(o.Header,{icon:_,title:"Enter your password",subtitle:"Please provision your account on this new device. To continue, enter your recovery password.",showClose:!0,onClose:i}),(0,e.jsx)(o.Body,{children:(0,e.jsx)(J,{children:(0,e.jsxs)("div",{children:[(0,e.jsxs)(W,{children:[(0,e.jsx)(U,{type:s?"password":"text",onChange:r=>(t=>{t&&B(t)})(r.target.value),disabled:c,style:{paddingRight:"2.3rem"}}),(0,e.jsx)(E,{style:{right:"0.75rem"},children:s?(0,e.jsx)(H,{onClick:()=>m(!1)}):(0,e.jsx)(N,{onClick:()=>m(!0)})})]}),!!f&&(0,e.jsx)(L,{children:f})]})})}),(0,e.jsxs)(o.Footer,{children:[(0,e.jsx)(o.HelpText,{children:(0,e.jsxs)(R,{children:[(0,e.jsx)("h4",{children:"Why is this necessary?"}),(0,e.jsx)("p",{children:"You previously set a password for this wallet. This helps ensure only you can access it"})]})}),(0,e.jsx)(o.Actions,{children:(0,e.jsx)(Q,{loading:c||!u,disabled:!l,onClick:async()=>{w(!0);let r=await $.getAccessToken(),t=C(V,h);if(!r||!t||l===null)return i("User must be authenticated and have a Privy wallet before it can be recovered");try{v({eventName:"embedded_wallet_recovery_started",payload:{walletAddress:t.address}}),await u?.recover({accessToken:r,entropyId:h,entropyIdVerifier:D,recoveryPassword:l}),d(""),g?j(g):y({shouldCallAuthOnSuccess:!1}),K?.(t),v({eventName:"embedded_wallet_recovery_completed",payload:{walletAddress:t.address}})}catch(Y){O(Y)?d("Invalid recovery password, please try again."):d("An error has occurred, please try again.")}finally{w(!1)}},$hideAnimations:!h&&c,children:"Recover your account"})}),(0,e.jsx)(o.Watermark,{})]})]})}},J=n.div`
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
`,L=n.div`
  line-height: 20px;
  height: 20px;
  font-size: 13px;
  color: var(--privy-color-error);
  text-align: left;
  margin-top: 0.5rem;
`,Q=n(T)`
  ${({$hideAnimations:s})=>s&&I`
      && {
        /* Remove animations because the recoverWallet task on the iframe partially
           blocks the renderer, so the animation stutters and doesn't look good */
        transition: none;
      }
    `}
`;export{de as PasswordRecoveryScreen,de as default};
