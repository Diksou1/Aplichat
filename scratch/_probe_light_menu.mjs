import fs from 'fs';
const j = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js','utf8');
let i = 0, n = 0;
while ((i = j.indexOf('Herramientas para la empresa', i)) !== -1 && n < 5) {
  console.log('\n====', n, i);
  console.log(j.slice(i-80, i+200).replace(/\n/g,' '));
  i += 10; n++;
}
// light menu Catálogo with text-[#111b21]
i = j.indexOf('text-[#111b21] hover:bg-[#f5f6f6]');
console.log('\nlight hover count', (j.match(/hover:bg-\[#f5f6f6\]/g)||[]).length);
const li = j.indexOf('"Catálogo"]}),n.jsxs("button",{onClick:()=>{');
console.log('catálogo patterns');
i = 0; n = 0;
while ((i = j.indexOf('),"Catálogo"]', i)) !== -1 && n < 5) {
  console.log(i, j.slice(i-100, i+80));
  i += 5; n++;
}
