import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');

// Zc is EmojiInput-like - find focus on message-input
const mi = s.indexOf('message-input');
console.log('message-input ctx', s.slice(mi - 100, mi + 400));

// placeCaret / .focus near contentEditable
let idx = 0, c = 0;
while ((idx = s.indexOf('contentEditable:!0', idx)) !== -1 && c < 3) {
  console.log('\n--- contentEditable', c, s.slice(idx - 80, idx + 200));
  idx++;
  c++;
}

// Look for auto select first user on mobile
const needles = ['initialSelection', 'xe.current', 'setSelected', 'o&&!xe', 'md:flex'];
for (const n of needles) {
  const i = s.indexOf(n);
  console.log(n, i);
}
