import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
const gtStart = s.indexOf('gt=()=>{if(k==="quick_replies")');
const ttStart = s.indexOf('Tt=()=>{const je=u.trim()');
const jtStart = s.indexOf('Jt=()=>{');
const xeStart = s.indexOf('Xe=()=>{');
fs.writeFileSync('scratch/_builders.txt', [
  s.slice(gtStart, gtStart + 2200),
  '\n\n==== Tt ====\n',
  s.slice(ttStart, ttStart + 2200),
  '\n\n==== Jt ====\n',
  s.slice(jtStart, jtStart + 900),
  '\n\n==== Xe ====\n',
  s.slice(xeStart, xeStart + 900),
].join(''));
console.log({gtStart, ttStart, jtStart, xeStart});
