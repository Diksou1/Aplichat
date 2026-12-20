import fs from 'fs';

const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
const s = fs.readFileSync(p, 'utf8');

const markers = [
  'Buscar correo o remitente',
  'gmail-toolbar',
  'placeholder',
  'searchQuery',
  'setSearch',
  'onChange',
];

const i = s.indexOf('Buscar correo o remitente');
console.log('placeholder at', i);
if (i >= 0) {
  console.log(s.slice(Math.max(0, i - 500), i + 400));
}

// Find search state near email list filter
const j = s.indexOf('gmail-toolbar');
console.log('\ngmail-toolbar at', j);
if (j >= 0) console.log(s.slice(j, j + 800));

// Look for Yl definition / filter of email threads
const k = s.indexOf('const Yl=');
const k2 = s.indexOf('Yl=x.useMemo');
const k3 = s.indexOf(',Yl=');
console.log('\nYl decls', { k, k2, k3 });
for (const pat of ['Yl=x.useMemo', 'const Yl=', ',Yl=', 'Yl=B.useMemo', 'Yl=(']) {
  let idx = 0, n = 0;
  while ((idx = s.indexOf(pat, idx)) >= 0 && n < 3) {
    console.log(pat, idx, s.slice(idx, idx + 200).replace(/\n/g, ' '));
    idx += pat.length;
    n++;
  }
}
