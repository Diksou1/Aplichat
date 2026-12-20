import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
const needle = '):n.jsx(AP,{syncValue:f,draftRef:p,onBlurSync:lg,onSendHuman:Sd,onStartRecording:$m,onToggleEmoji:og,onToggleAttachments:cg,attachmentButtonRefDesktop:ss,attachmentButtonRefMobile:bl},m)}';
console.log('exact AP', s.includes(needle));
const i = s.indexOf('n.jsx(AP,{syncValue:');
console.log('AP call', i);
if (i > 0) console.log(s.slice(i - 5, i + 280));
// Oi icon
console.log('Oi jsx', s.includes('n.jsx(Oi,'));
console.log('has Oi=', /\bOi=/.test(s) || s.includes(',Oi,'));
