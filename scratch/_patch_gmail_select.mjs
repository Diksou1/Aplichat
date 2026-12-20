/**
 * Gmail multi-select + delete toolbar (estilo Gmail).
 */
import fs from 'fs';

const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
let s = fs.readFileSync(p, 'utf8');

function mustReplace(oldStr, newStr, label) {
  if (!s.includes(oldStr)) {
    console.error('MISSING', label);
    console.error(oldStr.slice(0, 180));
    process.exitCode = 1;
    return false;
  }
  const c = s.split(oldStr).length - 1;
  if (c !== 1) console.warn('WARN count', label, c);
  s = s.split(oldStr).join(newStr);
  console.log('OK', label, 'x' + c);
  return true;
}

// 1) Selection state
if (!s.includes('[gs,Gs]=x.useState')) {
  mustReplace(
    '[fn,He]=x.useState(null),je=async b=>{',
    '[fn,He]=x.useState(null),[gs,Gs]=x.useState({}),je=async b=>{',
    'selection state'
  );
} else {
  console.log('selection state already present');
}

// 2) Replace current Yl.map block (whether old or previous gmail-mail-row)
const rowStart = s.indexOf('wt?Yl.map(b=>{');
const fragStart = s.indexOf('wt?(n.jsxs(n.Fragment,{children:[Object.keys(gs)');
let start = fragStart >= 0 ? fragStart : rowStart;
if (start < 0) {
  // maybe already wt?(Fragment with Yl.map
  start = s.indexOf('wt?(n.jsxs(n.Fragment');
}
if (start < 0 || s.slice(start, start + 80).indexOf('Yl') < 0 && s.slice(start, start + 200).indexOf('gmail-select') < 0 && rowStart < 0) {
  // find gmail-mail-row parent
  const gr = s.indexOf('gmail-mail-row');
  console.log('fallback around gmail-mail-row', gr);
}

// Prefer exact: from wt?Yl.map OR wt?(n.jsxs Fragment with gmail-select
if (s.includes('gmail-select-bar')) {
  console.log('Already has select bar — rewriting from Fragment start');
  start = s.indexOf('wt?(n.jsxs(n.Fragment,{children:[Object.keys(gs)');
  if (start < 0) start = s.indexOf('wt?(n.jsxs(n.Fragment,{children:[');
}

if (!s.includes('gmail-select-bar')) {
  start = s.indexOf('wt?Yl.map(b=>{');
}

if (start < 0) {
  console.error('Cannot find list start');
  process.exit(1);
}

// End: after map closes, before :ju.map
const ju = s.indexOf('):ju.map(b=>{', start);
if (ju < 0) {
  console.error('Cannot find ):ju.map end');
  console.log(s.slice(start, start + 200));
  process.exit(1);
}

const newBlock = `wt?(n.jsxs(n.Fragment,{children:[Object.keys(gs).filter(function(k){return gs[k]}).length>0&&n.jsxs("div",{className:"gmail-select-bar flex items-center gap-1 px-2 py-1.5 border-b border-[#e8eaed] bg-[#eaf1fb] shrink-0 z-20",children:[n.jsx("input",{type:"checkbox",className:"w-4 h-4 accent-[#1a73e8] ml-1 cursor-pointer",checked:!0,title:"Quitar selección",onChange:()=>Gs({})}),n.jsx("span",{className:"text-[13px] text-[#001d35] font-medium ml-2 mr-3",children:String(Object.keys(gs).filter(function(k){return gs[k]}).length)+" seleccionados"}),n.jsx("button",{type:"button",title:"Eliminar",className:"p-2 rounded-full hover:bg-[#d3e3fd] text-[#444746]",onClick:async()=>{const ids=Object.keys(gs).filter(function(k){return gs[k]});if(!ids.length)return;if(!window.confirm("¿Eliminar "+ids.length+" chat"+(ids.length===1?"":"s")+"? Se borrará el contacto y todo su historial."))return;for(let i=0;i<ids.length;i++){const id=ids[i];try{const T=await fetch("/api/users/"+encodeURIComponent(id)+"?channel="+et,{method:"DELETE",headers:Ft()});if(T.ok){window.dispatchEvent(new CustomEvent("user_deleted",{detail:{userId:id}}));if(o===id)u(null)}else{const I=await T.json().catch(function(){return{}});console.warn("delete fail",id,I)}}catch(err){console.error(err)}}Gs({})},children:n.jsx("svg",{viewBox:"0 0 24 24",width:"20",height:"20",fill:"currentColor","aria-hidden":!0,children:n.jsx("path",{d:"M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z"})})}),n.jsx("button",{type:"button",title:"Vaciar mensajes",className:"p-2 rounded-full hover:bg-[#d3e3fd] text-[#444746]",onClick:async()=>{const ids=Object.keys(gs).filter(function(k){return gs[k]});if(!ids.length)return;if(!window.confirm("¿Vaciar mensajes de "+ids.length+" chat"+(ids.length===1?"":"s")+"?"))return;for(let i=0;i<ids.length;i++){const id=ids[i];try{const T=await fetch("/api/conversations/"+encodeURIComponent(id)+"/messages?channel="+et,{method:"DELETE",headers:Ft()});if(T.ok){if(o===id)te([]);window.dispatchEvent(new CustomEvent("chat_emptied",{detail:{userId:id}}))}}catch(err){console.error(err)}}Gs({})},children:n.jsx("svg",{viewBox:"0 0 24 24",width:"20",height:"20",fill:"currentColor","aria-hidden":!0,children:n.jsx("path",{d:"M20.54 5.23l-1.39-1.68C18.88 3.21 18.47 3 18 3H6c-.47 0-.88.21-1.16.55L3.46 5.23C3.17 5.57 3 6.02 3 6.5V19c0 1.1.9 2 2 2h14c1.1 0 2-.9 2-2V6.5c0-.48-.17-.93-.46-1.27zM12 17.5L6.5 12H10v-2h4v2h3.5L12 17.5zM5.12 5l.81-1h12l.94 1H5.12z"})})})]}),n.jsx("div",{className:"gmail-select-all-row flex items-center gap-2 px-3 py-1 border-b border-[#f1f3f4] bg-white shrink-0",children:n.jsxs("label",{className:"inline-flex items-center gap-2 text-[12px] text-[#5f6368] cursor-pointer select-none",children:[n.jsx("input",{type:"checkbox",className:"w-4 h-4 accent-[#1a73e8] cursor-pointer",checked:Yl.length>0&&Yl.every(function(row){return!!gs[row.user.id]}),onChange:()=>{const all=Yl.length>0&&Yl.every(function(row){return!!gs[row.user.id]});if(all)Gs({});else{const next={};Yl.forEach(function(row){next[row.user.id]=!0});Gs(next)}}}),"Seleccionar todos"]})}),Yl.map(b=>{var tt;const T=b.user,I=b.group.messages.length>0?b.group.messages[b.group.messages.length-1]:void 0,ce=o===T.id&&Li===b.tabIndex,sel=!!gs[T.id],De=((tt=b.group.displaySubject)==null?void 0:tt.trim())||(I?Nu(I):"(sin asunto)"),snippet=I&&Ia(I)&&Ia(I)!=="(sin contenido)"?Ia(I):"";return n.jsxs("div",{onClick:()=>{u(T.id),zt(b.tabIndex)},className:\`gmail-mail-row group flex items-center gap-3 px-3 py-1.5 cursor-pointer transition-colors border-b border-[#f1f3f4] w-full min-w-0 \${sel||ce?"bg-[#c2dbff]":"hover:bg-[#f2f6fc] bg-white"} relative\`,children:[n.jsx("input",{type:"checkbox",className:"gmail-mail-check shrink-0 w-4 h-4 accent-[#1a73e8] cursor-pointer",checked:sel,onClick:function(yt){yt.stopPropagation()},onChange:function(yt){yt.stopPropagation();const id=String(T.id);Gs(function(prev){const next=Object.assign({},prev);if(next[id])delete next[id];else next[id]=!0;return next})}}),n.jsx("button",{type:"button",className:"gmail-mail-star shrink-0 p-0.5 text-[#dadce0] hover:text-[#f4b400]",onClick:function(yt){yt.stopPropagation()},title:"Destacar",children:n.jsx("svg",{viewBox:"0 0 24 24",width:"18",height:"18",fill:"none",stroke:"currentColor",strokeWidth:"1.6",children:n.jsx("path",{d:"M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z"})})}),n.jsx("span",{className:"gmail-mail-from shrink-0 font-semibold text-[14px] text-[#202124] truncate",title:T.name,children:T.name}),n.jsxs("div",{className:"gmail-mail-main flex-1 min-w-0 flex items-baseline gap-1 overflow-hidden",children:[n.jsx("span",{className:"font-medium text-[14px] text-[#202124] truncate shrink-0 max-w-[45%]",children:De}),snippet?n.jsxs("span",{className:"text-[14px] text-[#5f6368] truncate min-w-0",children:[" — ",snippet]}):null,!T.isBotEnabled&&!T.isBroadcast&&n.jsx("span",{className:"w-2 h-2 rounded-full shrink-0 ml-1 bg-[#1a73e8]"})]}),n.jsx("span",{className:"gmail-mail-date shrink-0 text-[12px] font-medium tabular-nums text-[#5f6368] whitespace-nowrap pl-2",children:(I?ci(I):new Date(T.lastSeen)).toLocaleTimeString("es-PE",{hour:"2-digit",minute:"2-digit",timeZone:"America/Lima"})})]},String(T.id)+":"+b.tabIndex+":"+b.group.key)})]})`;

s = s.slice(0, start) + newBlock + s.slice(ju);
console.log('replaced list block, len', newBlock.length);

fs.writeFileSync(p, s);
console.log('gmail-select-bar', s.includes('gmail-select-bar'));
console.log('gs state', s.includes('[gs,Gs]=x.useState({})'));
console.log('ju.map still', s.includes('):ju.map(b=>{'));
