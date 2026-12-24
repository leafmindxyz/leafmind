import{g as u,k as f}from"./part-OPGSEOH4.js";import{b as t,e as h}from"./part-4NQKNXXP.js";import{a as C,b as v}from"./part-GUCVXVOU.js";import{e as p,g as c}from"./part-QCTMBZXS.js";c();var r=p(v(),1),o=p(C(),1);c();var l=p(v(),1);var m=({size:e,centerIcon:i})=>(0,l.jsx)(V,{$size:e,children:(0,l.jsxs)(B,{children:[(0,l.jsx)(F,{}),(0,l.jsx)(H,{}),i?(0,l.jsx)(T,{children:i}):null]})}),V=t.div`
  --spinner-size: ${e=>e.$size?e.$size:"96px"};

  display: inline-flex;
  justify-content: center;
  align-items: center;

  @media all and (display-mode: standalone) {
    margin-bottom: 30px;
  }
`,B=t.div`
  position: relative;
  height: var(--spinner-size);
  width: var(--spinner-size);

  opacity: 1;
  animation: fadein 200ms ease;
`,T=t.div`
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  svg,
  img {
    width: calc(var(--spinner-size) * 0.4);
    height: calc(var(--spinner-size) * 0.4);
    border-radius: var(--privy-border-radius-full);
  }
`,F=t.div`
  position: absolute;
  inset: 0;
  width: var(--spinner-size);
  height: var(--spinner-size);

  && {
    border: 4px solid var(--privy-color-border-default);
    border-radius: 50%;
  }
`,H=t.div`
  position: absolute;
  inset: 0;
  width: var(--spinner-size);
  height: var(--spinner-size);
  animation: spin 1200ms linear infinite;

  && {
    border: 4px solid;
    border-color: var(--privy-color-icon-subtle) transparent transparent transparent;
    border-radius: 50%;
  }

  @keyframes spin {
    from {
      transform: rotate(0deg);
    }
    to {
      transform: rotate(360deg);
    }
  }
`;var L=t.div`
  /* spacing tokens */
  --screen-space: 16px; /* base 1x = 16 */
  --screen-space-lg: calc(var(--screen-space) * 1.5); /* 24px */

  position: relative;
  overflow: hidden;
  margin: 0 calc(-1 * var(--screen-space)); /* extends over modal padding */
  height: 100%;
  border-radius: var(--privy-border-radius-lg);
`,N=t.div`
  display: flex;
  flex-direction: column;
  gap: calc(var(--screen-space) * 1.5);
  width: 100%;
  background: var(--privy-color-background);
  padding: 0 var(--screen-space-lg) var(--screen-space);
  height: 100%;
  border-radius: var(--privy-border-radius-lg);
`,R=t.div`
  position: relative;
  display: flex;
  flex-direction: column;
`,A=t(f)`
  margin: 0 -8px;
`,M=t.div`
  flex: 1 1 auto;
  display: flex;
  flex-direction: column;

  /* Enable scrolling */
  overflow-y: auto;

  /* Hide scrollbar but keep functionality when scrollable */
  /* Add padding for focus outline space, offset with negative margin */
  padding: 3px;
  margin: -3px;

  &::-webkit-scrollbar {
    display: none;
  }
  scrollbar-gutter: stable both-edges;
  scrollbar-width: none;
  -ms-overflow-style: none;

  /* Gradient effect for scroll indication */
  ${({$colorScheme:e})=>e==="light"?"background: linear-gradient(var(--privy-color-background), var(--privy-color-background) 70%) bottom, linear-gradient(rgba(0, 0, 0, 0) 20%, rgba(0, 0, 0, 0.06)) bottom;":e==="dark"?"background: linear-gradient(var(--privy-color-background), var(--privy-color-background) 70%) bottom, linear-gradient(rgba(255, 255, 255, 0) 20%, rgba(255, 255, 255, 0.06)) bottom;":void 0}

  background-repeat: no-repeat;
  background-size:
    100% 32px,
    100% 16px;
  background-attachment: local, scroll;
`,W=t.div`
  display: flex;
  flex-direction: column;
  gap: var(--screen-space-lg);
  margin-top: 1.5rem;
`,G=t.div`
  text-align: center;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--screen-space);
`,q=t.div`
  display: flex;
  flex-direction: column;
  gap: 4px;
`,D=t.h3`
  && {
    font-size: 20px;
    line-height: 32px;
    font-weight: 500;
    color: var(--privy-color-foreground);
    margin: 0;
  }
`,J=t.p`
  && {
    margin: 0;
    font-size: 16px;
    font-weight: 300;
    line-height: 24px;
    color: var(--privy-color-foreground);
  }
`,x=t.div`
  background: ${({$variant:e})=>{switch(e){case"success":return"var(--privy-color-success-bg)";case"warning":return"var(--privy-color-warn)";case"error":return"var(--privy-color-error-bg)";case"loading":case"logo":return"transparent";default:return"var(--privy-color-background-2)"}}};

  border-radius: 50%;
  width: 64px;
  height: 64px;
  display: flex;
  align-items: center;
  justify-content: center;
`,K=t.div`
  display: flex;
  align-items: center;
  justify-content: center;

  img,
  svg {
    max-height: 90px;
    max-width: 180px;
  }
`,O=t.div`
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  width: 100%;
  height: 82px;

  > div {
    position: relative;
  }

  > div > :first-child {
    position: relative;
  }

  > div > :last-child {
    position: absolute;
    left: 50%;
    top: 50%;
    transform: translate(-50%, -50%);
  }
`,n=({children:e,...i})=>(0,r.jsx)(L,{children:(0,r.jsx)(N,{...i,children:e})}),P=t.div`
  position: absolute;
  top: 0;
  left: calc(-1 * var(--screen-space-lg));
  width: calc(100% + calc(var(--screen-space-lg) * 2));
  height: 4px;
  background: var(--privy-color-background-2);
  border-top-left-radius: inherit;
  border-top-right-radius: inherit;
  overflow: hidden;
`,Q=t(u)`
  padding: 0;
  && a {
    padding: 0;
    color: var(--privy-color-foreground-3);
  }
`,U=t.div`
  height: 100%;
  width: ${({pct:e})=>e}%;
  background: var(--privy-color-foreground-3);
  border-radius: 2px;
  transition: width 300ms ease-in-out;
`,X=({step:e})=>e?(0,r.jsx)(P,{children:(0,r.jsx)(U,{pct:Math.min(100,e.current/e.total*100)})}):null;n.Header=({title:e,subtitle:i,icon:a,iconVariant:s,iconLoadingStatus:d,showBack:b,onBack:y,showInfo:w,onInfo:k,showClose:z,onClose:$,step:g,headerTitle:j,eyebrow:S,...E})=>(0,r.jsxs)(R,{...E,children:[(0,r.jsx)(A,{backFn:b?y:void 0,infoFn:w?k:void 0,onClose:$,title:j,eyebrow:S,closeable:z}),(0,r.jsx)(n.Title,{title:e,subtitle:i,icon:a,iconVariant:s,iconLoadingStatus:d}),g&&(0,r.jsx)(X,{step:g})]}),n.Title=({title:e,subtitle:i,icon:a,iconVariant:s,iconLoadingStatus:d})=>a||s||e||i?(0,r.jsxs)(G,{children:[a||s?(0,r.jsx)(n.Icon,{icon:a,variant:s,loadingStatus:d}):null,!(!e&&!i)&&(0,r.jsxs)(q,{children:[e&&(0,r.jsx)(D,{children:e}),i&&(0,r.jsx)(J,{children:i})]})]}):null,(n.Body=o.default.forwardRef((({children:e,...i},a)=>(0,r.jsx)(M,{ref:a,...i,children:e})))).displayName="Screen.Body",n.Footer=({children:e,...i})=>(0,r.jsx)(W,{id:"privy-content-footer-container",...i,children:e}),n.Actions=({children:e,...i})=>(0,r.jsx)(Y,{...i,children:e}),n.HelpText=({children:e,...i})=>(0,r.jsx)(Z,{...i,children:e}),n.FooterText=({children:e,...i})=>(0,r.jsx)(_,{...i,children:e}),n.Watermark=()=>(0,r.jsx)(Q,{}),n.Icon=({icon:e,variant:i="subtle",loadingStatus:a})=>i==="logo"&&e?(0,r.jsx)(K,typeof e=="string"?{children:(0,r.jsx)("img",{src:e,alt:""})}:o.default.isValidElement(e)?{children:e}:{children:o.default.createElement(e)}):i==="loading"?e?(0,r.jsx)(O,{children:(0,r.jsxs)("div",{style:{display:"flex",alignItems:"center",justifyContent:"center"},children:[(0,r.jsx)(h,{success:a?.success,fail:a?.fail}),typeof e=="string"?(0,r.jsx)("span",{style:{background:`url('${e}') 0 0 / contain`,height:"38px",width:"38px",borderRadius:"6px",margin:"auto",backgroundSize:"contain"}}):o.default.isValidElement(e)?o.default.cloneElement(e,{style:{width:"38px",height:"38px"}}):o.default.createElement(e,{style:{width:"38px",height:"38px"}})]})}):(0,r.jsx)(x,{$variant:i,children:(0,r.jsx)(m,{size:"64px"})}):(0,r.jsx)(x,{$variant:i,children:e&&(typeof e=="string"?(0,r.jsx)("img",{src:e,alt:"",style:{width:"32px",height:"32px",borderRadius:"6px"}}):o.default.isValidElement(e)?e:o.default.createElement(e,{width:32,height:32,stroke:(()=>{switch(i){case"success":return"var(--privy-color-icon-success)";case"warning":return"var(--privy-color-icon-warning)";case"error":return"var(--privy-color-icon-error)";default:return"var(--privy-color-icon-muted)"}})(),strokeWidth:2}))});var Y=t.div`
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: calc(var(--screen-space) / 2);
`,Z=t.div`
  && {
    margin: 0;
    width: 100%;
    text-align: center;
    color: var(--privy-color-foreground-2);
    font-size: 13px;
    line-height: 20px;

    & a {
      text-decoration: underline;
    }
  }
`,_=t.div`
  && {
    margin-top: -1rem;
    width: 100%;
    text-align: center;
    color: var(--privy-color-foreground-2);
    font-size: 0.6875rem; /* 11px */
    line-height: 1rem; /* 16px */
  }
`;export{n as a};
