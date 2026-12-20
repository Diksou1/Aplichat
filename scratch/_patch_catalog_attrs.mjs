/**
 * CRM Catalog: edit Marca/Género/Edad/Color in product form + StockX facet menu.
 * Patches index-DwFReim7-catselect.js only (no full Vite replace).
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const file = path.join(__dirname, 'prod_deploy_popups_url/assets/index-DwFReim7-catselect.js');
const bak = path.join(__dirname, 'prod_deploy_popups_url/assets/index-DwFReim7-catselect.js.bak-pre-attrs');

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

// ——— ProductFormModal ———
once(
  'const P5={name:"",description:"",price:"",stock:"0",category:"",warranty:"",imageUrl:""}',
  'const P5={name:"",description:"",price:"",stock:"0",category:"",warranty:"",imageUrl:"",brand:"",gender:"",age:"",colors:""}',
  'empty form'
);

once(
  'h({name:t.name,description:t.description||"",price:String(t.price??""),stock:String(t.stock??0),category:t.category||"",warranty:t.warranty||"",imageUrl:J})',
  'h({name:t.name,description:t.description||"",price:String(t.price??""),stock:String(t.stock??0),category:t.category||"",warranty:t.warranty||"",imageUrl:J,brand:t.brand||"",gender:t.gender||"",age:t.age||"",colors:Array.isArray(t.colors)?t.colors.map(He=>typeof He=="string"?He:(He&&(He.nombre||He.name||He.label||He.color)||"")).filter(Boolean).join(", "):""})',
  'load form attrs'
);

once(
  'const W={name:f.name.trim(),description:f.description.trim(),price:parseFloat(f.price)||0,stock:parseInt(f.stock)||0,category:f.category.trim(),warranty:f.warranty.trim(),images:E()}',
  'const W={name:f.name.trim(),description:f.description.trim(),price:parseFloat(f.price)||0,stock:parseInt(f.stock)||0,category:f.category.trim(),warranty:f.warranty.trim(),images:E(),brand:(f.brand||"").trim(),gender:(f.gender||"").trim(),age:(f.age||"").trim(),colors:(f.colors||"").split(",").map(He=>He.trim()).filter(Boolean).map(He=>({nombre:He}))}',
  'submit body'
);

const fieldsInsert = `n.jsxs("label",{className:"block",children:[n.jsx("span",{className:"text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5 block",children:"Categoría"}),n.jsx("input",{value:f.category,onChange:O=>h({...f,category:O.target.value}),className:$,placeholder:"Ej: Sushi, Makis, Bebidas"})]}),n.jsxs("div",{className:"grid grid-cols-2 gap-3",children:[n.jsxs("label",{className:"block",children:[n.jsx("span",{className:"text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5 block",children:"Marca"}),n.jsx("input",{value:f.brand,onChange:O=>h({...f,brand:O.target.value}),className:$,placeholder:"Ej: Nike"})]}),n.jsxs("label",{className:"block",children:[n.jsx("span",{className:"text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5 block",children:"Género"}),n.jsx("input",{value:f.gender,onChange:O=>h({...f,gender:O.target.value}),className:$,placeholder:"Hombre, Mujer…"})]})]}),n.jsxs("div",{className:"grid grid-cols-2 gap-3",children:[n.jsxs("label",{className:"block",children:[n.jsx("span",{className:"text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5 block",children:"Edad"}),n.jsx("input",{value:f.age,onChange:O=>h({...f,age:O.target.value}),className:$,placeholder:"Adulto, Niño…"})]}),n.jsxs("label",{className:"block",children:[n.jsx("span",{className:"text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5 block",children:"Color"}),n.jsx("input",{value:f.colors,onChange:O=>h({...f,colors:O.target.value}),className:$,placeholder:"Negro, Blanco…"})]})]}),n.jsx("p",{className:"text-[11px] text-gray-400 -mt-2",children:"Colores separados por coma. Se muestran en el menú público."}),n.jsxs("label",{className:"block",children:[n.jsx("span",{className:"text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5 block",children:"Garantía"}),n.jsx("input",{value:f.warranty,onChange:O=>h({...f,warranty:O.target.value}),className:$,placeholder:"Opcional"})]})`;

once(
  `n.jsxs("label",{className:"block",children:[n.jsx("span",{className:"text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5 block",children:"Categoría"}),n.jsx("input",{value:f.category,onChange:O=>h({...f,category:O.target.value}),className:$,placeholder:"Ej: Sushi, Makis, Bebidas"})]}),n.jsxs("label",{className:"block",children:[n.jsx("span",{className:"text-xs font-semibold text-gray-500 uppercase tracking-wider mb-1.5 block",children:"Garantía"}),n.jsx("input",{value:f.warranty,onChange:O=>h({...f,warranty:O.target.value}),className:$,placeholder:"Opcional"})]})`,
  fieldsInsert,
  'form fields UI'
);

// ——— Catalog facet state ———
once(
  '[vM,vSM]=x.useState(!1),he=x.useRef(null),ct=x.useRef(null),vPend=x.useRef(null)',
  '[vM,vSM]=x.useState(!1),[vPanel,vSP]=x.useState("root"),[vF,vSF]=x.useState({category:null,brand:null,gender:null,age:null,color:null}),he=x.useRef(null),ct=x.useRef(null),vPend=x.useRef(null)',
  'facet state'
);

// helpers: unique + color labels + apply facet
once(
  'vExit(),vSB(!1)},vGo=He=>{vSM(!1),j(null);if(!He){vPend.current=null;return}vPend.current=He},Xe=',
  'vExit(),vSB(!1)},vLabels=He=>Array.isArray(He)?He.map(je=>typeof je=="string"?je.trim():String((je&&(je.nombre||je.name||je.label||je.color))||"").trim()).filter(Boolean):[],vUniq=He=>[...new Set((He||[]).map(je=>String(je||"").trim()).filter(Boolean))].sort((je,Me)=>je.localeCompare(Me,"es",{sensitivity:"base"})),vClear=()=>{vSF({category:null,brand:null,gender:null,age:null,color:null}),j(null),vPend.current=null},vApply=(He,je)=>{vSF(Me=>({...Me,...He})),He.category!==void 0&&j(He.category),vSM(!1),vSP("root"),je?(vPend.current=je):(vPend.current=null)},vGo=He=>{if(!He){vClear(),vSM(!1);return}vApply({category:He},He)},Xe=',
  'facet helpers'
);

// filter + facet lists
once(
  'Xe=Array.from(new Set(l.map(He=>He.category).filter(Boolean))),dn=l.filter(He=>{const je=m.toLowerCase(),Me=He.name.toLowerCase().includes(je)||He.description&&He.description.toLowerCase().includes(je),Be=!y||He.category===y;return Me&&Be})',
  'Xe=vUniq(l.map(He=>He.category||"")),vBrands=vUniq(l.map(He=>He.brand||"")),vGenders=vUniq(l.map(He=>He.gender||"")),vAges=vUniq(l.map(He=>He.age||"")),vColors=vUniq(l.flatMap(He=>vLabels(He.colors))),dn=l.filter(He=>{const je=m.toLowerCase(),Me=!je||He.name.toLowerCase().includes(je)||He.description&&He.description.toLowerCase().includes(je)||He.brand&&He.brand.toLowerCase().includes(je)||He.gender&&He.gender.toLowerCase().includes(je)||He.age&&He.age.toLowerCase().includes(je)||(He.category||"").toLowerCase().includes(je)||vLabels(He.colors).some(de=>de.toLowerCase().includes(je));if(!Me)return!1;if(vF.category&&(He.category||"").trim()!==vF.category)return!1;if(vF.brand&&(He.brand||"").trim()!==vF.brand)return!1;if(vF.gender&&(He.gender||"").trim()!==vF.gender)return!1;if(vF.age&&(He.age||"").trim()!==vF.age)return!1;if(vF.color&&!vLabels(He.colors).map(de=>de.toLowerCase()).includes(String(vF.color).toLowerCase()))return!1;if(y&&!vF.category&&He.category!==y)return!1;return!0})',
  'filter facets'
);

// Replace drawer nav with StockX panels
const oldNav = `n.jsxs("nav",{className:"flex-1 overflow-y-auto py-2",children:[n.jsx("button",{type:"button",onClick:()=>vGo(null),className:\`w-full text-left px-4 py-3.5 text-sm font-semibold min-h-[48px] border-b \${Ge?"border-white/5 hover:bg-white/5":"border-gray-50 hover:bg-red-50"}\`,children:"Todas las categorías"}),Xe.map(He=>n.jsx("button",{type:"button",onClick:()=>vGo(He),className:\`w-full text-left px-4 py-3.5 text-sm font-medium min-h-[48px] \${Ge?"hover:bg-white/5":"hover:bg-red-50"}\`,children:He},He)),Xe.length===0&&n.jsx("p",{className:"px-4 py-6 text-sm text-gray-500",children:"Aún no hay categorías"})]})`;

const newNav = `n.jsxs("nav",{className:"flex-1 overflow-y-auto py-1 bg-[#111] text-white",children:[vPanel!=="root"&&n.jsx("button",{type:"button",onClick:()=>vSP("root"),className:"w-full flex items-center gap-2 px-4 py-3 text-sm text-white/70 hover:bg-white/5",children:"← Volver"}),vPanel==="root"&&n.jsxs(n.Fragment,{children:[n.jsx("button",{type:"button",onClick:()=>{vClear(),vSM(!1)},className:"w-full text-left px-4 py-3.5 text-sm font-semibold min-h-[48px] border-b border-white/5 hover:bg-white/5",children:"Todo el catálogo"}),[["categories","Categorías",Xe.length],["brands","Marcas",vBrands.length],["genders","Género",vGenders.length],["ages","Edad",vAges.length],["colors","Color",vColors.length]].map(([He,je,Me])=>n.jsxs("button",{type:"button",onClick:()=>vSP(He),className:"w-full flex items-center justify-between px-4 py-3.5 text-sm font-medium min-h-[52px] hover:bg-white/5",children:[n.jsx("span",{children:je}),n.jsxs("span",{className:"text-white/40 text-xs",children:[Me," ›"]})]},He))]}),vPanel==="categories"&&(Xe.length?Xe.map(He=>n.jsx("button",{type:"button",onClick:()=>vGo(He),className:"w-full text-left px-4 py-3.5 text-sm min-h-[48px] hover:bg-white/5",children:He},He)):n.jsx("p",{className:"px-4 py-6 text-sm text-white/50",children:"Sin categorías. Edita un producto."})),vPanel==="brands"&&(vBrands.length?vBrands.map(He=>n.jsx("button",{type:"button",onClick:()=>vApply({brand:He}),className:"w-full text-left px-4 py-3.5 text-sm min-h-[48px] hover:bg-white/5",children:He},He)):n.jsx("p",{className:"px-4 py-6 text-sm text-white/50",children:"Sin marcas. Edita un producto y rellena Marca."})),vPanel==="genders"&&(vGenders.length?vGenders.map(He=>n.jsx("button",{type:"button",onClick:()=>vApply({gender:He}),className:"w-full text-left px-4 py-3.5 text-sm min-h-[48px] hover:bg-white/5",children:He},He)):n.jsx("p",{className:"px-4 py-6 text-sm text-white/50",children:"Sin género. Edita un producto y rellena Género."})),vPanel==="ages"&&(vAges.length?vAges.map(He=>n.jsx("button",{type:"button",onClick:()=>vApply({age:He}),className:"w-full text-left px-4 py-3.5 text-sm min-h-[48px] hover:bg-white/5",children:He},He)):n.jsx("p",{className:"px-4 py-6 text-sm text-white/50",children:"Sin edad. Edita un producto y rellena Edad."})),vPanel==="colors"&&(vColors.length?vColors.map(He=>n.jsx("button",{type:"button",onClick:()=>vApply({color:He}),className:"w-full text-left px-4 py-3.5 text-sm min-h-[48px] hover:bg-white/5",children:He},He)):n.jsx("p",{className:"px-4 py-6 text-sm text-white/50",children:"Sin colores. Edita un producto y rellena Color."})),n.jsx("p",{className:"px-4 py-4 text-[11px] text-white/40",children:"Para editar: abre un producto (lápiz) y completa Marca, Género, Edad y Color."})]})`;

once(oldNav, newNav, 'drawer nav facets');

// Open menu resets to root; hamburger opens with root
once(
  'onClick:()=>vSM(!0),title:"Categorías","aria-label":"Abrir menú de categorías"',
  'onClick:()=>{vSP("root"),vSM(!0)},title:"Categorías, Marcas, Género, Edad, Color","aria-label":"Abrir menú Categorías, Marcas, Género, Edad, Color"',
  'hamburger open'
);

// Search placeholder
once(
  'placeholder:"Buscar producto..."',
  'placeholder:"Buscar marca, color, etc."',
  'search placeholder'
);

// Facet chips row before search
const chipRow = `n.jsx("div",{className:"flex items-center gap-1.5 overflow-x-auto pb-1 mb-2 custom-scrollbar",children:[["categories","Categorías"],["brands","Marcas"],["genders","Género"],["ages","Edad"],["colors","Color"]].map(([He,je])=>n.jsx("button",{type:"button",onClick:()=>{vSP(He),vSM(!0)},className:"shrink-0 px-3 py-1.5 rounded-full text-xs font-semibold border border-gray-200 bg-white text-gray-800 shadow-sm min-h-[36px]",children:je},He))}),`;

once(
  'n.jsxs("div",{className:"relative w-full",children:[n.jsx(ja,{className:"absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"}),n.jsx("input",{type:"text",placeholder:"Buscar marca, color, etc."',
  chipRow +
    'n.jsxs("div",{className:"relative w-full",children:[n.jsx(ja,{className:"absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400"}),n.jsx("input",{type:"text",placeholder:"Buscar marca, color, etc."',
  'facet chips'
);

fs.writeFileSync(file, s);
fs.copyFileSync(file, path.join(__dirname, 'prod_deploy_popups_url/assets/index-DwFReim7.js'));

const htmlPath = path.join(__dirname, 'prod_deploy_popups_url/index.html');
let html = fs.readFileSync(htmlPath, 'utf8');
html = html.replace(/index-DwFReim7-catselect\.js\?v=[^"]+/, 'index-DwFReim7-catselect.js?v=10-attrs-edit');
html = html.replace(/index-DwFReim7\.js\?v=[^"]+/, 'index-DwFReim7-catselect.js?v=10-attrs-edit');
fs.writeFileSync(htmlPath, html);

console.log('Marca field', s.includes('children:"Marca"'));
console.log('vApply', s.includes('vApply='));
console.log('vBrands', s.includes('vBrands='));
console.log('done size', s.length);
