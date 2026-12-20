import fs from 'fs';

const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
const s = fs.readFileSync(p, 'utf8');

const inp = s.indexOf('Buscar correo o remitente');
const ju = s.indexOf('ju=e.filter');

// Find ChatInterface function start - look for distinctive props
const markers = [
  'activeIntegrationKey',
  'onIntegrationChange',
  'gmail-shell',
  'Busca un chat o inicia uno nuevo',
];
for (const m of markers) {
  console.log(m, s.indexOf(m));
}

// All [y,j] in file
let idx = 0;
const yjs = [];
while ((idx = s.indexOf('[y,j]=x.useState', idx + 1)) !== -1) {
  yjs.push(idx);
}
console.log('\n[y,j] locations:', yjs);

// What declares y near ju? Search backwards from ju for useState that assigns to y
const beforeJu = s.slice(Math.max(0, ju - 200000), ju);

// Find ChatInterface component - typically large function with users,e and onUpdateUser
const chatStartCandidates = [];
const re = /const [A-Za-z_$][\w$]*=\([^{]*\{[^}]*users[^}]*\}/g;
let m;
while ((m = re.exec(beforeJu)) && chatStartCandidates.length < 5) {
  chatStartCandidates.push({ abs: ju - 200000 + m.index, snip: m[0].slice(0, 120) });
}
console.log('\nchat candidates', chatStartCandidates);

// Find all useState in the 30kb before ju that look like search
const stateRe = /\[([a-zA-Z_$][\w$]*),([a-zA-Z_$][\w$]*)\]=x\.useState\(([^)]*)\)/g;
const states = [];
while ((m = stateRe.exec(beforeJu)) && states.length < 200) {
  states.push({
    abs: ju - 200000 + m.index,
    a: m[1],
    b: m[2],
    init: m[3],
  });
}
// Filter those near ju (last 80 states)
console.log('\nLast 80 useStates before ju:');
states.slice(-80).forEach((st) => {
  console.log(`${st.abs} [${st.a},${st.b}]=${st.init}`);
});

// Specifically: is there a variable y in ChatInterface?
const yStates = states.filter((st) => st.a === 'y' || st.b === 'y');
console.log('\ny-related states:', yStates);

// Check if y is a function param of ChatInterface
const fnAround = s.slice(ju - 5000, ju);
console.log('\n=== 2kb before ju (look for y=) ===');
const yAssign = [...fnAround.matchAll(/\by\b/g)];
console.log('y count in 5kb before ju', yAssign.length);
