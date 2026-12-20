import fs from 'fs';
const j = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js','utf8');

// Find wt definition and email list flattening
const patterns = [
  'wt=',
  'wt&&',
  'emailThread',
  'normalizeEmailSubject',
  'sin_asunto',
  'groupBy',
  'flatMap',
  'messages.map',
  'lastMessage',
  'Pierre',
  'gmail:',
  'channel==="email"',
  '==="email"',
  '==="gmail"',
  'wt?',
];

// Search how list items are built when wt (gmail mode)
let idx = j.indexOf('["Recibidos","No leídos","Destacados"]');
console.log('filters at', idx);
console.log(j.slice(idx, idx+2500).replace(/\n/g,'\n').slice(0,2500));

// Find conversation row render for email - look near Destacados list map
const idx2 = j.indexOf('Destacados"]:["Todos"');
console.log('\n\n--- after filters UI, looking for list mapping ---');
// Search backwards for wt =
for (let i = 0; i < j.length; i++) {
  // skip
}
const wtDef = [];
let p = 0;
while ((p = j.indexOf('wt=', p)) !== -1 && wtDef.length < 15) {
  const snip = j.slice(Math.max(0,p-80), p+120);
  if (/wt=\w|wt=!|wt=\(|wt=e\.|wt=x\.|const wt|let wt|,wt=/.test(snip) || snip.includes('wt=')) {
    wtDef.push({p, snip: snip.replace(/\n/g,' ')});
  }
  p += 3;
}
console.log('\nwt= candidates', wtDef.length);
wtDef.slice(0,10).forEach(x => console.log(x.p, x.snip));
