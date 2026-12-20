import fs from 'fs';

const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');

// Find ButtonCreator-like component: starts near "Crear Botón" h2 and messenger kind select
const start = s.indexOf('children:"Crear Botón"');
const kindIdx = s.indexOf('value:"button_template"');
const genericIdx = s.indexOf('value:"generic_template"');
const buildFn = s.indexOf('function') ; // not useful

function sliceAround(label, idx, before, after) {
  return `\n##### ${label} @${idx}\n` + s.slice(Math.max(0, idx - before), idx + after);
}

const out = [
  sliceAround('crear-boton-header', start, 200, 400),
  sliceAround('button_template option', kindIdx, 400, 800),
  sliceAround('generic_template option', genericIdx, 200, 400),
];

// Find messenger kind state and builders gt/Tt/Jt/Xe
const needles = [
  'button_template',
  'generic_template',
  'quick_replies',
  'template_type:"button"',
  'template_type:"generic"',
  'elements:[{',
  'web_url',
  'postback',
  'const gt=',
  'gt=()=>{',
  'function gt',
];

for (const n of needles) {
  let i = 0, c = 0;
  while ((i = s.indexOf(n, i)) !== -1 && c < 2) {
    // only near button creator region ~540k-570k
    if (i > 520000 && i < 580000) {
      out.push(sliceAround(n, i, 150, 600));
    }
    i += n.length;
    c++;
  }
}

// Extract the whole ButtonCreator by finding K$ is EventCreator; find poll/button component
// Look for component that has pe/ke for instagram kind and messenger kind
const mKind = s.indexOf('children:"Messenger Kind"');
const altKind = s.indexOf('children:"Tipo"');
out.push(sliceAround('Messenger Kind label', mKind, 100, 200));
out.push(sliceAround('Tipo label', s.indexOf('children:"Tipo de plantilla"'), 100, 200));
out.push(sliceAround('Tipo', s.indexOf('children:"Tipo"'), 100, 300));

fs.writeFileSync('scratch/_btn_form_snip.txt', out.join('\n\n'));
console.log('wrote', out.length, 'parts', fs.statSync('scratch/_btn_form_snip.txt').size);
