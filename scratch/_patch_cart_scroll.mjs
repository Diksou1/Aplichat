/**
 * Cart drawer: footer with send channels must scroll (not shrink-0 fixed).
 * Patches prod catselect bundle used by catalog hosting.
 */
import fs from 'fs';

const paths = [
  'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js',
  'dist/assets/index-DwFReim7-catselect.js',
];

const oldFooter =
  'className:"border-t p-6 space-y-4 shrink-0"';
const neuFooter =
  'className:"border-t p-6 space-y-4"';

// Better: make the scroll parent include footer — look for cart drawer structure
const oldScroll =
  'className:"flex-1 overflow-y-auto custom-scrollbar"';
const neuScroll =
  'className:"flex-1 min-h-0 overflow-y-auto custom-scrollbar"';

for (const p of paths) {
  if (!fs.existsSync(p)) {
    console.log('skip missing', p);
    continue;
  }
  let s = fs.readFileSync(p, 'utf8');
  let n = 0;
  if (s.includes(oldFooter)) {
    // Only cart footers near "Limpiar carrito" / Carrito — replace all shrink-0 border-t footers that are cart
    // Safer: replace only when near Carrito context
    const marker = 'data-apli-cart-drawer';
    const di = s.indexOf(marker);
    if (di < 0) {
      // try Limpiar carrito block
      const li = s.indexOf('Limpiar carrito');
      if (li < 0) {
        console.log('no cart in', p);
        continue;
      }
      const chunkStart = Math.max(0, li - 2500);
      const chunkEnd = Math.min(s.length, li + 3500);
      let chunk = s.slice(chunkStart, chunkEnd);
      if (chunk.includes(oldFooter)) {
        chunk = chunk.replace(oldFooter, neuFooter);
        n++;
      }
      if (chunk.includes(oldScroll)) {
        chunk = chunk.replace(oldScroll, neuScroll);
        n++;
      }
      // Move shrink-0 footer inside scroll by removing shrink-0 is enough IF we also
      // restructure — in minified code footer is sibling of scroll. Removing shrink-0
      // alone doesn't put it in scroll. Need structural patch.

      s = s.slice(0, chunkStart) + chunk + s.slice(chunkEnd);
    }
  }
  fs.writeFileSync(p, s);
  console.log(p, 'edits', n);
}

// Structural approach for minified: find cart drawer and patch
const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
let s = fs.readFileSync(p, 'utf8');
const key = 'Limpiar carrito';
const li = s.indexOf(key);
console.log('limpiar at', li);
console.log(s.slice(li - 800, li + 200));
