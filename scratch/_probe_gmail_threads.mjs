import fs from 'fs';
const j = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js','utf8');

// Find function that builds email list rows from conversations/messages
const markers = ['__sin_asunto__', 'emailThreadId', 'hp(', 'px(', 'Yh(', 'ec(', 'normalizeSubject'];
for (const m of markers) {
  let i = j.indexOf(m);
  console.log('\n====', m, i);
  if (i>=0) console.log(j.slice(Math.max(0,i-300), i+800).replace(/\n/g,' '));
}

// Look for flatten of messages into inbox rows
const flatHints = ['flatMap', '.messages||[]', 'last_message', 'lastMessage', 'snippet:'];
for (const m of flatHints) {
  let count = 0, i = 0;
  while ((i = j.indexOf(m, i)) !== -1 && count < 2) {
    if (m === 'flatMap' || j.slice(i-100,i+100).includes('email') || j.slice(i-100,i+100).includes('wt')) {
      console.log('\n--', m, i);
      console.log(j.slice(Math.max(0,i-150), i+350).replace(/\n/g,' '));
      count++;
    }
    i += m.length;
  }
}
