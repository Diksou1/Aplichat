import fs from 'fs';

const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
let s = fs.readFileSync(p, 'utf8');
const old =
  'onClick:()=>{o&&jr(!0)},title:o?"Redactar respuesta":"Selecciona un correo"';
const neu =
  'onClick:()=>{try{window.dispatchEvent(new CustomEvent("open_gmail_compose",{detail:o&&(o.email||o.phone)?{toEmail:String(o.email||o.phone||"").replace(/^email:/i,""),name:o.name,userId:o.id}:{}}))}catch(e){}},title:"Redactar correo"';
if (!s.includes(old)) {
  console.error('OLD NOT FOUND');
  process.exit(1);
}
s = s.replace(old, neu);
fs.writeFileSync(p, s);
console.log('patched ok', s.includes('open_gmail_compose'));
