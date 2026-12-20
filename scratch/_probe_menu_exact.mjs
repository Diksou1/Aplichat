import fs from 'fs';
const j = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js','utf8');
const needle = 'n.jsx(l5,{className:"w-5 h-5 text-white/70"}),"Herramientas para la empresa"]})';
const i = j.indexOf(needle);
console.log('i', i);
console.log(j.slice(i, i+2800));

console.log('\n\n==== SIDEBAR ====');
const s = j.indexOf('label:"Envío Masivo",isActive:l==="campaign"');
console.log(j.slice(s-300, s+400));
