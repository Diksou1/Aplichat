import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
for (const k of ['"messenger_template"', 'messenger_template', 'image_url', 'template_type']) {
  let i = 0, c = 0;
  while ((i = s.indexOf(k, i)) >= 0 && c < 5) {
    if (k === 'image_url' && !s.slice(Math.max(0, i - 120), i + 80).includes('element')) {
      i += k.length;
      continue;
    }
    console.log('\n---', k, '@', i);
    console.log(s.slice(Math.max(0, i - 100), i + 280));
    i += k.length;
    c++;
  }
}
