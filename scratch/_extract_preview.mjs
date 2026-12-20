import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
const start = s.indexOf('(fe||K||re)&&u.trim()&&n.jsxs("div",{className:"pt-6 border-t');
const end = s.indexOf('n.jsxs("div",{className:"space-y-4 pt-4 border-t border-white/5",children:[n.jsx("label"', start);
console.log({ start, end, len: end - start });
fs.writeFileSync('scratch/_old_preview_block.txt', s.slice(start, end));
console.log('tail', JSON.stringify(s.slice(end - 40, end + 20)));
