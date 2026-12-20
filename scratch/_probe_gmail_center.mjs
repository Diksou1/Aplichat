import fs from 'fs';
const j = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js','utf8');
// Find email empty pane - looks for bot profile display
for (const k of ['tu cuenta','Sin cuenta','bg-[#c2e7ff]','rounded-2xl bg-[#c2e7ff]','text-[#EA4335]','Gmail Api','networkLabel']) {
  let i = 0, n = 0;
  while ((i = j.indexOf(k, i)) !== -1 && n < 2) {
    console.log('\n', k, i);
    console.log(j.slice(i-100, i+250).replace(/\n/g,' '));
    i += k.length; n++;
  }
}
