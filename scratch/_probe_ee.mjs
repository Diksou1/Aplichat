import fs from 'fs';
const j = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js','utf8');
const i = j.indexOf('label:"Envío Masivo"');
// Search for Ge.current or similar - active channel in App
const before = j.slice(i-5000, i);
// Find patterns like ee==="email" or String(ee)
const re = /\bee\b/g;
let m, count=0;
const samples=[];
while ((m = re.exec(before)) && count < 20) {
  samples.push(before.slice(Math.max(0,m.index-40), m.index+60));
  count++;
}
console.log(samples.join('\n---\n'));

// Also look for Ge.current which was channel in polling
console.log('\nGe.current email', before.includes('Ge.current'));
console.log('H=', before.includes(',H,'));
// Find useState for integration near start of App return path
const idx = before.lastIndexOf('activeIntegrationKey');
console.log('\nactiveIntegrationKey ctx', before.slice(idx-100, idx+200));
