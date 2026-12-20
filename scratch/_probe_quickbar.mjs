import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');

function around(needle, before = 100, after = 200) {
  const i = s.indexOf(needle);
  console.log('\n###', needle, i);
  if (i >= 0) console.log(s.slice(i - before, i + after));
}

around('label:"Ayuda"');
around('quick-replies-scroll');
around('onToggleAttachments:');
around('bg-[#161616]/[0.69] px-1.5');
around('bg-[#161616]/[0.69] pl-2');
around('Gracias por contactarnos');
around('waQuickBarOpen');
around('Ocultar respuestas');

// find useState with Ayuda
const i = s.indexOf('label:"Ayuda"');
const chunk = s.slice(i - 150, i + 250);
const m = chunk.match(/\[[A-Za-z_$][\w$]*,[A-Za-z_$][\w$]*\]=x\.useState\([^\)]*Ayuda[^\)]*\)/);
console.log('\nSTATE_MATCH', m && m[0]);
