import fs from 'fs';
const j = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js','utf8');
const start = j.indexOf('$C={principal:');
console.log(j.slice(start, start+2500));
console.log('\n\n==== header area ====');
const h = j.indexOf('CRM Kanban ·');
console.log(j.slice(h-800, h+1800));
