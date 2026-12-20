import fs from 'fs';

const s = fs.readFileSync(
  'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js',
  'utf8'
);

const quickBar = 'bg-[#161616]/[0.69] px-1.5 sm:px-4 py-2 border-t border-[#1a1a1a]';
const i = s.indexOf(quickBar);
console.log(s.slice(i - 3500, i - 3200));
