import fs from 'fs';

const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
const s = fs.readFileSync(p, 'utf8');

const needles = [
  'md:w-[356px]',
  'md:w-[410px]',
  'wt?"md:w',
  'Cuenta Gmail',
  'conectada al CRM',
  'gmail-shell',
  'gmail-inbox',
  'Buscar correo',
  'Redactar',
];

for (const n of needles) {
  const i = s.indexOf(n);
  console.log(JSON.stringify(n), i);
  if (i >= 0) console.log(s.slice(Math.max(0, i - 120), i + Math.min(280, n.length + 200)));
  console.log('---');
}

// find wt ternary with width nearby
let idx = 0;
let hits = 0;
while ((idx = s.indexOf('wt?', idx)) >= 0 && hits < 30) {
  const snip = s.slice(idx, idx + 80);
  if (/w-\[|flex-1|overflow|bg-white/.test(snip)) {
    console.log('wt@', idx, snip);
    hits++;
  }
  idx += 3;
}
