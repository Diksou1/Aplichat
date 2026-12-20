import fs from 'fs';

const s = fs.readFileSync(
  'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js',
  'utf8'
);

for (const term of ['placeholder:"Mensaje"', 'wa-input-pill', 'wa-mic-btn', 'bg-[#161616]/[0.69] px-1.5']) {
  const i = s.indexOf(term);
  console.log('\n===', term, i, '===');
  if (i >= 0) console.log(s.slice(i - 400, i + 200));
}
