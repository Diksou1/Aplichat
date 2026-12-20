import fs from 'fs';

const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
const s = fs.readFileSync(p, 'utf8');

// Extract reading pane until next major sibling - find where V? starts chat vs empty
const start = 819684;
// Find "!V&&" or ":!V" or "V?n." patterns in a large window
const chunk = s.slice(start, start + 80000);

let i = chunk.indexOf('V?Pt?');
console.log('V?Pt?', start + i);

// After the chat header block, find empty no-selection UI
// Search for profile-like content when !o
const markers = [
  'o?n.jsxs',
  '!o?',
  'o===null',
  '!o&&',
  'Selecciona una conversación',
  'Mantén pulsado',
  'profile',
  'botProfile',
  'Xe.about',
  'about}',
  'data.about',
];
for (const m of markers) {
  const j = chunk.indexOf(m);
  console.log(m, j >= 0 ? start + j : -1);
}

// Look at what happens when V is falsy after V?Pt
// Pattern often: V? (content) : (empty)
const vpt = start + i;
console.log('\nAround V?Pt end - search for ":n.jsxs" empty');

// Find "flex-1 overflow" message area's parent closing and empty fallback
const noSel = s.indexOf('Selecciona un chat para');
console.log('Selecciona un chat para', noSel);
const keep = s.indexOf('WhatsApp Web');
console.log('WhatsApp Web', keep);

// Search strings that might be empty desktop pane for email
for (const m of [
  'abre un correo',
  'Abre un correo',
  'Selecciona un correo',
  'Ningún chat',
  'No hay chat',
  'conectado al CRM',
  'conectada al',
]) {
  console.log(m, s.indexOf(m));
}

// Maybe empty pane shows profile from Xe
const xeAbout = s.indexOf('Xe.about');
console.log('Xe.about', xeAbout, xeAbout>=0?s.slice(xeAbout-200,xeAbout+200):'');
const xe2 = s.indexOf('(Xe==null?void 0:Xe.about)');
console.log('Xe?.about', xe2, xe2>=0?s.slice(xe2-300,xe2+300):'');
