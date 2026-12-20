import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
for (const q of ['INSTAGRAM', '1a2226', 'et==="instagram"', 'open_popups', 'min-w-[240px]']) {
  console.log(q, s.includes(q) ? 'YES' : 'no');
}
const i = s.indexOf('min-w-[240px]');
console.log('--- menu snippet ---');
console.log(s.slice(i, i + 1200));
