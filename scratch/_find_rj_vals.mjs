import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
const start = s.indexOf('RJ=({auth:e,onIntegrationChange:t,selectedKey:r');
// RJ ends at `};return f?n.jsx` which is loading gate - actually the component continues after. Find closing of RJ as `},` after a long stretch - look for next `=({` at similar level.

// Simpler: from start to "Canales Disponibles" + 8000 = still inside RJ
const endMarker = s.indexOf('Sincronizando integraciones', start);
const end = s.indexOf('RJ.displayName', start);
console.log('displayName', end);
// Find function end: after the main return of RJ, look for `,vj=` or similar component
let depth = 0;
// just take until 40k chars and search for patterns value:M, value:O, etc
const chunk = s.slice(start, start + 45000);
for (const pat of ['value:M', 'value:O', 'value:_', 'value:J', 'value:q', 'value:Se', 'value:E', 'onChange:Ge=>$(', 'onChange:Ge=>W(', 'onChange:Ge=>P(', 'onChange:Ge=>Q(', 'D(Ge', '$(Ge', 'W(Ge', 'P(Ge']) {
  console.log(pat, chunk.includes(pat), chunk.indexOf(pat));
}

// Show all onChange in RJ area related to inputs near telegram
const tg = chunk.indexOf('r==="telegram"');
console.log('\nAll input value: near telegram ±3000');
const sub = chunk.slice(Math.max(0, tg - 5000), tg + 2000);
const re = /value:([A-Za-z_$][\w$]*)/g;
let m;
const vals = new Set();
while ((m = re.exec(sub))) vals.add(m[1]);
console.log([...vals]);
