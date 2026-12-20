import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
// Find Hr definition and poll in body
const hr = s.indexOf('Hr=async');
console.log('HR DEF:\n', s.slice(hr, hr + 1800));
const pollBody = s.indexOf('poll:I');
console.log('\npoll:I hits');
let i = 0, c = 0;
while ((i = s.indexOf('poll:', i)) >= 0 && c < 15) {
  const snip = s.slice(i - 40, i + 60);
  if (snip.includes('stringify') || snip.includes('body') || snip.includes('messages/send') || snip.includes('Hr(')) {
    console.log(i, snip);
  }
  i += 5; c++;
}
