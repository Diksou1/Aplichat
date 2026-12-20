import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
const i = s.indexOf('px-0 py-0 space-y-0 bg-white');
console.log('msg', i, s.slice(i - 120, i + 250));
// look for overflow near reading messages for email
let idx = 820000;
let c = 0;
while ((idx = s.indexOf('overflow', idx)) >= 0 && c < 25) {
  if (idx > 830000 && idx < 890000) {
    const sn = s.slice(idx - 40, idx + 80);
    if (/overflow-x|overflow-auto|overflow-y/.test(sn)) {
      console.log(idx, sn.replace(/\n/g, ' '));
      c++;
    }
  }
  idx += 8;
}
