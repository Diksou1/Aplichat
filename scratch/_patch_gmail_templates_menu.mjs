import fs from 'fs';
const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
let s = fs.readFileSync(p, 'utf8');
const i = s.indexOf('Plantillas de mensajes');
console.log(s.slice(i - 200, i + 80));
if (!s.includes('open_gmail_templates')) {
  const old =
    'onClick:()=>{it(!0),rn(!1)},className:"w-full px-4 py-3 text-left text-white/90 hover:bg-[#252524] flex items-center gap-3 text-sm transition-colors",children:[n.jsx(Us,{className:"w-5 h-5 text-white/70"}),"Plantillas de mensajes"]';
  const neu =
    'onClick:()=>{rn(!1);try{window.dispatchEvent(new CustomEvent("open_gmail_templates"))}catch(e){}},className:"w-full px-4 py-3 text-left text-white/90 hover:bg-[#252524] flex items-center gap-3 text-sm transition-colors",children:[n.jsx(Us,{className:"w-5 h-5 text-white/70"}),"Plantillas de mensajes"]';
  if (!s.includes(old)) {
    console.error('OLD NOT FOUND');
    process.exit(1);
  }
  s = s.split(old).join(neu);
  fs.writeFileSync(p, s);
  console.log('patched ok');
} else {
  console.log('already patched');
}
