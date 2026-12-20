import fs from 'fs';

const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
const s = fs.readFileSync(p, 'utf8');

// Find empty reading when !o - search after header for !o
const headerStart = s.indexOf('wt?"bg-white border-b border-[#e8eaed]":"h-[60px] px-2 md:px-4');
console.log('header', headerStart);
console.log(s.slice(headerStart, headerStart + 3000).slice(0, 2500));

// Find "!o&&" or ternary ending empty state for no selection in chat area
const idx = s.indexOf('Inicia una conversación');
console.log('\nInicia@', idx);
console.log(s.slice(idx - 800, idx + 600));
