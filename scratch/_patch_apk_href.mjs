import fs from 'fs';

const files = [
  'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js',
  'dist/assets/index-DwFReim7-catselect.js',
];
const from = 'de.href="/apli-chat.apk"';
const to = 'de.href="/apli-chat.apk?v=1.5"';
for (const p of files) {
  if (!fs.existsSync(p)) {
    console.log('skip', p);
    continue;
  }
  let s = fs.readFileSync(p, 'utf8');
  const n = s.split(from).length - 1;
  if (!n) {
    console.log(p, 'already patched or missing', s.includes(to));
    continue;
  }
  s = s.split(from).join(to);
  fs.writeFileSync(p, s);
  console.log(p, 'replaced', n);
}
