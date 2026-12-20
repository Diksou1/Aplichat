import fs from 'fs';
const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
let s = fs.readFileSync(p, 'utf8');

// Remove the wrongly-placed effects (before et exists)
const bad =
  ';x.useEffect(()=>{jArm(!1),j(""),setPeKb(!0);const _t=window.setTimeout(()=>setPeKb(!1),1200);return()=>window.clearTimeout(_t)},[et]);x.useEffect(()=>{const _t=window.setTimeout(()=>setPeKb(!1),1200);return()=>window.clearTimeout(_t)},[])';
if (!s.includes(bad)) {
  console.error('bad effect block not found');
  process.exit(1);
}
s = s.replace(bad, '');

// Find [et,Va]=x.useState(...) full call and append effects after it
const etRe = /\[et,Va\]=x\.useState\([^)]*(?:\([^)]*\)[^)]*)*\)/;
// Simpler: find start and match balanced parens
const etStart = s.indexOf('[et,Va]=x.useState(');
if (etStart < 0) {
  console.error('et state not found');
  process.exit(1);
}
let i = etStart + '[et,Va]=x.useState('.length;
let depth = 1;
while (i < s.length && depth > 0) {
  const ch = s[i];
  if (ch === '(') depth++;
  else if (ch === ')') depth--;
  i++;
}
// i is after closing paren of useState(...)
const etEnd = i;
const etCall = s.slice(etStart, etEnd);
console.log('et call', etCall.slice(0, 120) + '...');

const effects =
  ';x.useEffect(()=>{jArm(!1),j(""),setPeKb(!0);const _t=window.setTimeout(()=>setPeKb(!1),1200);return()=>window.clearTimeout(_t)},[et]);x.useEffect(()=>{const _t=window.setTimeout(()=>setPeKb(!1),1200);return()=>window.clearTimeout(_t)},[])';

s = s.slice(0, etEnd) + effects + s.slice(etEnd);
fs.writeFileSync(p, s);

const check = s.indexOf('setPeKb(!0)');
const etPos = s.indexOf('[et,Va]=x.useState');
console.log('OK et before effect?', etPos < check, { etPos, check });
