import fs from 'fs';
const j = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js','utf8');
const checks = [
  '__email_cobros',
  'POR COBRAR',
  'isEmailKanban',
  'kanban-email',
  'Cobros · Gmail',
  'Recordatorios de cobro',
  'Nueva lista',
  'EN CAMPAÑA',
  'VENCIDO',
];
for (const c of checks) console.log(c, j.includes(c));

// Ensure D still defined after our insert
const i = j.indexOf('isEmailKanban=D0==="email"');
console.log('\nctx', j.slice(i, i+900));
