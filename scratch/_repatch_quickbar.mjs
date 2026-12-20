import fs from 'fs';

const file = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
let s = fs.readFileSync(file, 'utf8');

if (s.includes('waQuickBarOpen')) {
  console.log('Already patched');
  process.exit(0);
}

// Find quick replies default state (label Ayuda)
const ayudaIdx = s.indexOf('label:"Ayuda"');
if (ayudaIdx < 0) throw new Error('Ayuda quick reply not found');
// Find the useState that contains it
const stateStart = s.lastIndexOf('[', ayudaIdx);
// Better: match known pattern variants
const statePatterns = [
  '[pt,nr]=x.useState([{id:"1",label:"Ayuda",message:"¿En qué podemos ayudarte?"},{id:"2",label:"Gracias",message:"Gracias por contactarnos."}])',
  // minified may use different var names — discover
];

let stateNeedle = null;
for (const p of statePatterns) {
  if (s.includes(p)) {
    stateNeedle = p;
    break;
  }
}

if (!stateNeedle) {
  // Discover: look around Ayuda
  const snip = s.slice(ayudaIdx - 80, ayudaIdx + 200);
  console.log('SNIP_AROUND_AYUDA', snip);
  const m = s.slice(Math.max(0, ayudaIdx - 120), ayudaIdx + 220).match(/\[[A-Za-z_$][\w$]*,[A-Za-z_$][\w$]*\]=x\.useState\(\[\{id:"1",label:"Ayuda"[\s\S]*?\}\]\)/);
  if (!m) throw new Error('could not discover quick replies state');
  stateNeedle = m[0];
  console.log('DISCOVERED_STATE', stateNeedle.slice(0, 120));
}

const stateVars = stateNeedle.match(/^\[([A-Za-z_$][\w$]*),([A-Za-z_$][\w$]*)\]/);
s = s.replace(stateNeedle, stateNeedle + ',[waQuickBarOpen,waSetQuickBarOpen]=x.useState(!0)');

// Quick bar wrapper: find the div that contains quick replies scroll / AYUDA buttons area
// Original patch replaced leading comma+jsx with waQuickBarOpen&&
const barPatterns = [
  ',"  ",n.jsx("div",{className:"bg-[#161616]/[0.69] px-1.5 sm:px-4 py-2 border-t border-[#1a1a1a] text-[11px] text-white/70 z-10 font-bold overflow-hidden"',
  ',n.jsx("div",{className:"bg-[#161616]/[0.69] px-1.5 sm:px-4 py-2 border-t border-[#1a1a1a] text-[11px] text-white/70 z-10 font-bold overflow-hidden"',
  ',n.jsx("div",{className:"bg-[#161616]/[0.69] pl-2 sm:pl-4 pr-2 sm:pr-0 py-2 border-t',
  'n.jsx("div",{className:"bg-[#161616]/[0.69] pl-2 sm:pl-4 pr-2 sm:pr-0 py-2 border-t',
  'n.jsx("div",{className:"bg-[#161616]/[0.69] px-1.5 sm:px-4 py-2 border-t',
];

let barHit = null;
for (const p of barPatterns) {
  const i = s.indexOf(p);
  if (i >= 0) {
    barHit = { p, i };
    break;
  }
}

if (!barHit) {
  // search for quick-replies-scroll class
  const qi = s.indexOf('quick-replies-scroll');
  console.log('quick-replies-scroll', qi);
  if (qi > 0) console.log(s.slice(qi - 250, qi + 80));
  throw new Error('quick bar div not found');
}

console.log('BAR_HIT', barHit.p.slice(0, 80), 'at', barHit.i);

// Wrap: if pattern starts with comma, replace `,n.jsx("div"` with `,waQuickBarOpen&&n.jsx("div"`
// if starts with n.jsx, need to find preceding comma context
if (barHit.p.startsWith(',')) {
  s = s.replace(barHit.p, ',' + 'waQuickBarOpen&&' + barHit.p.slice(1));
} else {
  s = s.replace(barHit.p, 'waQuickBarOpen&&' + barHit.p);
}

// Toggle button near message input component AP / similar
// Find Oi chevron usage near input - look for onToggleAttachments pattern from original
const apPatterns = [
  '):n.jsx(AP,{syncValue:f,draftRef:p,onBlurSync:lg,onSendHuman:Sd,onStartRecording:$m,onToggleEmoji:og,onToggleAttachments:cg,attachmentButtonRefDesktop:ss,attachmentButtonRefMobile:bl},m)}',
];

let apNeedle = null;
for (const p of apPatterns) {
  if (s.includes(p)) {
    apNeedle = p;
    break;
  }
}

if (!apNeedle) {
  // Discover MessageInput-like call with onToggleAttachments
  const ti = s.indexOf('onToggleAttachments:');
  console.log('onToggleAttachments idx', ti);
  if (ti > 0) {
    console.log(s.slice(ti - 120, ti + 220));
    const chunk = s.slice(Math.max(0, ti - 200), ti + 280);
    const m = chunk.match(/\):n\.jsx\([A-Za-z_$][\w$]*,\{[^\}]*onToggleAttachments:[A-Za-z_$][\w$]*[^\}]*\},[A-Za-z_$][\w$]*\)\}/);
    // props may be nested deeply - try looser
    const m2 = chunk.match(/\):n\.jsx\(([A-Za-z_$][\w$]*),\{([\s\S]*?attachmentButtonRefMobile:[A-Za-z_$][\w$]*)\},([A-Za-z_$][\w$]*)\)\}/);
    if (m2) {
      apNeedle = m2[0];
      console.log('DISCOVERED_AP', apNeedle.slice(0, 180));
    }
  }
}

if (!apNeedle) {
  // Try finding EmojiInput area / Mensaje placeholder near bot toggle
  const mi = s.indexOf('placeholder:"Mensaje"');
  console.log('Mensaje placeholder', mi);
  // Look for selectedUser && near chevron - maybe feature never in this bundle
  throw new Error('AP/input needle not found — cannot place toggle button');
}

// Find icon component used for chevron - original used Oi
const iconCand = ['Oi', 'tr', 'Za', 'hr', 'Gr', 'Ir', 'Pr'];
let icon = 'Oi';
for (const c of iconCand) {
  if (s.includes(`n.jsx(${c},{className:`)) {
    // weak
  }
}
// Prefer whatever ChevronDown maps to - search lucide in bundle is hard.
// Use same Oi as original patch; if missing, fall back to a known icon.
if (!s.includes('Oi,' ) && !s.includes('{Oi}') && !/\bOi=/.test(s) && !s.includes('n.jsx(Oi,')) {
  // find ChevronDown from lucide import aliases - look near "chevron"
  const chi = s.toLowerCase().indexOf('chevron-down');
  console.log('chevron-down', chi);
  icon = 'tr'; // common close/X sometimes - bad
  // Use text arrow as last resort via span
}

const selectedUserVar = 'V'; // from original patch: V&&n.jsx button
// Discover selected user truthy var near AP call
const beforeAp = s.slice(s.indexOf(apNeedle) - 80, s.indexOf(apNeedle));
console.log('BEFORE_AP', beforeAp);

const apInsert =
  `):n.jsxs(n.Fragment,{children:[${selectedUserVar}&&n.jsx("button",{type:"button",onClick:()=>waSetQuickBarOpen(w=>!w),className:"shrink-0 p-2.5 rounded-full border border-[#1a1a1a] bg-[#1a1a1a] hover:bg-[#252524] text-[#8696a0] hover:text-[#00ff00] transition-colors",title:waQuickBarOpen?"Ocultar respuestas rápidas y bot":"Mostrar respuestas rápidas y bot","aria-label":waQuickBarOpen?"Ocultar barra inferior":"Mostrar barra inferior","aria-expanded":waQuickBarOpen,children:n.jsx(${icon},{className:\`w-5 h-5 transition-transform \${waQuickBarOpen?"":"rotate-180"}\`})}),` +
  apNeedle.slice(2); // remove `):` prefix from original and rebuild

// apNeedle starts with `):n.jsx(AP,...`
// We want `):n.jsxs(Fragment,{children:[btn, n.jsx(AP,...)]})}`
const apBody = apNeedle.slice(2); // n.jsx(AP,...,m)}
// apBody ends with `}` that closes ternary branch - careful
// Original: `):n.jsx(AP,...,m)}`  — final } closes the ternary's parent expression? 
// Looking at original apInsert:
// '):n.jsxs(n.Fragment,{children:[V&&n.jsx("button"...}),n.jsx(AP,...,m)]})}'
// So original apNeedle was `):n.jsx(AP,...,m)}` and replacement ends with `]})}`

if (!apBody.endsWith(')}')) {
  console.log('AP body end', JSON.stringify(apBody.slice(-20)));
}

const rebuilt =
  '):n.jsxs(n.Fragment,{children:[' +
  selectedUserVar +
  '&&n.jsx("button",{type:"button",onClick:()=>waSetQuickBarOpen(w=>!w),className:"shrink-0 p-2.5 rounded-full border border-[#1a1a1a] bg-[#1a1a1a] hover:bg-[#252524] text-[#8696a0] hover:text-[#00ff00] transition-colors",title:waQuickBarOpen?"Ocultar respuestas rápidas y bot":"Mostrar respuestas rápidas y bot","aria-label":waQuickBarOpen?"Ocultar barra inferior":"Mostrar barra inferior","aria-expanded":waQuickBarOpen,children:n.jsx(' +
  icon +
  ',{className:`w-5 h-5 transition-transform ${waQuickBarOpen?"":"rotate-180"}`})}),' +
  apBody.slice(0, -1) + // remove trailing }
  ']})}' ;

s = s.replace(apNeedle, rebuilt);

fs.writeFileSync(file, s);
fs.writeFileSync('dist/assets/index-DwFReim7-catselect.js', s);
console.log('Patched OK', {
  hasState: s.includes('waQuickBarOpen'),
  hasTitle: s.includes('Ocultar respuestas rápidas y bot'),
  hasGuard: s.includes('waQuickBarOpen&&'),
});
