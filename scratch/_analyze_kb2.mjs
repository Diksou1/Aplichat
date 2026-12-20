import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');

// Extract network menu after first Cambiar red
const i = s.indexOf('Cambiar red');
console.log('MENU CTX:\n', s.slice(i, i + 1800));

console.log('\n--- apli_channel_changed', s.includes('apli_channel_changed'));
console.log('active_integration_channel_changed', s.includes('active_integration_channel_changed'));
console.log('chatSearchArmed', s.includes('chatSearchArmed') || s.includes('SearchArmed'));

// Count inputs with Busca
let n = 0, idx = 0;
while ((idx = s.indexOf('Busca un chat', idx)) !== -1) { n++; idx++; }
console.log('Busca un chat occurrences', n);

// Parent callback channel strip
const j = s.indexOf('localStorage.setItem("activeIntegrationKey"');
console.log('setItem ctx', s.slice(j - 200, j + 250));
