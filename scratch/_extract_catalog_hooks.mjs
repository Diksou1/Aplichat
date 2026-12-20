import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const s = fs.readFileSync(path.join(__dirname, 'prod_deploy_popups_url/assets/index-DwFReim7.js'), 'utf8');

// Catalog starts near placehold used as R5 inside catalog - search backwards from Jt=async
const marker = 'Jt=async He=>{if(confirm(`¿Eliminar "${He.name}"?`))';
const mi = s.indexOf(marker);
console.log('Jt', mi);

// Find function that contains this - look for "function" or "const ...=({" before
const before = s.slice(mi - 8000, mi);
const fnMatch = before.match(/function (\w+)\(\{token/);
console.log('fn match', fnMatch && fnMatch[0], fnMatch && fnMatch.index);

// Find useState block - look for setProducts pattern o=x.useState
const us = before.lastIndexOf('x.useState');
console.log('last useState offset in before', us);
fs.writeFileSync(path.join(__dirname, '_catalog_chunk_hooks.txt'), before.slice(-3500));

// Toolbar around Estilo
const ei = s.indexOf('Ve?"Estilo guardado":"Guardar estilo web"');
console.log('estilo ui', ei);
fs.writeFileSync(path.join(__dirname, '_catalog_chunk_estilo_ui.txt'), s.slice(ei - 2200, ei + 400));

console.log('len', s.length);
