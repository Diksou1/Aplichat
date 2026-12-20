import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const s = fs.readFileSync(path.join(__dirname, 'prod_deploy_popups_url/assets/index-DwFReim7.js'), 'utf8');

const names = ['check-square', 'CheckSquare', 'square', 'x'];
for (const name of names) console.log(name, s.includes(name));

const m = s.match(/We\("check[^"]*"/g);
console.log('check icons', m);
const m2 = s.match(/We\("[^"]*square[^"]*"/g);
console.log('square icons', m2);
const m3 = s.match(/We\("x"[^)]*\)/g);
console.log('x icons sample', m3 && m3.slice(0, 5));

// Find trash icon var qr near catalog - already used as qr for Trash2
// Find check circle
const m4 = s.match(/We\("check-circle[^"]*"/g);
console.log('check-circle', m4);
