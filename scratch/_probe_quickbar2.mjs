import fs from 'fs';

const s = fs.readFileSync(
  'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js',
  'utf8'
);

const i = s.indexOf('BOT ACTIVO');
console.log(s.slice(i - 2500, i + 400));
