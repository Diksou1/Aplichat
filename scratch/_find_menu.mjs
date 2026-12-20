import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js','utf8');
let idx = 0, n = 0;
while ((idx = s.indexOf('Herramientas para la empresa', idx)) >= 0) {
  n++;
  const before = s.slice(Math.max(0, idx - 80), idx);
  console.log(`#${n}`, before.includes('bg-[#ffffff]') ? 'LIGHT' : before.includes('bg-[#233138]') ? 'DARK' : 'OTHER');
  idx++;
}
