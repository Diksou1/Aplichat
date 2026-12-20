import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js','utf8');
// showHeaderMenu rn, showBusinessPanel Ge - find useState declarations nearby
const idx = s.indexOf('Hn&&n.jsxs');
const chunk = s.slice(idx - 3000, idx);
const matches = [...chunk.matchAll(/\[([A-Za-z_$][\w$]*),([A-Za-z_$][\w$]*)\]=x\.useState/g)];
console.log('states near header menu:', matches.slice(-15).map(m => `${m[1]},${m[2]}`));
