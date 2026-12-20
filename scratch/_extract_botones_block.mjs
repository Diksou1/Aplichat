import fs from 'fs';
const path = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
const s = fs.readFileSync(path, 'utf8');

const marker = 'children:"Botones / Opciones"';
const labelIdx = s.indexOf(marker);
// find start of the wrapping jsxs for space-y-3
const start = s.lastIndexOf('n.jsxs("div",{className:"space-y-3"', labelIdx);
const addBtn = 'children:[n.jsx(Dr,{className:"w-3 h-3"})," Añadir botón"]})]})]}';
const end = s.indexOf(addBtn, labelIdx);
if (start < 0 || end < 0) {
  console.error('markers not found', { start, end, labelIdx });
  process.exit(1);
}
const endExclusive = end + addBtn.length;
const oldBlock = s.slice(start, endExclusive);
fs.writeFileSync('scratch/_old_botones_block.txt', oldBlock);
console.log({ start, endExclusive, len: oldBlock.length, head: oldBlock.slice(0, 80), tail: oldBlock.slice(-80) });
