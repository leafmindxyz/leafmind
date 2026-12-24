import{a as c}from"./part-DOULDB4B.js";import{a as s,b as l,d as n}from"./part-4NQKNXXP.js";import{b as $}from"./part-GUCVXVOU.js";import{e as g,g as a}from"./part-QCTMBZXS.js";a();var t=g($(),1);var y=({children:o,color:i,isLoading:r,isPulsing:e,...d})=>(0,t.jsx)(p,{$color:i,$isLoading:r,$isPulsing:e,...d,children:o}),p=l.span`
  padding: 0.25rem;
  font-size: 0.75rem;
  font-weight: 500;
  line-height: 1rem; /* 150% */
  border-radius: var(--privy-border-radius-xs);
  display: flex;
  align-items: center;
  ${o=>{let i,r;o.$color==="green"&&(i="var(--privy-color-success-dark)",r="var(--privy-color-success-light)"),o.$color==="red"&&(i="var(--privy-color-error)",r="var(--privy-color-error-light)"),o.$color==="gray"&&(i="var(--privy-color-foreground-2)",r="var(--privy-color-background-2)");let e=n`
      from, to {
        background-color: ${r};
      }

      50% {
        background-color: rgba(${r}, 0.8);
      }
    `;return s`
      color: ${i};
      background-color: ${r};
      ${o.$isPulsing&&s`
        animation: ${e} 3s linear infinite;
      `};
    `}}

  ${c}
`;export{y as a};
