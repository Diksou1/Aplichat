import fs from 'fs';

const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
const s = fs.readFileSync(p, 'utf8');

console.log('=== empty msgs ===');
console.log(s.slice(835350, 836000));

console.log('\n=== cuenta conectada ===');
const i = s.indexOf('cuenta conectada');
console.log(s.slice(i - 400, i + 400));

console.log('\n=== Cuenta Gmail ===');
const j = s.indexOf('Cuenta Gmail');
console.log('idx', j);
console.log(s.slice(j - 500, j + 400));

// Find when !o in reading content - search for pattern after reading pane that shows profile
// Look for o?null or !o&& near reading
const rp = 819684;
const chunk = s.slice(rp, rp + 20000);
// Find ternary on o for main content
let idx = 0;
while ((idx = chunk.indexOf('o?', idx)) >= 0) {
  const sn = chunk.slice(idx, idx + 120);
  if (/null|Fragment|jsxs|profile|empty|flex/.test(sn)) {
    console.log('\no?@', rp + idx, sn);
  }
  idx += 2;
}
