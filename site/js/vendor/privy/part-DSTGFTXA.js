import{b as n,i as c}from"./part-INGO4GIJ.js";import{d as l}from"./part-OPGSEOH4.js";import{b as i}from"./part-4NQKNXXP.js";import{j as a}from"./part-XBWHBP7K.js";import{a as y,b as u}from"./part-GUCVXVOU.js";import{e as g,g as x}from"./part-QCTMBZXS.js";x();var e=g(u(),1);var t=g(y(),1);var b=({address:r,showCopyIcon:p,url:d,className:m})=>{let[o,f]=(0,t.useState)(!1);function h(s){s.stopPropagation(),navigator.clipboard.writeText(r).then((()=>f(!0))).catch(console.error)}return(0,t.useEffect)((()=>{if(o){let s=setTimeout((()=>f(!1)),3e3);return()=>clearTimeout(s)}}),[o]),(0,e.jsxs)(z,d?{children:[(0,e.jsx)(v,{title:r,className:m,href:`${d}/address/${r}`,target:"_blank",children:a(r)}),p&&(0,e.jsx)(l,{onClick:h,size:"sm",style:{gap:"0.375rem"},children:(0,e.jsxs)(e.Fragment,o?{children:["Copied",(0,e.jsx)(n,{size:16})]}:{children:["Copy",(0,e.jsx)(c,{size:16})]})})]}:{children:[(0,e.jsx)(C,{title:r,className:m,children:a(r)}),p&&(0,e.jsx)(l,{onClick:h,size:"sm",style:{gap:"0.375rem",fontSize:"14px"},children:(0,e.jsxs)(e.Fragment,o?{children:["Copied",(0,e.jsx)(n,{size:14})]}:{children:["Copy",(0,e.jsx)(c,{size:14})]})})]})},z=i.span`
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
`,C=i.span`
  font-size: 14px;
  font-weight: 500;
  color: var(--privy-color-foreground);
`,v=i.a`
  font-size: 14px;
  color: var(--privy-color-foreground);
  text-decoration: none;

  &:hover {
    text-decoration: underline;
  }
`;export{b as a};
