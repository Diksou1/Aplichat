/**
 * Buscador: botón → input SIN autoFocus (ghost click no abre teclado).
 * Solo al tocar el input se llama __apliArmKb.
 */
import fs from 'fs';

const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
let s = fs.readFileSync(p, 'utf8');

const markers = ['yArm?n.jsx("input"', 'yArm?n.jsx("input"'];
const i = s.indexOf('yArm?n.jsx("input"');
if (i < 0) {
  console.error('yArm block missing');
  process.exit(1);
}
// Find end of ternary: children:wt?..."..."})
const start = i;
let end = s.indexOf('children:wt?"Buscar correo o remitente":"Busca un chat o inicia uno nuevo"})', start);
if (end < 0) {
  console.error('end missing');
  console.log(s.slice(start, start + 600));
  process.exit(1);
}
end = s.indexOf('})', end) + 2;

const neu =
  'yArm?n.jsx("input",{type:"search",key:"apli-chat-search",autoComplete:"off",autoCorrect:"off",autoCapitalize:"off",spellCheck:!1,enterKeyHint:"search",placeholder:wt?"Buscar correo o remitente":"Busca un chat o inicia uno nuevo",className:`bg-transparent text-sm outline-none w-full ${wt?"text-[#202124] placeholder-[#5f6368]":"text-white placeholder-white/50"}`,value:y,onChange:b=>j(b.target.value),onTouchStart:()=>{window.__apliArmKb&&window.__apliArmKb()},onMouseDown:()=>{window.__apliArmKb&&window.__apliArmKb()},onBlur:()=>{y||(jArm(!1),window.__apliDisarmKb&&window.__apliDisarmKb())}}):n.jsx("button",{type:"button",className:`bg-transparent text-sm text-left outline-none w-full cursor-text ${wt?"text-[#5f6368]":"text-white/50"}`,onClick:b=>{if(peKb)return;b.preventDefault();jArm(!0)},children:wt?"Buscar correo o remitente":"Busca un chat o inicia uno nuevo"})';

s = s.slice(0, start) + neu + s.slice(end);

const oldEff =
  'x.useEffect(()=>{jArm(!1),j(""),setPeKb(!0);const _t=window.setTimeout(()=>setPeKb(!1),1200);return()=>window.clearTimeout(_t)},[et])';
const neuEff =
  'x.useEffect(()=>{jArm(!1),j(""),setPeKb(!0);try{window.__apliDisarmKb&&window.__apliDisarmKb()}catch(e){}const _t=window.setTimeout(()=>setPeKb(!1),1200);return()=>window.clearTimeout(_t)},[et])';
if (s.includes(oldEff)) s = s.replace(oldEff, neuEff);
else if (s.includes('window.__apliDisarmKb&&window.__apliDisarmKb()')) console.log('effect already disarms');
else {
  // maybe already partially patched
  const alt =
    'x.useEffect(()=>{jArm(!1),j(""),setPeKb(!0);try{window.__apliDisarmKb&&window.__apliDisarmKb()}catch(e){}const _t=window.setTimeout(()=>setPeKb(!1),1200);return()=>window.clearTimeout(_t)},[et])';
  if (!s.includes(alt)) console.warn('could not patch effect');
}

fs.writeFileSync(p, s);
console.log({
  hasArmTouch: s.includes('onTouchStart:()=>{window.__apliArmKb'),
  noAutoFocusInSearch: !s.slice(s.indexOf('yArm?n.jsx'), s.indexOf('yArm?n.jsx') + 500).includes('autoFocus'),
});
