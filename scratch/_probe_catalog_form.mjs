import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const file = path.join(__dirname, 'prod_deploy_popups_url/assets/index-DwFReim7-catselect.js');
const s = fs.readFileSync(file, 'utf8');

for (const needle of [
  'Editar producto',
  'Nuevo producto',
  'Garantía',
  'El nombre es obligatorio',
  'children:"Categoría"',
  'placeholder:"Ej: Sushi',
  'warranty:',
  'Todas las categorías',
  'children:"Menú"',
]) {
  const i = s.indexOf(needle);
  console.log(needle, i);
  if (i >= 0) {
    console.log('---');
    console.log(s.slice(Math.max(0, i - 120), i + Math.min(400, s.length - i)));
    console.log('===\n');
  }
}
