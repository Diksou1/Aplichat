import fs from 'fs';
const j = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js','utf8');
const i = j.indexOf('hover:bg-[#f5f6f6]');
console.log(j.slice(i-400, i+2500));
