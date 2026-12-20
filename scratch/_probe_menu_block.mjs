import fs from 'fs';
const j = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js','utf8');

// Extract Gmail/dark header menu around "Herramientas para la empresa" button in dropdown (px-4 py-3)
const i = j.indexOf('},"Herramientas para la empresa"]}),n.jsxs("button",{onClick:()=>{$n(!0),rn(!1)}');
console.log('menu start', i);
console.log(j.slice(i-200, i+2200));

console.log('\n\n==== Envío Masivo UI labels ====');
let p = 0, n = 0;
while ((p = j.indexOf('Envío Masivo', p)) !== -1 && n < 8) {
  console.log(p, j.slice(p-80, p+100).replace(/\n/g,' '));
  p += 5; n++;
}

// Find broadcast panel open for email / megaphone
console.log('\n\n==== broadcast panel title ====');
for (const k of ['Envío masivo','Nuevo envío','Broadcast','isBroadcast','setShowBroadcast','Mn(!0)','showBroadcast']) {
  const x = j.indexOf(k);
  console.log(k, x);
}
