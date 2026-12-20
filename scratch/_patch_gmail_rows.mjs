/**
 * Restyle Gmail inbox rows to desktop Gmail: single dense full-width lines.
 */
import fs from 'fs';

const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
let s = fs.readFileSync(p, 'utf8');

const start = s.indexOf('wt?Yl.map(b=>{');
if (start < 0) {
  console.error('list start not found');
  process.exit(1);
}
const key = '},`${T.id}:${b.tabIndex}:${b.group.key}`)}';
const end = s.indexOf(key, start);
if (end < 0) {
  console.error('list end not found');
  process.exit(1);
}
const oldBlock = s.slice(start, end + key.length);
console.log('old len', oldBlock.length);

const newBlock = `wt?Yl.map(b=>{var tt,ut;const T=b.user,I=b.group.messages.length>0?b.group.messages[b.group.messages.length-1]:void 0,ce=o===T.id&&Li===b.tabIndex,De=((tt=b.group.displaySubject)==null?void 0:tt.trim())||(I?Nu(I):"(sin asunto)"),snippet=I&&Ia(I)&&Ia(I)!=="(sin contenido)"?Ia(I):"";return n.jsxs("div",{onClick:()=>{u(T.id),zt(b.tabIndex)},className:\`gmail-mail-row group flex items-center gap-3 px-3 py-1.5 cursor-pointer transition-colors border-b border-[#f1f3f4] w-full min-w-0 \${ce?"bg-[#c2dbff]":"hover:bg-[#f2f6fc]/bg-[#fff]"} \${fn===T.id?"relative z-[50]":"relative"}\`,children:[n.jsx("input",{type:"checkbox",className:"gmail-mail-check shrink-0 w-4 h-4 accent-[#1a73e8] cursor-pointer",onClick:yt=>yt.stopPropagation(),readOnly:!0,checked:!!ce}),n.jsx("button",{type:"button",className:"gmail-mail-star shrink-0 p-0.5 text-[#dadce0] hover:text-[#f4b400]",onClick:yt=>yt.stopPropagation(),title:"Destacar",children:n.jsx("svg",{viewBox:"0 0 24 24",width:"18",height:"18",fill:"none",stroke:"currentColor",strokeWidth:"1.6",children:n.jsx("path",{d:"M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"})})}),n.jsx("span",{className:"gmail-mail-from shrink-0 font-semibold text-[14px] text-[#202124] truncate",title:T.name,children:T.name}),n.jsxs("div",{className:"gmail-mail-main flex-1 min-w-0 flex items-baseline gap-1 overflow-hidden",children:[n.jsx("span",{className:"font-medium text-[14px] text-[#202124] truncate shrink-0 max-w-[45%]",children:De}),snippet?n.jsxs("span",{className:"text-[14px] text-[#5f6368] truncate min-w-0",children:[" — ",snippet]}):null,!T.isBotEnabled&&!T.isBroadcast&&n.jsx("span",{className:"w-2 h-2 rounded-full shrink-0 ml-1 bg-[#1a73e8]"})]}),n.jsx("span",{className:"gmail-mail-date shrink-0 text-[12px] font-medium tabular-nums text-[#5f6368] whitespace-nowrap pl-2",children:(I?ci(I):new Date(T.lastSeen)).toLocaleTimeString("es-PE",{hour:"2-digit",minute:"2-digit",timeZone:"America/Lima"})})]},\`\${T.id}:\${b.tabIndex}:\${b.group.key}\`)}`;

s = s.slice(0, start) + newBlock + s.slice(end + key.length);

// Header toolbar: compose full-bleed Gmail-ish + wider search
const oldCompose =
  'wt&&n.jsx("div",{className:"px-3 pt-2 pb-1",children:n.jsxs("button",{type:"button",className:"inline-flex items-center gap-3 px-5 py-3 rounded-2xl bg-[#c2e7ff] hover:bg-[#a8d8ff] text-[#001d35] text-[14px] font-medium shadow-sm transition-colors w-full max-w-[140px]"';
const newCompose =
  'wt&&n.jsx("div",{className:"gmail-compose-wrap px-4 pt-3 pb-2",children:n.jsxs("button",{type:"button",className:"gmail-compose-btn inline-flex items-center gap-3 px-6 py-3.5 rounded-2xl bg-[#c2e7ff] hover:bg-[#a8d8ff] text-[#001d35] text-[14px] font-medium shadow-sm transition-colors"';
if (!s.includes(oldCompose)) {
  console.warn('compose wrap not found (maybe already patched)');
} else {
  s = s.split(oldCompose).join(newCompose);
  console.log('compose patched');
}

// Search bar container: less chat padding
const oldSearchWrap = 'n.jsxs("div",{className:"p-2 space-y-2",children:[n.jsxs("div",{className:`${wt?"bg-[#eaf1fb] rounded-full';
const newSearchWrap = 'n.jsxs("div",{className:`${wt?"gmail-toolbar px-4 pb-2 space-y-2":"p-2 space-y-2"}`,children:[n.jsxs("div",{className:`${wt?"bg-[#eaf1fb] rounded-full';
if (!s.includes(oldSearchWrap)) {
  console.warn('search wrap not found');
} else {
  s = s.split(oldSearchWrap).join(newSearchWrap);
  console.log('search wrap patched');
}

fs.writeFileSync(p, s);
console.log('done, new row present', s.includes('gmail-mail-row'));
console.log('gmail-mail-from', s.includes('gmail-mail-from'));
