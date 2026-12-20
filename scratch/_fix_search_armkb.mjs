import fs from 'fs';

const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
let s = fs.readFileSync(p, 'utf8');

const OLD =
  'n.jsx("input",{type:"text",placeholder:wt?"Buscar correo o remitente":"Busca un chat o inicia uno nuevo",className:`bg-transparent text-sm outline-none w-full ${wt?"text-[#202124] placeholder-[#5f6368]":"text-white placeholder-white/50"}`,value:y,onChange:b=>j(b.target.value)})';

if (!s.includes(OLD)) {
  console.error('OLD input not found');
  const i = s.indexOf('Busca un chat o inicia uno nuevo');
  console.log(s.slice(i - 200, i + 350));
  process.exit(1);
}

const NEW =
  'n.jsx("input",{type:"text",placeholder:wt?"Buscar correo o remitente":"Busca un chat o inicia uno nuevo",className:`bg-transparent text-sm outline-none w-full ${wt?"text-[#202124] placeholder-[#5f6368]":"text-white placeholder-white/50"}`,value:y,onChange:b=>j(b.target.value),onMouseDown:()=>{try{window.__apliArmKb&&window.__apliArmKb()}catch{}},onTouchStart:()=>{try{window.__apliArmKb&&window.__apliArmKb()}catch{}},onFocus:()=>{try{window.__apliArmKb&&window.__apliArmKb()}catch{}}})';

s = s.replace(OLD, NEW);
fs.writeFileSync(p, s);
console.log('Patched search input armKb', s.includes('__apliArmKb&&window.__apliArmKb'));
