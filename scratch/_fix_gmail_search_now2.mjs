import fs from 'fs';

const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
const s = fs.readFileSync(p, 'utf8');

const inp = s.indexOf('Buscar correo o remitente');
console.log('input at', inp);

// Find [y,j]= near input (search backwards for ChatInterface states)
const before = s.slice(Math.max(0, inp - 80000), inp);
const yDecl = [...before.matchAll(/\[y,j\]=x\.useState\(([^)]*)\)/g)];
console.log('y,j decls before input:', yDecl.map((m) => ({ init: m[1], idx: m.index })));

const yoDecl = [...before.matchAll(/\[yo,wo\]=x\.useState\(([^)]*)\)/g)];
console.log('yo,wo decls:', yoDecl.map((m) => ({ init: m[1], idx: m.index })));

// Find ju filter
const juMatches = [...s.matchAll(/ju=e\.filter/g)];
console.log('ju=e.filter count', juMatches.length, juMatches.map((m) => m.index));

const ju2 = [...s.matchAll(/\.filter\(b=>\{const T=b\.name\.toLowerCase\(\)\.includes\(/g)];
console.log('name filter patterns', ju2.length, ju2.map((m) => m.index));
for (const m of ju2) {
  console.log('---', m.index);
  console.log(s.slice(m.index - 30, m.index + 280));
}

// Find [S,N] near Recibidos (filter tabs)
const rec = s.indexOf('Recibidos');
const beforeRec = s.slice(Math.max(0, rec - 100000), rec);
const sn = [...beforeRec.matchAll(/\[S,N\]=x\.useState\(([^)]*)\)/g)];
console.log('\n[S,N] before Recibidos:', sn.map((m) => m[0] + ' @' + (rec - 100000 + m.index)));

// States right before yo,wo
const yoAt = s.indexOf('[yo,wo]=x.useState("")');
console.log('\nAround yo,wo:');
console.log(s.slice(yoAt - 400, yoAt + 200));

// What is y used for near search - find all [y,
const yStates = [...before.matchAll(/\[y,[a-zA-Z_$][\w$]*\]=x\.useState\(([^)]*)\)/g)];
console.log('\n[y,*] states before input:');
yStates.forEach((m) => console.log(m[0]));
