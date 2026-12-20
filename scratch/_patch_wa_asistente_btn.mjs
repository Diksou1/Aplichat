import fs from 'fs';

const files = [
  'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js',
  'dist/assets/index-DwFReim7-catselect.js',
];

const oldStart = 'Ne=()=>{const ge="1868394237179539"';
const newNe =
  'Ne=()=>{try{sessionStorage.setItem("apli_wa_embedded_pending","1")}catch{}' +
  'const ge="https://business.facebook.com/messaging/whatsapp/onboard/"' +
  '+"?app_id=1868394237179539"' +
  '+"&config_id=1083209567507083"' +
  '+"&extras="+encodeURIComponent(JSON.stringify({version:"v4",sessionInfoVersion:"3",featureType:"whatsapp_business_app_onboarding"}))' +
  '+"&redirect_uri="+encodeURIComponent("https://apli-chats.web.app/");' +
  'window.location.assign(ge)}';

for (const file of files) {
  if (!fs.existsSync(file)) {
    console.log('skip missing', file);
    continue;
  }
  let s = fs.readFileSync(file, 'utf8');
  const i = s.indexOf(oldStart);
  if (i < 0) {
    // already patched?
    if (s.includes('config_id=1083209567507083') && s.includes('Iniciar Asistente Meta')) {
      console.log('already patched?', file);
      continue;
    }
    console.error('Ne handler not found', file);
    process.exit(1);
  }
  const end = s.indexOf(',Ve=async()', i);
  if (end < 0) {
    console.error('Ve marker not found', file);
    process.exit(1);
  }
  const old = s.slice(i, end);
  s = s.slice(0, i) + newNe + s.slice(end);
  fs.writeFileSync(file, s);
  console.log('patched', file, { oldLen: old.length, newLen: newNe.length });
}
