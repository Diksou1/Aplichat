import fs from 'fs';
const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
let s = fs.readFileSync(p, 'utf8');

const old = 'J.removeAllRanges(),J.addRange(P),document.activeElement!==_&&_.focus()';
const neu = 'J.removeAllRanges(),J.addRange(P)';
if (!s.includes(old)) {
  console.error('focus needle missing');
  process.exit(1);
}
s = s.replace(old, neu);
fs.writeFileSync(p, s);
console.log('removed forced focus', !s.includes('document.activeElement!==_&&_.focus()'));
