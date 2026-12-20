import fs from 'fs';

const cssPath =
  'C:/Users/Marihuana/Downloads/Apli Chat/scratch/prod_deploy_popups_url/assets/catalog-themes.css';
const jsPath =
  'C:/Users/Marihuana/Downloads/Apli Chat/scratch/prod_deploy_popups_url/assets/catalog-templates.js';

const block = `
/* React facet chips on dark nav (text-gray-800 was invisible) */
html[data-catalog-theme='deportivo'] nav.sticky button,
html[data-catalog-theme='pop'] nav.sticky button,
html[data-catalog-theme='lujo'] nav.sticky button,
html[data-catalog-theme='streetwear'] nav.sticky button,
html[data-catalog-theme='noche'] nav.sticky button,
[data-catalog-theme='deportivo'] nav.sticky button,
[data-catalog-theme='pop'] nav.sticky button,
[data-catalog-theme='lujo'] nav.sticky button,
[data-catalog-theme='streetwear'] nav.sticky button,
[data-catalog-theme='noche'] nav.sticky button {
  color: #ffffff !important;
  -webkit-text-fill-color: #ffffff !important;
  border-color: rgba(255,255,255,.85) !important;
  background: transparent !important;
  opacity: 1 !important;
  visibility: visible !important;
}
html[data-catalog-theme='deportivo'] nav.sticky button .text-gray-800,
html[data-catalog-theme='deportivo'] nav.sticky .text-gray-800,
html[data-catalog-theme='deportivo'] nav.sticky .text-gray-700,
html[data-catalog-theme='deportivo'] nav.sticky .text-gray-900,
html[data-catalog-theme='pop'] nav.sticky .text-gray-800,
html[data-catalog-theme='pop'] nav.sticky .text-gray-700,
html[data-catalog-theme='lujo'] nav.sticky .text-gray-800,
html[data-catalog-theme='lujo'] nav.sticky .text-gray-700,
html[data-catalog-theme='streetwear'] nav.sticky .text-gray-800,
html[data-catalog-theme='streetwear'] nav.sticky .text-gray-700,
[data-catalog-theme='deportivo'] nav.sticky .text-gray-800,
[data-catalog-theme='deportivo'] nav.sticky .text-gray-700,
[data-catalog-theme='pop'] nav.sticky .text-gray-800,
[data-catalog-theme='lujo'] nav.sticky .text-gray-800,
[data-catalog-theme='streetwear'] nav.sticky .text-gray-800 {
  color: #ffffff !important;
  -webkit-text-fill-color: #ffffff !important;
}
html[data-catalog-theme='deportivo'] nav.sticky button.bg-gray-900,
html[data-catalog-theme='deportivo'] nav.sticky .bg-gray-900,
[data-catalog-theme='deportivo'] nav.sticky button.bg-gray-900,
[data-catalog-theme='deportivo'] nav.sticky .bg-gray-900 {
  background: #c8ff00 !important;
  color: #0a0a0a !important;
  -webkit-text-fill-color: #0a0a0a !important;
  border-color: #c8ff00 !important;
}
html[data-catalog-theme='pop'] nav.sticky button.bg-gray-900,
html[data-catalog-theme='pop'] nav.sticky .bg-gray-900,
[data-catalog-theme='pop'] nav.sticky button.bg-gray-900 {
  background: #ffe566 !important;
  color: #111111 !important;
  -webkit-text-fill-color: #111111 !important;
  border-color: #111111 !important;
}
html[data-catalog-theme='lujo'] nav.sticky button.bg-gray-900,
[data-catalog-theme='lujo'] nav.sticky button.bg-gray-900 {
  background: #c5a572 !important;
  color: #0b0b0b !important;
  -webkit-text-fill-color: #0b0b0b !important;
  border-color: #c5a572 !important;
}
html[data-catalog-theme='streetwear'] nav.sticky button.bg-gray-900,
[data-catalog-theme='streetwear'] nav.sticky button.bg-gray-900 {
  background: #ffffff !important;
  color: #000000 !important;
  -webkit-text-fill-color: #000000 !important;
  border-color: #ffffff !important;
}
html[data-catalog-theme='deportivo'] nav.sticky .border-gray-100,
html[data-catalog-theme='pop'] nav.sticky .border-gray-100,
html[data-catalog-theme='lujo'] nav.sticky .border-gray-100,
html[data-catalog-theme='streetwear'] nav.sticky .border-gray-100,
[data-catalog-theme='deportivo'] nav.sticky .border-gray-100,
[data-catalog-theme='pop'] nav.sticky .border-gray-100,
[data-catalog-theme='lujo'] nav.sticky .border-gray-100,
[data-catalog-theme='streetwear'] nav.sticky .border-gray-100 {
  border-color: rgba(255,255,255,.2) !important;
}
`;

let css = fs.readFileSync(cssPath, 'utf8');
if (!css.includes('React facet chips on dark nav')) {
  fs.appendFileSync(cssPath, block);
  console.log('css ok');
} else console.log('css exists');

let js = fs.readFileSync(jsPath, 'utf8');
js = js.replace(
  /var themeAttr = document\.documentElement\.getAttribute\('data-catalog-theme'\) \|\| '';/g,
  `var themeAttr = document.documentElement.getAttribute('data-catalog-theme') || '';
    if (!themeAttr) {
      var themed = document.querySelector('[data-catalog-theme]');
      if (themed) themeAttr = themed.getAttribute('data-catalog-theme') || '';
    }`
);
js = js.replace(/catalog-themes\.css\?v=\d+/g, 'catalog-themes.css?v=28');
fs.writeFileSync(jsPath, js);
fs.copyFileSync(jsPath, 'C:/Users/Marihuana/Downloads/Apli Chat/dist/assets/catalog-templates.js');
fs.copyFileSync(cssPath, 'C:/Users/Marihuana/Downloads/Apli Chat/dist/assets/catalog-themes.css');

const bust = Date.now();
for (const p of [
  'C:/Users/Marihuana/Downloads/Apli Chat/scratch/prod_deploy_popups_url/index.html',
  'C:/Users/Marihuana/Downloads/Apli Chat/dist/index.html',
]) {
  let s = fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, '');
  if (!/^<!DOCTYPE html>/i.test(s)) s = s.replace(/^DOCTYPE html>/i, '<!DOCTYPE html>');
  if (!/^<!DOCTYPE html>/i.test(s)) s = '<!DOCTYPE html>\n' + s;
  s = s.replace(/catalog-themes\.css\?v=\d+/g, 'catalog-themes.css?v=28');
  s = s.replace(/catalog-templates\.js\?v=\d+/g, 'catalog-templates.js?v=' + bust);
  s = s.replace(/apli-catalog-themes-bust:\d+/g, 'apli-catalog-themes-bust:' + bust);
  fs.writeFileSync(p, s);
}
console.log('bust', bust);
