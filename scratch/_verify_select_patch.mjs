import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7.js', 'utf8');
const keys = [
  '[vS,vSS]=x.useState(!1)',
  'vDel=async',
  'Seleccionar todo',
  'Toca productos',
  'selectMode:vS',
  'fixed bottom-[72px]',
];
for (const k of keys) console.log(s.includes(k) ? 'OK' : 'MISS', k);
