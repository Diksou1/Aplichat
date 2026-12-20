import fs from 'fs';

const cssPath =
  'C:/Users/Marihuana/Downloads/Apli Chat/scratch/prod_deploy_popups_url/assets/catalog-themes.css';
let css = fs.readFileSync(cssPath, 'utf8');
const block = `
/* Brand name on dark nav must stay white (beats Tailwind text-gray-900) */
html[data-catalog-theme='pop'] nav.sticky .text-gray-900,
html[data-catalog-theme='deportivo'] nav.sticky .text-gray-900,
html[data-catalog-theme='lujo'] nav.sticky .text-gray-900,
html[data-catalog-theme='streetwear'] nav.sticky .text-gray-900,
html[data-catalog-theme='pop'] nav.sticky span.font-bold,
html[data-catalog-theme='deportivo'] nav.sticky span.font-bold,
html[data-catalog-theme='lujo'] nav.sticky span.font-bold,
html[data-catalog-theme='streetwear'] nav.sticky span.font-bold,
[data-catalog-theme='pop'] nav.sticky .text-gray-900,
[data-catalog-theme='deportivo'] nav.sticky .text-gray-900,
[data-catalog-theme='lujo'] nav.sticky .text-gray-900,
[data-catalog-theme='streetwear'] nav.sticky .text-gray-900,
[data-catalog-theme='pop'] nav.sticky span.font-bold,
[data-catalog-theme='deportivo'] nav.sticky span.font-bold,
[data-catalog-theme='lujo'] nav.sticky span.font-bold,
[data-catalog-theme='streetwear'] nav.sticky span.font-bold {
  color: #ffffff !important;
  -webkit-text-fill-color: #ffffff !important;
  opacity: 1 !important;
  visibility: visible !important;
}
html[data-catalog-theme='pop'] nav.sticky svg,
html[data-catalog-theme='deportivo'] nav.sticky svg,
html[data-catalog-theme='lujo'] nav.sticky svg,
[data-catalog-theme='pop'] nav.sticky svg,
[data-catalog-theme='deportivo'] nav.sticky svg,
[data-catalog-theme='lujo'] nav.sticky svg {
  color: #ffffff !important;
  stroke: #ffffff !important;
}
[data-apli-theme-chrome='pop-header'] .pop-burst {
  font-family: system-ui, sans-serif !important;
  font-size: 1.25rem !important;
  font-weight: 900 !important;
  color: #ff2e63 !important;
}
`;
if (!css.includes('Brand name on dark nav must stay white')) {
  fs.appendFileSync(cssPath, block);
  console.log('css appended');
} else {
  console.log('css already present');
}

const jsPath =
  'C:/Users/Marihuana/Downloads/Apli Chat/scratch/prod_deploy_popups_url/assets/catalog-templates.js';
let js = fs.readFileSync(jsPath, 'utf8');
js = js.replace(
  /<span class="pop-burst"[^>]*>[\s\S]*?<\/span>/g,
  '<span class="pop-burst" aria-hidden="true">*</span>'
);
js = js.replace(/catalog-themes\.css\?v=\d+/g, 'catalog-themes.css?v=27');
fs.writeFileSync(jsPath, js);
fs.copyFileSync(jsPath, 'C:/Users/Marihuana/Downloads/Apli Chat/dist/assets/catalog-templates.js');
fs.copyFileSync(cssPath, 'C:/Users/Marihuana/Downloads/Apli Chat/dist/assets/catalog-themes.css');

const bust = Date.now();
for (const p of [
  'C:/Users/Marihuana/Downloads/Apli Chat/scratch/prod_deploy_popups_url/index.html',
  'C:/Users/Marihuana/Downloads/Apli Chat/dist/index.html',
]) {
  let s = fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, '');
  s = s.replace(/^DOCTYPE html>/i, '<!DOCTYPE html>');
  if (!/^<!DOCTYPE html>/i.test(s)) s = '<!DOCTYPE html>\n' + s;
  s = s.replace(/catalog-themes\.css\?v=\d+/g, 'catalog-themes.css?v=27');
  s = s.replace(/catalog-templates\.js\?v=\d+/g, 'catalog-templates.js?v=' + bust);
  s = s.replace(/apli-catalog-themes-bust:\d+/g, 'apli-catalog-themes-bust:' + bust);
  fs.writeFileSync(p, s);
  console.log('html', bust, s.slice(0, 15));
}

console.log('done');
