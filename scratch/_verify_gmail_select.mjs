import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
const i = s.indexOf('gmail-select-bar');
console.log(s.slice(i - 120, i + 400));
console.log('\n--- join to ju.map ---');
const j = s.indexOf('):ju.map(b=>{');
console.log(s.slice(j - 80, j + 60));

// te( usage near je
const te = s.indexOf(',te=[]),');
console.log('te setter near empty?', s.indexOf('o===b&&te([])'));
// find [Y,te] or similar messages state
const m = s.indexOf('[Y,te]=x.useState');
console.log('[Y,te]', m, m>=0?s.slice(m,m+40):'');
const m2 = s.indexOf('te=x.useState');
// search te=
let idx = 700000;
let found = 0;
while ((idx = s.indexOf(',te=', idx)) >= 0 && found < 5) {
  if (idx > 730000 && idx < 760000) {
    console.log('te@', idx, s.slice(idx, idx+60));
    found++;
  }
  idx += 4;
}
