import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
const start = s.indexOf('if(Un&&Un.ok){const nn=await Un.json()');
console.log(s.slice(start, start + 2500));
