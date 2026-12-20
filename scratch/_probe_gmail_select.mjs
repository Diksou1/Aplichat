import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');

// Find delete conversation / Me( function
for (const m of ['Eliminar chat', 'Me=x.useCallback', 'function Me', 'Me(T.id)', '/conversations/', 'deleteConversation', 'gmail-mail-check', 'He(null),Me(']) {
  const i = s.indexOf(m);
  console.log(m, i);
  if (i >= 0 && m !== 'gmail-mail-check') console.log(s.slice(Math.max(0,i-80), i+200).replace(/\n/g,' ').slice(0,280));
}

const row = s.indexOf('gmail-mail-row');
console.log('\nROW\n', s.slice(row - 200, row + 900));
