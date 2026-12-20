import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const bak = path.join(__dirname, 'prod_deploy_popups_url/assets/index-DwFReim7.js.bak-pre-select');
const file = path.join(__dirname, 'prod_deploy_popups_url/assets/index-DwFReim7.js');

// Restore clean backup then re-apply full patch
fs.copyFileSync(bak, file);
let s = fs.readFileSync(file, 'utf8');

const once = (from, to, label) => {
  const n = s.split(from).length - 1;
  if (n !== 1) {
    console.log('FAIL', label, 'count=' + n);
    if (n === 0) console.log(' missing snippet start:', JSON.stringify(from.slice(0, 100)));
    return false;
  }
  s = s.replace(from, to);
  console.log('OK', label);
  return true;
};

// Unique state: catalog has icon refs nearby
once(
  '[ie,le]=x.useState(null),[ge,Ye]=x.useState(!1);const Z=x.useRef(null),ct=x.useRef(null)',
  '[ie,le]=x.useState(null),[ge,Ye]=x.useState(!1),[vS,vSS]=x.useState(!1),[vI,vSI]=x.useState([]),[vB,vSB]=x.useState(!1);const Z=x.useRef(null),ct=x.useRef(null)',
  'state hooks'
);

const jtFrom = `Jt=async He=>{if(confirm(\`¿Eliminar "\${He.name}"?\`))try{const Me=await(await fetch(\`\${Bt}/catalog/\${He.id}\`,{method:"DELETE",headers:dt})).json();Me.success?(E({type:"success",text:"Producto eliminado"}),$t(),Ye(!0)):E({type:"error",text:Me.error||"Error al eliminar"})}catch{E({type:"error",text:"Error de red al eliminar"})}},Xe=`;

const jtTo = `Jt=async He=>{if(confirm(\`¿Eliminar "\${He.name}"?\`))try{const Me=await(await fetch(\`\${Bt}/catalog/\${He.id}\`,{method:"DELETE",headers:dt})).json();Me.success?(E({type:"success",text:"Producto eliminado"}),vSI(Be=>Be.filter(de=>de!==He.id)),$t(),Ye(!0)):E({type:"error",text:Me.error||"Error al eliminar"})}catch{E({type:"error",text:"Error de red al eliminar"})}},vExit=()=>{vSS(!1),vSI([])},vToggle=He=>{vSI(je=>je.includes(He)?je.filter(Me=>Me!==He):[...je,He])},vAll=()=>{const He=dn.map(je=>je.id);vSI(je=>He.every(Me=>je.includes(Me))?je.filter(Me=>!He.includes(Me)):[...new Set([...je,...He])])},vDel=async()=>{const He=[...vI];if(!He.length||!confirm("¿Eliminar "+He.length+" producto"+(He.length===1?"":"s")+"?"))return;vSB(!0);let je=0,Me=0;for(const Be of He){try{const de=await(await fetch(Bt+"/catalog/"+Be,{method:"DELETE",headers:dt})).json();de.success?je++:Me++}catch{Me++}}je&&(Ye(!0),await $t()),E({type:Me?"error":"success",text:Me?"Eliminados: "+je+". Fallaron: "+Me+".":je+" producto"+(je===1?"":"s")+" eliminado"+(je===1?"":"s")}),vExit(),vSB(!1)},Xe=`;

once(jtFrom, jtTo, 'delete+bulk helpers');

const cardFrom = `$r=({name:He,description:je,price:Me,image:Be,onEdit:de,onDelete:Te,preview:ot})=>n.jsxs("div",{className:\`bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition \${ot?"ring-2 ring-red-200":""}\`,children:[n.jsxs("div",{className:"relative group",children:[n.jsx("img",{src:Be,alt:He,className:"w-full h-40 sm:h-48 object-cover"}),!ot&&de&&Te&&n.jsxs("div",{className:"absolute top-2 right-2 flex gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity",children:[n.jsx("button",{onClick:de,className:"p-2 bg-white rounded-lg shadow hover:bg-red-50 text-gray-700",title:"Editar",children:n.jsx(eu,{className:"w-4 h-4"})}),n.jsx("button",{onClick:Te,className:"p-2 bg-white rounded-lg shadow hover:bg-red-50 text-red-600",title:"Eliminar",children:n.jsx(qr,{className:"w-4 h-4"})})]})]}),n.jsxs("div",{className:"p-4",children:[n.jsx("h4",{className:"font-semibold text-base sm:text-lg text-gray-900 mb-1 sm:mb-2 line-clamp-2",children:He}),n.jsx("p",{className:"text-gray-600 text-sm mb-3",children:je}),n.jsxs("div",{className:"flex justify-between items-center",children:[n.jsxs("span",{className:"text-xl font-bold text-red-600",children:["S/ ",Wn(Me)]}),!ot&&de&&n.jsx("button",{onClick:de,className:"bg-red-600 text-white px-4 py-2.5 rounded-lg hover:bg-red-700 transition text-sm font-semibold min-h-[40px]",children:"Editar"})]})]})]}),fn=({product:He})=>{var Me,Be,de,Te;const je=((Be=(Me=He.images)==null?void 0:Me[0])==null?void 0:Be.preview)||((Te=(de=He.images)==null?void 0:de[0])==null?void 0:Te.url)||R5;return n.jsx($r,{name:He.name,description:He.description||"",price:An(He),image:je,onEdit:()=>Tt(He),onDelete:()=>Jt(He)})};`;

const cardTo = `$r=({name:He,description:je,price:Me,image:Be,onEdit:de,onDelete:Te,preview:ot,selectMode:U,selected:Ce,onToggleSelect:ze})=>n.jsxs("div",{className:\`bg-white rounded-lg shadow-md overflow-hidden hover:shadow-lg transition relative \${ot?"ring-2 ring-red-200":""} \${Ce?"ring-2 ring-red-500":""}\`,onClick:U?ze:void 0,role:U?"button":void 0,children:[n.jsxs("div",{className:"relative group",children:[n.jsx("img",{src:Be,alt:He,className:"w-full h-40 sm:h-48 object-cover pointer-events-none"}),U?n.jsx("div",{className:"absolute top-2 left-2 z-10",children:n.jsx("span",{className:\`inline-flex items-center justify-center w-11 h-11 rounded-full shadow-md \${Ce?"bg-red-600 text-white":"bg-white/95 text-gray-500"}\`,children:Ce?n.jsx(eD,{className:"w-6 h-6"}):n.jsx(P1,{className:"w-6 h-6"})})}):!ot&&de&&Te&&n.jsxs("div",{className:"absolute top-2 right-2 flex gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity",children:[n.jsx("button",{type:"button",onClick:He=>{He.stopPropagation(),de()},className:"p-2 bg-white rounded-lg shadow hover:bg-red-50 text-gray-700",title:"Editar",children:n.jsx(eu,{className:"w-4 h-4"})}),n.jsx("button",{type:"button",onClick:He=>{He.stopPropagation(),Te()},className:"p-2 bg-white rounded-lg shadow hover:bg-red-50 text-red-600",title:"Eliminar",children:n.jsx(qr,{className:"w-4 h-4"})})]})]}),n.jsxs("div",{className:"p-4",children:[n.jsx("h4",{className:"font-semibold text-base sm:text-lg text-gray-900 mb-1 sm:mb-2 line-clamp-2",children:He}),n.jsx("p",{className:"text-gray-600 text-sm mb-3",children:je}),n.jsxs("div",{className:"flex justify-between items-center",children:[n.jsxs("span",{className:"text-xl font-bold text-red-600",children:["S/ ",Wn(Me)]}),!ot&&!U&&de&&n.jsx("button",{type:"button",onClick:He=>{He.stopPropagation(),de()},className:"bg-red-600 text-white px-4 py-2.5 rounded-lg hover:bg-red-700 transition text-sm font-semibold min-h-[40px]",children:"Editar"})]})]})]}),fn=({product:He})=>{var Me,Be,de,Te;const je=((Be=(Me=He.images)==null?void 0:Me[0])==null?void 0:Be.preview)||((Te=(de=He.images)==null?void 0:de[0])==null?void 0:Te.url)||R5,ot=vI.includes(He.id);return n.jsx($r,{name:He.name,description:He.description||"",price:An(He),image:je,onEdit:()=>Tt(He),onDelete:()=>Jt(He),selectMode:vS,selected:ot,onToggleSelect:()=>vToggle(He.id)})};`;

once(cardFrom, cardTo, 'cards');

once(
  'return n.jsxs("div",{className:`h-full w-full overflow-y-auto overflow-x-hidden custom-scrollbar pb-20 md:pb-0 ${',
  'return n.jsxs("div",{className:`h-full w-full overflow-y-auto overflow-x-hidden custom-scrollbar ${vS?"pb-36":"pb-20"} md:pb-0 ${',
  'root padding'
);

const styleBtn = `n.jsxs("button",{type:"button",onClick:Ln,disabled:se||Ve,className:\`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold border transition \${Ve?"border-green-200 bg-green-50 text-green-700":"border-red-300 bg-red-600 text-white hover:bg-red-700"} disabled:opacity-70\`,title:"Guarda cuadrícula/lista para la página pública",children:[se?n.jsx(na,{className:"w-4 h-4 animate-spin"}):n.jsx(i7,{className:"w-4 h-4"}),Ve?"Estilo guardado":"Guardar estilo web"]})]})]})`;

const styleBtnTo = `n.jsxs("button",{type:"button",onClick:Ln,disabled:se||Ve,className:\`inline-flex items-center gap-2 px-4 py-2.5 rounded-lg text-sm font-semibold border transition \${Ve?"border-green-200 bg-green-50 text-green-700":"border-red-300 bg-red-600 text-white hover:bg-red-700"} disabled:opacity-70\`,title:"Guarda cuadrícula/lista para la página pública",children:[se?n.jsx(na,{className:"w-4 h-4 animate-spin"}):n.jsx(i7,{className:"w-4 h-4"}),Ve?"Estilo guardado":"Guardar estilo web"]}),n.jsxs("button",{type:"button",onClick:()=>vS?vExit():vSS(!0),disabled:!dn.length&&!vS,className:\`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition min-h-[44px] \${vS?"border-red-500 bg-red-50 text-red-700":"border-gray-200 bg-white text-gray-700 shadow-sm"} disabled:opacity-50\`,children:[vS?n.jsx(tr,{className:"w-4 h-4"}):n.jsx(eD,{className:"w-4 h-4"}),vS?"Cancelar":"Seleccionar"]}),vS&&n.jsxs("button",{type:"button",onClick:vAll,className:\`inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold border transition min-h-[44px] \${dn.length&&dn.every(He=>vI.includes(He.id))?"border-red-500 bg-red-600 text-white":"border-gray-200 bg-white text-gray-800 shadow-sm"}\`,children:[dn.length&&dn.every(He=>vI.includes(He.id))?n.jsx(eD,{className:"w-4 h-4"}):n.jsx(P1,{className:"w-4 h-4"}),dn.length&&dn.every(He=>vI.includes(He.id))?"Quitar todo":"Seleccionar todo"]})]})]})`;

once(styleBtn, styleBtnTo, 'toolbar buttons');

// Floating action bar: insert before ProductFormModal call
const floatBefore = `]}),n.jsx(rP,{open:$,product:W,token:e,activeSlotId:r,theme:t,onClose:()=>O(!1),onSaved:()=>{E({type:"success",text:W?"Producto actualizado":"Producto creado"}),$t(),Ye(!0)}})`;

const floatBarFixed = `]}),vS&&n.jsx("div",{className:"fixed bottom-[72px] md:bottom-4 left-0 right-0 z-[160] px-3 sm:px-4 pointer-events-none",children:n.jsxs("div",{className:\`pointer-events-auto mx-auto max-w-lg flex items-center gap-2 rounded-2xl border shadow-xl px-3 py-2.5 \${Ge?"bg-[#1a1a1a] border-white/10":"bg-white border-gray-200"}\`,children:[n.jsxs("button",{type:"button",onClick:vAll,className:"inline-flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl text-sm font-semibold min-h-[44px] shrink-0 border border-gray-200 bg-gray-50 text-gray-800",children:[dn.length&&dn.every(He=>vI.includes(He.id))?n.jsx(eD,{className:"w-4 h-4 text-red-600"}):n.jsx(P1,{className:"w-4 h-4"}),"Todo"]}),n.jsx("div",{className:"flex-1 min-w-0 text-sm font-semibold truncate px-1",children:vI.length===0?"Toca productos":vI.length+" seleccionado"+(vI.length===1?"":"s")}),n.jsxs("button",{type:"button",onClick:vDel,disabled:!vI.length||vB,className:"inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl text-sm font-semibold min-h-[44px] bg-red-600 text-white disabled:opacity-40 shrink-0",children:[vB?n.jsx(na,{className:"w-4 h-4 animate-spin"}):n.jsx(qr,{className:"w-4 h-4"}),"Eliminar"]})]})}),n.jsx(rP,{open:$,product:W,token:e,activeSlotId:r,theme:t,onClose:()=>O(!1),onSaved:()=>{E({type:"success",text:W?"Producto actualizado":"Producto creado"}),$t(),Ye(!0)}})`;

if (!once(floatBefore, floatBarFixed, 'floating bar')) {
  const i = s.indexOf('Producto actualizado');
  console.log('modal context:', s.slice(i - 250, i + 120));
}

// List view: add checkbox column when select mode - optional for v1; grid is main mobile UX
// Patch list rows to be clickable in select mode
const listRowFrom = `return n.jsxs("tr",{className:Ge?"hover:bg-white/5":"hover:bg-gray-50",children:[n.jsx("td",{className:"px-4 py-3",children:n.jsxs("div",{className:"flex items-center gap-3",children:[n.jsx("img",{src:je,className:"w-12 h-12 rounded-lg object-cover",alt:""})`;

const listRowTo = `return n.jsxs("tr",{className:(Ge?"hover:bg-white/5":"hover:bg-gray-50")+(vI.includes(He.id)?" bg-red-50":"")+(vS?" cursor-pointer":""),onClick:vS?()=>vToggle(He.id):void 0,children:[vS&&n.jsx("td",{className:"px-3 py-3",children:n.jsx("span",{className:"inline-flex items-center justify-center w-10 h-10 "+(vI.includes(He.id)?"text-red-600":"text-gray-400"),children:vI.includes(He.id)?n.jsx(eD,{className:"w-5 h-5"}):n.jsx(P1,{className:"w-5 h-5"})})}),n.jsx("td",{className:"px-4 py-3",children:n.jsxs("div",{className:"flex items-center gap-3",children:[n.jsx("img",{src:je,className:"w-12 h-12 rounded-lg object-cover",alt:""})`;

once(listRowFrom, listRowTo, 'list row select');

const listHeadFrom = `children:[n.jsx("th",{className:"px-4 py-3",children:"Producto"}),n.jsx("th",{className:"px-4 py-3",children:"Categoría"}),n.jsx("th",{className:"px-4 py-3",children:"Precio"}),n.jsx("th",{className:"px-4 py-3",children:"Stock"}),n.jsx("th",{className:"px-4 py-3 text-right",children:"Acciones"})]})}),n.jsx("tbody",{className:\`divide-y \${Ge?"divide-white/10":"divide-gray-100"}\`,children:dn.map(He=>{`;

const listHeadTo = `children:[vS&&n.jsx("th",{className:"px-3 py-3 w-12",children:n.jsx("button",{type:"button",onClick:vAll,className:"inline-flex items-center justify-center w-10 h-10 rounded-lg text-red-600",children:dn.length&&dn.every(He=>vI.includes(He.id))?n.jsx(eD,{className:"w-5 h-5"}):n.jsx(P1,{className:"w-5 h-5"})})}),n.jsx("th",{className:"px-4 py-3",children:"Producto"}),n.jsx("th",{className:"px-4 py-3",children:"Categoría"}),n.jsx("th",{className:"px-4 py-3",children:"Precio"}),n.jsx("th",{className:"px-4 py-3",children:"Stock"}),!vS&&n.jsx("th",{className:"px-4 py-3 text-right",children:"Acciones"})]})}),n.jsx("tbody",{className:\`divide-y \${Ge?"divide-white/10":"divide-gray-100"}\`,children:dn.map(He=>{`;

once(listHeadFrom, listHeadTo, 'list head select');

// Hide acciones buttons column cells when select mode - find the acciones td
const accionesFrom = `n.jsx("td",{className:"px-4 py-3",children:n.jsxs("div",{className:"flex items-center justify-end gap-1",children:[n.jsx("button",{onClick:()=>Tt(He),className:"p-2 rounded-lg hover:bg-gray-100 text-gray-600",title:"Editar",children:n.jsx(eu,{className:"w-4 h-4"})}),n.jsx("button",{onClick:()=>Jt(He),className:"p-2 rounded-lg hover:bg-red-50 text-red-600",title:"Eliminar",children:n.jsx(qr,{className:"w-4 h-4"})})]})})]},He.id)`;

const accionesTo = `!vS&&n.jsx("td",{className:"px-4 py-3",children:n.jsxs("div",{className:"flex items-center justify-end gap-1",children:[n.jsx("button",{onClick:Me=>{Me.stopPropagation(),Tt(He)},className:"p-2 rounded-lg hover:bg-gray-100 text-gray-600",title:"Editar",children:n.jsx(eu,{className:"w-4 h-4"})}),n.jsx("button",{onClick:Me=>{Me.stopPropagation(),Jt(He)},className:"p-2 rounded-lg hover:bg-red-50 text-red-600",title:"Eliminar",children:n.jsx(qr,{className:"w-4 h-4"})})]})})]},He.id)`;

once(accionesFrom, accionesTo, 'list actions hide');

fs.writeFileSync(file, s);

// bump cache in index.html
const htmlPath = path.join(__dirname, 'prod_deploy_popups_url/index.html');
let html = fs.readFileSync(htmlPath, 'utf8');
html = html.replace(/index-DwFReim7\.js\?v=[^"]+/, 'index-DwFReim7.js?v=7-cat-select');
html = html.replace(/index-DwFReim7\.js"/, 'index-DwFReim7.js?v=7-cat-select"');
fs.writeFileSync(htmlPath, html);
console.log('done', file, 'size', s.length);
console.log('has Seleccionar', s.includes('Seleccionar todo'));
console.log('has vS state', s.includes('[vS,vSS]=x.useState(!1)'));
