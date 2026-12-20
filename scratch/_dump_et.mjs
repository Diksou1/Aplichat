import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
const start = 735418;
const chunk = s.slice(start - 3000, start);
const hits = [...chunk.matchAll(/\[([a-zA-Z0-9_$]+),([a-zA-Z0-9_$]+)\]=x\.useState/g)];
console.log('states before y,j:');
hits.slice(-20).forEach((h) => console.log(h[0], s.slice(start - 3000 + h.index, start - 3000 + h.index + 70)));

// find et useState
const et = [...s.slice(start - 8000, start + 5000).matchAll(/\[et,([a-zA-Z0-9_$]+)\]=x\.useState/g)];
console.log('et', et.map((m) => m[0]));

// how channel is switched - sn( toggle menu
const sn = s.indexOf('aria-label:"Cambiar red"');
console.log('cambiar', sn, s.slice(sn - 100, sn + 350));
