import fs from 'fs';
const j = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js','utf8');
const i = j.indexOf('conversations?channel=${encodeURIComponent(de)}');
console.log(j.slice(i, i+3500));
