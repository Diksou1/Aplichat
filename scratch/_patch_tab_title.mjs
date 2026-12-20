import fs from 'fs';
const files = [
  'C:/Users/Marihuana/Downloads/Apli Chat/scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js',
  'C:/Users/Marihuana/Downloads/Apli Chat/dist/assets/index-DwFReim7-catselect.js',
];
const old = 'const Pe=Ve.name||"Menú";document.title=`${Pe} — Menú`';
const neu = 'const Pe=Ve.name||"Catálogo";document.title=Pe';
for (const f of files) {
  if (!fs.existsSync(f)) {
    console.log('missing', f);
    continue;
  }
  let c = fs.readFileSync(f, 'utf8');
  if (!c.includes(old)) {
    console.log('pattern missing', f);
    continue;
  }
  c = c.split(old).join(neu);
  fs.writeFileSync(f, c);
  console.log('patched', f);
}
