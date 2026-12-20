import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');

// Component roughly 542000-564000
const region = s.slice(542000, 564000);
const needles = [
  'Ot=', 'Ot=()', '$t=', 'M(', 'O(',
  'setButtons', 'buttonTitle', 'imageUrl',
  'Añadir botón', 'Añadir tarjeta', 'Añadir elemento',
  'Subtitle', 'Subtítulo', 'Imagen', 'image_url',
  'Tipo de botón', 'web_url', 'postback', 'phone_number',
  'children:"Título"', 'children:"Subtítulo"',
  'children:"URL imagen"', 'children:"Imagen URL"',
];

const out = [];
for (const n of needles) {
  let i = 0, c = 0;
  while ((i = region.indexOf(n, i)) !== -1 && c < 2) {
    out.push(`\n### ${n} @${542000 + i}\n` + region.slice(Math.max(0, i - 80), i + 350));
    i += n.length;
    c++;
  }
}

// Also dump builder helpers Ot $t around 543700
out.push('\n### HELPERS BLOCK\n' + s.slice(543600, 544200));
out.push('\n### STATE INIT\n' + s.slice(542300, 543200));

fs.writeFileSync('scratch/_btn_helpers.txt', out.join('\n'));
console.log('ok', out.length);
