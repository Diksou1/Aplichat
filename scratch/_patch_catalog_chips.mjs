import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const file = path.join(__dirname, 'prod_deploy_popups_url/assets/index-DwFReim7-catselect.js');
let s = fs.readFileSync(file, 'utf8');

const from =
  'n.jsxs("div",{className:"flex flex-wrap items-center gap-2",children:[n.jsxs("div",{className:"relative w-full",children:[n.jsx(ja,{className:"absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"}),n.jsx("input",{type:"text",placeholder:"Buscar producto...",value:m,onChange:He=>g(He.target.value)';

const chips =
  'n.jsx("div",{className:"w-full flex items-center gap-1.5 overflow-x-auto pb-1 custom-scrollbar",children:[["categories","Categorías"],["brands","Marcas"],["genders","Género"],["ages","Edad"],["colors","Color"]].map(([He,je])=>n.jsx("button",{type:"button",onClick:()=>{vSP(He),vSM(!0)},className:"shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border border-gray-200 bg-white text-gray-800 shadow-sm min-h-[36px]",children:je},He))}),';

const to =
  chips +
  'n.jsxs("div",{className:"flex flex-wrap items-center gap-2",children:[n.jsxs("div",{className:"relative w-full",children:[n.jsx(ja,{className:"absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"}),n.jsx("input",{type:"text",placeholder:"Buscar marca, color, etc.",value:m,onChange:He=>g(He.target.value)';

const n = s.split(from).length - 1;
console.log('count', n);
if (n !== 1) process.exit(1);
s = s.replace(from, to);

fs.writeFileSync(file, s);
fs.copyFileSync(file, path.join(__dirname, 'prod_deploy_popups_url/assets/index-DwFReim7.js'));

const htmlPath = path.join(__dirname, 'prod_deploy_popups_url/index.html');
let html = fs.readFileSync(htmlPath, 'utf8');
html = html.replace(/index-DwFReim7-catselect\.js\?v=[^"]+/, 'index-DwFReim7-catselect.js?v=10-attrs-edit');
html = html.replace(/index-DwFReim7\.js\?v=[^"]+/, 'index-DwFReim7-catselect.js?v=10-attrs-edit');
fs.writeFileSync(htmlPath, html);

console.log('ok', s.includes('Buscar marca, color'));
console.log('chips', s.includes('children:"Marcas"') && s.includes('vSP(He),vSM(!0)'));
