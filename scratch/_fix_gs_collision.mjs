import fs from 'fs';

const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
let s = fs.readFileSync(p, 'utf8');

if (!s.includes('[gs,Gs]=x.useState({})')) {
  if (s.includes('[apliMailSel,setApliMailSel]=x.useState({})')) {
    console.log('already renamed');
    process.exit(0);
  }
  console.error('state missing');
  process.exit(1);
}

s = s.replace('[gs,Gs]=x.useState({})', '[apliMailSel,setApliMailSel]=x.useState({})');

function replaceAll(from, to) {
  const c = s.split(from).length - 1;
  s = s.split(from).join(to);
  console.log(JSON.stringify(from), '->', JSON.stringify(to), 'x' + c);
}

replaceAll('Object.keys(gs)', 'Object.keys(apliMailSel)');
replaceAll('return gs[k]', 'return apliMailSel[k]');
replaceAll('return!!gs[', 'return!!apliMailSel[');
replaceAll('!!gs[T.id]', '!!apliMailSel[T.id]');
replaceAll('!!gs[row.user.id]', '!!apliMailSel[row.user.id]');
replaceAll('Gs({})', 'setApliMailSel({})');
replaceAll('Gs(function(prev)', 'setApliMailSel(function(prev)');
replaceAll('Gs(prev=>{', 'setApliMailSel(prev=>{');
replaceAll('next[row.user.id]=!0});Gs(next)', 'next[row.user.id]=!0});setApliMailSel(next)');

// catch Gs(next) if any
replaceAll('Gs(next)', 'setApliMailSel(next)');

console.log('still [gs,Gs]', s.includes('[gs,Gs]'));
console.log('apliMailSel', s.split('apliMailSel').length - 1);
console.log('setApliMailSel', s.split('setApliMailSel').length - 1);
console.log('[Ts,Gs] intact', s.includes('[Ts,Gs]=x.useState(!1)'));
console.log('Gs(!1) intact', s.includes('Gs(!1)'));

const start = s.indexOf('gmail-select-bar');
const reg = s.slice(start, start + 6000);
console.log('leftover gs[ in block', reg.includes('gs['));
console.log('leftover Gs(', /[^a-zA-Z]Gs\(/.test(reg));

fs.writeFileSync(p, s);
console.log('fixed');
