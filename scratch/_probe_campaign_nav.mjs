import fs from 'fs';
const j = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js','utf8');
const i = j.indexOf('label:"Envío Masivo",isActive:l==="campaign"');
console.log(j.slice(i-500, i+800));

console.log('\n\n==== campaign view ====');
const c = j.indexOf('l==="campaign"');
console.log('count', (j.match(/l==="campaign"/g)||[]).length);
let p = 0, n = 0;
while ((p = j.indexOf('activeTab === "campaign"', p)) === -1 && n < 1) n++;
console.log('jsx campaign', j.indexOf('campaign")'));

// Find when campaign panel renders
p = 0; n = 0;
while ((p = j.indexOf('"campaign"', p)) !== -1 && n < 15) {
  const sn = j.slice(p-60, p+80);
  if (sn.includes('===') || sn.includes('activeTab') || sn.includes('l===') || sn.includes('case')) {
    console.log(p, sn.replace(/\n/g,' '));
  }
  p += 8; n++;
}
