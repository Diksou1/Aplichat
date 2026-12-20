import fs from 'fs';
const files = [
  'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js',
  'scratch/prod_deploy_popups_url/assets/index-DwFReim7.js',
];
for (const p of files) {
  const s = fs.readFileSync(p, 'utf8');
  const ids = [...s.matchAll(/79455911942-[a-z0-9]+\.apps\.googleusercontent\.com/g)].map((m) => m[0]);
  console.log(p, [...new Set(ids)]);
  const idx = s.indexOf('google-login');
  if (idx >= 0) console.log('context:', s.slice(Math.max(0, idx - 200), idx + 400));
}
