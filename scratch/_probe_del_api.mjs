import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
const keys = [
  '/api/conversations/',
  'messages?channel',
  'method:"DELETE"',
  "method:'DELETE'",
  'user_deleted',
  'chat_emptied',
  'Eliminar chat',
  '/api/users/',
];
for (const k of keys) {
  const i = s.indexOf(k);
  console.log(k, i);
  if (i >= 0) console.log(' ', s.slice(Math.max(0, i - 50), i + 140).replace(/\n/g, ' '));
}
