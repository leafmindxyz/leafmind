import{a as T,b as g}from"./part-RWRF27HW.js";import{d as B,l as b,r as S}from"./part-INGO4GIJ.js";import{a as k}from"./part-4PFW3XQW.js";import{i as N}from"./part-WDIFFCW5.js";import{a as w,b as o,g as z}from"./part-4NQKNXXP.js";import{c as x,j as u}from"./part-BVQUXFTF.js";import{Da as P,Wa as A,Ya as L}from"./part-OROGSCGF.js";import{a as j,b as D}from"./part-GUCVXVOU.js";import{e as E,g as I}from"./part-QCTMBZXS.js";I();var e=E(D(),1);var l=E(j(),1);var _=({passkeys:s,name:c,isLoading:h,errorReason:m,success:d,expanded:t,onLinkPasskey:y,onUnlinkPasskey:n,onExpand:r,onBack:i,onClose:a})=>d?(0,e.jsx)(k,{title:"Passkeys updated",icon:B,iconVariant:"success",primaryCta:{label:"Done",onClick:a},onClose:a,watermark:!0}):t?(0,e.jsx)(k,{icon:b,title:"Your passkeys",onBack:i,onClose:a,watermark:!0,children:(0,e.jsx)(U,{passkeys:s,expanded:t,onUnlink:n,onExpand:r})}):(0,e.jsxs)(k,{icon:b,title:"Set up passkey verification",subtitle:"Verify with passkey",primaryCta:{label:"Add new passkey",onClick:y,loading:h},onClose:a,watermark:!0,helpText:m||void 0,children:[s.length===0?(0,e.jsx)(F,{}):(0,e.jsx)(M,{children:(0,e.jsx)(U,{passkeys:s,expanded:t,onUnlink:n,onExpand:r})}),c?(0,e.jsxs)(O,{children:[(0,e.jsx)(V,{children:"New Passkey Name"}),(0,e.jsx)($,{children:c})]}):null]}),M=o.div`
  margin-bottom: 0.75rem;
`,O=o.div`
  margin-top: 0.25rem;
`,V=o.div`
  color: var(--privy-color-foreground-2);
  font-size: 0.75rem;
  font-weight: 500;
  line-height: 1rem;
  margin-bottom: 0.25rem;
`,$=o.div`
  color: var(--privy-color-foreground);
  font-size: 0.875rem;
  line-height: 1.25rem;
`,U=({passkeys:s,expanded:c,onUnlink:h,onExpand:m})=>{let[d,t]=(0,l.useState)([]),y=c?s.length:2;return(0,e.jsxs)("div",{children:[(0,e.jsx)(q,{children:"Your passkeys"}),(0,e.jsxs)(K,{children:[s.slice(0,y).map((n=>{return(0,e.jsxs)(J,{children:[(0,e.jsxs)("div",{children:[(0,e.jsx)(G,{children:(r=n,r.authenticatorName?r.createdWithBrowser?`${r.authenticatorName} on ${r.createdWithBrowser}`:r.authenticatorName:r.createdWithBrowser?r.createdWithOs?`${r.createdWithBrowser} on ${r.createdWithOs}`:`${r.createdWithBrowser}`:"Unknown device")}),(0,e.jsxs)(H,{children:["Last used:"," ",(n.latestVerifiedAt??n.firstVerifiedAt)?.toLocaleString()??"N/A"]})]}),(0,e.jsx)(X,{disabled:d.includes(n.credentialId),onClick:()=>(async i=>{t((a=>a.concat([i]))),await h(i),t((a=>a.filter((f=>f!==i))))})(n.credentialId),children:d.includes(n.credentialId)?(0,e.jsx)(z,{}):(0,e.jsx)(S,{size:16})})]},n.credentialId);var r})),s.length>2&&!c&&(0,e.jsx)(Y,{onClick:m,children:"View all"})]})]})},F=()=>(0,e.jsxs)(T,{style:{color:"var(--privy-color-foreground)"},children:[(0,e.jsx)(g,{children:"Verify with Touch ID, Face ID, PIN, or hardware key"}),(0,e.jsx)(g,{children:"Takes seconds to set up and use"}),(0,e.jsx)(g,{children:"Use your passkey to verify transactions and login to your account"})]}),ce={component:()=>{let{user:s}=L(),{unlink:c}=N(),{linkWithPasskey:h,closePrivyModal:m}=P(),{data:d}=A(),t=s?.linkedAccounts.filter((p=>p.type==="passkey")),[y,n]=(0,l.useState)(!1),[r,i]=(0,l.useState)(""),[a,f]=(0,l.useState)(!1),[W,v]=(0,l.useState)(!1);return(0,l.useEffect)((()=>{t.length===0&&v(!1)}),[t.length]),(0,e.jsx)(_,{passkeys:t,name:d?.passkeyAuthModalData?.name,isLoading:y,errorReason:r,success:a,expanded:W,onLinkPasskey:()=>{n(!0),h({name:d?.passkeyAuthModalData?.name}).then((()=>f(!0))).catch((p=>{if(p instanceof x){if(p.privyErrorCode===u.CANNOT_LINK_MORE_OF_TYPE)return void i("Cannot link more passkeys to account.");if(p.privyErrorCode===u.PASSKEY_NOT_ALLOWED)return void i("Passkey request timed out or rejected by user.")}i("Unknown error occurred.")})).finally((()=>{n(!1)}))},onUnlinkPasskey:async p=>(n(!0),await c({credentialId:p}).then((()=>f(!0))).catch((C=>{C instanceof x&&C.privyErrorCode===u.MISSING_MFA_CREDENTIALS?i("Cannot unlink a passkey enrolled in MFA"):i("Unknown error occurred.")})).finally((()=>{n(!1)}))),onExpand:()=>v(!0),onBack:()=>v(!1),onClose:()=>m()})}},de=o.div`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 180px;
  height: 90px;
  border-radius: 50%;
  svg + svg {
    margin-left: 12px;
  }
  > svg {
    z-index: 2;
    color: var(--privy-color-accent) !important;
    stroke: var(--privy-color-accent) !important;
    fill: var(--privy-color-accent) !important;
  }
`,R=w`
  && {
    width: 100%;
    font-size: 0.875rem;
    line-height: 1rem;

    /* Tablet and Up */
    @media (min-width: 440px) {
      font-size: 14px;
    }

    display: flex;
    gap: 12px;
    justify-content: center;

    padding: 6px 8px;
    background-color: var(--privy-color-background);
    transition: background-color 200ms ease;
    color: var(--privy-color-accent) !important;

    :focus {
      outline: none;
      box-shadow: none;
    }
  }
`,Y=o.button`
  ${R}
`,K=o.div`
  display: flex;
  flex-direction: column;
  align-items: stretch;
  gap: 0.8rem;
  padding: 0.5rem 0 0;
  flex-grow: 1;
  width: 100%;
`,q=o.div`
  line-height: 20px;
  height: 20px;
  font-size: 1em;
  font-weight: 450;
  display: flex;
  justify-content: flex-start;
  width: 100%;
`,G=o.div`
  font-size: 1em;
  line-height: 1.3em;
  font-weight: 500;
  color: var(--privy-color-foreground-2);
  padding: 0.2em 0;
`,H=o.div`
  font-size: 0.875rem;
  line-height: 1rem;
  color: var(--privy-color-foreground-2);
  padding: 0.2em 0;
`,J=o.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 1em;
  gap: 10px;
  font-size: 0.875rem;
  line-height: 1rem;
  text-align: left;
  border-radius: 8px;
  border: 1px solid var(--privy-color-border-default) !important;
  width: 100%;
  height: 5em;
`,Q=w`
  :focus,
  :hover,
  :active {
    outline: none;
  }
  display: flex;
  width: 2em;
  height: 2em;
  justify-content: center;
  align-items: center;
  svg {
    color: var(--privy-color-error);
  }
  svg:hover {
    color: var(--privy-color-foreground-3);
  }
`,X=o.button`
  ${Q}
`;export{_ as a,ce as b,de as c,Y as d};
