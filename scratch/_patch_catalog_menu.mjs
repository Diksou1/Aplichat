/**
 * Parche Catálogo: menú hamburguesa de categorías (scroll a sección).
 * Solo index-DwFReim7-catselect.js (+ copia a index-DwFReim7.js).
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const file = path.join(__dirname, 'prod_deploy_popups_url/assets/index-DwFReim7-catselect.js');
const bak = path.join(__dirname, 'prod_deploy_popups_url/assets/index-DwFReim7-catselect.js.bak-pre-menu');

let s = fs.readFileSync(file, 'utf8');
if (!fs.existsSync(bak)) {
  fs.writeFileSync(bak, s);
  console.log('backup ok');
}

const once = (from, to, label) => {
  const n = s.split(from).length - 1;
  if (n !== 1) {
    console.log('FAIL', label, 'count=' + n);
    return false;
  }
  s = s.replace(from, to);
  console.log('OK', label);
  return true;
};

const burger = `n.jsxs("span",{className:"flex flex-col justify-center gap-[5px] w-5",children:[n.jsx("span",{className:"block h-0.5 w-full bg-current rounded-full"}),n.jsx("span",{className:"block h-0.5 w-full bg-current rounded-full"}),n.jsx("span",{className:"block h-0.5 w-full bg-current rounded-full"})]})`;

once(
  '[vS,vSS]=x.useState(!1),[vI,vSI]=x.useState([]),[vB,vSB]=x.useState(!1),he=x.useRef(null),ct=x.useRef(null)',
  '[vS,vSS]=x.useState(!1),[vI,vSI]=x.useState([]),[vB,vSB]=x.useState(!1),[vM,vSM]=x.useState(!1),he=x.useRef(null),ct=x.useRef(null),vPend=x.useRef(null)',
  'state+ref'
);

// helpers after vExit definition start area — insert after vDel closes, before Xe=
// Actually add after vAll/vDel block - find unique: vSB(!1)},Xe=
once(
  'vExit(),vSB(!1)},Xe=',
  'vExit(),vSB(!1)},vGo=He=>{vSM(!1),j(null);if(!He){vPend.current=null;return}vPend.current=He},Xe=',
  'vGo helper'
);

// scroll effect after Ft useMemo — Ft=x.useMemo(()=>{...},[dn]),Xn=
once(
  '},[dn]),Xn=',
  '},[dn]);x.useEffect(()=>{const He=vPend.current;if(!He||u)return;const je="cat-"+encodeURIComponent(String(He).trim().toLowerCase()),Me=window.setTimeout(()=>{const Be=document.getElementById(je);Be&&(Be.scrollIntoView({behavior:"smooth",block:"start"}),vPend.current=null)},80);return()=>window.clearTimeout(Me)},[u,Ft,S]);const Xn=',
  'scroll effect'
);

// Insert drawer + hamburger at start of catalog children
const retFrom = `return n.jsxs("div",{className:\`h-full w-full overflow-y-auto overflow-x-hidden custom-scrollbar \${vS?"pb-36":"pb-20"} md:pb-0 \${Ge?"bg-[#111] text-white":"bg-gray-50 text-gray-900"}\`,children:[n.jsxs("div",{className:\`px-3 sm:px-4 md:px-8 py-4 sm:py-6 md:py-8 border-b \${Ge?"border-white/10 bg-[#0f0f0f]":"border-gray-200 bg-white"}\`,children:[n.jsxs("div",{className:"flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6",children:[n.jsxs("div",{className:"flex items-center justify-center md:justify-start gap-3 flex-1",children:[n.jsxs("button",{type:"button",onClick:()=>{var He;return(He=he.current)==null?void 0:He.click()},disabled:fe,title:"Cambiar icono"`;

const retTo = `return n.jsxs("div",{className:\`relative h-full w-full overflow-y-auto overflow-x-hidden custom-scrollbar \${vS?"pb-36":"pb-20"} md:pb-0 \${Ge?"bg-[#111] text-white":"bg-gray-50 text-gray-900"}\`,children:[vM&&n.jsxs(n.Fragment,{children:[n.jsx("div",{className:"fixed inset-0 z-[170] bg-black/40",onClick:()=>vSM(!1)}),n.jsxs("aside",{className:\`fixed top-0 left-0 bottom-0 z-[171] w-[min(86vw,300px)] shadow-2xl flex flex-col \${Ge?"bg-[#141414] text-white":"bg-white text-gray-900"}\`,children:[n.jsxs("div",{className:\`flex items-center justify-between gap-2 px-4 py-4 border-b \${Ge?"border-white/10":"border-gray-100"}\`,children:[n.jsxs("div",{className:"min-w-0",children:[n.jsx("p",{className:"text-xs font-semibold uppercase tracking-wide text-gray-500",children:"Menú"}),n.jsx("p",{className:"text-base font-bold truncate",children:P||"Categorías"})]}),n.jsx("button",{type:"button",onClick:()=>vSM(!1),className:"inline-flex items-center justify-center w-10 h-10 rounded-lg min-h-[40px]",children:n.jsx(tr,{className:"w-5 h-5"})})]}),n.jsxs("nav",{className:"flex-1 overflow-y-auto py-2",children:[n.jsx("button",{type:"button",onClick:()=>vGo(null),className:\`w-full text-left px-4 py-3.5 text-sm font-semibold min-h-[48px] border-b \${Ge?"border-white/5 hover:bg-white/5":"border-gray-50 hover:bg-red-50"}\`,children:"Todas las categorías"}),Xe.map(He=>n.jsx("button",{type:"button",onClick:()=>vGo(He),className:\`w-full text-left px-4 py-3.5 text-sm font-medium min-h-[48px] \${Ge?"hover:bg-white/5":"hover:bg-red-50"}\`,children:He},He)),Xe.length===0&&n.jsx("p",{className:"px-4 py-6 text-sm text-gray-500",children:"Aún no hay categorías"})]})]})]}),n.jsxs("div",{className:\`px-3 sm:px-4 md:px-8 py-4 sm:py-6 md:py-8 border-b \${Ge?"border-white/10 bg-[#0f0f0f]":"border-gray-200 bg-white"}\`,children:[n.jsxs("div",{className:"flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-6",children:[n.jsxs("div",{className:"flex items-center justify-start gap-2 sm:gap-3 flex-1 min-w-0",children:[n.jsx("button",{type:"button",onClick:()=>vSM(!0),title:"Categorías","aria-label":"Abrir menú de categorías",className:\`inline-flex items-center justify-center w-11 h-11 rounded-xl shrink-0 border min-h-[44px] min-w-[44px] \${Ge?"bg-white/5 border-white/10 text-white":"bg-white border-gray-200 text-gray-800 shadow-sm"}\`,children:${burger}}),n.jsxs("button",{type:"button",onClick:()=>{var He;return(He=he.current)==null?void 0:He.click()},disabled:fe,title:"Cambiar icono"`;

once(retFrom, retTo, 'drawer+hamburger');

// Category section ids
once(
  'Ft.map(([He,je])=>n.jsxs("div",{children:[n.jsx("h3",{className:"text-xl sm:text-2xl font-bold text-gray-900 mb-4 sm:mb-8 text-center",children:He})',
  'Ft.map(([He,je])=>n.jsxs("div",{id:"cat-"+encodeURIComponent(String(He).trim().toLowerCase()),className:"scroll-mt-16",children:[n.jsx("h3",{className:"text-xl sm:text-2xl font-bold text-gray-900 mb-4 sm:mb-8 text-center",children:He})',
  'section ids'
);

fs.writeFileSync(file, s);
fs.copyFileSync(file, path.join(__dirname, 'prod_deploy_popups_url/assets/index-DwFReim7.js'));

const htmlPath = path.join(__dirname, 'prod_deploy_popups_url/index.html');
let html = fs.readFileSync(htmlPath, 'utf8');
html = html.replace(/index-DwFReim7-catselect\.js\?v=[^"]+/, 'index-DwFReim7-catselect.js?v=9-cat-menu');
html = html.replace(/index-DwFReim7\.js\?v=[^"]+/, 'index-DwFReim7-catselect.js?v=9-cat-menu');
fs.writeFileSync(htmlPath, html);

console.log('Seleccionar', s.includes('Seleccionar todo'));
console.log('vGo', s.includes('vGo=He'));
console.log('Menú', s.includes('children:"Menú"'));
console.log('done size', s.length);
