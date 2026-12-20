import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
const needle = 'Ne=()=>{const ge="1868394237179539"';
const i = s.indexOf(needle);
console.log('idx', i);
console.log(s.slice(i, i + 2200));
