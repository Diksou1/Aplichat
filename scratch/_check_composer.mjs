import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
console.log({
  yArm: s.includes('yArm?n.jsx'),
  jArm: s.includes('jArm(!0)'),
  peKb: s.includes('pointerEvents:"none"'),
  apliSearch: s.includes('apli-chat-search'),
});
const i = s.indexOf('yArm?n.jsx');
console.log('search patch:', i >= 0 ? s.slice(i, i + 400) : 'MISSING');

// message input focus patterns
const needles = ['message-input', 'contentEditable:!0', 'data-placeholder', '.focus()'];
for (const n of needles) console.log(n, (s.split(n).length - 1));
