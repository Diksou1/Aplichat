import fs from 'fs';

const p =
  'C:/Users/Marihuana/Downloads/Apli Chat/scratch/prod_deploy_popups_url/assets/catalog-templates.js';
let s = fs.readFileSync(p, 'utf8');

// Mojibake was UTF-8 bytes read as Latin-1. Fix with explicit Unicode.
const reps = [
  // framed picture 🖼️
  ['\u00F0\u0178\u2013\u00BC Imagen (PNG)', null], // wrong - don't use this
];

// Find exact broken sequences by scanning for known Latin-1 misreads of emoji UTF-8
function fixUtf8Mojibake(str) {
  // Common approach: encode as latin1 bytes then decode as utf8 for specific substrings only.
  // But whole-file is dangerous. Instead replace known labels by locating ASCII anchors.
  return str
    .replace(/label:\s*'[^']*Imagen \(PNG\)'/g, "label: '\\u{1F5BC}\\uFE0F Imagen (PNG)'")
    .replace(/label:\s*'[^']* PDF'/g, "label: '\\u{1F4C4} PDF'")
    .replace(/label:\s*'[^']*Texto WhatsApp'/g, "label: '\\u{1F4AC} Texto WhatsApp'")
    .replace(/>Descargar [^<]*</g, '>Descargar \\u25BE<')
    .replace(/ctx\.fillText\('[^']*',\s*W - 24,\s*40\)/g, "ctx.fillText('\\u{1F6D2}', W - 24, 40)")
    .replace(
      /<\/span><span style="opacity:\.7;font-size:12px">[^<]*<\/span><\/div>/g,
      '</span><span style="opacity:.7;font-size:12px">\\u{1F6D2}</span></div>'
    );
}

// Better: write real characters into source (Node writes UTF-8)
const PIC = '\u{1F5BC}\uFE0F';
const DOC = '\u{1F4C4}';
const CHAT = '\u{1F4AC}';
const CART = '\u{1F6D2}';
const CARET = '\u25BE';

s = s.replace(/\{ id: 'png', label: '[^']*', tip:/g, `{ id: 'png', label: '${PIC} Imagen (PNG)', tip:`);
s = s.replace(/\{ id: 'pdf', label: '[^']*', tip:/g, `{ id: 'pdf', label: '${DOC} PDF', tip:`);
s = s.replace(/\{ id: 'wa', label: '[^']*', tip:/g, `{ id: 'wa', label: '${CHAT} Texto WhatsApp', tip:`);

s = s.replace(
  /id="apli-demo-download-btn"[^>]*>Descargar [^<]*<\/button>/,
  `id="apli-demo-download-btn" style="display:inline-flex;align-items:center;gap:6px;padding:7px 12px;border-radius:10px;border:1px solid #111;background:#111;color:#fff;font:700 12px system-ui;cursor:pointer">Descargar ${CARET}</button>`
);

s = s.replace(/ctx\.fillText\('[^']*', W - 24, 40\);/g, `ctx.fillText('${CART}', W - 24, 40);`);

s = s.replace(
  /(store \+\s*\n\s*')<\/span><span style="opacity:\.7;font-size:12px">[^<]*<\/span><\/div>/,
  `$1</span><span style="opacity:.7;font-size:12px">${CART}</span></div>`
);

fs.writeFileSync(p, s);

const checks = {
  png: s.includes(`${PIC} Imagen (PNG)`),
  pdf: s.includes(`${DOC} PDF`),
  wa: s.includes(`${CHAT} Texto WhatsApp`),
  caret: s.includes(`Descargar ${CARET}`),
  cartFill: s.includes(`fillText('${CART}'`),
  cartSpan: s.includes(`font-size:12px">${CART}</span>`),
  leftoverImagenBroken: /label: '[^']*Imagen \(PNG\)'/.test(s) && !s.includes(`${PIC} Imagen`),
};
console.log(checks);
