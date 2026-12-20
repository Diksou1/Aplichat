import fs from 'fs';

const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
const s = fs.readFileSync(p, 'utf8');

const i = s.indexOf('wt?Yl.map(b=>{');
console.log('list map', i);
console.log(s.slice(i, i + 3500));

// Also header / compose area padding
const h = s.indexOf('Redactar');
console.log('\n=== header around Redactar ===');
console.log(s.slice(h - 800, h + 200));

// outer padding of list column content
const g = s.indexOf('gmail-inbox-col');
console.log('\n=== inbox col ===');
console.log(s.slice(g - 100, g + 500));
