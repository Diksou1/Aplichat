import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');

const i = s.indexOf('gmail-toolbar');
console.log('toolbar context:\n', s.slice(i - 80, i + 250));

const j = s.indexOf('gmail-mail-row');
console.log('\nrow context:\n', s.slice(j - 40, j + 400));

const k = s.indexOf('gmail-compose-wrap');
console.log('\ncompose:\n', s.slice(k - 20, k + 280));

// syntax sanity: check balanced backticks around toolbar
const around = s.slice(i - 100, i + 400);
console.log('\nbackticks in around', (around.match(/`/g) || []).length);
