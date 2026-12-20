import fs from 'fs';
const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
let s = fs.readFileSync(p, 'utf8');
const old = 'wt?"bg-white gmail-shell":""';
const neu = 'wt?"bg-white gmail-shell"+(o?" gmail-reading-open":""):""';
if (!s.includes(old)) {
  const i = s.indexOf('gmail-shell');
  console.log('old not found', s.slice(i - 80, i + 100));
  process.exit(1);
}
s = s.split(old).join(neu);
fs.writeFileSync(p, s);
console.log('ok', s.includes('gmail-reading-open'));
