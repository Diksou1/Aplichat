import fs from 'fs';

const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
const i = s.indexOf('Tarjetas Generic');
const start = s.lastIndexOf('n.jsxs("div",{className:"space-y-3"', i);
const end = s.indexOf(',(fe||K||re)&&u.trim()', i);
const block = s.slice(start, end);
console.log('block len', block.length, 'start', start, 'end', end);

function balance(str) {
  let paren = 0, brace = 0, brack = 0;
  let mode = 'code'; // code | dq | sq | bt
  let esc = false;
  for (let k = 0; k < str.length; k++) {
    const c = str[k];
    if (mode !== 'code') {
      if (esc) {
        esc = false;
        continue;
      }
      if (c === '\\') {
        esc = true;
        continue;
      }
      if (mode === 'dq' && c === '"') mode = 'code';
      if (mode === 'sq' && c === "'") mode = 'code';
      if (mode === 'bt' && c === '`') mode = 'code';
      continue;
    }
    if (c === '"') {
      mode = 'dq';
      continue;
    }
    if (c === "'") {
      mode = 'sq';
      continue;
    }
    if (c === '`') {
      mode = 'bt';
      continue;
    }
    if (c === '(') paren++;
    if (c === ')') paren--;
    if (c === '{') brace++;
    if (c === '}') brace--;
    if (c === '[') brack++;
    if (c === ']') brack--;
  }
  return { paren, brace, brack, mode };
}

console.log('balance', balance(block));
console.log('tail', block.slice(-120));

// Also check QR replacement area
const qr = s.indexOf('if(k==="quick_replies"){const je=h.filter');
console.log('qr slice', s.slice(qr, qr + 350));

// Try to locate first syntax error with acorn if available, else binary search
function check(code) {
  try {
    new Function(code);
    return null;
  } catch (e) {
    return e.message;
  }
}

// Binary search for first bad index
let lo = 0,
  hi = s.length;
while (hi - lo > 2000) {
  const mid = Math.floor((lo + hi) / 2);
  // take from start of file to mid, but need valid cut - hard
  break;
}

// Compare with backup
const bak = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js.bak-pre-menu', 'utf8');
console.log('bak has Crear Botón', bak.includes('Crear Botón'));
console.log('bak has Messenger Kind', bak.includes('Messenger Kind'));
console.log('bak size', bak.length, 'cur', s.length);
