import fs from 'fs';

const s = fs.readFileSync(
  'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js',
  'utf8'
);

const i = s.indexOf('onToggleAttachments:f,attachmentButtonRefDesktop');
const start = s.lastIndexOf('=', i - 5);
console.log('component name area:', s.slice(start - 20, start + 30));
console.log('\n--- call site search ---');
let idx = 0, n = 0;
while ((idx = s.indexOf('onToggleAttachments', idx)) !== -1 && n < 5) {
  console.log('\n@', idx, s.slice(idx - 100, idx + 150));
  idx += 10; n++;
}
