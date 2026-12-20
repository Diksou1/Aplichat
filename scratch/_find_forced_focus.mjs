import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
const needle = 'document.activeElement!==_&&_.focus()';
console.log('focus force count', s.split(needle).length - 1);
const i = s.indexOf(needle);
console.log(s.slice(i - 120, i + 80));

// EmojiInput component Zc - onFocus O
const j = s.indexOf('className:`message-input');
console.log('msg input', s.slice(j - 200, j + 100));
