import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
const i = s.indexOf('gmail-select-bar');
console.log(s.slice(i, i + 2800));
console.log('\n--- row key area ---');
const j = s.indexOf('apliMailSel[T.id]');
console.log('apliMailSel[T.id] count', s.split('apliMailSel[T.id]').length - 1);
console.log('group.key sample', s.includes('b.group.key'));

// How Yl is built
const y = s.indexOf('Yl=');
console.log('\nYl defs');
let idx = 0, c = 0;
while ((idx = s.indexOf('Yl=', idx)) >= 0 && c < 5) {
  if (idx > 700000 && idx < 820000) console.log(idx, s.slice(idx, idx + 200));
  idx += 3; c++;
}
