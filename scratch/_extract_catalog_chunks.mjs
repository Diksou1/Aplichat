import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const s = fs.readFileSync(path.join(__dirname, 'prod_deploy_popups_url/assets/index-DwFReim7.js'), 'utf8');

const i = s.indexOf('Producto eliminado');
fs.writeFileSync(path.join(__dirname, '_catalog_chunk_delete.txt'), s.slice(i - 900, i + 2800));

const bi = s.indexOf('children:"Estilo guardado"');
console.log('estilo btn', bi);
fs.writeFileSync(path.join(__dirname, '_catalog_chunk_toolbar.txt'), s.slice(bi - 1800, bi + 900));

const pi = s.indexOf('grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6');
console.log('grid', pi);
fs.writeFileSync(path.join(__dirname, '_catalog_chunk_grid.txt'), s.slice(pi - 500, pi + 1500));

const mi = s.indexOf('function nee('); // might be wrong
// Find Catalog component start by placehold + sync nearby
const fy = s.indexOf('const Fy="https://placehold.co/400x300');
console.log('Fy', fy);
fs.writeFileSync(path.join(__dirname, '_catalog_chunk_start.txt'), s.slice(fy, fy + 2500));

console.log('ok');
