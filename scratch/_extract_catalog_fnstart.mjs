import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const s = fs.readFileSync(path.join(__dirname, 'prod_deploy_popups_url/assets/index-DwFReim7.js'), 'utf8');

const ret = s.indexOf('return n.jsxs("div",{className:`h-full w-full overflow-y-auto overflow-x-hidden custom-scrollbar');
console.log('return', ret);

// Find component start: look for ({token before return within reasonable distance
const slice = s.slice(ret - 15000, ret);
const idx = slice.lastIndexOf('({token');
console.log('({token relative', idx, 'abs', ret - 15000 + idx);
const start = ret - 15000 + idx;
fs.writeFileSync(path.join(__dirname, '_catalog_chunk_fnstart.txt'), s.slice(start, start + 900));

// Count useState in catalog function
const body = s.slice(start, ret);
const matches = [...body.matchAll(/\[([^\]]+)\]=x\.useState\(([^)]*)\)/g)];
console.log('useStates', matches.length);
matches.forEach((m, i) => console.log(i, m[0].slice(0, 80)));
