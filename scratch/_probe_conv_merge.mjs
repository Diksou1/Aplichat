import fs from 'fs';
const j = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js','utf8');

// Find how conversations poll merges messages into state `e` / setConversations
const needles = [
  'messages:b.messages',
  'messages:T.messages',
  'prev.map',
  'messageCount',
  'setConversations',
  'lastMessage',
  '...b,',
  'messages:ce',
];

// Search for merge pattern near conversations fetch
let i = j.indexOf('/conversations');
console.log('first /conversations', i);
// find several
i = 0; let n = 0;
while ((i = j.indexOf('conversations?', i)) !== -1 && n < 5) {
  console.log('\n====', i);
  console.log(j.slice(i-200, i+1200).replace(/\n/g,' '));
  i += 10; n++;
}

// Also channel=email conversations
i = j.indexOf('channel=${');
n = 0;
while ((i = j.indexOf('channel=', i)) !== -1 && n < 8) {
  const snip = j.slice(i, i+80);
  if (snip.includes('email') || snip.includes('et') || snip.includes('encode')) {
    console.log('\nchannel=', i, j.slice(Math.max(0,i-100), i+200).replace(/\n/g,' '));
    n++;
  }
  i += 8;
}
