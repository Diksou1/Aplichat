/**
 * Fix: Identifier 'Gs' has already been declared (collides with [Ts,Gs]=useState)
 * Rename mail selection state to apliMailSel / setApliMailSel
 */
import fs from 'fs';

const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
let s = fs.readFileSync(p, 'utf8');

console.log('has [gs,Gs]', s.includes('[gs,Gs]=x.useState({})'));
console.log('has [Ts,Gs]', s.includes('[Ts,Gs]'));
console.log('has apliMailSel state', s.includes('[apliMailSel,setApliMailSel]=x.useState({})'));

if (s.includes('[apliMailSel,setApliMailSel]=x.useState({})') && !s.includes('[gs,Gs]=x.useState({})')) {
  console.log('already fixed');
  process.exit(0);
}

if (!s.includes('[gs,Gs]=x.useState({})')) {
  console.error('expected [gs,Gs] state missing — cannot rename');
  process.exit(1);
}

s = s.replaceAll('[gs,Gs]=x.useState({})', '[apliMailSel,setApliMailSel]=x.useState({})');

function replaceAll(from, to) {
  const c = s.split(from).length - 1;
  if (!c) return;
  s = s.split(from).join(to);
  console.log(JSON.stringify(from), '->', JSON.stringify(to), 'x' + c);
}

// Only touch mail-selection usages carefully
replaceAll('Object.keys(gs)', 'Object.keys(apliMailSel)');
replaceAll('return gs[k]', 'return apliMailSel[k]');
replaceAll('return!!gs[', 'return!!apliMailSel[');
replaceAll('!!gs[rowKey]', '!!apliMailSel[rowKey]');
replaceAll('!!gs[T.id]', '!!apliMailSel[T.id]');
replaceAll('!!gs[row.user.id]', '!!apliMailSel[row.user.id]');
replaceAll('!!gs[String(row.group', '!!apliMailSel[String(row.group');
replaceAll('Gs({})', 'setApliMailSel({})');
replaceAll('Gs(function(prev)', 'setApliMailSel(function(prev)');
replaceAll('Gs(prev=>{', 'setApliMailSel(prev=>{');
replaceAll('Gs(next)', 'setApliMailSel(next)');

// Safety: any leftover gs[ inside select bar region
const start = s.indexOf('gmail-select-bar');
if (start >= 0) {
  const end = s.indexOf('):ju.map(b=>{', start);
  if (end > start) {
    let block = s.slice(start, end);
    const before = block;
    block = block.replace(/\bgs\[/g, 'apliMailSel[');
    block = block.replace(/\bGs\(/g, 'setApliMailSel(');
    if (block !== before) {
      s = s.slice(0, start) + block + s.slice(end);
      console.log('cleaned select-bar region leftovers');
    }
  }
}

console.log('still [gs,Gs]', s.includes('[gs,Gs]'));
console.log('apliMailSel count', s.split('apliMailSel').length - 1);
console.log('setApliMailSel count', s.split('setApliMailSel').length - 1);
console.log('[Ts,Gs] intact', s.includes('[Ts,Gs]'));
console.log('gmail-select-bar', s.includes('gmail-select-bar'));

fs.writeFileSync(p, s);
console.log('fixed');
