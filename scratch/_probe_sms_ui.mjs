import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
for (const k of ['Twilio Account SID', 'Conectar Twilio', 'Configuración manual requerida', 'twilioAccountSid', 'renderSMSPanel', 'Guardar Twilio']) {
  console.log(k, s.includes(k));
}
