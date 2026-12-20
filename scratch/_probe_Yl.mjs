import fs from 'fs';
const j = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js','utf8');

// Find Yl definition / assignment
const hits = [];
let i = 0;
while ((i = j.indexOf('Yl', i)) !== -1 && hits.length < 40) {
  const before = j[i-1] || '';
  const after = j.slice(i+2, i+4);
  // look for Yl= or ,Yl= or const Yl or Yl=
  const snip = j.slice(Math.max(0,i-30), i+80);
  if (/[=,:]/.test(before) || snip.includes('Yl=') || snip.includes('Yl:') || snip.includes('useMemo') || snip.includes('Yl,')) {
    if (snip.includes('Yl=') || snip.includes('Yl:') || /Yl\s*=/.test(snip) || snip.includes('useMemo(()=>{') && snip.includes('Yl')) {
      hits.push({i, snip: snip.replace(/\n/g,' ')});
    }
  }
  i += 2;
}
console.log('filtered hits', hits.length);
hits.forEach(h => console.log(h.i, h.snip));

// Broader: find "Yl=" 
i = 0;
const assigns = [];
while ((i = j.indexOf('Yl=', i)) !== -1 && assigns.length < 20) {
  assigns.push({i, snip: j.slice(Math.max(0,i-100), i+400).replace(/\n/g,' ')});
  i += 3;
}
console.log('\n\nYl= assigns', assigns.length);
assigns.forEach(a => console.log('\n', a.i, a.snip));
