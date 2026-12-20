import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
const i = s.indexOf('if(k==="generic_template")');
console.log(s.slice(i, i + 900));
