(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,23622,e=>{"use strict";let t=(0,e.i(75254).default)("ban",[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"m4.9 4.9 14.2 14.2",key:"1m5liu"}]]);e.s(["Ban",()=>t],23622)},23287,e=>{"use strict";let t=(0,e.i(75254).default)("circle-check",[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["path",{d:"m9 12 2 2 4-4",key:"dzmm74"}]]);e.s(["default",()=>t])},95468,e=>{"use strict";var t=e.i(23287);e.s(["CheckCircle2",()=>t.default])},27612,e=>{"use strict";let t=(0,e.i(75254).default)("trash-2",[["path",{d:"M3 6h18",key:"d0wm0j"}],["path",{d:"M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6",key:"4alrt4"}],["path",{d:"M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2",key:"v07s0e"}],["line",{x1:"10",x2:"10",y1:"11",y2:"17",key:"1uufr5"}],["line",{x1:"14",x2:"14",y1:"11",y2:"17",key:"xtxkd"}]]);e.s(["Trash2",()=>t],27612)},3281,60994,e=>{"use strict";let t=(0,e.i(75254).default)("printer",[["path",{d:"M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2",key:"143wyd"}],["path",{d:"M6 9V3a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v6",key:"1itne7"}],["rect",{x:"6",y:"14",width:"12",height:"8",rx:"1",key:"1ue0tg"}]]);e.s(["Printer",()=>t],3281);var a=e.i(13248);let r=e=>e.replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;");function i(e){let t,i,l,o,s,n=(t=(()=>{try{let e=window.location.href,t=e.endsWith("/")?e:e.replace(/[^/]*$/,"");return{regular:new URL("fonts/Vazirmatn-Regular.woff2",t).href,bold:new URL("fonts/Vazirmatn-Bold.woff2",t).href}}catch{return{regular:"",bold:""}}})(),i=(0,a.formatFaDate)(new Date),l=(e,t)=>{let a=e.map(e=>`<th${e.width?` style="width:${r(e.width)}"`:""}>${r(e.header)}</th>`).join(""),i=t.map(e=>`<tr>${e.map((e,t)=>{let a=0===t||e.length<=12;return`<td class="${0===t?"c num":a?"c":"desc"}">${r(e)}</td>`}).join("")}</tr>`).join("");return`<table><thead><tr>${a}</tr></thead><tbody>${i}</tbody></table>`},o=e.sections?.length?e.sections.map(e=>`${e.heading?`<h2 class="sec">${r(e.heading)}</h2>`:""}${l(e.columns,e.rows)}`).join(""):l(e.columns??[],e.rows??[]),s=(e.signatures??[]).map(e=>`<div class="sign"><div class="line"></div>${r(e)}</div>`).join(""),`<!doctype html>
<html dir="rtl" lang="fa">
<head>
<meta charset="utf-8">
<title>${r(e.title)}</title>
<style>
  @font-face { font-family:'Vazirmatn'; src:url('${t.regular}') format('woff2'); font-weight:400; font-display:swap; }
  @font-face { font-family:'Vazirmatn'; src:url('${t.bold}') format('woff2'); font-weight:700; font-display:swap; }
  @page { size:A4 portrait; margin:13mm 12mm; }
  * { box-sizing:border-box; }
  html,body { margin:0; padding:0; }
  body { font-family:'Vazirmatn',Tahoma,'Segoe UI',sans-serif; color:#0f172a; }
  .sheet-head { display:flex; align-items:flex-end; justify-content:space-between; gap:12px; border-bottom:3px solid #0d9488; padding-bottom:10px; }
  h1 { font-size:18px; font-weight:700; margin:0; }
  .brand { font-size:10px; color:#64748b; margin-top:3px; }
  .today { font-size:11px; color:#334155; white-space:nowrap; }
  .meta { display:flex; flex-wrap:wrap; gap:4px 28px; font-size:11px; color:#475569; margin:10px 0 12px; }
  .meta b { color:#0f172a; }
  h2.sec { font-size:13px; font-weight:700; color:#0f766e; margin:16px 0 8px; padding-right:8px; border-right:3px solid #0d9488; }
  h2.sec:not(:first-of-type) { margin-top:22px; }
  table { width:100%; border-collapse:collapse; font-size:11.5px; margin-bottom:4px; }
  th { background:#f0fdfa; color:#0f766e; border:1px solid #99f6e4; padding:6px 8px; text-align:right; font-weight:700; white-space:nowrap; }
  td { border:1px solid #cbd5e1; padding:6px 8px; vertical-align:top; text-align:right; }
  td.c { text-align:center; white-space:nowrap; }
  td.desc { line-height:1.9; }
  .signs { display:flex; gap:48px; margin-top:30px; padding:0 12px; }
  .sign { flex:1; text-align:center; font-size:11px; color:#334155; }
  .sign .line { margin-bottom:6px; border-top:1.5px dotted #94a3b8; }
  .foot { margin-top:16px; font-size:9.5px; color:#94a3b8; text-align:center; }
</style>
</head>
<body>
  <div class="sheet-head">
    <div>
      <h1>${r(e.title)}</h1>
      <div class="brand">CRM Pro — سامانه مدیریت ارتباط با مشتریان</div>
    </div>
    <div class="today">${r(i)}</div>
  </div>
  <div class="meta">
    ${e.issuedBy?`<span>صادرکننده: <b>${r(e.issuedBy)}</b></span>`:""}
    ${e.subtitle?`<span>${r(e.subtitle)}</span>`:""}
    <span>تاریخ چاپ: <b>${r(i)}</b></span>
  </div>
  ${o}
  ${s?`<div class="signs">${s}</div>`:""}
  <div class="foot">چاپ‌شده از CRM Pro</div>
  <script>window.onload=function(){setTimeout(function(){window.print()},250)}</script>
</body>
</html>`),d=window.open("","_blank","width=900,height=700");if(d){d.document.open(),d.document.write(n),d.document.close();return}let c=document.createElement("iframe");c.setAttribute("aria-hidden","true"),c.style.cssText="position:fixed;inset:0;width:0;height:0;border:0;visibility:hidden;",c.srcdoc=n,document.body.appendChild(c),window.setTimeout(()=>c.remove(),6e4)}e.s(["printSheet",()=>i],60994)},71259,e=>{"use strict";var t=e.i(43476),a=e.i(3281),r=e.i(71091),i=e.i(60994),l=e.i(14570),o=e.i(16096);function s({buildSheet:e,label:s="چاپ صفحه",disabled:n,className:d,title:c}){let h=(0,l.useCrmStore)(e=>e.user);return(0,t.jsxs)(r.Button,{type:"button",variant:"outline",size:"sm",disabled:n,title:c??"چاپ رسمی A4 — با سربرگ، تاریخ و جای امضا",onClick:()=>{let t=e();t&&(0,i.printSheet)({issuedBy:h?.fullName,...t})},className:(0,o.cn)("no-print shrink-0 gap-1.5 border-teal-500/40 bg-gradient-to-b from-teal-50 to-teal-100/70 font-bold text-teal-700 shadow-sm shadow-teal-500/20 transition-all hover:-translate-y-0.5 hover:from-teal-100 hover:to-teal-200/80 hover:text-teal-800 hover:shadow-md dark:from-teal-500/10 dark:to-teal-500/5 dark:text-teal-300 dark:hover:from-teal-500/20 dark:hover:text-teal-200",d),children:[(0,t.jsx)(a.Printer,{className:"h-4 w-4"}),(0,t.jsx)("span",{className:"hidden sm:inline",children:s})]})}e.s(["PrintButton",()=>s])},36237,32102,e=>{"use strict";var t=e.i(43476);let a=(0,e.i(75254).default)("inbox",[["polyline",{points:"22 12 16 12 14 15 10 15 8 12 2 12",key:"o97t9d"}],["path",{d:"M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z",key:"oot6mr"}]]);function r({icon:e=a,title:r,description:i,action:l}){return(0,t.jsxs)("div",{className:"flex flex-col items-center justify-center rounded-2xl border border-dashed py-14 px-6 text-center crm-fade-up",children:[(0,t.jsx)("div",{className:"flex h-14 w-14 items-center justify-center rounded-2xl bg-muted",children:(0,t.jsx)(e,{className:"h-7 w-7 text-muted-foreground"})}),(0,t.jsx)("h3",{className:"mt-4 text-base font-semibold",children:r}),i&&(0,t.jsx)("p",{className:"mt-1 max-w-sm text-sm text-muted-foreground",children:i}),l&&(0,t.jsx)("div",{className:"mt-5",children:l})]})}e.s(["Inbox",()=>a],32102),e.s(["EmptyState",()=>r],36237)},47802,e=>{"use strict";var t=e.i(43476),a=e.i(16096);function r({className:e,...r}){return(0,t.jsx)("div",{"data-slot":"table-container",className:"relative w-full overflow-x-auto",children:(0,t.jsx)("table",{"data-slot":"table",className:(0,a.cn)("w-full caption-bottom text-sm",e),...r})})}function i({className:e,...r}){return(0,t.jsx)("thead",{"data-slot":"table-header",className:(0,a.cn)("[&_tr]:border-b",e),...r})}function l({className:e,...r}){return(0,t.jsx)("tbody",{"data-slot":"table-body",className:(0,a.cn)("[&_tr:last-child]:border-0",e),...r})}function o({className:e,...r}){return(0,t.jsx)("tr",{"data-slot":"table-row",className:(0,a.cn)("hover:bg-muted/50 data-[state=selected]:bg-muted border-b transition-colors",e),...r})}function s({className:e,...r}){return(0,t.jsx)("th",{"data-slot":"table-head",className:(0,a.cn)("text-foreground h-10 px-2 text-start align-middle font-medium whitespace-nowrap [&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]",e),...r})}function n({className:e,...r}){return(0,t.jsx)("td",{"data-slot":"table-cell",className:(0,a.cn)("p-2 align-middle whitespace-nowrap [&:has([role=checkbox])]:pr-0 [&>[role=checkbox]]:translate-y-[2px]",e),...r})}e.s(["Table",()=>r,"TableBody",()=>l,"TableCell",()=>n,"TableHead",()=>s,"TableHeader",()=>i,"TableRow",()=>o])},43527,40160,94918,63209,e=>{"use strict";var t=e.i(75254);let a=(0,t.default)("file-up",[["path",{d:"M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z",key:"1rqfz7"}],["path",{d:"M14 2v4a2 2 0 0 0 2 2h4",key:"tnqrlb"}],["path",{d:"M12 12v6",key:"3ahymv"}],["path",{d:"m15 15-3-3-3 3",key:"15xj92"}]]);e.s(["FileUp",()=>a],43527);let r=(0,t.default)("download",[["path",{d:"M12 15V3",key:"m9g1x1"}],["path",{d:"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4",key:"ih7n3h"}],["path",{d:"m7 10 5 5 5-5",key:"brsn70"}]]);e.s(["Download",()=>r],40160);let i=(0,t.default)("file-spreadsheet",[["path",{d:"M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z",key:"1rqfz7"}],["path",{d:"M14 2v4a2 2 0 0 0 2 2h4",key:"tnqrlb"}],["path",{d:"M8 13h2",key:"yr2amv"}],["path",{d:"M14 13h2",key:"un5t4a"}],["path",{d:"M8 17h2",key:"2yhykz"}],["path",{d:"M14 17h2",key:"10kma7"}]]);e.s(["FileSpreadsheet",()=>i],94918);let l=(0,t.default)("circle-alert",[["circle",{cx:"12",cy:"12",r:"10",key:"1mglay"}],["line",{x1:"12",x2:"12",y1:"8",y2:"12",key:"1pkeuh"}],["line",{x1:"12",x2:"12.01",y1:"16",y2:"16",key:"4dfq90"}]]);e.s(["AlertCircle",()=>l],63209)},42078,e=>{e.v(t=>Promise.all(["static/chunks/8625699381285d4a.js"].map(t=>e.l(t))).then(()=>t(70016)))}]);