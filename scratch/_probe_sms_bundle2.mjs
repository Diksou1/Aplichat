import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
const needles = [
  'Configuración manual requerida',
  'CANALES DISPONIBLES',
  'selectedKey==="sms"',
  'selectedKey==="telegram"',
  'integrations/twilio',
  'Conectar SMS Gateway',
];
for (const k of needles) {
  let i = 0, c = 0;
  while ((i = s.indexOf(k, i)) >= 0 && c < 2) {
    console.log('\n===', k, '@', i);
    console.log(s.slice(Math.max(0, i - 120), i + 350));
    i += k.length;
    c++;
  }
}
