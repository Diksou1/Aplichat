import fs from 'fs';
import { spawnSync } from 'child_process';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const acorn = require('./_acorn_tmp/node_modules/acorn');

const bakSrc = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js.bak-pre-attrs';
const target = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';

let s = fs.readFileSync(bakSrc, 'utf8');
const marker = 'children:"Botones / Opciones"';
const labelIdx = s.indexOf(marker);
const start = s.lastIndexOf('n.jsxs("div",{className:"space-y-3"', labelIdx);
const addBtn = 'children:[n.jsx(Dr,{className:"w-3 h-3"})," Añadir botón"]})]})]}';
const end = s.indexOf(addBtn, labelIdx) + addBtn.length;
console.log('after old', JSON.stringify(s.slice(end, end + 20)));

// New block MUST end exactly like old: "]})]})]"  (button + outer space-y-3 + parent children ])
// To avoid extra nesting close, make default branch NOT an extra jsxs div:
// use comma-separated children via Fragment.

let frag = fs.readFileSync('scratch/_new_botones_block.jsfrag', 'utf8').replace(/\r?\n$/, '');
// Fix ending: currently "]})]})]})]" — remove one "]})" before final "]"
// Want same suffix as old block.
const oldSuffix = '"]})]})]';
const badSuffix = '"]})]})]})]';
if (!frag.endsWith(badSuffix) && !frag.endsWith(oldSuffix)) {
  console.log('frag end', JSON.stringify(frag.slice(-40)));
  throw new Error('unexpected frag ending');
}

// Rebuild ending correctly:
// Outer: n.jsxs("div",{space-y-3, children:[ label, TERNARY ]})
// Last ternary branch should be Fragment with h.map + button, ending "]})  for fragment
// Then outer ]})  then parent ]
// = button"]}) + frag]}) + outer]}) + parent]  => "]})]})]})]"
// That's LONGER than old by one ]}) — and after splice remaining is "}),(fe"
// So full: ..."]})]})]})] }),(fe
// vs old: ..."]})]})] }),(fe
// The extra ]}) is correct IF we have an extra wrapper.
 // acorn failed because remaining became ",(fe" — meaning we ate "})"
// That happens if newBlock ends with "]})]})]}"  (includes }) of parent) 
// Check: badSuffix "]})]})]})]" does NOT include parent }).
// Unless frag has trailing and end index wrong.

// Simpler approach: end EXACTLY like oldSuffix, and use Fragment without counting extra:
// children:[ label, cond?A:cond?B: n.jsxs(Fragment,{children:[h.map, btn]}) ]
 // Fragment close ]}) + outer ]}) + parent ] = "]})]})]" after button's "]})" 
// button"]}) + Fragment]}) + outer]}) + parent] = "]})]})]})]" again!

// OLD had no Fragment: children:[label, h.map, btn] 
// button"]}) + outer]}) + parent] = "]})]})]"

// So for ternary as single child after label:
// children:[label, ternaryExpression]
// ternary last branch = Fragment([h.map, btn])
 // closes: button"]}) Fragment]})  -- then outer needs ]}) parent ]
 // = "]})]})]})]" 

// Remaining "}),(fe" closes parent object/call.
 // Full sequence after botón: "]})]})]})]}),(fe"
 // Old full sequence: "]})]})]}),(fe"
 // Difference: one extra ]})

 // Let me verify old full sequence from bak:
console.log('old full after boton', JSON.stringify(s.slice(s.indexOf('Añadir botón"', labelIdx), s.indexOf('Añadir botón"', labelIdx) + 50)));

// Apply with EXACT old ending by making default branch inline without Fragment:
// children:[label, ...(not used)]
 // Instead replace only the h.map section conditionally using a trick:
 // keep identical structure to old: children:[label, CONTENT, addBtn]
 // where CONTENT is conditional.

const newBlock = `n.jsxs("div",{className:"space-y-3",children:[n.jsx("label",{className:\`block text-xs font-bold opacity-60 \${a?"text-gray-700":"text-white"}\`,children:re&&k==="generic_template"?"Tarjetas Generic (imagen + botones)":re&&k==="button_template"?"Botones Template (máx 3)":ne&&xe==="list"?"Filas de la lista":ne&&xe==="cta_url"?"Botón con URL":ne&&xe==="cta_call"?"Botón de llamada":K&&pe==="link"?"Links / URLs":"Botones / Opciones"}),re&&k==="button_template"?D.map(je=>n.jsxs("div",{className:\`space-y-2 p-3 rounded-lg border transition-all \${a?"bg-gray-50 border-gray-100":"bg-white/5 border-white/5"}\`,children:[n.jsxs("div",{className:"flex items-center gap-2",children:[n.jsx(qC,{className:"w-4 h-4 opacity-20"}),n.jsx("input",{type:"text",value:je.title,onChange:Me=>M(Be=>Be.map(de=>de.id===je.id?{...de,title:Me.target.value}:de)),placeholder:"Título del botón",className:\`flex-1 bg-transparent border-b text-xs outline-none transition-all \${a?"border-gray-200 text-gray-800 placeholder-gray-400":"border-white/10 text-white placeholder-white/20"}\`}),D.length>1&&n.jsx("button",{onClick:()=>M(Be=>Be.filter(de=>de.id!==je.id)),className:"text-red-500/50 hover:text-red-500 transition-colors",children:n.jsx(qr,{className:"w-4 h-4"})})]}),n.jsxs("select",{value:je.type||"web_url",onChange:Me=>M(Be=>Be.map(de=>de.id===je.id?{...de,type:Me.target.value}:de)),className:\`w-full border rounded-md p-1.5 text-[11px] outline-none \${a?"bg-white border-gray-200 text-gray-700":"bg-black/20 border-white/10 text-white"}\`,children:[n.jsx("option",{value:"web_url",children:"URL (web_url)"}),n.jsx("option",{value:"postback",children:"Payload (postback)"}),n.jsx("option",{value:"phone_number",children:"Teléfono"})]}),n.jsx("input",{type:"text",value:je.value,onChange:Me=>M(Be=>Be.map(de=>de.id===je.id?{...de,value:Me.target.value}:de)),placeholder:je.type==="phone_number"?"+51 999...":je.type==="postback"?"PAYLOAD_ID":"https://...",className:\`w-full bg-transparent border-b text-[10px] outline-none font-mono transition-all \${a?"border-gray-100 text-gray-500 placeholder-gray-300":"border-white/5 text-white/40 placeholder-white/10"}\`})]},je.id)):re&&k==="generic_template"?$.map(je=>n.jsxs("div",{className:\`space-y-2 p-3 rounded-lg border transition-all \${a?"bg-gray-50 border-gray-100":"bg-white/5 border-white/5"}\`,children:[n.jsxs("div",{className:"flex items-center gap-2",children:[n.jsx(qC,{className:"w-4 h-4 opacity-20"}),n.jsx("input",{type:"text",value:je.title,onChange:Me=>O(Be=>Be.map(de=>de.id===je.id?{...de,title:Me.target.value}:de)),placeholder:"Título de la tarjeta",className:\`flex-1 bg-transparent border-b text-xs outline-none transition-all \${a?"border-gray-200 text-gray-800 placeholder-gray-400":"border-white/10 text-white placeholder-white/20"}\`}),$.length>1&&n.jsx("button",{onClick:()=>O(Be=>Be.filter(de=>de.id!==je.id)),className:"text-red-500/50 hover:text-red-500 transition-colors",children:n.jsx(qr,{className:"w-4 h-4"})})]}),n.jsx("input",{type:"text",value:je.subtitle,onChange:Me=>O(Be=>Be.map(de=>de.id===je.id?{...de,subtitle:Me.target.value}:de)),placeholder:"Subtítulo",className:\`w-full bg-transparent border-b text-xs outline-none transition-all \${a?"border-gray-200 text-gray-800 placeholder-gray-400":"border-white/10 text-white placeholder-white/20"}\`}),n.jsx("input",{type:"text",value:je.imageUrl,onChange:Me=>O(Be=>Be.map(de=>de.id===je.id?{...de,imageUrl:Me.target.value}:de)),placeholder:"URL de imagen (https://...)",className:\`w-full bg-transparent border-b text-[10px] outline-none font-mono transition-all \${a?"border-gray-100 text-gray-500 placeholder-gray-300":"border-white/5 text-white/40 placeholder-white/10"}\`}),n.jsx("input",{type:"text",value:je.buttonTitle,onChange:Me=>O(Be=>Be.map(de=>de.id===je.id?{...de,buttonTitle:Me.target.value}:de)),placeholder:"Título del botón",className:\`w-full bg-transparent border-b text-xs outline-none transition-all \${a?"border-gray-200 text-gray-800 placeholder-gray-400":"border-white/10 text-white placeholder-white/20"}\`}),n.jsx("input",{type:"text",value:je.buttonPayload,onChange:Me=>O(Be=>Be.map(de=>de.id===je.id?{...de,buttonPayload:Me.target.value}:de)),placeholder:"Payload postback (opcional)",className:\`w-full bg-transparent border-b text-[10px] outline-none font-mono transition-all \${a?"border-gray-100 text-gray-500 placeholder-gray-300":"border-white/5 text-white/40 placeholder-white/10"}\`}),n.jsx("input",{type:"text",value:je.buttonUrl,onChange:Me=>O(Be=>Be.map(de=>de.id===je.id?{...de,buttonUrl:Me.target.value}:de)),placeholder:"URL del botón (opcional)",className:\`w-full bg-transparent border-b text-[10px] outline-none font-mono transition-all \${a?"border-gray-100 text-gray-500 placeholder-gray-300":"border-white/5 text-white/40 placeholder-white/10"}\`})]},je.id)):ne&&xe==="list"?he.map(je=>n.jsxs("div",{className:\`space-y-2 p-3 rounded-lg border transition-all \${a?"bg-gray-50 border-gray-100":"bg-white/5 border-white/5"}\`,children:[n.jsxs("div",{className:"flex items-center gap-2",children:[n.jsx("input",{type:"text",value:je.title,onChange:Me=>ct(Be=>Be.map(de=>de.id===je.id?{...de,title:Me.target.value}:de)),placeholder:"Título de fila",className:\`flex-1 bg-transparent border-b text-xs outline-none transition-all \${a?"border-gray-200 text-gray-800 placeholder-gray-400":"border-white/10 text-white placeholder-white/20"}\`}),he.length>1&&n.jsx("button",{onClick:()=>ct(Be=>Be.filter(de=>de.id!==je.id)),className:"text-red-500/50 hover:text-red-500 transition-colors",children:n.jsx(qr,{className:"w-4 h-4"})})]}),n.jsx("input",{type:"text",value:je.description||"",onChange:Me=>ct(Be=>Be.map(de=>de.id===je.id?{...de,description:Me.target.value}:de)),placeholder:"Descripción",className:\`w-full bg-transparent border-b text-[10px] outline-none transition-all \${a?"border-gray-100 text-gray-500 placeholder-gray-300":"border-white/5 text-white/40 placeholder-white/10"}\`})]},je.id)):K&&pe==="link"?se.map(je=>n.jsxs("div",{className:\`space-y-2 p-3 rounded-lg border transition-all \${a?"bg-gray-50 border-gray-100":"bg-white/5 border-white/5"}\`,children:[n.jsxs("div",{className:"flex items-center gap-2",children:[n.jsx(qC,{className:"w-4 h-4 opacity-20"}),n.jsx("input",{type:"text",value:je.title,onChange:Me=>Ne(Be=>Be.map(de=>de.id===je.id?{...de,title:Me.target.value}:de)),placeholder:"Título del link",className:\`flex-1 bg-transparent border-b text-xs outline-none transition-all \${a?"border-gray-200 text-gray-800 placeholder-gray-400":"border-white/10 text-white placeholder-white/20"}\`}),se.length>1&&n.jsx("button",{onClick:()=>Ne(Be=>Be.filter(de=>de.id!==je.id)),className:"text-red-500/50 hover:text-red-500 transition-colors",children:n.jsx(qr,{className:"w-4 h-4"})})]}),n.jsx("input",{type:"text",value:je.url,onChange:Me=>Ne(Be=>Be.map(de=>de.id===je.id?{...de,url:Me.target.value}:de)),placeholder:"https://...",className:\`w-full bg-transparent border-b text-[10px] outline-none font-mono transition-all \${a?"border-gray-100 text-gray-500 placeholder-gray-300":"border-white/5 text-white/40 placeholder-white/10"}\`})]},je.id)):ne&&xe==="cta_url"?n.jsxs("div",{className:"space-y-2",children:[n.jsx("input",{type:"text",value:Ge,onChange:je=>dt(je.target.value),placeholder:"Texto del botón (máx 25)",className:\`w-full bg-transparent border-b text-xs outline-none transition-all \${a?"border-gray-200 text-gray-800 placeholder-gray-400":"border-white/10 text-white placeholder-white/20"}\`}),n.jsx("input",{type:"text",value:kt,onChange:je=>en(je.target.value),placeholder:"https://tu-enlace.com",className:\`w-full bg-transparent border-b text-[10px] outline-none font-mono transition-all \${a?"border-gray-100 text-gray-500 placeholder-gray-300":"border-white/5 text-white/40 placeholder-white/10"}\`})]}):ne&&xe==="cta_call"?n.jsxs("div",{className:"space-y-2",children:[n.jsx("input",{type:"text",value:Ht,onChange:je=>Ln(je.target.value),placeholder:"Texto del botón",className:\`w-full bg-transparent border-b text-xs outline-none transition-all \${a?"border-gray-200 text-gray-800 placeholder-gray-400":"border-white/10 text-white placeholder-white/20"}\`}),n.jsx("input",{type:"text",value:$n,onChange:je=>_n(je.target.value),placeholder:"+51999999999",className:\`w-full bg-transparent border-b text-[10px] outline-none font-mono transition-all \${a?"border-gray-100 text-gray-500 placeholder-gray-300":"border-white/5 text-white/40 placeholder-white/10"}\`})]}):h.map(je=>n.jsxs("div",{className:\`space-y-2 p-3 rounded-lg border transition-all \${a?"bg-gray-50 border-gray-100":"bg-white/5 border-white/5"}\`,children:[n.jsxs("div",{className:"flex items-center gap-2",children:[n.jsx(qC,{className:"w-4 h-4 opacity-20"}),n.jsx("input",{type:"text",value:je.text,onChange:Me=>Qt(je.id,Me.target.value),placeholder:"Título del botón",className:\`flex-1 bg-transparent border-b text-xs outline-none transition-all \${a?"border-gray-200 text-gray-800 placeholder-gray-400":"border-white/10 text-white placeholder-white/20"}\`}),h.length>1&&n.jsx("button",{onClick:()=>$t(je.id),className:"text-red-500/50 hover:text-red-500 transition-colors",children:n.jsx(qr,{className:"w-4 h-4"})})]}),(fe&&Tn==="inline"||K||re)?n.jsx("input",{type:"text",value:je.payload||"",onChange:Me=>Qt(je.id,je.text,Me.target.value),placeholder:"Payload o URL",className:\`w-full bg-transparent border-b text-[10px] outline-none font-mono transition-all \${a?"border-gray-100 text-gray-500 placeholder-gray-300":"border-white/5 text-white/40 placeholder-white/10"}\`}):null]},je.id)),re&&k==="button_template"?D.length<3&&n.jsxs("button",{onClick:()=>M(Be=>[...Be,{id:"b"+Date.now(),type:"web_url",title:"",value:""}]),className:"text-[#00a884] text-xs font-bold flex items-center gap-1 hover:text-[#00c59b] transition-colors",children:[n.jsx(Dr,{className:"w-3 h-3"})," Añadir botón"]}):re&&k==="generic_template"?$.length<10&&n.jsxs("button",{onClick:()=>O(Be=>[...Be,{id:"g"+Date.now(),title:"",subtitle:"",imageUrl:"",buttonTitle:"",buttonPayload:"",buttonUrl:""}]),className:"text-[#00a884] text-xs font-bold flex items-center gap-1 hover:text-[#00c59b] transition-colors",children:[n.jsx(Dr,{className:"w-3 h-3"})," Añadir tarjeta"]}):ne&&xe==="list"?n.jsxs(n.Fragment,{children:[n.jsx("input",{type:"text",value:Ve,onChange:je=>Pe(je.target.value),placeholder:"Texto botón lista",className:\`w-full bg-transparent border-b text-xs outline-none mb-2 transition-all \${a?"border-gray-200 text-gray-800 placeholder-gray-400":"border-white/10 text-white placeholder-white/20"}\`}),he.length<10&&n.jsxs("button",{onClick:()=>ct(Be=>[...Be,{id:"r"+Date.now(),title:"",description:""}]),className:"text-[#00a884] text-xs font-bold flex items-center gap-1 hover:text-[#00c59b] transition-colors",children:[n.jsx(Dr,{className:"w-3 h-3"})," Añadir fila"]})]}):K&&pe==="link"?n.jsxs("button",{onClick:()=>Ne(Be=>[...Be,{id:"l"+Date.now(),title:"",url:""}]),className:"text-[#00a884] text-xs font-bold flex items-center gap-1 hover:text-[#00c59b] transition-colors",children:[n.jsx(Dr,{className:"w-3 h-3"})," Añadir link"]}):ne&&(xe==="cta_url"||xe==="cta_call")?null:n.jsxs("button",{onClick:Ot,className:"text-[#00a884] text-xs font-bold flex items-center gap-1 hover:text-[#00c59b] transition-colors",children:[n.jsx(Dr,{className:"w-3 h-3"})," Añadir botón"]})]})]}`;

console.log('new end', JSON.stringify(newBlock.slice(-30)));
console.log('old end', JSON.stringify(s.slice(start, end).slice(-30)));

s = s.slice(0, start) + newBlock + s.slice(end);
console.log('joined', JSON.stringify(s.slice(start + newBlock.length - 15, start + newBlock.length + 15)));

// skip QR change for now to isolate
const btnMapOld = '.map(Me=>Me.type==="web_url"?{type:"web_url",title:Me.title.trim().slice(0,20),url:Me.value.trim()}:{type:"phone_number",title:Me.title.trim().slice(0,20),payload:Me.value.trim()})';
const btnMapNew = '.map(Me=>Me.type==="web_url"?{type:"web_url",title:Me.title.trim().slice(0,20),url:Me.value.trim()}:Me.type==="phone_number"?{type:"phone_number",title:Me.title.trim().slice(0,20),payload:Me.value.trim()}:{type:"postback",title:Me.title.trim().slice(0,20),payload:Me.value.trim()})';
s = s.replace(btnMapOld, btnMapNew);

try {
  acorn.parse(s, { ecmaVersion: 'latest', sourceType: 'module' });
  console.log('ACORN OK');
} catch (e) {
  console.log('ACORN FAIL', e.message, 'pos', e.pos);
  console.log(JSON.stringify(s.slice(e.pos - 60, e.pos + 60)));
  process.exit(1);
}

fs.writeFileSync(target, s);
fs.writeFileSync('dist/assets/index-DwFReim7-catselect.js', s);
for (const htmlPath of ['scratch/prod_deploy_popups_url/index.html', 'dist/index.html']) {
  let html = fs.readFileSync(htmlPath, 'utf8');
  html = html.replace(/index-DwFReim7-catselect\.js\?v=\d+/g, 'index-DwFReim7-catselect.js?v=1788772000005');
  fs.writeFileSync(htmlPath, html);
}
console.log('done', s.includes('Tarjetas Generic'));
