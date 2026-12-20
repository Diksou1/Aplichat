import fs from 'fs';

const path =
  'C:/Users/Marihuana/Downloads/Apli Chat/scratch/prod_deploy_popups_url/assets/catalog-templates.js';
let s = fs.readFileSync(path, 'utf8');

// Do NOT latin1-decode the whole file — it would destroy ♛ / 印 already fixed.
const pairs = [
  ['tipografÃ­a', 'tipografía'],
  ['tipografÃa', 'tipografía'],
  ['CatÃ¡logo', 'Catálogo'],
  ['catÃ¡logo', 'catálogo'],
  ['pÃ¡gina', 'página'],
  ['botÃ³n', 'botón'],
  ['CÃ³mic', 'Cómic'],
  ['frÃ­o', 'frío'],
  ['frÃo', 'frío'],
  ['DiseÃ±o', 'Diseño'],
  ['diseÃ±o', 'diseño'],
  ['DISEÃ‘O', 'DISEÑO'],
  ['nÃºmeros', 'números'],
  ['AtlÃ©tico', 'Atlético'],
  ['tÃ©cnico', 'técnico'],
  ['ClÃ¡sico', 'Clásico'],
  ['SimulaciÃ³n', 'Simulación'],
  ['asÃ­', 'así'],
  ['verÃ¡', 'verá'],
  ['PÃ©galo', 'Pégalo'],
  ['encontrÃ©', 'encontré'],
  ['ArtÃ­culo', 'Artículo'],
  ['GarantÃ­a', 'Garantía'],
  ['aÃ±o', 'año'],
  ['EnvÃ­o', 'Envío'],
  ['invÃ¡lido', 'inválido'],
  ['cuadrÃ­cula', 'cuadrícula'],
  ['pestaÃ±a', 'pestaña'],
  ['MenÃº', 'Menú'],
  ['teÃ±ir', 'teñir'],
  ['imÃ¡genes', 'imágenes'],
  ['genÃ©ricos', 'genéricos'],
  ['minÃºsculos', 'minúsculos'],
  ['TÃ­tulo', 'Título'],
  ['PÃºblico', 'Público'],
  ['CRÃTICO', 'CRÍTICO'],
  ['lÃ¡piz', 'lápiz'],
  ['despuÃ©s', 'después'],
  ['quedÃ³', 'quedó'],
  ['re-pintar', 're-pintar'],
  ['Â«', '«'],
  ['Â»', '»'],
  ['â€”', '—'],
  ['â€“', '–'],
  ['â€¦', '…'],
  ['âœ“', '✓'],
  ['âœ•', '✕'],
  ['Ã—', '×'],
  ['â†¾', '↗'],
  ['â€º', '›'],
  ['â‚¬', '€'],
  ['Â·', '·'],
  ['â€¢', '•'],
  ['ðŸ”—', '🔗'],
  ['Ã¡', 'á'],
  ['Ã©', 'é'],
  ['Ã­', 'í'],
  ['Ã³', 'ó'],
  ['Ãº', 'ú'],
  ['Ã±', 'ñ'],
  ['Ã‘', 'Ñ'],
  ['å°', '\u5370'],
  ['â™›', '\u265B'],
];

let n = 0;
for (const [a, b] of pairs) {
  if (!s.includes(a)) continue;
  const c = s.split(a).length - 1;
  s = s.split(a).join(b);
  n += c;
}

// Force clean theme copy for Editorial / modal strings
s = s.replace(/name:\s*'Editorial[^']*'/g, "name: 'Editorial'");
s = s.replace(
  /id: 'editorial',\s*\n\s*name: 'Editorial',\s*\n\s*description: '[^']*'/,
  "id: 'editorial',\n      name: 'Editorial',\n      description: 'Revista: tipografía fuerte y cards amplias'"
);
s = s.replace(
  /\(selected \? '[^']{0,12}' : ''\)/g,
  "(selected ? ' ✓' : '')"
);
s = s.replace(
  /<\/b>[^e]{0,20}elige otra para guardar<\/div><\/div>'/,
  "</b> — elige otra para guardar</div></div>'"
);
s = s.replace(
  /Elige una plantilla y se guarda\. La imagen de fondo se cambia solo con el [^']+ del banner\./,
  'Elige una plantilla y se guarda. La imagen de fondo se cambia solo con el botón «Cambiar imagen» del banner.'
);
s = s.replace(
  /label\.textContent = 'PLANTILLAS CON DISE[^']*';/,
  "label.textContent = 'PLANTILLAS CON DISEÑO';"
);
s = s.replace(
  /Tema del cat[^"']*logo/g,
  'Tema del catálogo'
);

// Badge saved check
s = s.replace(
  /<span style="font-size:11px;opacity:\.8">[^<]{1,12} guardada<\/span>/,
  '<span style="font-size:11px;opacity:.8">✓ guardada</span>'
);

fs.writeFileSync(path, s);
fs.copyFileSync(path, 'C:/Users/Marihuana/Downloads/Apli Chat/dist/assets/catalog-templates.js');

try {
  new Function(s);
  console.log('syntax ok');
} catch (e) {
  console.log('SYNTAX', e.message);
}

const still = (s.match(/Ã.|Â«|Â»|â€|âœ|botÃ|tipografÃ|Editorial â/g) || []).length;
console.log({
  replacements: n,
  stillBrokenish: still,
  editorial: (s.match(/id: 'editorial'[\s\S]{0,120}description: '([^']+)'/) || [])[1],
  hint: (s.match(/Elige una plantilla[^']{0,110}/) || [])[0],
  hasCrown: s.includes('\u265B'),
  hasSeal: s.includes('\u5370'),
});

const bust = Date.now();
for (const p of [
  'C:/Users/Marihuana/Downloads/Apli Chat/scratch/prod_deploy_popups_url/index.html',
  'C:/Users/Marihuana/Downloads/Apli Chat/dist/index.html',
]) {
  let h = fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, '');
  if (!/^<!DOCTYPE html>/i.test(h)) h = h.replace(/^DOCTYPE html>/i, '<!DOCTYPE html>');
  h = h.replace(/catalog-templates\.js\?v=\d+/g, 'catalog-templates.js?v=' + bust);
  fs.writeFileSync(p, h);
}
console.log('bust', bust);
