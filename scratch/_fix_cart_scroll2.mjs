import fs from 'fs';

const paths = [
  'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js',
  'dist/assets/index-DwFReim7-catselect.js',
];

const oldPrefix = 'n.jsx("div",{className:"flex-1 overflow-y-auto custom-scrollbar",children:';
const oldPrefixAlt = 'n.jsx("div",{className:"flex-1 min-h-0 overflow-y-auto custom-scrollbar",children:';
const newPrefix = 'n.jsxs("div",{className:"flex-1 min-h-0 overflow-y-auto custom-scrollbar",children:[';
const endTail = ']})]})})]'; // flex-col + drawer + fragment after footer

for (const p of paths) {
  if (!fs.existsSync(p)) {
    console.log('skip', p);
    continue;
  }
  let s = fs.readFileSync(p, 'utf8');
  let start = s.indexOf(oldPrefix + 'r.length===0?');
  let usedPrefix = oldPrefix;
  if (start < 0) {
    start = s.indexOf(oldPrefixAlt + 'r.length===0?');
    usedPrefix = oldPrefixAlt;
  }
  if (start < 0) {
    // already patched?
    if (s.includes(newPrefix + 'r.length===0?')) {
      console.log(p, 'already patched');
      continue;
    }
    console.error(p, 'start not found');
    continue;
  }

  const splitRel = s.indexOf('}),r.length>0&&n.jsxs("div",{className:"border-t p-6 space-y-4"', start);
  if (splitRel < 0) {
    console.error(p, 'split not found');
    continue;
  }

  const conecta = s.indexOf('Conecta WhatsApp u otra red en el CRM para recibir pedidos aquí."})]})', splitRel);
  if (conecta < 0) {
    console.error(p, 'conecta close not found');
    continue;
  }
  // Footer expression ends after first `]})` following the p close
  const footerEnd = conecta + 'Conecta WhatsApp u otra red en el CRM para recibir pedidos aquí."})]})'.length;
  // Next should be `]})})]` for parents
  const after = s.slice(footerEnd, footerEnd + 20);
  if (!after.startsWith(']})})]')) {
    console.error(p, 'unexpected after footer', after);
    continue;
  }

  const inner = s.slice(start + usedPrefix.length, splitRel);
  const footer = s.slice(splitRel + 3, footerEnd); // skip `}),`
  const neu = newPrefix + inner + ',' + footer + ']})' + ']})})]';

  const oldBlock = s.slice(start, footerEnd + ']})})]'.length);
  s = s.slice(0, start) + neu + s.slice(start + oldBlock.length);
  fs.writeFileSync(p, s);
  console.log(p, 'OK', s.includes(newPrefix));
}
