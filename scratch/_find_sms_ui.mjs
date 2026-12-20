import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
const keys = [
  'Configuración manual requerida',
  'CANALES DISPONIBLES',
  'integrationSelectedKey',
  'selectedKey==="sms"',
  'selectedKey==="telegram"',
  'SMS Gateway',
  'key:"sms"',
  'key:"telegram"',
  'twilio',
  'renderGeneric',
];
for (const k of keys) {
  const i = s.indexOf(k);
  console.log(k, i);
}
const i = s.indexOf('Configuración manual requerida');
console.log('\n--- GENERIC PANEL CONTEXT ---');
console.log(s.slice(i - 1500, i + 400));
