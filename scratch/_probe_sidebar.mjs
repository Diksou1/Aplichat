import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
const i = s.indexOf('isActive');
// find SidebarItem definition
const markers = ['SidebarItem', 'isActive?', 'label:"Chats"', 'Envío Masivo', 'Recordatorios'];
for (const m of markers) {
  let idx = 0, c = 0;
  while ((idx = s.indexOf(m, idx)) >= 0 && c < 3) {
    if (m === 'isActive?' || m.includes('Recordatorios') || m === 'SidebarItem') {
      console.log(m, idx, s.slice(idx, idx + 200).replace(/\n/g,' ').slice(0,200));
    }
    idx += m.length; c++;
  }
}
const j = s.indexOf('label:e,isActive:t');
console.log('label pattern', j);
const k = s.indexOf('isActive:t,onClick');
console.log('isActive pattern', s.slice(k, k+400));
