import fs from 'fs';

const s = fs.readFileSync(
  'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js',
  'utf8'
);

for (const term of ['url(${Mt}', 'url(${K}', 'backgroundImage:`url(${Mt}', 'Cambiar imagen']) {
  let i = 0;
  let n = 0;
  while ((i = s.indexOf(term, i)) !== -1 && n < 2) {
    console.log(`\n=== ${term} @ ${i} ===`);
    console.log(s.slice(Math.max(0, i - 100), i + 200));
    i += term.length;
    n++;
  }
}
