import fs from 'fs';

const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
const s = fs.readFileSync(p, 'utf8');

const ju = s.indexOf('ju=e.filter');
console.log('ju filter full:');
console.log(s.slice(ju, ju + 500));

// Where is ju used after definition?
const after = s.slice(ju, ju + 80000);
const juUses = [];
const re = /\bju\b/g;
let m;
while ((m = re.exec(after)) && juUses.length < 25) {
  juUses.push({
    abs: ju + m.index,
    ctx: after.slice(Math.max(0, m.index - 30), m.index + 50).replace(/\n/g, ' '),
  });
}
console.log('\nju uses:');
juUses.forEach((h) => console.log(h.abs, h.ctx));

// Gmail CSS search related
const cssFiles = [
  'scratch/prod_deploy_popups_url/chat-width-lock.css',
  'scratch/prod_deploy_popups_url/bubble-hard-cap.css',
  'scratch/prod_deploy_popups_url/instagram-chat-bubbles.css',
];
for (const f of cssFiles) {
  try {
    const c = fs.readFileSync(f, 'utf8');
    if (/gmail|buscar|search|pointer/i.test(c)) {
      console.log('\n===', f, '===');
      const lines = c.split('\n').filter((l) => /gmail|buscar|search|pointer|input/i.test(l));
      lines.slice(0, 40).forEach((l) => console.log(l));
    }
  } catch {}
}

// index.html gmail styles
const html = fs.readFileSync('scratch/prod_deploy_popups_url/index.html', 'utf8');
const gmailIdx = html.indexOf('gmail');
console.log('\ngmail in html count', (html.match(/gmail/gi) || []).length);
// extract gmail-shell related style blocks
const styleMatch = html.match(/\.gmail-shell[\s\S]{0,3000}/);
if (styleMatch) console.log('\ngmail-shell css snippet:\n', styleMatch[0].slice(0, 2000));
