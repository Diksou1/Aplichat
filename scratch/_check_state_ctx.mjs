import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7.js.bak-pre-select', 'utf8');
const i = s.indexOf('[ge,Ye]=x.useState(!1)');
console.log('count', s.split('[ge,Ye]=x.useState(!1)').length - 1);
console.log(s.slice(i - 80, i + 120));
