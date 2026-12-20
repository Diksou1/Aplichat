import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
// find handleSend / Hr success merge for poll
const needles = ['ce.message', 'messengerTemplate', 'type:"poll"', 'button:', 'success:true'];
const i = s.indexOf('async function Hr') >= 0 ? s.indexOf('async function Hr') : s.indexOf('Hr=async');
console.log('Hr idx', s.indexOf('const Hr='), s.indexOf('Hr=async'), s.indexOf('function Hr'));
// search around messages/send response handling
let idx = 0, c = 0;
while ((idx = s.indexOf('/messages/send', idx)) >= 0 && c < 8) {
  console.log('\n=== /messages/send @', idx);
  console.log(s.slice(idx, idx + 900));
  idx += 20;
  c++;
}
