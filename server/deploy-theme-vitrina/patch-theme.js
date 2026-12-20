const fs = require('fs');
const p = 'dist/controllers/catalogController.js';
let s = fs.readFileSync(p, 'utf8');
if (!s.includes("'vitrina'")) {
  if (!s.includes("'tinta'")) throw new Error('no está la lista de temas');
  s = s.replace("'tinta'", "'tinta','vitrina'");
  fs.writeFileSync(p, s);
}
if (!fs.readFileSync(p, 'utf8').includes('vitrina')) throw new Error('no quedó vitrina');
console.log('tema vitrina permitido');
