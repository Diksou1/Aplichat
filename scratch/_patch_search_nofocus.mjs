import fs from 'fs';

const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
let s = fs.readFileSync(p, 'utf8');

const old =
  'n.jsx("input",{type:"text",placeholder:wt?"Buscar correo o remitente":"Busca un chat o inicia uno nuevo",className:`bg-transparent text-sm outline-none w-full ${wt?"text-[#202124] placeholder-[#5f6368]":"text-white placeholder-white/50"}`,value:y,onChange:b=>j(b.target.value)})';

if (!s.includes(old)) {
  const i = s.indexOf('Busca un chat o inicia uno nuevo');
  console.log('OLD NOT FOUND near', i);
  console.log(s.slice(i - 300, i + 250));
  process.exit(1);
}

const neu =
  'n.jsx("input",{type:"text","data-apli-chat-search":"1",readOnly:!0,inputMode:"none",autoComplete:"off",autoCorrect:"off",autoCapitalize:"off",spellCheck:!1,placeholder:wt?"Buscar correo o remitente":"Busca un chat o inicia uno nuevo",className:`bg-transparent text-sm outline-none w-full ${wt?"text-[#202124] placeholder-[#5f6368]":"text-white placeholder-white/50"}`,value:y,onChange:b=>j(b.target.value),onTouchStart:b=>{b.currentTarget.readOnly=!1;b.currentTarget.inputMode="search"},onMouseDown:b=>{b.currentTarget.readOnly=!1;b.currentTarget.inputMode="search"},onFocus:b=>{if(b.currentTarget.readOnly){try{b.currentTarget.blur()}catch(e){}}},onBlur:b=>{if(!String(b.currentTarget.value||"").trim()){b.currentTarget.readOnly=!0;b.currentTarget.inputMode="none"}}})';

s = s.split(old).join(neu);
fs.writeFileSync(p, s);
console.log('patched search input', s.includes('data-apli-chat-search'));
