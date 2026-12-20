import fs from 'fs';

const cssPath =
  'C:/Users/Marihuana/Downloads/Apli Chat/scratch/prod_deploy_popups_url/assets/catalog-themes.css';
const jsPath =
  'C:/Users/Marihuana/Downloads/Apli Chat/scratch/prod_deploy_popups_url/assets/catalog-templates.js';

let css = fs.readFileSync(cssPath, 'utf8');

// Kill the rule that paints right drawers with dark theme tokens
css = css.replace(
  /\/\* Otros temas: paneles usan tokens del tema \*\/\s*html\[data-catalog-theme\]:not\(\[data-catalog-theme='classic'\]\) \.fixed\.inset-y-0\.right-0,\s*html\[data-catalog-theme\]:not\(\[data-catalog-theme='classic'\]\) \.fixed\.right-0\.top-0 \{\s*background: var\(--cat-card-bg, #fff\) !important;\s*color: var\(--cat-page-fg, #111\) !important;\s*\}/,
  `/* Right drawers (Tu pedido / Carrito) stay light and readable on ALL themes */
html[data-catalog-theme]:not([data-catalog-theme='classic']) .fixed.inset-y-0.right-0,
html[data-catalog-theme]:not([data-catalog-theme='classic']) .fixed.right-0.top-0,
html[data-catalog-theme='lujo'] .fixed.inset-y-0.right-0,
html[data-catalog-theme='deportivo'] .fixed.inset-y-0.right-0,
html[data-catalog-theme='noche'] .fixed.inset-y-0.right-0,
html[data-catalog-theme='streetwear'] .fixed.inset-y-0.right-0,
html[data-catalog-theme='pop'] .fixed.inset-y-0.right-0 {
  background: #ffffff !important;
  color: #111111 !important;
}`
);

const titleBlock = `
/* Tu pedido title MUST be visible */
html[data-catalog-theme] .fixed.inset-y-0.right-0 h2,
html[data-catalog-theme] .fixed.inset-y-0.right-0 h2.text-xl,
html[data-catalog-theme] .fixed.inset-y-0.right-0 h2.font-bold,
html[data-catalog-theme] .fixed.inset-y-0.right-0 .text-gray-900,
html[data-catalog-theme] .fixed.right-0.top-0 h2,
html[data-catalog-theme] .fixed.right-0.top-0 .text-gray-900,
html[data-catalog-theme='lujo'] .fixed.inset-y-0.right-0 h2,
html[data-catalog-theme='lujo'] .fixed.inset-y-0.right-0 .text-gray-900,
html[data-catalog-theme='lujo'] .fixed.inset-y-0.right-0 .font-bold,
[data-apli-cart-drawer='1'] h2,
[data-apli-cart-drawer='1'] .text-gray-900,
[data-apli-cart-drawer='1'] .font-bold {
  color: #111111 !important;
  -webkit-text-fill-color: #111111 !important;
  opacity: 1 !important;
  visibility: visible !important;
}
html[data-catalog-theme] .fixed.inset-y-0.right-0 .text-gray-700,
html[data-catalog-theme] .fixed.inset-y-0.right-0 .text-gray-400,
html[data-catalog-theme] .fixed.inset-y-0.right-0 svg {
  color: #374151 !important;
  stroke: #374151 !important;
  opacity: 1 !important;
}
`;

if (css.includes('Tu pedido title MUST be visible')) {
  css = css.replace(
    /\/\* Tu pedido title MUST be visible \*\/[\s\S]*?stroke: #374151 !important;\n  opacity: 1 !important;\n\}\n?/,
    titleBlock
  );
} else {
  css += titleBlock;
}

fs.writeFileSync(cssPath, css);

let js = fs.readFileSync(jsPath, 'utf8');

const newCartFn = `  function ensureCartDrawerContrast() {
    if (!isPublicCatalogPage()) return;
    document.querySelectorAll('.fixed.inset-y-0.right-0, .fixed.right-0.top-0').forEach(function (el) {
      if (!el) return;
      var t = String(el.textContent || '');
      if (!/Tu pedido|Carrito|Total:|Ver opciones|Enviar compra|Limpiar/i.test(t)) return;
      el.setAttribute('data-apli-cart-drawer', '1');
      el.style.setProperty('background', '#ffffff', 'important');
      el.style.setProperty('background-color', '#ffffff', 'important');
      el.style.setProperty('color', '#111111', 'important');
      el.querySelectorAll('h2, h3, .text-gray-900, .font-bold, .font-semibold').forEach(function (node) {
        var nt = String(node.textContent || '');
        // Keep gold/red price accents alone; force titles dark on white
        if (/^S\\//.test(nt.trim())) return;
        node.style.setProperty('color', '#111111', 'important');
        node.style.setProperty('-webkit-text-fill-color', '#111111', 'important');
        node.style.setProperty('opacity', '1', 'important');
      });
      el.querySelectorAll('.text-gray-700, .text-gray-500, .text-gray-400, svg').forEach(function (node) {
        node.style.setProperty('color', '#374151', 'important');
        if (node.tagName === 'svg' || node.tagName === 'SVG') {
          node.style.setProperty('stroke', '#374151', 'important');
        }
      });
      el.querySelectorAll('button').forEach(function (btn) {
        var st = String(btn.getAttribute('style') || '');
        var txt = String(btn.textContent || '').toLowerCase();
        if (st.indexOf('background') !== -1 || /ver opciones|enviar|ocultar|agregar/.test(txt)) {
          btn.style.setProperty('color', '#0b0b0b', 'important');
          btn.style.setProperty('-webkit-text-fill-color', '#0b0b0b', 'important');
        }
      });
    });
  }
`;

if (js.includes('function ensureCartDrawerContrast')) {
  js = js.replace(
    /  function ensureCartDrawerContrast\(\) \{[\s\S]*?\n  \}\n\n  function ensurePublicBrandBanner/,
    newCartFn + '\n  function ensurePublicBrandBanner'
  );
  console.log('replaced cart fn');
} else {
  console.log('cart fn missing');
}

// Call cart contrast more often when panels open
if (!js.includes('setInterval(ensureCartDrawerContrast')) {
  js = js.replace(
    'setInterval(function () {\n    if (isPublicCatalogPage() && cachedPublicTheme) {\n      applyThemeToDocument(cachedPublicTheme);',
    "setInterval(ensureCartDrawerContrast, 800);\n  setInterval(function () {\n    if (isPublicCatalogPage() && cachedPublicTheme) {\n      applyThemeToDocument(cachedPublicTheme);"
  );
  console.log('added interval');
}

fs.writeFileSync(jsPath, js);
fs.copyFileSync(cssPath, 'C:/Users/Marihuana/Downloads/Apli Chat/dist/assets/catalog-themes.css');
fs.copyFileSync(jsPath, 'C:/Users/Marihuana/Downloads/Apli Chat/dist/assets/catalog-templates.js');

try {
  new Function(js);
  console.log('js ok');
} catch (e) {
  console.log('SYNTAX', e.message);
}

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
console.log('bust', bust, 'cssHasTitle', css.includes('Tu pedido title MUST be visible'));
