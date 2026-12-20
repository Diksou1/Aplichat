import fs from 'fs';

const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
const s = fs.readFileSync(p, 'utf8');

// U5 email grouping
const u5 = s.indexOf('function U5(');
console.log('U5', u5);
console.log(s.slice(u5, u5 + 800));

// displaySubject
const ds = s.indexOf('displaySubject');
console.log('\ndisplaySubject count', (s.match(/displaySubject/g) || []).length);
console.log(s.slice(ds - 200, ds + 300));

// Nu and Ia helpers
const nu = s.indexOf('Nu=b=>');
console.log('\nNu', nu, s.slice(nu, nu + 200));
const ia = s.indexOf('Ia=b=>');
console.log('\nIa', ia, s.slice(ia, ia + 200));

// email field on users in filter context
const emailHits = [...s.slice(738700, 740000).matchAll(/\.email/g)];
console.log('\n.email near ju', emailHits.length);

// Check be("") and h("") - what are those?
const effect = s.indexOf('u(null),te([]),O(!1),be(""),h("")');
console.log('\nreset effect', effect, s.slice(effect - 100, effect + 150));

// Find [y,j] absolute position and nearby be,h
const yj = s.indexOf('[y,j]=x.useState("")');
console.log('\n[y,j] at', yj);
console.log(s.slice(yj - 300, yj + 400));
