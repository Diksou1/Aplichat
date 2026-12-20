import fs from 'fs';

const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
let s = fs.readFileSync(p, 'utf8');

// Count Gs / gs declarations
const gsDecl = [...s.matchAll(/\b(const|let|var|function)\s+Gs\b/g)];
const gsUseState = [...s.matchAll(/\[gs,Gs\]=x\.useState/g)];
console.log('Gs decl-like', gsDecl.length, gsDecl.slice(0, 5).map((m) => m.index));
console.log('gs,Gs useState', gsUseState.length, gsUseState.map((m) => m.index));

// Find all [gs,Gs]
let i = 0;
while ((i = s.indexOf('[gs,Gs]', i)) >= 0) {
  console.log('at', i, s.slice(i - 40, i + 60));
  i += 1;
}

// Also check const Gs= or function Gs
for (const pat of ['Gs=', 'Gs,', 'Gs)', 'function Gs', 'const Gs', 'let Gs', ',Gs=', '[gs,Gs]']) {
  let c = 0;
  let j = 0;
  while ((j = s.indexOf(pat, j)) >= 0) {
    c++;
    j += pat.length;
  }
  if (c) console.log(pat, c);
}
