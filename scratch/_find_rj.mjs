import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
const start = s.indexOf('RJ=({auth:e,onIntegrationChange:t,selectedKey:r');
console.log('RJ start', start);
console.log(s.slice(start, start + 3500));
