import fs from 'fs';

const path = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
const bakPath = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js.bak-pre-menu';

// Prefer restoring from current broken by undoing only our block using bak as template for the old block,
// OR restore full bak if current is broken.
const bak = fs.readFileSync(bakPath, 'utf8');
const cur = fs.readFileSync(path, 'utf8');

console.log('bak check', bak.includes('Messenger Kind'), bak.includes('whatsapp-embedded') || bak.includes('Iniciar Asistente'));

// Extract OLD botones block from bak
const marker = 'children:"Botones / Opciones"';
const labelIdx = bak.indexOf(marker);
const startBak = bak.lastIndexOf('n.jsxs("div",{className:"space-y-3"', labelIdx);
const addBtn = 'children:[n.jsx(Dr,{className:"w-3 h-3"})," Añadir botón"]})]})]}';
const endBak = bak.indexOf(addBtn, labelIdx) + addBtn.length;
const oldBlock = bak.slice(startBak, endBak);
fs.writeFileSync('scratch/_old_botones_from_bak.txt', oldBlock);

// Restore full file from bak first? Check if bak has catselect-critical patches
const critical = ['Instagram Kind', 'telegramTemplate', 'whatsappInteractive', 'channel:"messenger"'];
for (const c of critical) console.log(c, bak.includes(c));

// Use bak as base - it's the same Crear Botón component
let s = bak;

function balance(str) {
  let paren = 0, brace = 0, brack = 0, mode = 'code', esc = false;
  for (let k = 0; k < str.length; k++) {
    const c = str[k];
    if (mode !== 'code') {
      if (esc) { esc = false; continue; }
      if (c === '\\') { esc = true; continue; }
      if ((mode === 'dq' && c === '"') || (mode === 'sq' && c === "'") || (mode === 'bt' && c === '`')) mode = 'code';
      continue;
    }
    if (c === '"') { mode = 'dq'; continue; }
    if (c === "'") { mode = 'sq'; continue; }
    if (c === '`') { mode = 'bt'; continue; }
    if (c === '(') paren++; if (c === ')') paren--;
    if (c === '{') brace++; if (c === '}') brace--;
    if (c === '[') brack++; if (c === ']') brack--;
  }
  return { paren, brace, brack, mode };
}

const field = (ph) =>
  `className:\`w-full bg-transparent border-b text-xs outline-none transition-all \${a?"border-gray-200 text-gray-800 placeholder-gray-400":"border-white/10 text-white placeholder-white/20"}\`,placeholder:${JSON.stringify(ph)}`;
const fieldMono = (ph) =>
  `className:\`w-full bg-transparent border-b text-[10px] outline-none font-mono transition-all \${a?"border-gray-100 text-gray-500 placeholder-gray-300":"border-white/5 text-white/40 placeholder-white/10"}\`,placeholder:${JSON.stringify(ph)}`;

// Build new block carefully. Outer ends with ]}) ]  to match original (closes parent children slot start)
const newBlock = [
  'n.jsxs("div",{className:"space-y-3",children:[',
  'n.jsx("label",{className:`block text-xs font-bold opacity-60 ${a?"text-gray-700":"text-white"}`,children:re&&k==="generic_template"?"Tarjetas Generic (imagen + botones)":re&&k==="button_template"?"Botones Template (máx 3)":ne&&xe==="list"?"Filas de la lista":ne&&xe==="cta_url"?"Botón con URL":ne&&xe==="cta_call"?"Botón de llamada":K&&pe==="link"?"Links / URLs":"Botones / Opciones"}),',

  // button_template
  're&&k==="button_template"?n.jsxs("div",{className:"space-y-3",children:[',
  'D.map(je=>n.jsxs("div",{className:`space-y-2 p-3 rounded-lg border transition-all ${a?"bg-gray-50 border-gray-100":"bg-white/5 border-white/5"}`,children:[',
  'n.jsxs("div",{className:"flex items-center gap-2",children:[',
  'n.jsx(qC,{className:"w-4 h-4 opacity-20"}),',
  'n.jsx("input",{type:"text",value:je.title,onChange:Me=>M(Be=>Be.map(de=>de.id===je.id?{...de,title:Me.target.value}:de)),placeholder:"Título del botón",className:`flex-1 bg-transparent border-b text-xs outline-none transition-all ${a?"border-gray-200 text-gray-800 placeholder-gray-400":"border-white/10 text-white placeholder-white/20"}`}),',
  'D.length>1&&n.jsx("button",{onClick:()=>M(Be=>Be.filter(de=>de.id!==je.id)),className:"text-red-500/50 hover:text-red-500 transition-colors",children:n.jsx(qr,{className:"w-4 h-4"})})',
  ']}),',
  'n.jsxs("select",{value:je.type||"web_url",onChange:Me=>M(Be=>Be.map(de=>de.id===je.id?{...de,type:Me.target.value}:de)),className:`w-full border rounded-md p-1.5 text-[11px] outline-none ${a?"bg-white border-gray-200 text-gray-700":"bg-black/20 border-white/10 text-white"}`,children:[',
  'n.jsx("option",{value:"web_url",children:"URL (web_url)"}),',
  'n.jsx("option",{value:"postback",children:"Payload (postback)"}),',
  'n.jsx("option",{value:"phone_number",children:"Teléfono"})',
  ']}),',
  'n.jsx("input",{type:"text",value:je.value,onChange:Me=>M(Be=>Be.map(de=>de.id===je.id?{...de,value:Me.target.value}:de)),placeholder:je.type==="phone_number"?"+51 999...":je.type==="postback"?"PAYLOAD_ID":"https://...",className:`w-full bg-transparent border-b text-[10px] outline-none font-mono transition-all ${a?"border-gray-100 text-gray-500 placeholder-gray-300":"border-white/5 text-white/40 placeholder-white/10"}`})',
  ']},je.id)),',
  'D.length<3&&n.jsxs("button",{onClick:()=>M(Be=>[...Be,{id:"b"+Date.now(),type:"web_url",title:"",value:""}]),className:"text-[#00a884] text-xs font-bold flex items-center gap-1 hover:text-[#00c59b] transition-colors",children:[n.jsx(Dr,{className:"w-3 h-3"})," Añadir botón"]})',
  ']}):',

  // generic_template
  're&&k==="generic_template"?n.jsxs("div",{className:"space-y-3",children:[',
  '$.map(je=>n.jsxs("div",{className:`space-y-2 p-3 rounded-lg border transition-all ${a?"bg-gray-50 border-gray-100":"bg-white/5 border-white/5"}`,children:[',
  'n.jsxs("div",{className:"flex items-center gap-2",children:[',
  'n.jsx(qC,{className:"w-4 h-4 opacity-20"}),',
  'n.jsx("input",{type:"text",value:je.title,onChange:Me=>O(Be=>Be.map(de=>de.id===je.id?{...de,title:Me.target.value}:de)),placeholder:"Título de la tarjeta",className:`flex-1 bg-transparent border-b text-xs outline-none transition-all ${a?"border-gray-200 text-gray-800 placeholder-gray-400":"border-white/10 text-white placeholder-white/20"}`}),',
  '$.length>1&&n.jsx("button",{onClick:()=>O(Be=>Be.filter(de=>de.id!==je.id)),className:"text-red-500/50 hover:text-red-500 transition-colors",children:n.jsx(qr,{className:"w-4 h-4"})})',
  ']}),',
  'n.jsx("input",{type:"text",value:je.subtitle,onChange:Me=>O(Be=>Be.map(de=>de.id===je.id?{...de,subtitle:Me.target.value}:de)),placeholder:"Subtítulo",className:`w-full bg-transparent border-b text-xs outline-none transition-all ${a?"border-gray-200 text-gray-800 placeholder-gray-400":"border-white/10 text-white placeholder-white/20"}`}),',
  'n.jsx("input",{type:"text",value:je.imageUrl,onChange:Me=>O(Be=>Be.map(de=>de.id===je.id?{...de,imageUrl:Me.target.value}:de)),placeholder:"URL de imagen (https://...)",className:`w-full bg-transparent border-b text-[10px] outline-none font-mono transition-all ${a?"border-gray-100 text-gray-500 placeholder-gray-300":"border-white/5 text-white/40 placeholder-white/10"}`}),',
  'n.jsx("input",{type:"text",value:je.buttonTitle,onChange:Me=>O(Be=>Be.map(de=>de.id===je.id?{...de,buttonTitle:Me.target.value}:de)),placeholder:"Título del botón",className:`w-full bg-transparent border-b text-xs outline-none transition-all ${a?"border-gray-200 text-gray-800 placeholder-gray-400":"border-white/10 text-white placeholder-white/20"}`}),',
  'n.jsx("input",{type:"text",value:je.buttonPayload,onChange:Me=>O(Be=>Be.map(de=>de.id===je.id?{...de,buttonPayload:Me.target.value}:de)),placeholder:"Payload postback (opcional)",className:`w-full bg-transparent border-b text-[10px] outline-none font-mono transition-all ${a?"border-gray-100 text-gray-500 placeholder-gray-300":"border-white/5 text-white/40 placeholder-white/10"}`}),',
  'n.jsx("input",{type:"text",value:je.buttonUrl,onChange:Me=>O(Be=>Be.map(de=>de.id===je.id?{...de,buttonUrl:Me.target.value}:de)),placeholder:"URL del botón (opcional)",className:`w-full bg-transparent border-b text-[10px] outline-none font-mono transition-all ${a?"border-gray-100 text-gray-500 placeholder-gray-300":"border-white/5 text-white/40 placeholder-white/10"}`})',
  ']},je.id)),',
  '$.length<10&&n.jsxs("button",{onClick:()=>O(Be=>[...Be,{id:"g"+Date.now(),title:"",subtitle:"",imageUrl:"",buttonTitle:"",buttonPayload:"",buttonUrl:""}]),className:"text-[#00a884] text-xs font-bold flex items-center gap-1 hover:text-[#00c59b] transition-colors",children:[n.jsx(Dr,{className:"w-3 h-3"})," Añadir tarjeta"]})',
  ']}):',

  // whatsapp list
  'ne&&xe==="list"?n.jsxs("div",{className:"space-y-3",children:[',
  'n.jsx("input",{type:"text",value:Ve,onChange:je=>Pe(je.target.value),placeholder:"Texto del botón de lista",className:`w-full bg-transparent border-b text-xs outline-none transition-all ${a?"border-gray-200 text-gray-800 placeholder-gray-400":"border-white/10 text-white placeholder-white/20"}`}),',
  'n.jsx("input",{type:"text",value:ie,onChange:je=>le(je.target.value),placeholder:"Título de sección",className:`w-full bg-transparent border-b text-xs outline-none transition-all ${a?"border-gray-200 text-gray-800 placeholder-gray-400":"border-white/10 text-white placeholder-white/20"}`}),',
  'n.jsx("input",{type:"text",value:ge,onChange:je=>Ye(je.target.value),placeholder:"Footer (opcional)",className:`w-full bg-transparent border-b text-xs outline-none transition-all ${a?"border-gray-200 text-gray-800 placeholder-gray-400":"border-white/10 text-white placeholder-white/20"}`}),',
  'he.map(je=>n.jsxs("div",{className:`space-y-2 p-3 rounded-lg border transition-all ${a?"bg-gray-50 border-gray-100":"bg-white/5 border-white/5"}`,children:[',
  'n.jsxs("div",{className:"flex items-center gap-2",children:[',
  'n.jsx("input",{type:"text",value:je.title,onChange:Me=>ct(Be=>Be.map(de=>de.id===je.id?{...de,title:Me.target.value}:de)),placeholder:"Título de fila",className:`flex-1 bg-transparent border-b text-xs outline-none transition-all ${a?"border-gray-200 text-gray-800 placeholder-gray-400":"border-white/10 text-white placeholder-white/20"}`}),',
  'he.length>1&&n.jsx("button",{onClick:()=>ct(Be=>Be.filter(de=>de.id!==je.id)),className:"text-red-500/50 hover:text-red-500 transition-colors",children:n.jsx(qr,{className:"w-4 h-4"})})',
  ']}),',
  'n.jsx("input",{type:"text",value:je.description||"",onChange:Me=>ct(Be=>Be.map(de=>de.id===je.id?{...de,description:Me.target.value}:de)),placeholder:"Descripción (opcional)",className:`w-full bg-transparent border-b text-[10px] outline-none transition-all ${a?"border-gray-100 text-gray-500 placeholder-gray-300":"border-white/5 text-white/40 placeholder-white/10"}`})',
  ']},je.id)),',
  'he.length<10&&n.jsxs("button",{onClick:()=>ct(Be=>[...Be,{id:"r"+Date.now(),title:"",description:""}]),className:"text-[#00a884] text-xs font-bold flex items-center gap-1 hover:text-[#00c59b] transition-colors",children:[n.jsx(Dr,{className:"w-3 h-3"})," Añadir fila"]})',
  ']}):',

  // cta_url
  'ne&&xe==="cta_url"?n.jsxs("div",{className:"space-y-3",children:[',
  'n.jsx("input",{type:"text",value:Ge,onChange:je=>dt(je.target.value),placeholder:"Texto del botón (máx 25)",className:`w-full bg-transparent border-b text-xs outline-none transition-all ${a?"border-gray-200 text-gray-800 placeholder-gray-400":"border-white/10 text-white placeholder-white/20"}`}),',
  'n.jsx("input",{type:"text",value:kt,onChange:je=>en(je.target.value),placeholder:"https://tu-enlace.com",className:`w-full bg-transparent border-b text-[10px] outline-none font-mono transition-all ${a?"border-gray-100 text-gray-500 placeholder-gray-300":"border-white/5 text-white/40 placeholder-white/10"}`})',
  ']}):',

  // cta_call
  'ne&&xe==="cta_call"?n.jsxs("div",{className:"space-y-3",children:[',
  'n.jsx("input",{type:"text",value:Ht,onChange:je=>Ln(je.target.value),placeholder:"Texto del botón (ej. Llamar)",className:`w-full bg-transparent border-b text-xs outline-none transition-all ${a?"border-gray-200 text-gray-800 placeholder-gray-400":"border-white/10 text-white placeholder-white/20"}`}),',
  'n.jsx("input",{type:"text",value:$n,onChange:je=>_n(je.target.value),placeholder:"+51999999999",className:`w-full bg-transparent border-b text-[10px] outline-none font-mono transition-all ${a?"border-gray-100 text-gray-500 placeholder-gray-300":"border-white/5 text-white/40 placeholder-white/10"}`})',
  ']}):',

  // ig link
  'K&&pe==="link"?n.jsxs("div",{className:"space-y-3",children:[',
  'se.map(je=>n.jsxs("div",{className:`space-y-2 p-3 rounded-lg border transition-all ${a?"bg-gray-50 border-gray-100":"bg-white/5 border-white/5"}`,children:[',
  'n.jsxs("div",{className:"flex items-center gap-2",children:[',
  'n.jsx(qC,{className:"w-4 h-4 opacity-20"}),',
  'n.jsx("input",{type:"text",value:je.title,onChange:Me=>Ne(Be=>Be.map(de=>de.id===je.id?{...de,title:Me.target.value}:de)),placeholder:"Título del link",className:`flex-1 bg-transparent border-b text-xs outline-none transition-all ${a?"border-gray-200 text-gray-800 placeholder-gray-400":"border-white/10 text-white placeholder-white/20"}`}),',
  'se.length>1&&n.jsx("button",{onClick:()=>Ne(Be=>Be.filter(de=>de.id!==je.id)),className:"text-red-500/50 hover:text-red-500 transition-colors",children:n.jsx(qr,{className:"w-4 h-4"})})',
  ']}),',
  'n.jsx("input",{type:"text",value:je.url,onChange:Me=>Ne(Be=>Be.map(de=>de.id===je.id?{...de,url:Me.target.value}:de)),placeholder:"https://...",className:`w-full bg-transparent border-b text-[10px] outline-none font-mono transition-all ${a?"border-gray-100 text-gray-500 placeholder-gray-300":"border-white/5 text-white/40 placeholder-white/10"}`})',
  ']},je.id)),',
  'n.jsxs("button",{onClick:()=>Ne(Be=>[...Be,{id:"l"+Date.now(),title:"",url:""}]),className:"text-[#00a884] text-xs font-bold flex items-center gap-1 hover:text-[#00c59b] transition-colors",children:[n.jsx(Dr,{className:"w-3 h-3"})," Añadir link"]})',
  ']}):',

  // default QR / reply options
  'n.jsxs("div",{className:"space-y-3",children:[',
  'h.map(je=>n.jsxs("div",{className:`space-y-2 p-3 rounded-lg border transition-all ${a?"bg-gray-50 border-gray-100":"bg-white/5 border-white/5"}`,children:[',
  'n.jsxs("div",{className:"flex items-center gap-2",children:[',
  'n.jsx(qC,{className:"w-4 h-4 opacity-20"}),',
  'n.jsx("input",{type:"text",value:je.text,onChange:Me=>Qt(je.id,Me.target.value),placeholder:"Título del botón",className:`flex-1 bg-transparent border-b text-xs outline-none transition-all ${a?"border-gray-200 text-gray-800 placeholder-gray-400":"border-white/10 text-white placeholder-white/20"}`}),',
  'h.length>1&&n.jsx("button",{onClick:()=>$t(je.id),className:"text-red-500/50 hover:text-red-500 transition-colors",children:n.jsx(qr,{className:"w-4 h-4"})})',
  ']}),',
  '(fe&&Tn==="inline"||K||re)?n.jsx("input",{type:"text",value:je.payload||"",onChange:Me=>Qt(je.id,je.text,Me.target.value),placeholder:"Payload o URL",className:`w-full bg-transparent border-b text-[10px] outline-none font-mono transition-all ${a?"border-gray-100 text-gray-500 placeholder-gray-300":"border-white/5 text-white/40 placeholder-white/10"}`}):null',
  ']},je.id)),',
  'n.jsxs("button",{onClick:Ot,className:"text-[#00a884] text-xs font-bold flex items-center gap-1 hover:text-[#00c59b] transition-colors",children:[n.jsx(Dr,{className:"w-3 h-3"})," Añadir botón"]})',
  ']})', // close default div
  ']})]', // close outer space-y-3 children+call, and keep parent children ]
].join('');

console.log('new balance', balance(newBlock));
console.log('old balance', balance(oldBlock));
console.log('new tail', newBlock.slice(-40));
console.log('old tail', oldBlock.slice(-40));

if (JSON.stringify(balance(newBlock)) !== JSON.stringify(balance(oldBlock))) {
  console.error('BALANCE MISMATCH vs old block');
}

s = s.slice(0, startBak) + newBlock + s.slice(endBak);

// Fix builders on bak base
const btnMapOld = '.map(Me=>Me.type==="web_url"?{type:"web_url",title:Me.title.trim().slice(0,20),url:Me.value.trim()}:{type:"phone_number",title:Me.title.trim().slice(0,20),payload:Me.value.trim()})';
const btnMapNew = '.map(Me=>Me.type==="web_url"?{type:"web_url",title:Me.title.trim().slice(0,20),url:Me.value.trim()}:Me.type==="phone_number"?{type:"phone_number",title:Me.title.trim().slice(0,20),payload:Me.value.trim()}:{type:"postback",title:Me.title.trim().slice(0,20),payload:Me.value.trim()})';
if (!s.includes(btnMapOld)) throw new Error('btn map missing on bak');
s = s.replace(btnMapOld, btnMapNew);

const qrIdx = s.indexOf('if(k==="quick_replies"){const je=h.map(Me=>Me.text.trim()).filter(Boolean).slice(0,13)');
const qrEndMarker = '}));return!u.trim()||je.length<1?null:{kind:"quick_replies"';
const qrEnd = s.indexOf(qrEndMarker, qrIdx);
if (qrIdx < 0 || qrEnd < 0) throw new Error('qr builder missing');
const qrNew =
  'if(k==="quick_replies"){const je=h.filter(Me=>Me.text.trim()).slice(0,13).map((Me,Be)=>{var de;const Te=Me.text.trim();return{content_type:"text",title:Te.slice(0,20),payload:(((de=Me.payload)==null?void 0:de.trim())||`QR_${Be+1}_${Te.replace(/\\s+/g,"_").toUpperCase().slice(0,40)}`).slice(0,1000)}});return!u.trim()||je.length<1?null:{kind:"quick_replies"';
s = s.slice(0, qrIdx) + qrNew + s.slice(qrEnd + qrEndMarker.length);

try {
  new Function(s);
  console.log('PARSE OK');
} catch (e) {
  console.error('PARSE FAIL', e.message);
  process.exit(1);
}

fs.writeFileSync(path, s);
fs.writeFileSync('dist/assets/index-DwFReim7-catselect.js', s);
for (const htmlPath of ['scratch/prod_deploy_popups_url/index.html', 'dist/index.html']) {
  let html = fs.readFileSync(htmlPath, 'utf8');
  html = html.replace(/index-DwFReim7-catselect\.js\?v=\d+/g, 'index-DwFReim7-catselect.js?v=1788771600002');
  fs.writeFileSync(htmlPath, html);
}
console.log('written', s.length, 'hasGeneric', s.includes('Tarjetas Generic'));
