import fs from 'fs';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const acorn = require('./_acorn_tmp/node_modules/acorn');

const file = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
let s = fs.readFileSync(file, 'utf8');

const oldGeneric =
  'if(k==="generic_template"){const je=$.filter(Me=>Me.title.trim()).slice(0,10).map(Me=>({title:Me.title.trim(),...Me.subtitle.trim()?{subtitle:Me.subtitle.trim()}:{},...Me.imageUrl.trim()?{image_url:Me.imageUrl.trim()}:{},buttons:[...Me.buttonPayload.trim()?[{type:"postback",title:(Me.buttonTitle.trim()||"Seleccionar").slice(0,20),payload:Me.buttonPayload.trim()}]:[],...Me.buttonUrl.trim()?[{type:"web_url",title:(Me.buttonTitle.trim()||"Ver más").slice(0,20),url:Me.buttonUrl.trim()}]:[]]}));return je.length<1?null:{kind:"generic_template",payload:{messaging_type:"RESPONSE",message:{attachment:{type:"template",payload:{template_type:"generic",elements:je}}}}}}';

const newGeneric =
  'if(k==="generic_template"){const je=$.filter(Me=>Me.title.trim()).slice(0,10).map(Me=>{const Te=Me.title.trim();const Be=(Me.buttonTitle.trim()||Te||"Seleccionar").slice(0,20);const de=[];Me.buttonPayload.trim()&&de.push({type:"postback",title:Be,payload:Me.buttonPayload.trim()});Me.buttonUrl.trim()&&de.push({type:"web_url",title:Be,url:Me.buttonUrl.trim().startsWith("http")?Me.buttonUrl.trim():`https://${Me.buttonUrl.trim()}`});de.length<1&&de.push({type:"postback",title:Be,payload:`CARD_${Te.replace(/\\s+/g,"_").toUpperCase().slice(0,40)}`});return{title:Te,...Me.subtitle.trim()?{subtitle:Me.subtitle.trim()}:{},...Me.imageUrl.trim()?{image_url:Me.imageUrl.trim()}:{},buttons:de.slice(0,3)}});return je.length<1?null:{kind:"generic_template",payload:{messaging_type:"RESPONSE",message:{attachment:{type:"template",payload:{template_type:"generic",elements:je}}}}}}';

if (!s.includes(oldGeneric)) {
  console.error('old generic builder not found');
  // show nearby
  const i = s.indexOf('if(k==="generic_template")');
  console.log(s.slice(i, i + 500));
  process.exit(1);
}

s = s.replace(oldGeneric, newGeneric);

try {
  acorn.parse(s, { ecmaVersion: 'latest', sourceType: 'module' });
  console.log('ACORN OK');
} catch (e) {
  console.error('ACORN FAIL', e.message);
  process.exit(1);
}

fs.writeFileSync(file, s);
fs.writeFileSync('dist/assets/index-DwFReim7-catselect.js', s);
for (const p of ['scratch/prod_deploy_popups_url/index.html', 'dist/index.html']) {
  let h = fs.readFileSync(p, 'utf8');
  h = h.replace(/index-DwFReim7-catselect\.js\?v=\d+/g, 'index-DwFReim7-catselect.js?v=1788775000009');
  fs.writeFileSync(p, h);
}
console.log('frontend patched');
