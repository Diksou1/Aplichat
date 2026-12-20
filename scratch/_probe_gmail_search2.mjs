import fs from 'fs';

const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
const s = fs.readFileSync(p, 'utf8');

// Find ju definition
for (const pat of ['ju=x.useMemo', ',ju=', 'const ju=', 'ju=e.filter', 'ju=B.filter']) {
  let idx = 0, n = 0;
  while ((idx = s.indexOf(pat, idx)) >= 0 && n < 5) {
    console.log('\n===', pat, idx);
    console.log(s.slice(idx, idx + 500));
    idx += pat.length;
    n++;
  }
}

// How ju relates to y (search)
const yi = s.indexOf(',[y,j]=x.useState');
const yi2 = s.indexOf('[y,j]=x.useState');
console.log('\ny,j state', yi, yi2);
if (yi2 >= 0) console.log(s.slice(yi2, yi2 + 80));

// Yl useMemo full
const yl = s.indexOf('Yl=x.useMemo(()=>{if(!wt)return[];');
console.log('\nYl memo len preview');
console.log(s.slice(yl, yl + 1200));

// Does ju filter include y?
const juMemo = s.indexOf('ju=');
// search for .filter near ju assignment that uses y
const m = s.match(/ju=x\.useMemo\(\(\)=>\{[\s\S]{0,1200}?\},\[/);
if (m) console.log('\nju useMemo match', m[0].slice(0, 800));

const m2 = s.match(/,ju=([^=]{0,30})/);
console.log('\nju assign variants');
let idx = 0, n = 0;
while ((idx = s.indexOf('ju=', idx)) >= 0 && n < 15) {
  const snip = s.slice(idx, idx + 120).replace(/\n/g, ' ');
  if (snip.includes('useMemo') || snip.includes('filter') || snip.includes('.filter')) {
    console.log(idx, snip);
  }
  idx += 3;
  n++;
}
