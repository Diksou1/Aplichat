import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
for (const k of ['Recibidos', 'No leídos', 'Destacados', 'emailSubject', 'channel==="email"', "channel==='email'", 'Gmail Api']) {
  console.log(k, s.includes(k), s.indexOf(k));
}
const i = s.indexOf('Recibidos');
if (i >= 0) console.log(s.slice(i - 200, i + 500));
