import fs from 'fs';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const acorn = require('./_acorn_tmp/node_modules/acorn');

const aug28 = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7.js', 'utf8');
const cur = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
const target = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';

function findBlock(s) {
  const labelIdx = s.indexOf('children:"Botones / Opciones"') !== -1
    ? s.indexOf('children:"Botones / Opciones"')
    : s.indexOf('Tarjetas Generic');
  const start = s.lastIndexOf('n.jsxs("div",{className:"space-y-3"', labelIdx);
  const addBtn = 'children:[n.jsx(Dr,{className:"w-3 h-3"})," Añadir botón"]})]})]}';
  let end = s.indexOf(addBtn, labelIdx);
  if (end < 0) {
    // patched variants may have different last add button label
    const variants = [
      '"]," Añadir botón"]})]})]}',
      '" Añadir botón"]})]})]}',
      '" Añadir tarjeta"]})]})]}',
    ];
    // find by preview marker
    const preview = s.indexOf(',(fe||K||re)&&u.trim()', labelIdx);
    if (preview < 0) throw new Error('preview marker missing');
    // walk back: block should end with ]})] before }),(fe OR ],(fe
    end = preview;
    // include nothing of comma
    return { start, end, block: s.slice(start, end) };
  }
  end = end + addBtn.length;
  return { start, end, block: s.slice(start, end) };
}

const base = findBlock(aug28);
console.log('aug28 after', JSON.stringify(aug28.slice(base.end, base.end + 20)));
console.log('aug28 block end', JSON.stringify(base.block.slice(-40)));

// Get forms block from current: from space-y-3 through character before ,(fe||K||re)
const cLabel = cur.indexOf('Tarjetas Generic');
const cStart = cur.lastIndexOf('n.jsxs("div",{className:"space-y-3"', cLabel);
const cPreview = cur.indexOf(',(fe||K||re)&&u.trim()', cLabel);
let forms = cur.slice(cStart, cPreview);
console.log('forms end raw', JSON.stringify(forms.slice(-50)));

// Normalize ending to match aug28: must end with "]})]})]"
const wantEnd = '"]})]})]';
if (!forms.endsWith(wantEnd)) {
  // strip trailing junk until we can append correct end
  // Find last "Añadir botón"] or "Añadir tarjeta"] or "Añadir link"] or null
  const lastAdd = Math.max(
    forms.lastIndexOf('" Añadir botón"]'),
    forms.lastIndexOf('" Añadir tarjeta"]'),
    forms.lastIndexOf('" Añadir link"]'),
    forms.lastIndexOf('xe==="cta_call")?null:')
  );
  console.log('lastAdd', lastAdd);
  // From last add button jsxs, force close like original third child of space-y-3
  // Find the button's closing "]})" after lastAdd
  const btnClose = forms.indexOf('"]})', lastAdd);
  if (btnClose < 0) throw new Error('btn close missing');
  forms = forms.slice(0, btnClose + 4) + ']})]'; // "]})" + "]})]"
  console.log('forms end fixed', JSON.stringify(forms.slice(-40)));
}

if (!forms.endsWith(wantEnd)) throw new Error('still bad end ' + JSON.stringify(forms.slice(-40)));

let out = aug28.slice(0, base.start) + forms + aug28.slice(base.end);

const btnMapOld = '.map(Me=>Me.type==="web_url"?{type:"web_url",title:Me.title.trim().slice(0,20),url:Me.value.trim()}:{type:"phone_number",title:Me.title.trim().slice(0,20),payload:Me.value.trim()})';
const btnMapNew = '.map(Me=>Me.type==="web_url"?{type:"web_url",title:Me.title.trim().slice(0,20),url:Me.value.trim()}:Me.type==="phone_number"?{type:"phone_number",title:Me.title.trim().slice(0,20),payload:Me.value.trim()}:{type:"postback",title:Me.title.trim().slice(0,20),payload:Me.value.trim()})';
if (out.includes(btnMapOld)) out = out.replace(btnMapOld, btnMapNew);

try {
  acorn.parse(out, { ecmaVersion: 'latest', sourceType: 'module' });
  console.log('ACORN OK', out.length);
} catch (e) {
  console.error('FAIL', e.message, e.pos);
  console.error(JSON.stringify(out.slice(e.pos - 70, e.pos + 70)));
  process.exit(1);
}

fs.writeFileSync(target, out);
fs.writeFileSync('dist/assets/index-DwFReim7-catselect.js', out);

// cache bust
for (const htmlPath of ['scratch/prod_deploy_popups_url/index.html', 'dist/index.html']) {
  let html = fs.readFileSync(htmlPath, 'utf8');
  html = html
    .replace(/index-DwFReim7-catselect\.js\?v=\d+/g, 'index-DwFReim7-catselect.js?v=1788772800006')
    .replace(/chat-pay-url-fix\.js\?v=\d+/g, 'chat-pay-url-fix.js?v=1788772800006');
  fs.writeFileSync(htmlPath, html);
}
fs.copyFileSync(
  'scratch/prod_deploy_popups_url/assets/chat-pay-url-fix.js',
  'dist/assets/chat-pay-url-fix.js'
);
console.log('ready', { Tarjetas: out.includes('Tarjetas Generic') });
