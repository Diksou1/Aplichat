import fs from 'fs';

const s = fs.readFileSync(
  'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js',
  'utf8'
);

const i = s.indexOf('wa-input-pill');
console.log(s.slice(i - 500, i + 800));
