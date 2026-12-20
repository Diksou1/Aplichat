import fs from 'fs';

const s = fs.readFileSync(
  'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js',
  'utf8'
);

const start = s.lastIndexOf('function ', 717991);
console.log('func start', start);
console.log(s.slice(start, start + 1200));
