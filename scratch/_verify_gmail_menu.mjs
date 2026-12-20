import fs from 'fs';
const j = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js','utf8');
console.log('Plantillas', j.includes('Plantillas de mensajes'));
console.log('open_campaign', j.includes('open_campaign'));
console.log('Recordatorios sidebar', j.includes('ee==="email"?"Recordatorios"'));
console.log('Recordatorio tag', j.includes('"Recordatorio"'));
console.log('Catálogo still in non-wt', j.includes('"Catálogo"]})'));
// light menu?
const i = j.indexOf('Herramientas para la empresa');
console.log('herramientas count', (j.match(/Herramientas para la empresa/g)||[]).length);
console.log('herramientas gmail', (j.match(/Herramientas Gmail/g)||[]).length);
