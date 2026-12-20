import fs from 'fs';
const j = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js','utf8');
const keys = ['wt?', 'isGmail', 'emailMode', 'gmailMode', 'channel===', 'emailSubject', 'snippet', 'lastMessage', 'Recibidos'];
for (const k of keys) {
  let i = 0, n = 0;
  while ((i = j.indexOf(k, i)) !== -1 && n < 3) {
    console.log('\n===', k, i, '===');
    console.log(j.slice(Math.max(0,i-200), i+400).replace(/\n/g,' '));
    i += k.length; n++;
  }
}

// Find ConversationList or similar filtering for email
const markers = ['channel:"email"', "channel:'email'", 'channel===\"email\"', "channel==='email'", 'c.channel', 'u.channel'];
for (const k of markers) {
  console.log(k, j.includes(k.replace(/\\/g,'')) || j.includes(k));
}
