import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
const c = s.indexOf('data-apli-chat-search');
const before = s.slice(c - 5000, c);
console.log('--- 2500 before search ---');
console.log(before.slice(-2500));
console.log('\n--- useState in 20k before ---');
const b2 = s.slice(c - 20000, c);
const all = [...b2.matchAll(/\[([a-zA-Z0-9_$]+),([a-zA-Z0-9_$]+)\]=x\.useState\(([^)]{0,40})\)/g)];
all.forEach((x) => console.log(x[0]));
// Also look for ,y= or let y / const y patterns - maybe from destructuring differently
console.log('\n y,j patterns', [...b2.matchAll(/\[y,j\]/g)].length);
console.log(' value:y', [...b2.matchAll(/value:y/g)].length);
