import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
const needles = [
  'w-56 h-56 rounded-full',
  'border-8',
  'w-20 h-20 rounded-full',
  'w-[120px] h-[120px] rounded-full',
  'w-[200px] h-[200px] rounded-full',
  'apli_chat.png',
  'Foto del perfil',
  'Perfil del contacto',
  'object-contain border',
];
for (const n of needles) {
  const i = s.indexOf(n);
  console.log('\n==', n, i);
  if (i >= 0) console.log(s.slice(Math.max(0, i - 180), i + n.length + 220));
}
