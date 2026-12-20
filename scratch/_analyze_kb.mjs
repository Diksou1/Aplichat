import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
let idx = 0, c = 0;
while ((idx = s.indexOf('Cambiar red', idx)) !== -1 && c < 6) {
  console.log('---', c, s.slice(Math.max(0, idx - 350), idx + 250).replace(/\n/g, ' '));
  idx++;
  c++;
}
// Find network list items near brandColor / select
const needle = 'Cambiar red';
const p = s.indexOf(needle);
// look for map of channels nearby in mobile overlay - search for typical pattern
const hits = [];
let i = 0;
while ((i = s.indexOf('onClick:()=>{', i)) !== -1 && hits.length < 5) {
  const slice = s.slice(i, i + 120);
  if (/localStorage|integrationSelected|activeIntegration|setItem/.test(slice)) hits.push(slice);
  i++;
}
console.log('channel click hits', hits);
// Does bundle dispatch apli_channel_changed?
console.log('apli_channel_changed', s.includes('apli_channel_changed'));
console.log('autoFocus near search?', (() => {
  const si = s.indexOf('data-apli-chat-search');
  return s.slice(si - 200, si + 200).includes('autoFocus');
})());
// composer textarea/input at bottom
console.log('placeholder Escribe', s.includes('Escribe un mensaje') || s.includes('Escribe un'));
