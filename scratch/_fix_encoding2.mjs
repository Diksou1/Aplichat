import fs from 'fs';
import { execSync } from 'child_process';

function decodeOnce(s) {
  return Buffer.from(s, 'latin1').toString('utf8');
}

function badCount(t) {
  return (t.match(/Ã.|Â[^\w]|â€|â˜|â™|ðŸ/g) || []).length;
}

function fullyFix(s) {
  let cur = s.replace(/^\uFEFF/, '');
  // Apply decode while it keeps reducing mojibake (handles 1-2 layers)
  for (let i = 0; i < 3; i++) {
    const next = decodeOnce(cur);
    if (next.includes('\uFFFD')) break;
    if (badCount(next) >= badCount(cur)) break;
    cur = next;
  }
  return cur;
}

const paths = [
  'C:/Users/Marihuana/Downloads/Apli Chat/scratch/prod_deploy_popups_url/assets/catalog-templates.js',
  'C:/Users/Marihuana/Downloads/Apli Chat/dist/assets/catalog-templates.js',
];

for (const p of paths) {
  let s = fs.readFileSync(p, 'utf8');
  const b0 = badCount(s);
  s = fullyFix(s);

  // Explicit UI strings that must be correct for users
  const fixes = [
    [/name: 'Cl[^']*sico'/g, "name: 'Clásico'"],
    [/tag: 'Dise[^']*o'/g, "tag: 'Diseño'"],
    [/PLANTILLAS CON DISE[^']*O/g, 'PLANTILLAS CON DISEÑO'],
    [/Tema del cat[^']*logo/g, 'Tema del catálogo'],
    [/<h2 class="sw-title">[^<]*<\/h2>/g, '<h2 class="sw-title">CATÁLOGO</h2>'],
    [/<h2 class="dep-title">[^<]*<\/h2>/g, '<h2 class="dep-title">CATÁLOGO</h2>'],
    [/<h2 class="ind-title">[^<]*<\/h2>/g, '<h2 class="ind-title">Catálogo de Productos</h2>'],
    [/<h2 class="lux-title">[^<]*<\/h2>/g, '<h2 class="lux-title">Colección</h2>'],
    [/<h2 class="pop-title">[^<]*<\/h2>/g, '<h2 class="pop-title">¡CATÁLOGO!</h2>'],
    [/<p class="pop-sub">[^<]*<\/p>/g, '<p class="pop-sub">NUEVAS PIEZAS · MIRA ESTO</p>'],
    [/<h2 class="tin-title">[^<]*<\/h2>/g, '<h2 class="tin-title">Catálogo</h2>'],
    [/<p class="lux-sub">[^<]*<\/p>/g, '<p class="lux-sub">Edición limitada · selección curada</p>'],
    [/<p class="tin-sub">[^<]*<\/p>/g, '<p class="tin-sub">Selección · temporada</p>'],
    [/label: 'Categor[^']*'/g, "label: 'Categorías'"],
    [/label: 'G[^']*nero'/g, "label: 'Género'"],
    [/categories: 'Categor[^']*'/g, "categories: 'Categorías'"],
    [/genders: 'G[^']*nero'/g, "genders: 'Género'"],
    [/addRow\('Categor[^']*'/g, "addRow('Categorías'"],
    [/addRow\('G[^']*nero'/g, "addRow('Género'"],
    [/addRow\('Todo el cat[^']*'/g, "addRow('Todo el catálogo'"],
    [/Filtra el cat[^']*por categor[^']*, marca, g[^']*nero, edad o color\./g,
      'Filtra el catálogo por categoría, marca, género, edad o color.'],
    [/ctx\.fillText\('Art[^']*culo '/g, "ctx.fillText('Artículo '"],
    [/ctx\.fillText\('Garant[^']*a de 1 a[^']*o'/g, "ctx.fillText('Garantía de 1 año'"],
    [/ctx\.fillText\('Env[^']*o sin cargo'/g, "ctx.fillText('Envío sin cargo'"],
    [/ctx\.fillText\('Cat[^']*logo de Productos'/g, "ctx.fillText('Catálogo de Productos'"],
    [/'\|\| 'Cat[^']*logo'/g, "|| 'Catálogo'"],
    [/getStoreDisplayName\(\) \|\| 'Cat[^']*logo'/g, "getStoreDisplayName() || 'Catálogo'"],
    [/aria-label', 'Men[^']* del cat[^']*logo'/g, "aria-label', 'Menú del catálogo'"],
    [/root: store \|\| 'Men[^']*'/g, "root: store || 'Menú'"],
    [/titles\[publicMenuPanel\] \|\| 'Men[^']*'/g, "titles[publicMenuPanel] || 'Menú'"],
    [/'☰ TODO <span id="apli-pub-facet-count"/g, "'☰ TODO <span id=\"apli-pub-facet-count\""],
    [/'â˜° TODO <span id="apli-pub-facet-count"/g, "'☰ TODO <span id=\"apli-pub-facet-count\""],
    [/'Â° TODO <span id="apli-pub-facet-count"/g, "'☰ TODO <span id=\"apli-pub-facet-count\""],
  ];

  for (const [re, rep] of fixes) s = s.replace(re, rep);

  fs.writeFileSync(p, s);
  console.log(p.split('/').pop(), b0, '->', badCount(s));
  console.log(
    ' sample:',
    (s.match(/name: 'Cl[^']+'/) || [])[0],
    (s.match(/label: 'Categor[^']+'/) || [])[0],
    (s.match(/pop-title">[^<]+/) || [])[0]
  );
}

execSync(
  'node --check "C:/Users/Marihuana/Downloads/Apli Chat/dist/assets/catalog-templates.js"',
  { stdio: 'inherit' }
);
console.log('ok');
