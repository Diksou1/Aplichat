import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
const start = s.indexOf('RJ=({auth:e,onIntegrationChange:t,selectedKey:r');
const end = s.indexOf('};return f?n.jsx("div"', start); // might be wrong
// Extract RJ roughly until next top-level const after a long stretch
const chunk = s.slice(start, start + 25000);
for (const v of ['M,', '$,', 'O,', 'W,', '_,', 'P,', 'J,', 'Q,', 'q,', 'ee,', 'Se,', 'H,', 're,', 'ne,', 'K,', 'fe,']) {
  // count usages of state setter/getter outside declaration
}
// Find usages of M= and $ ( in chunk - careful
function countIdent(code, ident) {
  const re = new RegExp(`(?<![A-Za-z0-9_])${ident}(?![A-Za-z0-9_])`, 'g');
  return (code.match(re) || []).length;
}
console.log('chunk len', chunk.length);
for (const id of ['E','D','M','$','O','W','_','P','J','Q','q','ee','Se','H','re','ne','K','fe']) {
  console.log(id, countIdent(chunk, id));
}

// Find end of RJ function - look for pattern after generic panel
const gen = s.indexOf('Configuración manual requerida para este canal.');
console.log('\nAfter generic to +2000:');
console.log(s.slice(gen, gen + 2500));
