import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
const i = s.indexOf('label:"CRM"');
console.log('CRM at', i);
console.log(s.slice(i - 200, i + 500));
const j = s.indexOf('label:"Chats"');
console.log('\nChats', s.slice(j - 100, j + 300));
