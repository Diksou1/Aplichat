import fs from 'fs';
const bak = fs.readFileSync('scratch/_catselect_base.js', 'utf8');
console.log({
  messengerKind: bak.includes('Messenger Kind'),
  botones: bak.includes('Botones / Opciones'),
  crear: bak.includes('Crear Botón'),
  generic: bak.includes('generic_template'),
});
const i = bak.indexOf('children:"Botones / Opciones"');
console.log('idx', i);
if (i > 0) console.log(JSON.stringify(bak.slice(i - 40, i + 120)));
const j = bak.indexOf('Añadir botón"]})]})]}');
console.log('end idx', j);
if (j > 0) console.log(JSON.stringify(bak.slice(j, j + 40)));
