import fs from 'fs';
const f = 'C:/Users/Marihuana/Downloads/Apli Chat/scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
const c = fs.readFileSync(f, 'utf8');
const needles = ['— Menú', '— Menu', 'Menú"', "Menú'", 'document.title'];
for (const n of needles) {
  let i = 0, count = 0;
  while ((i = c.indexOf(n, i)) !== -1 && count < 5) {
    console.log('\n===', n, 'at', i, '===');
    console.log(c.slice(Math.max(0, i - 120), i + 160));
    i += n.length;
    count++;
  }
  if (!count) console.log('none', n);
}
