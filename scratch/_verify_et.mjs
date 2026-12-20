import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
const y = s.indexOf('[yArm,jArm]=x.useState(!1)');
console.log('yArm at', y);
console.log('slice around effect:');
const fe = s.indexOf('setPeKb(!0)', y);
console.log(s.slice(fe - 200, fe + 350));

// Find et near ChatInterface - search for Va]=x.useState
const around = s.slice(Math.max(0, y - 15000), y + 5000);
const ets = [...around.matchAll(/\[et,([A-Za-z0-9_$]+)\]=x\.useState/g)];
console.log('et in window', ets.map((m) => m[0] + ' @ ' + (y - 15000 + m.index)));

// Any free et= 
console.log('et= count in window', (around.match(/\bet\b/g) || []).length);
console.log('sample et usages', [...around.matchAll(/et===/g)].slice(0, 3).map((m) => around.slice(m.index - 20, m.index + 40)));
