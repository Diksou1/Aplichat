import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');

// Find WhatsApp Kind UI and whether xe switches forms
const start = s.indexOf('children:"WhatsApp Kind"');
const end = s.indexOf('children:"Botones / Opciones"');
fs.writeFileSync('scratch/_wa_kind_ui.txt', s.slice(start, end + 200));

// Find if xe==="list" appears in JSX
const region = s.slice(552000, 560000);
let i = 0, c = 0;
const hits = [];
while ((i = region.indexOf('xe===', i)) !== -1 && c < 20) {
  hits.push(region.slice(i, i + 80));
  i += 5; c++;
}
fs.appendFileSync('scratch/_wa_kind_ui.txt', '\n\nXE CONDITIONS:\n' + hits.join('\n'));
console.log('wa start', start, 'hits', hits.length);
