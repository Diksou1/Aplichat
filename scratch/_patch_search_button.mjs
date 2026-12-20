/**
 * Quita el unlock por touch del buscador. El overlay V4 controla disabled/cover.
 */
import fs from 'fs';

const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
let s = fs.readFileSync(p, 'utf8');

const variants = [
  'n.jsx("input",{type:"text","data-apli-chat-search":"1",readOnly:!0,inputMode:"none",autoComplete:"off",autoCorrect:"off",autoCapitalize:"off",spellCheck:!1,placeholder:wt?"Buscar correo o remitente":"Busca un chat o inicia uno nuevo",className:`bg-transparent text-sm outline-none w-full ${wt?"text-[#202124] placeholder-[#5f6368]":"text-white placeholder-white/50"}`,value:y,onChange:b=>j(b.target.value),onTouchStart:b=>{b.currentTarget.readOnly=!1;b.currentTarget.inputMode="search"},onMouseDown:b=>{b.currentTarget.readOnly=!1;b.currentTarget.inputMode="search"},onFocus:b=>{if(b.currentTarget.readOnly){try{b.currentTarget.blur()}catch(e){}}},onBlur:b=>{if(!String(b.currentTarget.value||"").trim()){b.currentTarget.readOnly=!0;b.currentTarget.inputMode="none"}}})',
  'n.jsx("input",{type:"text",placeholder:wt?"Buscar correo o remitente":"Busca un chat o inicia uno nuevo",className:`bg-transparent text-sm outline-none w-full ${wt?"text-[#202124] placeholder-[#5f6368]":"text-white placeholder-white/50"}`,value:y,onChange:b=>j(b.target.value)})',
  'n.jsx("input",{type:"text","data-apli-chat-search":"1",disabled:!0,readOnly:!0,inputMode:"none",tabIndex:-1,autoComplete:"off",autoCorrect:"off",autoCapitalize:"off",spellCheck:!1,placeholder:wt?"Buscar correo o remitente":"Busca un chat o inicia uno nuevo",className:`bg-transparent text-sm outline-none w-full ${wt?"text-[#202124] placeholder-[#5f6368]":"text-white placeholder-white/50"}`,value:y,onChange:b=>j(b.target.value),onFocus:b=>{try{b.currentTarget.blur()}catch(e){}}})',
];

const neu =
  'n.jsx("input",{type:"text","data-apli-chat-search":"1",autoComplete:"off",autoCorrect:"off",autoCapitalize:"off",spellCheck:!1,placeholder:wt?"Buscar correo o remitente":"Busca un chat o inicia uno nuevo",className:`bg-transparent text-sm outline-none w-full pointer-events-none ${wt?"text-[#202124] placeholder-[#5f6368]":"text-white placeholder-white/50"}`,value:y,onChange:b=>j(b.target.value)})';

let found = false;
for (const v of variants) {
  if (s.includes(v)) {
    s = s.split(v).join(neu);
    found = true;
    console.log('replaced variant ok');
    break;
  }
}

if (!found) {
  const i = s.indexOf('Busca un chat o inicia uno nuevo');
  console.log('NOT FOUND, context:');
  console.log(s.slice(Math.max(0, i - 280), i + 420));
  process.exit(1);
}

fs.writeFileSync(p, s);
console.log('done', s.includes('pointer-events-none') && s.includes('data-apli-chat-search'));
