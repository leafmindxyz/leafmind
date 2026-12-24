import{a as q}from"./part-7R3GCEDG.js";import{b as E,e as L}from"./part-OPGSEOH4.js";import{m as j}from"./part-KJZYS5IC.js";import{b as f}from"./part-4NQKNXXP.js";import{H as $,S as d,Sa as U,T as u,V as S,W as T,X as V,Y as z}from"./part-OROGSCGF.js";import{a as H,b as N}from"./part-GUCVXVOU.js";import{e as b,g as p}from"./part-QCTMBZXS.js";p();var r=b(N(),1),t=b(H(),1);p();var s=b(N(),1);var R=({value:o,onChange:h,"aria-label":g})=>(0,s.jsx)("select",{value:o,onChange:h,"aria-label":g,children:T.map((l=>(0,s.jsxs)("option",{value:l.code,children:[l.code," +",l.callCode]},l.code)))});var no=(0,t.forwardRef)(((o,h)=>{let g=U(),[l,B]=(0,t.useState)(!1),{accountType:D}=j(),[n,x]=(0,t.useState)(""),[a,F]=(0,t.useState)(o.defaultCountry??g?.intl.defaultCountry??"US"),I=d(n,a),v=S(a),A=V(a),K=$(a),y=!I,[w,C]=(0,t.useState)(!1),G=K.length,k=e=>{let i=e.target.value;F(i),x(""),o.onChange&&o.onChange({rawPhoneNumber:n,qualifiedPhoneNumber:u(n,i),countryCode:i,isValid:d(n,a)})},P=(e,i)=>{try{let c=e.replace(/\D/g,"")===n.replace(/\D/g,"")?e:v.input(e);x(c),o.onChange&&o.onChange({rawPhoneNumber:c,qualifiedPhoneNumber:u(e,i),countryCode:i,isValid:d(e,i)})}catch(c){console.error("Error processing phone number:",c)}},m=()=>{C(!0);let e=u(n,a);o.onSubmit({rawPhoneNumber:n,qualifiedPhoneNumber:e,countryCode:a,isValid:d(n,a)}).finally((()=>C(!1)))};return(0,t.useEffect)((()=>{if(o.defaultValue){let e=z(o.defaultValue);v.reset(),k({target:{value:e.countryCode}}),P(e.phone,e.countryCode)}}),[o.defaultValue]),(0,r.jsxs)(r.Fragment,{children:[(0,r.jsx)(M,{children:(0,r.jsxs)(O,{$callingCodeLength:G,$stacked:o.stacked,children:[(0,r.jsx)(R,{value:a,onChange:k}),(0,r.jsx)("input",{ref:h,id:"phone-number-input",className:"login-method-button",type:"tel",placeholder:A,onFocus:()=>B(!0),onChange:e=>{P(e.target.value,a)},onKeyUp:e=>{e.key==="Enter"&&m()},value:n,autoComplete:"tel"}),D!=="phone"||l||o.hideRecent?o.stacked||o.noIncludeSubmitButton?(0,r.jsx)("span",{}):(0,r.jsx)(L,{isSubmitting:w,onClick:m,disabled:y,children:"Submit"}):(0,r.jsx)(q,{color:"gray",children:"Recent"})]})}),o.stacked&&!o.noIncludeSubmitButton?(0,r.jsx)(E,{loading:w,loadingText:null,onClick:m,disabled:y,children:"Submit"}):null]})})),M=f.div`
  width: 100%;
`,O=f.label`
  --country-code-dropdown-width: calc(54px + calc(12 * ${o=>o.$callingCodeLength}px));
  --phone-input-extra-padding-left: calc(12px + calc(3 * ${o=>o.$callingCodeLength}px));
  display: block;
  position: relative;
  width: 100%;

  /* Tablet and Up */
  @media (min-width: 441px) {
    --country-code-dropdown-width: calc(52px + calc(10 * ${o=>o.$callingCodeLength}px));
  }

  && > select {
    font-size: 16px;
    height: 24px;
    position: absolute;
    margin: 13px calc(var(--country-code-dropdown-width) / 4);
    line-height: 24px;
    width: var(--country-code-dropdown-width);
    background-color: var(--privy-color-background);
    background-size: auto;
    background-position-x: right;
    cursor: pointer;

    /* Tablet and Up */
    @media (min-width: 441px) {
      font-size: 14px;
      width: var(--country-code-dropdown-width);
    }

    :focus {
      outline: none;
      box-shadow: none;
    }
  }

  && > input {
    font-size: 16px;
    line-height: 24px;
    color: var(--privy-color-foreground);

    overflow: hidden;
    white-space: nowrap;
    text-overflow: ellipsis;

    padding: 12px 88px 12px
      calc(var(--country-code-dropdown-width) + var(--phone-input-extra-padding-left));
    padding-right: ${o=>o.$stacked?"16px":"88px"};
    flex-grow: 1;
    background: var(--privy-color-background);
    border: 1px solid var(--privy-color-foreground-4);
    border-radius: var(--privy-border-radius-md);
    width: 100%;

    :focus {
      outline: none;
      border-color: var(--privy-color-accent);
    }

    :autofill,
    :-webkit-autofill {
      background: var(--privy-color-background);
    }

    /* Tablet and Up */
    @media (min-width: 441px) {
      font-size: 14px;
      padding-right: 78px;
    }
  }

  && > :last-child {
    right: 16px;
    position: absolute;
    top: 50%;
    transform: translate(0, -50%);
  }

  && > button:last-child {
    right: 0;
    line-height: 24px;
    padding: 13px 17px;

    :focus {
      outline: none;
      border-color: var(--privy-color-accent);
    }
  }

  && > input::placeholder {
    color: var(--privy-color-foreground-3);
  }
`;export{no as a};
