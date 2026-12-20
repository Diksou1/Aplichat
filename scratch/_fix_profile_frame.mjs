import fs from 'fs';

const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
let s = fs.readFileSync(p, 'utf8');

const reps = [
  [
    'borderClass:a="border border-[#1a1a1a]"',
    'borderClass:a=""',
  ],
  [
    'className:`${t} rounded-full overflow-hidden flex items-center justify-center shrink-0 ${a} ${g} ${y}`',
    'className:`${t} ${String(t).indexOf("w-56")>=0?"rounded-xl":"rounded-full"} overflow-hidden flex items-center justify-center shrink-0 ${String(t).indexOf("w-56")>=0?"":a} ${g} ${y}`',
  ],
  [
    'borderClass:"border-8 border-[#202c33]"',
    'borderClass:""',
  ],
  [
    'w-20 h-20 rounded-full overflow-hidden border-2 ${Z?"border-black/10":"border-[#252524]"}',
    'w-20 h-20 overflow-hidden rounded-xl',
  ],
  [
    'w-[120px] h-[120px] rounded-full overflow-hidden border-2 border-[#252524]',
    'w-[120px] h-[120px] overflow-hidden rounded-xl',
  ],
];

for (const [a, b] of reps) {
  if (!s.includes(a)) {
    console.error('MISSING', a.slice(0, 80));
    process.exit(1);
  }
  s = s.replace(a, b);
  console.log('ok', a.slice(0, 50));
}

fs.writeFileSync(p, s);
console.log('patched');
