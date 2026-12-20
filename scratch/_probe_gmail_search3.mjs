import fs from 'fs';

const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
const s = fs.readFileSync(p, 'utf8');

// Find ChatInterface-like search: Busca un chat placeholder wiring
const ph = s.indexOf('Buscar correo o remitente');
console.log('Around search input:');
console.log(s.slice(ph - 200, ph + 250));

// Find all useState near search-related strings
// Look for setSearch equivalent - in source searchQuery
// Find ju=e.filter which uses y - wrong y
console.log('\n--- ju filter ---');
const ju = s.indexOf('ju=e.filter(b=>{const T=b.name.toLowerCase().includes(y.toLowerCase())');
console.log(s.slice(ju, ju + 300));

// Find REAL search state in ChatInterface - usually near filter S
// Source: const [searchQuery, setSearchQuery] = useState('');
// Minified might be near Ci filter Favoritos
const fav = s.indexOf('Favoritos');
console.log('\nFavoritos contexts:');
let idx = 0, n = 0;
while ((idx = s.indexOf('S==="Favoritos"', idx)) >= 0 && n < 3) {
  console.log(idx, s.slice(idx - 100, idx + 150));
  idx += 10;
  n++;
}

// Find useState("") near the chat list component - look for pattern after selectedUser
// Search for: placeholder:wt?"Buscar - what vars
// Also find [S,N]=x.useState for filter tabs
const sn = s.indexOf('[S,N]=x.useState("Todos")');
const sn2 = s.indexOf('[S,N]=x.useState("') ;
console.log('\n[S,N] states:');
idx = 0; n = 0;
while ((idx = s.indexOf('[S,N]=x.useState', idx)) >= 0 && n < 8) {
  console.log(idx, s.slice(idx, idx + 60));
  idx += 10;
  n++;
}

// Find useState("") that might be search in ChatInterface - look before ju=e.filter
const before = s.lastIndexOf('useState("")', ju);
const before2 = s.lastIndexOf('useState(\'\')', ju);
console.log('\nempty useState before ju', before, before2);
console.log(s.slice(before - 30, before + 40));

// Dump 2000 chars before ju=e.filter for hooks
console.log('\n--- hooks before ju ---');
console.log(s.slice(ju - 2500, ju));
