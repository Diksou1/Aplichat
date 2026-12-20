/**
 * Fix incomplete attrs patch: add missing state/helpers + search chips.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const file = path.join(__dirname, 'prod_deploy_popups_url/assets/index-DwFReim7-catselect.js');
let s = fs.readFileSync(file, 'utf8');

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

once(
  '[vM,vSM]=x.useState(!1),[vTick,vSetTick]=x.useState(0),he=x.useRef(null),ct=x.useRef(null),vPend=x.useRef(null)',
  '[vM,vSM]=x.useState(!1),[vPanel,vSP]=x.useState("root"),[vF,vSF]=x.useState({category:null,brand:null,gender:null,age:null,color:null}),[vTick,vSetTick]=x.useState(0),he=x.useRef(null),ct=x.useRef(null),vPend=x.useRef(null)',
  'facet state'
);

once(
  'vExit(),vSB(!1)},vGo=He=>{vSM(!1),j(null);if(!He){vPend.current=null;return}vPend.current=He,vSetTick(je=>je+1)},Xe=vUniq(',
  'vExit(),vSB(!1)},vLabels=He=>Array.isArray(He)?He.map(je=>typeof je=="string"?je.trim():String((je&&(je.nombre||je.name||je.label||je.color))||"").trim()).filter(Boolean):[],vUniq=He=>[...new Set((He||[]).map(je=>String(je||"").trim()).filter(Boolean))].sort((je,Me)=>je.localeCompare(Me,"es",{sensitivity:"base"})),vClear=()=>{vSF({category:null,brand:null,gender:null,age:null,color:null}),j(null),vPend.current=null},vApply=(He,je)=>{vSF(Me=>({...Me,...He})),He.category!==void 0&&j(He.category),vSM(!1),vSP("root"),je?(vPend.current=je,vSetTick(Me=>Me+1)):(vPend.current=null)},vGo=He=>{if(!He){vClear(),vSM(!1);return}vApply({category:He},He)},Xe=vUniq(',
  'facet helpers'
);

// Catalog search only (second occurrence is likely elsewhere) — use surrounding catalog context
const catalogSearchFrom =
  'n.jsxs("div",{className:"flex flex-col sm:flex-row gap-2",children:[n.jsxs("div",{className:"relative w-full",children:[n.jsx(ja,{className:"absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"}),n.jsx("input",{type:"text",placeholder:"Buscar producto...",value:m,onChange:He=>g(He.target.value)';

const chipRow =
  'n.jsx("div",{className:"flex items-center gap-1.5 overflow-x-auto pb-1 mb-2 custom-scrollbar",children:[["categories","Categorías"],["brands","Marcas"],["genders","Género"],["ages","Edad"],["colors","Color"]].map(([He,je])=>n.jsx("button",{type:"button",onClick:()=>{vSP(He),vSM(!0)},className:"shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border border-gray-200 bg-white text-gray-800 shadow-sm min-h-[36px]",children:je},He))}),';

const catalogSearchTo =
  chipRow +
  'n.jsxs("div",{className:"flex flex-col sm:flex-row gap-2",children:[n.jsxs("div",{className:"relative w-full",children:[n.jsx(ja,{className:"absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"}),n.jsx("input",{type:"text",placeholder:"Buscar marca, color, etc.",value:m,onChange:He=>g(He.target.value)';

if (!once(catalogSearchFrom, catalogSearchTo, 'search+chips')) {
  // try alternate layout without sm:flex-row wrapper uniqueness
  const i = s.indexOf('placeholder:"Buscar producto...",value:m,onChange:He=>g(He.target.value)');
  console.log('alt search idx', i);
  if (i > 0) {
    console.log(s.slice(i - 180, i + 80));
  }
}

fs.writeFileSync(file, s);
fs.copyFileSync(file, path.join(__dirname, 'prod_deploy_popups_url/assets/index-DwFReim7.js'));

const htmlPath = path.join(__dirname, 'prod_deploy_popups_url/index.html');
let html = fs.readFileSync(htmlPath, 'utf8');
html = html.replace(/index-DwFReim7-catselect\.js\?v=[^"]+/, 'index-DwFReim7-catselect.js?v=10-attrs-edit');
html = html.replace(/index-DwFReim7\.js\?v=[^"]+/, 'index-DwFReim7-catselect.js?v=10-attrs-edit');
fs.writeFileSync(htmlPath, html);

console.log('vUniq', s.includes('vUniq='));
console.log('vF', s.includes('[vF,vSF]'));
console.log('Marca', s.includes('children:"Marca"'));
console.log('Buscar marca', s.includes('Buscar marca, color'));
