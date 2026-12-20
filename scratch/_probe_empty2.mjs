import fs from 'fs';
const j = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js','utf8');
// Right panel when !o
const i = j.indexOf('Selecciona un chat');
console.log(j.slice(i-400, i+600));

// Also find wt empty reading area
const i2 = j.indexOf('!o?n.jsxs');
console.log('\n!o jsxs', i2);
let p = 0, n = 0;
while ((p = j.indexOf('!o&&', p)) !== -1 && n < 8) {
  const sn = j.slice(p, p+120);
  if (sn.includes('wt') || sn.includes('flex') || sn.includes('jsx')) console.log(p, sn);
  p += 3; n++;
}
