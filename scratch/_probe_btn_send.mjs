import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');

function dump(label, needle, before = 200, after = 900) {
  let i = 0;
  let c = 0;
  const out = [];
  while ((i = s.indexOf(needle, i)) !== -1 && c < 3) {
    out.push(`\n### ${label} #${c} @${i}\n` + s.slice(Math.max(0, i - before), i + after));
    i += needle.length;
    c++;
  }
  return out.join('\n');
}

const parts = [
  dump('poll-gate', 'T==="poll"&&', 120, 1400),
  dump('ig-route', 'ce==="instagram"', 80, 700),
  dump('wa-route', 'ce==="whatsapp"', 80, 700),
  dump('ig-template-build', 'instagramTemplate:', 80, 400),
  dump('send-body', 'messengerTemplate:', 80, 500),
];
fs.writeFileSync('scratch/_btn_send_snip.txt', parts.join('\n\n====\n'));
console.log('ok bytes', fs.statSync('scratch/_btn_send_snip.txt').size);
