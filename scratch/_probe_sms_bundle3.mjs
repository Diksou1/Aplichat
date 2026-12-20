import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
for (const k of ['Conectar Telegram', 'telegramBotToken', 'integrations/twilio/config', 'twilio/config', 'SMS Gateway', 'selectedKey==="email"', 'renderGenericPanel', 'Conectar SMS']) {
  console.log(k, s.includes(k), s.indexOf(k));
}
// find integrations pane channel switch
let i = s.indexOf('Configuración manual requerida');
console.log('\nCONTEXT around generic:\n', s.slice(i - 800, i + 200));
