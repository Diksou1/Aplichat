/**
 * Gmail-only: menú cobros (Plantillas + Recordatorios) y reemplazo de Envío Masivo.
 */
import fs from 'fs';

const path = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
let j = fs.readFileSync(path, 'utf8');
let n = 0;

function rep(oldS, newS, label) {
  if (!j.includes(oldS)) {
    console.error('FAIL', label);
    process.exit(1);
  }
  j = j.replace(oldS, newS);
  n++;
  console.log('OK', label);
}

// 1) Sidebar nav label
rep(
  'n.jsx(xt,{icon:Yi,label:"Envío Masivo",isActive:l==="campaign",onClick:()=>o("campaign")})',
  'n.jsx(xt,{icon:Yi,label:ee==="email"?"Recordatorios":"Envío Masivo",isActive:l==="campaign",onClick:()=>o("campaign")})',
  'sidebar label'
);

// 2) Mobile short label under icon
rep(
  'children:Te==="Envío Masivo"?"Masivo":Te',
  'children:Te==="Recordatorios"?"Record.":Te==="Envío Masivo"?"Masivo":Te',
  'mobile short label'
);

// 3) Header ⋮ menu — Gmail vs otros canales (wt = email UI)
const OLD_MENU = `n.jsx(l5,{className:"w-5 h-5 text-white/70"}),"Herramientas para la empresa"]}),n.jsxs("button",{onClick:()=>{$n(!0),rn(!1)},className:"w-full px-4 py-3 text-left text-white/90 hover:bg-[#252524] flex items-center gap-3 text-sm transition-colors",children:[n.jsx(D1,{className:"w-5 h-5 text-white/70"}),"Catálogo"]}),n.jsxs("button",{onClick:()=>{rn(!1);try{window.dispatchEvent(new CustomEvent("open_popups"))}catch(e){}},className:"w-full px-4 py-3 text-left text-white/90 hover:bg-[#252524] flex items-center gap-3 text-sm transition-colors",children:[n.jsx(AppWinIcon,{className:"w-5 h-5 text-white/70"}),"Popups"]}),n.jsxs("button",{onClick:()=>{rn(!1);try{window.dispatchEvent(new CustomEvent("open_push"))}catch(e){}},className:"w-full px-4 py-3 text-left text-white/90 hover:bg-[#252524] flex items-center gap-3 text-sm transition-colors",children:[n.jsx(BellRingIcon,{className:"w-5 h-5 text-white/70"}),"Push"]}),n.jsxs("button",{onClick:()=>{Ht(!0),kt(!1),rn(!1)},className:"w-full px-4 py-3 text-left text-white/90 hover:bg-[#252524] flex items-center gap-3 text-sm transition-colors",children:[n.jsx(Uh,{className:"w-5 h-5 text-white/70"}),"Pedidos"]}),n.jsxs("button",{onClick:()=>{it(!0),rn(!1)},className:"w-full px-4 py-3 text-left text-white/90 hover:bg-[#252524] flex items-center gap-3 text-sm transition-colors",children:[n.jsx(Us,{className:"w-5 h-5 text-white/70"}),"Respuestas rápidas"]}),n.jsxs("button",{onClick:()=>rn(!1),className:"w-full px-4 py-3 text-left text-white/90 hover:bg-[#252524] flex items-center gap-3 text-sm transition-colors",children:[n.jsx(w0,{className:"w-5 h-5 text-white/70"}),"Mensajes destacados"]}),n.jsxs("button",{onClick:()=>{An(!0),rn(!1)},className:"w-full px-4 py-3 text-left text-white/90 hover:bg-[#252524] flex items-center gap-3 text-sm transition-colors",children:[n.jsx(sl,{className:"w-5 h-5 text-white/70"}),"Gestionar Etiquetas"]}),n.jsxs("button",{onClick:()=>rn(!1),className:"w-full px-4 py-3 text-left text-white/90 hover:bg-[#252524] flex items-center gap-3 text-sm transition-colors",children:[n.jsx(Kc,{className:"w-5 h-5 text-white/70"}),"Pausar Flujo"]})`;

const NEW_MENU = `n.jsx(l5,{className:"w-5 h-5 text-white/70"}),wt?"Herramientas Gmail":"Herramientas para la empresa"]}),wt?n.jsxs(n.Fragment,{children:[n.jsxs("button",{onClick:()=>{it(!0),rn(!1)},className:"w-full px-4 py-3 text-left text-white/90 hover:bg-[#252524] flex items-center gap-3 text-sm transition-colors",children:[n.jsx(Us,{className:"w-5 h-5 text-white/70"}),"Plantillas de mensajes"]}),n.jsxs("button",{onClick:()=>{rn(!1);try{window.dispatchEvent(new CustomEvent("open_campaign"))}catch(e){}},className:"w-full px-4 py-3 text-left text-white/90 hover:bg-[#252524] flex items-center gap-3 text-sm transition-colors",children:[n.jsx(BellRingIcon,{className:"w-5 h-5 text-white/70"}),"Recordatorios"]}),n.jsxs("button",{onClick:()=>{An(!0),rn(!1)},className:"w-full px-4 py-3 text-left text-white/90 hover:bg-[#252524] flex items-center gap-3 text-sm transition-colors",children:[n.jsx(sl,{className:"w-5 h-5 text-white/70"}),"Gestionar Etiquetas"]})]}):n.jsxs(n.Fragment,{children:[n.jsxs("button",{onClick:()=>{$n(!0),rn(!1)},className:"w-full px-4 py-3 text-left text-white/90 hover:bg-[#252524] flex items-center gap-3 text-sm transition-colors",children:[n.jsx(D1,{className:"w-5 h-5 text-white/70"}),"Catálogo"]}),n.jsxs("button",{onClick:()=>{rn(!1);try{window.dispatchEvent(new CustomEvent("open_popups"))}catch(e){}},className:"w-full px-4 py-3 text-left text-white/90 hover:bg-[#252524] flex items-center gap-3 text-sm transition-colors",children:[n.jsx(AppWinIcon,{className:"w-5 h-5 text-white/70"}),"Popups"]}),n.jsxs("button",{onClick:()=>{rn(!1);try{window.dispatchEvent(new CustomEvent("open_push"))}catch(e){}},className:"w-full px-4 py-3 text-left text-white/90 hover:bg-[#252524] flex items-center gap-3 text-sm transition-colors",children:[n.jsx(BellRingIcon,{className:"w-5 h-5 text-white/70"}),"Push"]}),n.jsxs("button",{onClick:()=>{Ht(!0),kt(!1),rn(!1)},className:"w-full px-4 py-3 text-left text-white/90 hover:bg-[#252524] flex items-center gap-3 text-sm transition-colors",children:[n.jsx(Uh,{className:"w-5 h-5 text-white/70"}),"Pedidos"]}),n.jsxs("button",{onClick:()=>{it(!0),rn(!1)},className:"w-full px-4 py-3 text-left text-white/90 hover:bg-[#252524] flex items-center gap-3 text-sm transition-colors",children:[n.jsx(Us,{className:"w-5 h-5 text-white/70"}),"Respuestas rápidas"]}),n.jsxs("button",{onClick:()=>rn(!1),className:"w-full px-4 py-3 text-left text-white/90 hover:bg-[#252524] flex items-center gap-3 text-sm transition-colors",children:[n.jsx(w0,{className:"w-5 h-5 text-white/70"}),"Mensajes destacados"]}),n.jsxs("button",{onClick:()=>{An(!0),rn(!1)},className:"w-full px-4 py-3 text-left text-white/90 hover:bg-[#252524] flex items-center gap-3 text-sm transition-colors",children:[n.jsx(sl,{className:"w-5 h-5 text-white/70"}),"Gestionar Etiquetas"]}),n.jsxs("button",{onClick:()=>rn(!1),className:"w-full px-4 py-3 text-left text-white/90 hover:bg-[#252524] flex items-center gap-3 text-sm transition-colors",children:[n.jsx(Kc,{className:"w-5 h-5 text-white/70"}),"Pausar Flujo"]})]})`;

rep(OLD_MENU, NEW_MENU, 'header menu gmail');

// 4) Broadcast tag: use Recordatorio when email channel at create time
rep(
  'tags:["Envío Masivo"]',
  'tags:[((typeof window<"u"?String(new URLSearchParams(window.location.search).get("integrationSelectedKey")||window.localStorage.getItem("activeIntegrationKey")||"").toLowerCase():"")==="email")?"Recordatorio":"Envío Masivo"]',
  'broadcast tag'
);

fs.writeFileSync(path, j);
console.log('done patches', n);
