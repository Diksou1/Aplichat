import fs from 'fs';

const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
const s = fs.readFileSync(p, 'utf8');

// Find empty state after reading pane - look for !o && or !o?
const start = 819684;
const chunk = s.slice(start, start + 25000);

// Find patterns related to empty selection
const markers = ['!o&&', '!o?', 'o?', 'Selecciona', 'wt&&', 'wt?', 'items-center justify-center', 'conectada', 'cuenta'];
for (const m of markers) {
  let i = 0;
  let c = 0;
  while ((i = chunk.indexOf(m, i)) >= 0 && c < 8) {
    console.log(m, '@', start + i, chunk.slice(i, i + 160).replace(/\n/g, ' '));
    i += m.length;
    c++;
  }
}

// Search whole file for empty email hero
for (const m of ['Cuenta Gmail', 'conectada al', 'cuenta conectada', 'Gmail account', 'al CRM', 'crm']) {
  const i = s.toLowerCase().indexOf(m.toLowerCase());
  console.log('file', m, i);
}

// Look near "Selecciona un chat"
const sel = s.indexOf('Selecciona un chat');
console.log('\nSelecciona context:\n', s.slice(sel - 300, sel + 500));
