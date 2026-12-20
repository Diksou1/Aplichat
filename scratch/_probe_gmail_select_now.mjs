import fs from 'fs';

const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
let s = fs.readFileSync(p, 'utf8');

function must(label, ok) {
  console.log(label, ok ? 'YES' : 'NO');
  return ok;
}

must('[fn,He]=x.useState(null),je=async', s.includes('[fn,He]=x.useState(null),je=async b=>{'));
must('Ft()', s.includes('Ft()'));
must('et channel', /\$\{et\}|\+et|channel=\$\{et\}|,et,|et=/.test(s));
must('wt?Yl.map', s.includes('wt?Yl.map(b=>{'));
must('):ju.map', s.includes('):ju.map(b=>{'));
must('gmail-mail-row', s.includes('gmail-mail-row'));
must('gmail-select-bar', s.includes('gmail-select-bar'));
must('/api/users/', s.includes('/api/users/'));
must('/api/messages/', s.includes('/api/messages/'));
must('/delete', s.includes('/delete'));
must('Nu(I)', s.includes('Nu(I)'));
must('Ia(I)', s.includes('Ia(I)'));
must('ci(I)', s.includes('ci(I)'));

// find useState near fn,He
const i = s.indexOf('[fn,He]=x.useState(null)');
console.log('fn,He at', i, i >= 0 ? s.slice(i, i + 80) : '');
const j = s.indexOf('wt?Yl.map(b=>{');
console.log('Yl.map at', j);
const k = s.indexOf('):ju.map(b=>{', j);
console.log('ju.map at', k, 'delta', k - j);
