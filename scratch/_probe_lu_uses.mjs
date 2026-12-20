import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
let idx = 0, c = 0;
while ((idx = s.indexOf('n.jsx(Lu,', idx + 1)) !== -1 && c < 20) {
  console.log(c, s.slice(idx, idx + 180));
  c++;
}
