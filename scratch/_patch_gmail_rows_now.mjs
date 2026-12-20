import fs from 'fs';

const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
let s = fs.readFileSync(p, 'utf8');

// Find email list mapper
const starts = [];
const re = /wt\?\w+\.map\(b=>\{/g;
let m;
while ((m = re.exec(s))) {
  starts.push({ i: m.index, s: m[0] });
}
console.log('map starts', starts.slice(0, 10));

// Prefer Yl or similar near Recibidos / displaySubject
const marker = 'displaySubject';
const di = s.indexOf(marker);
console.log('displaySubject at', di);
if (di > 0) {
  const before = s.lastIndexOf('wt?', di);
  console.log('nearby wt?', before, s.slice(before, before + 80));
}

// Try original patch key
let start = s.indexOf('wt?Yl.map(b=>{');
if (start < 0) {
  // find map that contains displaySubject inside
  for (const st of starts) {
    const chunk = s.slice(st.i, st.i + 2500);
    if (chunk.includes('displaySubject') || chunk.includes('sin asunto')) {
      start = st.i;
      console.log('using start', st.s, 'at', start);
      break;
    }
  }
}
if (start < 0) {
  console.error('no list start');
  process.exit(1);
}

const keyCandidates = [
  '},`${T.id}:${b.tabIndex}:${b.group.key}`)}',
  '},`${T.id}:${b.tabIndex}`)}',
];
let end = -1;
let key = '';
for (const k of keyCandidates) {
  const e = s.indexOf(k, start);
  if (e > start && e - start < 8000) {
    end = e;
    key = k;
    break;
  }
}
if (end < 0) {
  // dump end of block heuristically
  console.log('block preview', s.slice(start, start + 600));
  console.error('list end not found');
  process.exit(1);
}

const oldBlock = s.slice(start, end + key.length);
console.log('old len', oldBlock.length, 'key', key);

const newBlock = `wt?Yl.map(b=>{var tt,ut;const T=b.user,I=b.group.messages.length>0?b.group.messages[b.group.messages.length-1]:void 0,ce=o===T.id&&Li===b.tabIndex,De=((tt=b.group.displaySubject)==null?void 0:tt.trim())||(I?Nu(I):"(sin asunto)"),snippet=I&&Ia(I)&&Ia(I)!=="(sin contenido)"?Ia(I):"";return n.jsxs("div",{onClick:()=>{u(T.id),zt(b.tabIndex)},className:\`gmail-mail-row group flex items-center gap-3 px-3 py-1.5 cursor-pointer transition-colors border-b border-[#f1f3f4] w-full min-w-0 \${ce?"bg-[#c2dbff]":"hover:bg-[#f2f6fc] bg-[#fff]"} \${fn===T.id?"relative z-[50]":"relative"}\`,children:[n.jsx("input",{type:"checkbox",className:"gmail-mail-check shrink-0 w-4 h-4 accent-[#1a73e8] cursor-pointer",onClick:yt=>yt.stopPropagation(),readOnly:!0,checked:!!ce}),n.jsx("button",{type:"button",className:"gmail-mail-star shrink-0 p-0.5 text-[#dadce0] hover:text-[#f4b400]",onClick:yt=>yt.stopPropagation(),title:"Destacar",children:n.jsx("svg",{viewBox:"0 0 24 24",width:"18",height:"18",fill:"none",stroke:"currentColor",strokeWidth:"1.6",children:n.jsx("path",{d:"M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"})})}),n.jsx("span",{className:"gmail-mail-from shrink-0 font-semibold text-[14px] text-[#202124] truncate",title:T.name,children:T.name}),n.jsxs("div",{className:"gmail-mail-main flex-1 min-w-0 flex items-baseline gap-1 overflow-hidden",children:[n.jsx("span",{className:"font-medium text-[14px] text-[#202124] truncate shrink-0 max-w-[45%]",children:De}),snippet?n.jsxs("span",{className:"text-[14px] text-[#5f6368] truncate min-w-0",children:[" — ",snippet]}):null,!T.isBotEnabled&&!T.isBroadcast&&n.jsx("span",{className:"w-2 h-2 rounded-full shrink-0 ml-1 bg-[#1a73e8]"})]}),n.jsx("span",{className:"gmail-mail-date shrink-0 text-[12px] font-medium tabular-nums text-[#5f6368] whitespace-nowrap pl-2",children:(I?ci(I):new Date(T.lastSeen)).toLocaleTimeString("es-PE",{hour:"2-digit",minute:"2-digit",timeZone:"America/Lima"})})]},\`\${T.id}:\${b.tabIndex}:\${b.group.key}\`)}`;

// Keep original mapper variable name if not Yl
const mapName = s.slice(start, start + 20).match(/wt\?(\w+)\.map/)?.[1] || 'Yl';
let finalBlock = newBlock;
if (mapName !== 'Yl') {
  finalBlock = newBlock.replace('wt?Yl.map', `wt?${mapName}.map`);
  console.log('using map name', mapName);
}

s = s.slice(0, start) + finalBlock + s.slice(end + key.length);
fs.writeFileSync(p, s);
console.log('done rows', s.includes('gmail-mail-row'), s.includes('gmail-mail-from'));
