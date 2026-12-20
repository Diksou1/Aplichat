import fs from 'fs';

const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
const s = fs.readFileSync(p, 'utf8');

console.log('gmail-shell', s.includes('gmail-shell'));
console.log('gmail-inbox-col', s.includes('gmail-inbox-col'));

// Find list item rendering for email (wt)
const markers = [
  'Recibidos',
  'No leídos',
  'Destacados',
  'Buscar correo',
  'Redactar',
  'rounded-full',
  'max-w-[',
  'mx-auto',
  'px-6',
  'px-4 py-3',
];

// Around Recibidos tabs
const i = s.indexOf('Recibidos');
console.log('\n=== Recibidos region ===');
console.log(s.slice(i - 400, i + 800));

// Find email row / conversation row when wt
const j = s.indexOf('wt?"bg-[#e8f0fe]');
console.log('\nwt selected bg', j);
if (j < 0) {
  // try other patterns
  let idx = 0, c = 0;
  while ((idx = s.indexOf('wt?', idx)) >= 0 && c < 40) {
    const sn = s.slice(idx, idx + 100);
    if (/py-|px-|rounded|avatar|truncate|font-/.test(sn)) {
      console.log('wt@', idx, sn);
      c++;
    }
    idx += 3;
  }
}
