import fs from 'fs';
const j = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js','utf8');

// Extract U5 function
const u5 = j.indexOf('function U5(');
console.log('U5 at', u5);
console.log(j.slice(u5, u5+2000));

// cP and uP
const cp = j.indexOf('function cP(');
console.log('\n\n==== cP ====');
console.log(j.slice(cp, cp+1500));

// How ju gets messages - search ju=
let i = 0, n = 0;
console.log('\n\n==== ju assigns ====');
while ((i = j.indexOf('ju=', i)) !== -1 && n < 15) {
  const snip = j.slice(Math.max(0,i-80), i+250).replace(/\n/g,' ');
  console.log(i, snip);
  i += 3; n++;
}

// conversations merge messages
const markers = ['lastMessage', 'last_message', 'messages:[(', 'messages:[', '.messages=','messages:T'];
for (const m of ['messages:[]', 'messages:r', 'messages:a', 'lastMessage', 'mapConversations', 'setConversations']) {
  // skip
}
