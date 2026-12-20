import fs from 'fs';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const acorn = require('./_acorn_tmp/node_modules/acorn');

const src = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7.js'; // 28 ago — más nuevo que bak-pre-attrs
const target = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';

let s = fs.readFileSync(src, 'utf8');
console.log('base', src, s.length);

const marker = 'children:"Botones / Opciones"';
const labelIdx = s.indexOf(marker);
if (labelIdx < 0) throw new Error('Botones marker missing on Aug28 base');
const start = s.lastIndexOf('n.jsxs("div",{className:"space-y-3"', labelIdx);
const addBtn = 'children:[n.jsx(Dr,{className:"w-3 h-3"})," Añadir botón"]})]})]}';
const end = s.indexOf(addBtn, labelIdx) + addBtn.length;
if (start < 0 || end < addBtn.length) throw new Error('block bounds missing');
console.log('after old', JSON.stringify(s.slice(end, end + 25)));

// Reuse the verified v5 newBlock ending (same suffix as old)
const v5 = fs.readFileSync('scratch/_patch_btn_forms_v5.mjs', 'utf8');
const m = v5.match(/const newBlock = `([\s\S]*?)`;\r?\n\r?\nconsole\.log\('new end'/);
if (!m) throw new Error('could not extract newBlock from v5');
const newBlock = m[1].replace(/\\`/g, '`').replace(/\\\$\{/g, '${').replace(/\\\\/g, '\\');
// The template in v5 uses \` and \${ — when we read the source file those are escaped for the template literal.
// Better: reconstruct by evaluating carefully. Simpler to copy from CURRENT catselect which already has Tarjetas Generic working.

const cur = fs.readFileSync(target, 'utf8');
const cLabel = cur.indexOf('Tarjetas Generic');
if (cLabel < 0) throw new Error('current patched block missing');
const cStart = cur.lastIndexOf('n.jsxs("div",{className:"space-y-3"', cLabel);
const cEnd = cur.indexOf(',(fe||K||re)&&u.trim()', cLabel);
const patchedBlock = cur.slice(cStart, cEnd);
console.log('patchedBlock end', JSON.stringify(patchedBlock.slice(-35)));

s = s.slice(0, start) + patchedBlock + s.slice(end);

const btnMapOld = '.map(Me=>Me.type==="web_url"?{type:"web_url",title:Me.title.trim().slice(0,20),url:Me.value.trim()}:{type:"phone_number",title:Me.title.trim().slice(0,20),payload:Me.value.trim()})';
const btnMapNew = '.map(Me=>Me.type==="web_url"?{type:"web_url",title:Me.title.trim().slice(0,20),url:Me.value.trim()}:Me.type==="phone_number"?{type:"phone_number",title:Me.title.trim().slice(0,20),payload:Me.value.trim()}:{type:"postback",title:Me.title.trim().slice(0,20),payload:Me.value.trim()})';
if (s.includes(btnMapOld)) s = s.replace(btnMapOld, btnMapNew);

try {
  acorn.parse(s, { ecmaVersion: 'latest', sourceType: 'module' });
  console.log('ACORN OK', s.length);
} catch (e) {
  console.error('ACORN FAIL', e.message, e.pos);
  console.error(JSON.stringify(s.slice(Math.max(0, e.pos - 80), e.pos + 80)));
  process.exit(1);
}

fs.writeFileSync(target, s);
fs.writeFileSync('dist/assets/index-DwFReim7-catselect.js', s);
console.log('written', { Tarjetas: s.includes('Tarjetas Generic'), Crear: s.includes('Crear Botón') });
