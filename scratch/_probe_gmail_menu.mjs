import fs from 'fs';
const j = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js','utf8');
const keys = [
  'Envío Masivo','Envío masivo','Envio Masivo','Herramientas para la empresa',
  'Respuestas rápidas','Mensajes destacados','Gestionar Etiquetas','Pausar Flujo',
  'Pedidos','Catálogo','Popups','Plantillas','Recordatorios','isBroadcast','broadcast'
];
for (const k of keys) {
  let i = 0, n = 0;
  while ((i = j.indexOf(k, i)) !== -1 && n < 3) {
    console.log('\n===', k, i, '===');
    console.log(j.slice(Math.max(0,i-150), i+280).replace(/\n/g,' '));
    i += k.length; n++;
  }
  if (j.indexOf(k) < 0) console.log(k, 'NOT FOUND');
}
