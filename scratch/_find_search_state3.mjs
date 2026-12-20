import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
const c = s.indexOf('data-apli-chat-search');

// All [y,j]=x.useState in file
const all = [...s.matchAll(/\[y,j\]=x\.useState\(([^)]*)\)/g)];
console.log('all [y,j]', all.map((m) => ({ init: m[1], pos: m.index, dist: c - m.index })));

// Maybe y is from a larger destructure: const{...} or let y=
// Search for useState("") assignments that could be search - look for j(b.target.value) uniqueness
const onChange = 'onChange:b=>j(b.target.value)';
console.log('onChange count', s.split(onChange).length - 1);

// Find function component start - search backwards for function Xx( or const Xx=
// Look for `,[y,j]=` or `;[y,j]=` or `([y,j]=`
const re = /\[y,j\]=x\.useState/g;
let m;
while ((m = re.exec(s))) {
  console.log('at', m.index, s.slice(m.index, m.index + 60), 'dist', c - m.index);
}

// Perhaps search value is different - check exact value prop
const jsx = s.slice(c, c + 400);
console.log('jsx', jsx);
// Find where y is assigned in scope - look for ,y, or [y, within ChatInterface
// Heuristic: find "Todos"|"No leídos" near search filters and state there
const filt = s.indexOf('"No leídos"');
console.log('No leidos at', filt, 'dist from search', c - filt);
console.log(s.slice(filt - 400, filt + 200));
