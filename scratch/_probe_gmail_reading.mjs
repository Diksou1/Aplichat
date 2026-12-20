import fs from 'fs';

const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
const s = fs.readFileSync(p, 'utf8');

// shell + list + reading pane area
const i = 777200;
console.log('=== SHELL ===');
console.log(s.slice(i, i + 900));

console.log('\n=== READING PANE START ===');
const j = 819600;
console.log(s.slice(j, j + 800));

// empty state markers
for (const n of ['Selecciona un chat', 'No hay conversaci', 'connected', 'conectado', 'CRM', 'Gmail logo', 'mail.google']) {
  console.log(n, s.indexOf(n));
}

// find empty reading when !o for email
let idx = s.indexOf('!o?');
let c = 0;
while (idx >= 0 && c < 15) {
  const snip = s.slice(idx, idx + 200);
  if (wtNearby(s, idx) || /wt|email|Gmail|flex-col.*items-center/.test(snip)) {
    console.log('\n!o@', idx, snip.slice(0, 180));
  }
  idx = s.indexOf('!o?', idx + 3);
  c++;
}

function wtNearby(str, at) {
  return str.slice(Math.max(0, at - 400), at + 400).includes('wt?');
}

// Look for connected account empty UI near reading pane
const k = s.indexOf('wt?"bg-white":"bg-[#161616]/[0.69]"} z-10');
console.log('\nreading class at', k);
if (k > 0) console.log(s.slice(k, k + 1500));
