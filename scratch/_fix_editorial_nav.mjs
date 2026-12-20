import fs from 'fs';

const cssPath =
  'C:/Users/Marihuana/Downloads/Apli Chat/scratch/prod_deploy_popups_url/assets/catalog-themes.css';
const jsPath =
  'C:/Users/Marihuana/Downloads/Apli Chat/scratch/prod_deploy_popups_url/assets/catalog-templates.js';

let css = fs.readFileSync(cssPath, 'utf8');

const block = `
/* Editorial (and any dark-nav theme): filter labels MUST be white on black nav */
html[data-catalog-theme='editorial'] nav.sticky,
[data-catalog-theme='editorial'] nav.sticky {
  background: #0c0a09 !important;
  color: #fafaf9 !important;
}
html[data-catalog-theme='editorial'] nav.sticky button,
html[data-catalog-theme='editorial'] #apli-pub-filter-bar button,
[data-catalog-theme='editorial'] nav.sticky button,
[data-catalog-theme='editorial'] #apli-pub-filter-bar button {
  color: #ffffff !important;
  -webkit-text-fill-color: #ffffff !important;
  border-color: rgba(255,255,255,.85) !important;
  background: transparent !important;
  opacity: 1 !important;
  visibility: visible !important;
}
html[data-catalog-theme='editorial'] nav.sticky .text-gray-900,
html[data-catalog-theme='editorial'] nav.sticky .text-gray-800,
html[data-catalog-theme='editorial'] nav.sticky .text-gray-700,
html[data-catalog-theme='editorial'] nav.sticky .font-bold,
html[data-catalog-theme='editorial'] nav.sticky .font-semibold,
html[data-catalog-theme='editorial'] nav.sticky span,
html[data-catalog-theme='editorial'] nav.sticky svg,
[data-catalog-theme='editorial'] nav.sticky .text-gray-800,
[data-catalog-theme='editorial'] nav.sticky .text-gray-900 {
  color: #ffffff !important;
  -webkit-text-fill-color: #ffffff !important;
  stroke: #ffffff !important;
  opacity: 1 !important;
}
html[data-catalog-theme='editorial'] nav.sticky button.bg-gray-900,
html[data-catalog-theme='editorial'] nav.sticky button[class*='bg-gray-900'],
html[data-catalog-theme='editorial'] #apli-pub-filter-bar button:first-child,
[data-catalog-theme='editorial'] nav.sticky button.bg-gray-900 {
  background: #ffffff !important;
  color: #0c0a09 !important;
  -webkit-text-fill-color: #0c0a09 !important;
  border-color: #ffffff !important;
}
/* Universal safety: if nav is dark-token themes, force white chip text */
html[data-catalog-theme='editorial'] nav.sticky button.text-gray-800,
html[data-catalog-theme='editorial'] nav.sticky button.text-gray-700,
html[data-catalog-theme='noche'] nav.sticky button.text-gray-800,
html[data-catalog-theme='noche'] nav.sticky button.text-gray-700 {
  color: #ffffff !important;
  -webkit-text-fill-color: #ffffff !important;
}
`;

if (css.includes('Editorial (and any dark-nav theme): filter labels MUST be white')) {
  css = css.replace(
    /\/\* Editorial \(and any dark-nav theme\): filter labels MUST be white[\s\S]*?html\[data-catalog-theme='noche'\] nav\.sticky button\.text-gray-700 \{\s*color: #ffffff !important;\s*-webkit-text-fill-color: #ffffff !important;\s*\}\n?/,
    block
  );
} else {
  css += block;
}

// Also extend the existing React facet chips block to include editorial
css = css.replace(
  /html\[data-catalog-theme='noche'\] nav\.sticky button,\n\[data-catalog-theme='deportivo'\] nav\.sticky button,/g,
  `html[data-catalog-theme='noche'] nav.sticky button,
html[data-catalog-theme='editorial'] nav.sticky button,
[data-catalog-theme='deportivo'] nav.sticky button,`
);
css = css.replace(
  /\[data-catalog-theme='noche'\] nav\.sticky button \{/g,
  `[data-catalog-theme='noche'] nav.sticky button,
[data-catalog-theme='editorial'] nav.sticky button {`
);

fs.writeFileSync(cssPath, css);

let js = fs.readFileSync(jsPath, 'utf8');
// themeUsesDarkNav if present
js = js.replace(
  /function themeUsesDarkNav\([^)]*\)\{[^}]+\}/,
  `function themeUsesDarkNav(id){id=String(id||'').toLowerCase();return id==='streetwear'||id==='deportivo'||id==='lujo'||id==='pop'||id==='noche'||id==='editorial';}`
);
if (js.includes("id === 'noche'") && js.includes('themeUsesDarkNav')) {
  js = js.replace(
    /id === 'noche'/g,
    "id === 'noche' || id === 'editorial'"
  );
}

// Ensure filter bar paint uses light ink on editorial
if (!js.includes("themeId === 'editorial'")) {
  // soft: ensurePublicFilterBar colors
}

fs.writeFileSync(jsPath, js);
fs.copyFileSync(cssPath, 'C:/Users/Marihuana/Downloads/Apli Chat/dist/assets/catalog-themes.css');
fs.copyFileSync(jsPath, 'C:/Users/Marihuana/Downloads/Apli Chat/dist/assets/catalog-templates.js');

const bust = Date.now();
for (const p of [
  'C:/Users/Marihuana/Downloads/Apli Chat/scratch/prod_deploy_popups_url/index.html',
  'C:/Users/Marihuana/Downloads/Apli Chat/dist/index.html',
]) {
  let h = fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, '');
  h = h.replace(/catalog-themes\.css\?v=\d+/g, 'catalog-themes.css?v=' + bust);
  h = h.replace(/catalog-templates\.js\?v=\d+/g, 'catalog-templates.js?v=' + bust);
  fs.writeFileSync(p, h);
}
console.log('ok', bust, css.includes("data-catalog-theme='editorial'] nav.sticky button"));
