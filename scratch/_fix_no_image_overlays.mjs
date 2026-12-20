import fs from 'fs';

for (const p of [
  'scratch/prod_deploy_popups_url/assets/catalog-templates.js',
  'constants/catalogTemplates.ts',
]) {
  let c = fs.readFileSync(p, 'utf8');
  c = c.replace(/heroOverlay:\s*'[^']*'/g, "heroOverlay: 'transparent'");
  c = c.replace("'--cat-hero-overlay': t.heroOverlay,", "'--cat-hero-overlay': 'transparent',");
  c = c.replace('catalog-themes.css?v=3', 'catalog-themes.css?v=4');
  fs.writeFileSync(p, c);
  console.log(p, (c.match(/heroOverlay: 'transparent'/g) || []).length);
}

// bump script version in index.html
for (const htmlPath of [
  'scratch/prod_deploy_popups_url/index.html',
  'dist/index.html',
]) {
  let h = fs.readFileSync(htmlPath, 'utf8');
  h = h.replace(/catalog-templates\.js\?v=[^"]+/g, 'catalog-templates.js?v=1788602000006');
  h = h.replace(/catalog-themes\.css\?v=[^"]+/g, 'catalog-themes.css?v=4');
  if (!h.includes('catalog-themes.css')) {
    h = h.replace('href="/index.css"', 'href="/index.css">\n  <link rel="stylesheet" href="/assets/catalog-themes.css?v=4"');
  }
  fs.writeFileSync(htmlPath, h);
  console.log('html', htmlPath);
}

// copy assets to dist
fs.copyFileSync(
  'scratch/prod_deploy_popups_url/assets/catalog-templates.js',
  'dist/assets/catalog-templates.js'
);
fs.copyFileSync(
  'scratch/prod_deploy_popups_url/assets/catalog-themes.css',
  'dist/assets/catalog-themes.css'
);
console.log('copied to dist');
