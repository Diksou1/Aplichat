import fs from 'fs';

const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
const s = fs.readFileSync(p, 'utf8');

// Email grouping from ju
const at = 739500;
console.log('=== email group logic ===');
console.log(s.slice(at, at + 1200));

console.log('\n=== list render branch ===');
const mapAt = s.indexOf('ju.map(b=>{var I;const T=b.messages');
console.log(s.slice(mapAt - 800, mapAt + 200));

// Search input container - gmail-toolbar class?
const inp = s.indexOf('Buscar correo o remitente');
console.log('\n=== search container ===');
console.log(s.slice(inp - 600, inp + 100));

// Ci function - channel filter
const ciDefs = [...s.matchAll(/Ci=([^=,\n]{0,80})/g)].slice(0, 5);
console.log('\nCi defs', ciDefs.map((m) => m[0]));
const ciFn = s.indexOf('function Ci(');
const ciArrow = s.indexOf('Ci=b=>');
const ciConst = s.indexOf('const Ci=');
console.log('Ci locs', { ciFn, ciArrow, ciConst });
if (ciArrow > 0) console.log(s.slice(ciArrow, ciArrow + 300));
if (ciConst > 0) console.log(s.slice(ciConst, ciConst + 400));
