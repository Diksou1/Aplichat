import fs from 'fs';

const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
const s = fs.readFileSync(p, 'utf8');

const inp = s.indexOf('Busca un chat o inicia uno nuevo');
console.log('=== search UI ===');
console.log(s.slice(inp - 700, inp + 450));

// pointer lock / armed?
for (const n of ['pointerEvents', 'chatSearch', 'aa,Si', 'xu,ls', 'Buscar correo']) {
  console.log(n, s.includes(n));
}

// ju filter current
const ju = s.indexOf('ju=e.filter');
console.log('\n=== ju ===');
console.log(s.slice(ju, ju + 600));

// Check if readOnly or disabled on input
const around = s.slice(inp - 200, inp + 400);
console.log('\nreadonly?', /readOnly|disabled|pointerEvents/.test(around));
