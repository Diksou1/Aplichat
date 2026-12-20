import fs from 'fs';

const file = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
let s = fs.readFileSync(file, 'utf8');

const stateNeedle =
  '[pt,nr]=x.useState([{id:"1",label:"Ayuda",message:"¿En qué podemos ayudarte?"},{id:"2",label:"Gracias",message:"Gracias por contactarnos."}])';
const stateInsert =
  '[pt,nr]=x.useState([{id:"1",label:"Ayuda",message:"¿En qué podemos ayudarte?"},{id:"2",label:"Gracias",message:"Gracias por contactarnos."}]),[waQuickBarOpen,waSetQuickBarOpen]=x.useState(!1)';

if (!s.includes(stateNeedle)) throw new Error('quick replies state needle not found');
if (s.includes('waQuickBarOpen')) {
  console.log('Already patched');
  process.exit(0);
}
s = s.replace(stateNeedle, stateInsert);

const quickBarNeedle =
  ',"  ",n.jsx("div",{className:"bg-[#161616]/[0.69] px-1.5 sm:px-4 py-2 border-t border-[#1a1a1a] text-[11px] text-white/70 z-10 font-bold overflow-hidden"';
const quickBarInsert =
  ',waQuickBarOpen&&n.jsx("div",{className:"bg-[#161616]/[0.69] px-1.5 sm:px-4 py-2 border-t border-[#1a1a1a] text-[11px] text-white/70 z-10 font-bold overflow-hidden"';

if (!s.includes(quickBarNeedle)) throw new Error('quick bar needle not found');
s = s.replace(quickBarNeedle, quickBarInsert);

const apNeedle =
  '):n.jsx(AP,{syncValue:f,draftRef:p,onBlurSync:lg,onSendHuman:Sd,onStartRecording:$m,onToggleEmoji:og,onToggleAttachments:cg,attachmentButtonRefDesktop:ss,attachmentButtonRefMobile:bl},m)}';
const apInsert =
  '):n.jsxs(n.Fragment,{children:[V&&n.jsx("button",{type:"button",onClick:()=>waSetQuickBarOpen(w=>!w),className:"shrink-0 p-2.5 rounded-full border border-[#1a1a1a] bg-[#1a1a1a] hover:bg-[#252524] text-[#8696a0] hover:text-[#00ff00] transition-colors",title:waQuickBarOpen?"Ocultar respuestas rápidas y bot":"Mostrar respuestas rápidas y bot","aria-label":waQuickBarOpen?"Ocultar barra inferior":"Mostrar barra inferior","aria-expanded":waQuickBarOpen,children:n.jsx(Oi,{className:`w-5 h-5 transition-transform ${waQuickBarOpen?"":"rotate-180"}`})}),n.jsx(AP,{syncValue:f,draftRef:p,onBlurSync:lg,onSendHuman:Sd,onStartRecording:$m,onToggleEmoji:og,onToggleAttachments:cg,attachmentButtonRefDesktop:ss,attachmentButtonRefMobile:bl},m)]})}';

if (!s.includes(apNeedle)) throw new Error('AP call needle not found');
s = s.replace(apNeedle, apInsert);

fs.writeFileSync(file, s);
console.log('Patched quick bar toggle in prod bundle');
