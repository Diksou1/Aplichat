import fs from 'fs';
const j = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js','utf8');

// Find menus near wt? for gmail
const markers = ['wt&&n.jsxs("button"', 'wt?n.jsxs("button"', 'rn(!1)},className:"w-full px-4 py-3', 'showHeaderMenu', 'Cerrar sesión'];
for (const m of ['Cerrar sesión','Cerrar sesi']) {
  let i = 0, n = 0;
  while ((i = j.indexOf(m, i)) !== -1 && n < 5) {
    console.log('\n====', m, i);
    console.log(j.slice(i-1200, i+200).replace(/\n/g,' ').slice(0,1400));
    i += m.length; n++;
  }
}
