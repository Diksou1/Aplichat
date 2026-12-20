import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');

// Find the integrations component around telegram connect
const tg = s.indexOf('r==="telegram"?n.jsxs("div"');
console.log('tg branch', tg);
console.log(s.slice(tg - 400, tg + 1200));

console.log('\n\n=== twilio hits ===');
let i = 0, c = 0;
while ((i = s.indexOf('twilio', i)) >= 0 && c < 15) {
  console.log(i, s.slice(i - 40, i + 80).replace(/\n/g, ' '));
  i += 6; c++;
}

console.log('\n\n=== SMS Gateway context ===');
const sg = s.indexOf('SMS Gateway');
console.log(s.slice(sg - 200, sg + 400));
