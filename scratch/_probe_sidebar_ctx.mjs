import fs from 'fs';
const j = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js','utf8');
const s = j.indexOf('label:"Envío Masivo",isActive:l==="campaign"');
// find function start - look back for activeTab
console.log(j.slice(s-1500, s+200));
