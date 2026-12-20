import fs from 'fs';
import { execSync } from 'child_process';

function fixMojibake(s) {
  try {
    const decoded = Buffer.from(s, 'latin1').toString('utf8');
    const bad = (t) => (t.match(/Ã.|Â.|â€|â˜|â™/g) || []).length;
    if (bad(decoded) < bad(s) && !decoded.includes('\uFFFD')) return decoded;
  } catch (e) {}
  return s;
}

function writeUtf8(p, s) {
  if (s.charCodeAt(0) === 0xfeff) s = s.slice(1);
  fs.writeFileSync(p, s, { encoding: 'utf8' });
}

const htmls = [
  'C:/Users/Marihuana/Downloads/Apli Chat/dist/index.html',
  'C:/Users/Marihuana/Downloads/Apli Chat/scratch/prod_deploy_popups_url/index.html',
];

for (const p of htmls) {
  let s = fs.readFileSync(p, 'utf8');
  s = fixMojibake(s);
  s = s.replace(/^\uFEFF/, '');
  s = s.replace(/^<!?DOCTYPE html>/i, '<!DOCTYPE html>');
  s = s.replace(/^DOCTYPE html>/i, '<!DOCTYPE html>');
  if (!/^<!DOCTYPE html>/i.test(s)) {
    s = '<!DOCTYPE html>\n' + s.replace(/^DOCTYPE html>\s*/i, '');
  }
  writeUtf8(p, s);
  console.log('html ok', s.slice(0, 40).replace(/\n/g, '\\n'));
}

const jss = [
  'C:/Users/Marihuana/Downloads/Apli Chat/scratch/prod_deploy_popups_url/assets/catalog-templates.js',
  'C:/Users/Marihuana/Downloads/Apli Chat/dist/assets/catalog-templates.js',
];

for (const p of jss) {
  let s = fs.readFileSync(p, 'utf8');
  const before = (s.match(/CategorÃ|Ã¡|Â¡|Ã©|Ã±/g) || []).length;
  s = fixMojibake(s);
  // Force-safe UI labels (ASCII-friendly accents restored)
  s = s.replace(/label: 'Categor[^']*'/g, "label: 'Categorías'");
  s = s.replace(/label: 'G[^']*nero'/g, "label: 'Género'");
  s = s.replace(/categories: 'Categor[^']*'/g, "categories: 'Categorías'");
  s = s.replace(/genders: 'G[^']*nero'/g, "genders: 'Género'");
  s = s.replace(/addRow\('Categor[^']*'/g, "addRow('Categorías'");
  s = s.replace(/addRow\('G[^']*nero'/g, "addRow('Género'");
  s = s.replace(
    /<h2 class="pop-title">[^<]*<\/h2>/g,
    '<h2 class="pop-title">¡CATÁLOGO!</h2>'
  );
  s = s.replace(
    /<p class="pop-sub">[^<]*<\/p>/g,
    '<p class="pop-sub">NUEVAS PIEZAS · MIRA ESTO</p>'
  );
  s = s.replace(/☰ TODO|<span[^>]*>☰<\/span>\s*TODO|â˜° TODO|Â° TODO/g, (m) => m);
  // Normalize TODO chip to ASCII menu icon + TODO
  s = s.replace(
    /'(?:â˜°|☰|Â°) TODO <span id="apli-pub-facet-count"/g,
    "'☰ TODO <span id=\"apli-pub-facet-count\""
  );
  const after = (s.match(/CategorÃ|Ã¡|Â¡|Ã©|Ã±/g) || []).length;
  writeUtf8(p, s);
  console.log('js markers', before, '->', after);
  const cat = s.match(/label: 'Categor[^']+'/);
  const pop = s.match(/pop-title">[^<]+/);
  const gen = s.match(/label: 'G[^']+'/);
  console.log(' ', cat && cat[0], gen && gen[0], pop && pop[0]);
}

const csss = [
  'C:/Users/Marihuana/Downloads/Apli Chat/scratch/prod_deploy_popups_url/assets/catalog-themes.css',
  'C:/Users/Marihuana/Downloads/Apli Chat/dist/assets/catalog-themes.css',
];
for (const p of csss) {
  let s = fs.readFileSync(p, 'utf8');
  const before = (s.match(/Ã.|Â./g) || []).length;
  s = fixMojibake(s);
  writeUtf8(p, s);
  console.log('css markers', before, '->', (s.match(/Ã.|Â./g) || []).length);
}

execSync('node --check "' + jss[1] + '"', { stdio: 'inherit' });
console.log('syntax ok');
