import fs from 'fs';

const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
const s = fs.readFileSync(p, 'utf8');

// Find Yl= useMemo
const ylDef = s.indexOf('Yl=x.useMemo');
console.log('Yl def', ylDef);
console.log(s.slice(ylDef, ylDef + 500));

// Email list render - find Yl.map
const ylMap = s.indexOf('Yl.map(');
console.log('\nYl.map at', ylMap);
console.log(s.slice(ylMap - 200, ylMap + 900));

// What is De and snippet in gmail row
const gmailMain = s.indexOf('gmail-mail-main');
console.log('\n=== gmail-mail-main context ===');
console.log(s.slice(gmailMain - 800, gmailMain + 500));

// Ci callback
const ciAt = s.indexOf('Ci=x.useCallback');
console.log('\n=== Ci ===');
console.log(s.slice(ciAt, ciAt + 400));
