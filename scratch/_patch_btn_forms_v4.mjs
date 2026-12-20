import fs from 'fs';
import { spawnSync } from 'child_process';
import path from 'path';

const target = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
const bakSrc = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js.bak-pre-attrs';
const tmpBak = 'scratch/_catselect_base.js';

fs.copyFileSync(bakSrc, tmpBak);

function checkJs(p) {
  const r = spawnSync(process.execPath, ['--check', p], { encoding: 'utf8', maxBuffer: 2e6 });
  if (r.status === 0) return null;
  const lines = String(r.stderr || '').split(/\r?\n/).filter(Boolean);
  return (lines.find((l) => /SyntaxError|Error:/.test(l)) || lines[0] || 'fail').slice(0, 180);
}

console.log('base check', checkJs(tmpBak));

let s = fs.readFileSync(tmpBak, 'utf8');
const marker = 'children:"Botones / Opciones"';
const labelIdx = s.indexOf(marker);
const start = s.lastIndexOf('n.jsxs("div",{className:"space-y-3"', labelIdx);
const addBtn = 'children:[n.jsx(Dr,{className:"w-3 h-3"})," Añadir botón"]})]})]}';
const end = s.indexOf(addBtn, labelIdx) + addBtn.length;
if (start < 0 || end < addBtn.length) throw new Error('block not found on base');

const newBlock = fs.readFileSync('scratch/_new_botones_block.jsfrag', 'utf8');
s = s.slice(0, start) + newBlock + s.slice(end);

const btnMapOld = '.map(Me=>Me.type==="web_url"?{type:"web_url",title:Me.title.trim().slice(0,20),url:Me.value.trim()}:{type:"phone_number",title:Me.title.trim().slice(0,20),payload:Me.value.trim()})';
const btnMapNew = '.map(Me=>Me.type==="web_url"?{type:"web_url",title:Me.title.trim().slice(0,20),url:Me.value.trim()}:Me.type==="phone_number"?{type:"phone_number",title:Me.title.trim().slice(0,20),payload:Me.value.trim()}:{type:"postback",title:Me.title.trim().slice(0,20),payload:Me.value.trim()})';
if (!s.includes(btnMapOld)) throw new Error('btn map missing');
s = s.replace(btnMapOld, btnMapNew);

const qrIdx = s.indexOf('if(k==="quick_replies"){const je=h.map(Me=>Me.text.trim()).filter(Boolean).slice(0,13)');
const qrEndMarker = '}));return!u.trim()||je.length<1?null:{kind:"quick_replies"';
const qrEnd = s.indexOf(qrEndMarker, qrIdx);
if (qrIdx < 0 || qrEnd < 0) throw new Error('qr missing');
const qrNew = 'if(k==="quick_replies"){const je=h.filter(Me=>Me.text.trim()).slice(0,13).map((Me,Be)=>{var de;const Te=Me.text.trim();return{content_type:"text",title:Te.slice(0,20),payload:(((de=Me.payload)==null?void 0:de.trim())||`QR_${Be+1}_${Te.replace(/\\s+/g,"_").toUpperCase().slice(0,40)}`).slice(0,1000)}});return!u.trim()||je.length<1?null:{kind:"quick_replies"';
s = s.slice(0, qrIdx) + qrNew + s.slice(qrEnd + qrEndMarker.length);

fs.writeFileSync(target, s);
fs.writeFileSync('dist/assets/index-DwFReim7-catselect.js', s);
const err = checkJs(target);
console.log('final', err || 'OK', 'generic?', s.includes('Tarjetas Generic'));
if (err) process.exit(1);

for (const htmlPath of ['scratch/prod_deploy_popups_url/index.html', 'dist/index.html']) {
  let html = fs.readFileSync(htmlPath, 'utf8');
  html = html.replace(/index-DwFReim7-catselect\.js\?v=\d+/g, 'index-DwFReim7-catselect.js?v=1788771800004');
  fs.writeFileSync(htmlPath, html);
}
console.log('deploy files ready');
