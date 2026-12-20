import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
const i = s.indexOf('Vista Previa en');
console.log('idx', i);
console.log(s.slice(i - 200, i + 1800));
