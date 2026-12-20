import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
const icons = ['menu', 'align-justify', 'panel-left', 'list'];
for (const icon of icons) {
  const i = s.indexOf(`We("${icon}"`);
  console.log(icon, i);
  if (i >= 0) console.log(s.slice(i - 40, i + 50));
}
// category section render
const g = s.indexOf('text-xl sm:text-2xl font-bold text-gray-900 mb-4 sm:mb-8 text-center');
console.log('cat h3', g);
console.log(s.slice(g - 120, g + 200));
