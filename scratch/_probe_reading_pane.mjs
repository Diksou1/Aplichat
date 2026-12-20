import fs from 'fs';
const j = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js','utf8');
const marker = 'wt?"md:w-[356px]":"md:w-[410px]"';
const i = j.indexOf(marker);
console.log('marker', i);
// Find next major sibling flex-1 after list column closes - look ahead for reading pane
console.log(j.slice(i, i+2500).includes('flex-1 flex flex-col'));
let idx = i;
let found = [];
for (let k = 0; k < 5; k++) {
  idx = j.indexOf('flex-1 flex flex-col', idx + 1);
  if (idx < 0 || idx > i + 15000) break;
  found.push({idx, snip: j.slice(idx-80, idx+200)});
}
found.forEach(f => console.log('\n', f.idx, f.snip));
