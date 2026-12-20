import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
const i = s.indexOf('const Lu=({user:e,sizeClass');
console.log(s.slice(i, i + 1800));
