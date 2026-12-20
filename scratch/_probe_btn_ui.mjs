import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');

const start = s.indexOf('children:"Botones / Opciones"');
console.log('Botones / Opciones @', start);
fs.writeFileSync('scratch/_btn_ui_snip.txt', s.slice(start - 500, start + 4500));

// Also find conditions around k=== 
const region = s.slice(550000, 565000);
const matches = [];
for (const n of ['k==="quick_replies"', 'k==="button_template"', 'k==="generic_template"', 'k==="quick', 're&&k', 're&&']) {
  let i = 0;
  while ((i = region.indexOf(n, i)) !== -1) {
    matches.push({ n, abs: 550000 + i, snip: region.slice(i, i + 120) });
    i += n.length;
  }
}
fs.appendFileSync('scratch/_btn_ui_snip.txt', '\n\n===== CONDITIONS =====\n' + matches.map(m => `${m.n} @${m.abs}: ${m.snip}`).join('\n\n'));
console.log('conditions', matches.length);
