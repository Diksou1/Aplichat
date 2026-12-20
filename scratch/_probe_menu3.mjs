import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
const needle = 'Herramientas para la empresa';
let idx = 0;
let n = 0;
while ((idx = s.indexOf(needle, idx)) >= 0) {
  n++;
  if (n <= 3) {
    console.log(`--- match ${n} at ${idx} ---`);
    console.log(s.slice(Math.max(0, idx - 600), idx + 400));
  }
  idx++;
}
console.log('total', n);

// find INSTAGRAM label
const ig = s.indexOf('INSTAGRAM');
console.log('INSTAGRAM at', ig);
console.log(s.slice(ig - 200, ig + 400));
