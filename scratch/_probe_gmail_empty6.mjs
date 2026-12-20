import fs from 'fs';

const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
const s = fs.readFileSync(p, 'utf8');

// V?Pt? starts at 823054 - find the else of V? which is empty state
const start = 823054;
// The pattern is V?Pt?...:...chat... : EMPTY
// Find matching - look for ":n.jsxs(\"div\"" that is the else of V?
// Simpler: search for text near end of selectedUser block - often "Apli Chat" or logo

// Find all occurrences of "flex flex-col items-center justify-center" in reading region
const region = s.slice(819684, 900000);
let i = 0, c = 0;
while ((i = region.indexOf('items-center justify-center', i)) >= 0 && c < 20) {
  const sn = region.slice(Math.max(0, i - 80), i + 250);
  if (/h-full|min-h|flex-1|opacity|select/i.test(sn)) {
    console.log('---', 819684 + i);
    console.log(sn.replace(/\n/g, ' ').slice(0, 350));
  }
  i += 20;
  c++;
}

// Find else of V?: look for pattern after long stretch
// Search ":n.jsxs(\"div\",{className:`flex flex-col" after V?Pt
const vElse = region.indexOf(':n.jsxs("div",{className:`flex flex-col items-center justify-center h-full');
console.log('\nvElse', vElse >= 0 ? 819684 + vElse : -1);
if (vElse >= 0) console.log(region.slice(vElse, vElse + 800));

// Try without template
const vElse2 = region.indexOf('flex flex-col items-center justify-center h-full text-center');
console.log('vElse2', vElse2 >= 0 ? 819684 + vElse2 : -1);
if (vElse2 >= 0) console.log(region.slice(vElse2, vElse2 + 900));
