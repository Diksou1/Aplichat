import fs from 'fs';
const j = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js','utf8');
const keys = [
  'NUEVOS CHATS','NUEVO PEDIDO','PEDIDO FINALIZADO','CERRADO',
  'Gestiona tus grupos','CRM Kanban','Nuevo Grupo','new_order','finished_order',
  'PRINCIPAL','ALERTAS','OFERTAS','kanbanColumns','emailKanban'
];
for (const k of keys) {
  const i = j.indexOf(k);
  console.log(k, i);
  if (i >= 0) console.log(j.slice(Math.max(0,i-120), i+350).replace(/\n/g,' '), '\n');
}
