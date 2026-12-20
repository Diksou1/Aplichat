import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');

// Find Me= around chat delete - search for confirm eliminar
const markers = [
  '¿Eliminar este chat',
  'Eliminar este chat',
  'Se eliminarán todos',
  'chat_emptied',
  'chat_deleted',
  'method:"DELETE"',
];
for (const m of markers) {
  let i = 0, c = 0;
  while ((i = s.indexOf(m, i)) >= 0 && c < 5) {
    console.log('\n===', m, i, '===');
    console.log(s.slice(i - 300, i + 400));
    i += m.length; c++;
  }
}

// Find const Me= or ,Me= near ChatInterface
const re = /,Me=x\.useCallback|Me=async|const Me=|,Me=b=>|,Me=\(/g;
let match;
while ((match = re.exec(s))) {
  if (match.index > 700000 && match.index < 900000) {
    console.log('Me at', match.index, s.slice(match.index, match.index + 500));
  }
}
