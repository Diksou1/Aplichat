/**
 * Fix definitivo teclado móvil:
 * 1) Buscador = botón hasta click; no hay <input> en el DOM.
 * 2) Tras montar / cambiar red: pointer-events none 600ms (anti ghost-click).
 * 3) Overlay V5 renombrado (rompe caché WebView).
 */
import fs from 'fs';

const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
let s = fs.readFileSync(p, 'utf8');

const stateNeedle = '[y,j]=x.useState(""),[S,N]=x.useState("Todos")';
if (!s.includes(stateNeedle)) {
  console.error('state needle missing');
  process.exit(1);
}

// yArm = armed, jArm = setArmed, peKb = pointer lock, setPeKb = setter
const stateNew =
  '[y,j]=x.useState(""),[yArm,jArm]=x.useState(!1),[peKb,setPeKb]=x.useState(!0),[S,N]=x.useState("Todos")';
s = s.replace(stateNeedle, stateNew);

// Insert effect after the big state block — right after fe,be search for new chat query state ends
// Find: [fe,be]=x.useState(""),xe=x.useRef(!1)
const afterFe = '[fe,be]=x.useState(""),xe=x.useRef(!1)';
const effect =
  '[fe,be]=x.useState(""),xe=x.useRef(!1);x.useEffect(()=>{jArm(!1),j(""),setPeKb(!0);const _t=window.setTimeout(()=>setPeKb(!1),1200);return()=>window.clearTimeout(_t)},[et]);x.useEffect(()=>{const _t=window.setTimeout(()=>setPeKb(!1),1200);return()=>window.clearTimeout(_t)},[])';

if (!s.includes(afterFe)) {
  console.error('afterFe missing');
  process.exit(1);
}
// Only replace the one in ChatInterface (near our state) — first occurrence after stateNew
const idx = s.indexOf(stateNew);
const local = s.indexOf(afterFe, idx);
if (local < 0 || local - idx > 2500) {
  console.error('afterFe not near chat state', local, idx);
  process.exit(1);
}
s = s.slice(0, local) + effect + s.slice(local + afterFe.length);

const inputOld =
  'n.jsx("input",{type:"text","data-apli-chat-search":"1",autoComplete:"off",autoCorrect:"off",autoCapitalize:"off",spellCheck:!1,placeholder:wt?"Buscar correo o remitente":"Busca un chat o inicia uno nuevo",className:`bg-transparent text-sm outline-none w-full pointer-events-none ${wt?"text-[#202124] placeholder-[#5f6368]":"text-white placeholder-white/50"}`,value:y,onChange:b=>j(b.target.value)})';

const inputNew =
  'yArm?n.jsx("input",{type:"search",key:"apli-chat-search",autoComplete:"off",autoCorrect:"off",autoCapitalize:"off",spellCheck:!1,enterKeyHint:"search",placeholder:wt?"Buscar correo o remitente":"Busca un chat o inicia uno nuevo",className:`bg-transparent text-sm outline-none w-full ${wt?"text-[#202124] placeholder-[#5f6368]":"text-white placeholder-white/50"}`,value:y,autoFocus:!0,onChange:b=>j(b.target.value),onBlur:()=>{y||jArm(!1)}}):n.jsx("button",{type:"button",className:`bg-transparent text-sm text-left outline-none w-full cursor-text ${wt?"text-[#5f6368]":"text-white/50"}`,onClick:b=>{if(peKb)return;b.preventDefault();jArm(!0)},children:wt?"Buscar correo o remitente":"Busca un chat o inicia uno nuevo"})';

if (!s.includes(inputOld)) {
  console.error('input old missing');
  const i = s.indexOf('Busca un chat o inicia uno nuevo');
  console.log(s.slice(i - 220, i + 280));
  process.exit(1);
}
s = s.replace(inputOld, inputNew);

// Wrap search container with pointer-events lock
const wrapOld =
  'n.jsxs("div",{className:`${wt?"bg-[#eaf1fb] rounded-full focus-within:bg-white focus-within:shadow-[0_1px_1px_0_rgba(65,69,73,0.3),0_1px_3px_1px_rgba(65,69,73,0.15)]":"bg-[#1a1a1a] rounded-xl focus-within:bg-[#252524] focus-within:border-[#00ff00]/30"} ${wt?"":"rounded-xl"} flex items-center px-4 py-2.5 transition-colors border border-transparent`,children:[n.jsx(ja,{className:`w-4 h-4 mr-4 ${wt?"text-[#5f6368]":"text-white/70"}`}),';

const wrapNew =
  'n.jsxs("div",{className:`${wt?"bg-[#eaf1fb] rounded-full focus-within:bg-white focus-within:shadow-[0_1px_1px_0_rgba(65,69,73,0.3),0_1px_3px_1px_rgba(65,69,73,0.15)]":"bg-[#1a1a1a] rounded-xl focus-within:bg-[#252524] focus-within:border-[#00ff00]/30"} ${wt?"":"rounded-xl"} flex items-center px-4 py-2.5 transition-colors border border-transparent`,style:peKb?{pointerEvents:"none"}:void 0,children:[n.jsx(ja,{className:`w-4 h-4 mr-4 ${wt?"text-[#5f6368]":"text-white/70"}`}),';

if (!s.includes(wrapOld)) {
  console.error('wrap old missing');
  process.exit(1);
}
s = s.replace(wrapOld, wrapNew);

fs.writeFileSync(p, s);
console.log('OK', {
  yArm: s.includes('[yArm,jArm]=x.useState(!1)'),
  peKb: s.includes('[peKb,setPeKb]'),
  effect: s.includes('setPeKb(!0)'),
  button: s.includes('jArm(!0)'),
  noPermanentInput: !s.includes('data-apli-chat-search":"1",autoComplete'),
});
