import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const file = path.join(__dirname, 'prod_deploy_popups_url/assets/index-DwFReim7-catselect.js');
const s = fs.readFileSync(file, 'utf8');
const i = s.indexOf('placeholder:"Buscar producto...",value:m,onChange:He=>g(He.target.value)');
console.log('idx', i);
console.log(JSON.stringify(s.slice(i - 220, i + 100)));
