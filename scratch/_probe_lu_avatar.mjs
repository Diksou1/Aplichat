import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
const i = s.indexOf('borderClass:"border-8');
console.log('usage', i);
// find Lu= definition
const defs = [...s.matchAll(/Lu=\(|function Lu\(|const Lu=|Lu=\(\{/g)];
console.log('defs', defs.map(m => m.index + ' ' + m[0]));
const j = s.indexOf('function Lu(');
const k = s.indexOf('Lu=({');
const l = s.indexOf(',Lu=');
console.log({ j, k, l });
// search sizeClass near rounded-full component
const m = s.indexOf('sizeClass');
console.log('sizeClass first', m);
let idx = 0, c = 0;
while ((idx = s.indexOf('sizeClass', idx + 1)) !== -1 && c < 8) {
  console.log('\n---', idx);
  console.log(s.slice(idx - 120, idx + 280));
  c++;
}
