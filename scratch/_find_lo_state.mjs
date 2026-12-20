import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
const tabClick = 'onClick:()=>o("chats")';
const pos = s.indexOf(tabClick);
console.log('tabClick', pos);
const before = s.slice(Math.max(0, pos - 50000), pos);
const hits = [...before.matchAll(/\[l,o\]=x\.useState\(([^)]*)\)/g)];
console.log('l,o useState', hits.slice(-5).map((h) => h[0]));
const hits2 = [...before.matchAll(/\[l,o\]=x\.useState/g)];
console.log('count', hits2.length, 'last', hits2.at(-1)?.index);
if (hits2.length) {
  const li = before.lastIndexOf('[l,o]=x.useState');
  console.log(before.slice(li, li + 200));
}
// chat_open_state_changed in App?
console.log('chat_open in file near end app', s.includes('chat_open_state_changed'));
