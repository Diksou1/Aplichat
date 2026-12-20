import fs from 'fs';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const acorn = require('./_acorn_tmp/node_modules/acorn');

const file = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
let s = fs.readFileSync(file, 'utf8');
const old = fs.readFileSync('scratch/_old_preview_block.txt', 'utf8');

if (!s.includes(old)) throw new Error('old preview block not found in bundle');

// Realistic Messenger-style preview:
// - generic_template: white cards (image + title + subtitle + buttons)
// - button_template: text bubble + CTA rows
// - else: previous quick-reply / telegram preview
const neu = `(fe||K||re)&&(u.trim()||re&&(k==="generic_template"&&$.some(je=>je.title.trim())||k==="button_template"&&D.some(je=>je.title.trim()))||K&&pe==="link"&&se.some(je=>je.title.trim()))&&n.jsxs("div",{className:"pt-6 border-t border-white/5 animate-in fade-in slide-in-from-bottom-4 duration-300",children:[n.jsxs("label",{className:\`block text-[10px] font-black mb-4 uppercase tracking-widest opacity-40 \${a?"text-gray-500":"text-white"}\`,children:["Vista Previa en ",fe?"Telegram":re?"Messenger":K?"Instagram":"Chat"]}),n.jsx("div",{className:\`p-5 rounded-[2.5rem] overflow-hidden border \${a?"bg-gray-100/50 border-gray-200":"bg-[#0a0a0a] border-white/5 shadow-2xl"}\`,children:n.jsxs("div",{className:"flex flex-col gap-2 w-full max-w-[280px]",children:[re&&k==="generic_template"?$.filter(je=>je.title.trim()).slice(0,3).map((je,Me)=>{const Be=(je.buttonTitle.trim()||je.title.trim()||"Botón").slice(0,20);const de=[];je.buttonPayload.trim()&&de.push({t:Be,hint:"postback"});je.buttonUrl.trim()&&de.push({t:Be,hint:"url"});de.length<1&&de.push({t:Be,hint:"postback"});return n.jsxs("div",{className:"bg-white rounded-2xl overflow-hidden border border-black/10 shadow-sm text-left",children:[je.imageUrl.trim()?n.jsx("img",{src:je.imageUrl.trim(),alt:"",className:"w-full h-[140px] object-cover bg-gray-100",onError:Te=>{Te.currentTarget.style.display="none"}}):n.jsx("div",{className:"w-full h-[88px] bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center text-[11px] text-gray-400 font-semibold",children:"Sin imagen"}),n.jsxs("div",{className:"px-3 pt-2.5 pb-1",children:[n.jsx("div",{className:"text-[15px] font-bold text-gray-900 leading-snug",children:je.title.trim()}),je.subtitle.trim()?n.jsx("div",{className:"text-[13px] text-gray-500 mt-0.5 leading-snug",children:je.subtitle.trim()}):null]}),n.jsx("div",{className:"border-t border-gray-100",children:de.map((Te,ot)=>n.jsx("div",{className:\`py-2.5 px-3 text-center text-[14px] font-semibold text-[#0084ff] \${ot>0?"border-t border-gray-100":""}\`,children:Te.t},ot))})]},Me)}):re&&k==="button_template"?n.jsxs(n.Fragment,{children:[n.jsxs("div",{className:\`p-3.5 rounded-2xl text-[14px] leading-relaxed shadow-sm relative \${a?"bg-white text-gray-800":"bg-[#144d37] text-white"} border border-white/5\`,children:[u.trim()||"Haz clic para pagar",n.jsx("div",{className:"flex justify-end mt-1.5 opacity-40 text-[9px] tabular-nums",children:"03:26"})]}),n.jsx("div",{className:"bg-white rounded-2xl overflow-hidden border border-black/10 shadow-sm",children:D.filter(je=>je.title.trim()).slice(0,3).map((je,Me)=>n.jsx("div",{className:\`py-2.5 px-3 text-center text-[14px] font-semibold text-[#0084ff] \${Me>0?"border-t border-gray-100":""}\`,children:je.title.trim().slice(0,20)},Me))})]}):n.jsxs(n.Fragment,{children:[n.jsxs("div",{className:\`p-3.5 rounded-2xl text-[14px] leading-relaxed shadow-sm relative \${a?"bg-white text-gray-800":"bg-[#144d37] text-white"} border border-white/5\`,children:[u||"Ej. Elige una opción",n.jsx("div",{className:"flex justify-end mt-1.5 opacity-40 text-[9px] tabular-nums",children:"03:26"})]}),n.jsx("div",{className:"grid grid-cols-1 gap-1.5",children:(K&&pe==="link"?se.filter(je=>je.title.trim()).map(je=>({text:je.title,payload:je.url})):h.filter(je=>je.text.trim())).map((je,Me)=>{var Be;return n.jsxs("div",{className:\`py-2.5 px-4 rounded-2xl text-center text-[13.8px] font-bold border shadow-sm transition-all duration-200 \${a?"bg-white border-gray-200 text-gray-700 hover:bg-gray-50":"bg-[#242424]/95 border-white/10 text-white hover:bg-[#303030]"}\`,children:[je.text,fe&&Tn==="inline"&&((Be=je.payload)==null?void 0:Be.startsWith("http"))&&n.jsx("span",{className:"ml-1.5 opacity-30 text-[10px]",children:"↗"}),fe&&Tn==="keyboard"&&(Mn==="contact"?" 👤":Mn==="location"?" 📍":""),(K&&pe==="link"||je.payload&&String(je.payload).startsWith("http"))&&n.jsx("span",{className:"ml-1.5 opacity-30 text-[10px]",children:"↗"})]},Me)})})]})]})})]}),`;

s = s.replace(old, neu);

try {
  acorn.parse(s, { ecmaVersion: 'latest', sourceType: 'module' });
  console.log('ACORN OK');
} catch (e) {
  console.error('ACORN FAIL', e.message, e.pos);
  console.error(JSON.stringify(s.slice(Math.max(0, e.pos - 80), e.pos + 80)));
  process.exit(1);
}

fs.writeFileSync(file, s);
fs.writeFileSync('dist/assets/index-DwFReim7-catselect.js', s);
for (const p of ['scratch/prod_deploy_popups_url/index.html', 'dist/index.html']) {
  let h = fs.readFileSync(p, 'utf8');
  h = h.replace(/index-DwFReim7-catselect\.js\?v=\d+/g, 'index-DwFReim7-catselect.js?v=1788776000010');
  fs.writeFileSync(p, h);
}
console.log('preview patched', s.includes('Sin imagen') && s.includes('text-[#0084ff]'));
