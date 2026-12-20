import fs from 'fs';

const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
const s = fs.readFileSync(p, 'utf8');

const i = s.indexOf('wt?Yl.map(b=>{');
const snip = s.slice(i, i + 8000);

// Find "},T.id)" or key at end of map item
const keyIdx = snip.indexOf('},`${');
const keyIdx2 = snip.indexOf('},T.id');
const keyIdx3 = snip.indexOf('},b.');
console.log('keys', keyIdx, keyIdx2, keyIdx3);

// Search for end of map callback
for (const m of ['},T.id)', '},`${T.id', '})})}:', '})}:e.', '}):e.filter', '}):e.map']) {
  console.log(m, snip.indexOf(m));
}

// Print from subject part to end of row
const subj = snip.indexOf('flex justify-between items-center",children:[n.jsx("div",{className:"text-[13px]');
console.log('\n=== subject to +1500 ===');
console.log(snip.slice(subj, subj + 2000));
