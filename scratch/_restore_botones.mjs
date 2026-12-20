import fs from 'fs';

const path = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
let s = fs.readFileSync(path, 'utf8');
const oldBlock = fs.readFileSync('scratch/_old_botones_block.txt', 'utf8');

const i = s.indexOf('Tarjetas Generic');
if (i < 0) throw new Error('patched marker missing');
const start = s.lastIndexOf('n.jsxs("div",{className:"space-y-3"', i);
const end = s.indexOf(',(fe||K||re)&&u.trim()', i);
if (start < 0 || end < 0) throw new Error('bounds missing');

// oldBlock already ends with ]})]} which includes the parent ]; the following text starts with ,(fe...
// so after restore we need oldBlock then ,(fe...
s = s.slice(0, start) + oldBlock + s.slice(end);

// Also revert QR builder if broken - check parse
try {
  new Function(s);
  console.log('restored PARSE OK', s.length);
} catch (e) {
  console.error('still bad', e.message);
  // try from bak-pre-attrs which is newer
  const bak = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js.bak-pre-attrs', 'utf8');
  try {
    new Function(bak);
    console.log('bak-pre-attrs parses', bak.includes('Messenger Kind'), bak.length);
  } catch (e2) {
    console.error('bak attrs also bad', e2.message);
  }
  const bak2 = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js.bak-pre-menu', 'utf8');
  try {
    new Function(bak2);
    console.log('bak-pre-menu parses', bak2.includes('Messenger Kind'), bak2.length);
  } catch (e3) {
    console.error('bak menu also bad', e3.message);
  }
  process.exit(1);
}

fs.writeFileSync(path, s);
console.log('restored botones to original');
