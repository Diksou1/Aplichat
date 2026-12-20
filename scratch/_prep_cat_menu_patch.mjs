import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');

const markers = [
  '[vS,vSS]=x.useState(!1),[vI,vSI]=x.useState([]),[vB,vSB]=x.useState(!1)',
  'he=x.useRef(null),ct=x.useRef(null)',
  'return n.jsxs("div",{className:`h-full w-full overflow-y-auto overflow-x-hidden custom-scrollbar ${vS?"pb-36":"pb-20"} md:pb-0 ${',
  'Ft.map(([He,je])=>n.jsxs("div",{children:[n.jsx("h3"',
  'children:"Nuevo Producto"',
];
for (const m of markers) {
  console.log(s.includes(m) ? 'OK' : 'MISS', m.slice(0, 70));
}
const i = s.indexOf('children:"Nuevo Producto"');
console.log('nuevo ctx', s.slice(i - 500, i + 80));
