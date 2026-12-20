import fs from 'fs';
const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
let s = fs.readFileSync(p, 'utf8');
const old = 'flex-1 overflow-y-auto z-10 custom-scrollbar relative transition-opacity duration-150 wa-bg-mobile';
const neu = 'flex-1 overflow-y-auto overflow-x-hidden z-10 custom-scrollbar relative transition-opacity duration-150 wa-bg-mobile min-w-0';
if (!s.includes(old)) {
  console.error('msg scroll class not found');
  process.exit(1);
}
s = s.split(old).join(neu);
fs.writeFileSync(p, s);
console.log('msg container patched', s.includes('overflow-x-hidden z-10 custom-scrollbar'));

let html = fs.readFileSync('scratch/prod_deploy_popups_url/index.html', 'utf8');
html = html.replace(/index-DwFReim7-catselect\.js\?v=[0-9]+/, 'index-DwFReim7-catselect.js?v=1788784500001');
fs.writeFileSync('scratch/prod_deploy_popups_url/index.html', html);
console.log('cache bumped');
