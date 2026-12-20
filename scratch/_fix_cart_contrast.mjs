import fs from 'fs';

const cssPath =
  'C:/Users/Marihuana/Downloads/Apli Chat/scratch/prod_deploy_popups_url/assets/catalog-themes.css';
const jsPath =
  'C:/Users/Marihuana/Downloads/Apli Chat/scratch/prod_deploy_popups_url/assets/catalog-templates.js';

let css = fs.readFileSync(cssPath, 'utf8');

const block = `
/* Cart / modals: keep readable on dark design themes (no white-on-gold) */
html[data-catalog-theme='lujo'] .fixed.inset-y-0.right-0,
html[data-catalog-theme='lujo'] .fixed.right-0.top-0,
html[data-catalog-theme='deportivo'] .fixed.inset-y-0.right-0,
html[data-catalog-theme='deportivo'] .fixed.right-0.top-0,
html[data-catalog-theme='noche'] .fixed.inset-y-0.right-0,
html[data-catalog-theme='streetwear'] .fixed.inset-y-0.right-0,
html[data-catalog-theme='pop'] .fixed.inset-y-0.right-0,
[data-apli-cart-drawer='1'] {
  background: #ffffff !important;
  color: #111111 !important;
}
html[data-catalog-theme='lujo'] .fixed.inset-y-0.right-0 h2,
html[data-catalog-theme='lujo'] .fixed.inset-y-0.right-0 h3,
html[data-catalog-theme='lujo'] .fixed.inset-y-0.right-0 .text-gray-900,
html[data-catalog-theme='lujo'] .fixed.inset-y-0.right-0 .font-semibold,
html[data-catalog-theme='lujo'] .fixed.inset-y-0.right-0 .font-bold,
html[data-catalog-theme='lujo'] .fixed.right-0.top-0 h2,
html[data-catalog-theme='lujo'] .fixed.right-0.top-0 .text-gray-900,
html[data-catalog-theme='deportivo'] .fixed.inset-y-0.right-0 h2,
html[data-catalog-theme='deportivo'] .fixed.inset-y-0.right-0 .text-gray-900,
html[data-catalog-theme='deportivo'] .fixed.inset-y-0.right-0 .font-bold,
[data-apli-cart-drawer='1'] h2,
[data-apli-cart-drawer='1'] .text-gray-900,
[data-apli-cart-drawer='1'] .font-semibold,
[data-apli-cart-drawer='1'] .font-bold {
  color: #111111 !important;
  -webkit-text-fill-color: #111111 !important;
}
html[data-catalog-theme='lujo'] .fixed.inset-y-0.right-0 .text-gray-500,
html[data-catalog-theme='lujo'] .fixed.inset-y-0.right-0 .text-gray-600,
html[data-catalog-theme='lujo'] .fixed.inset-y-0.right-0 .text-gray-700,
html[data-catalog-theme='lujo'] .fixed.inset-y-0.right-0 .text-gray-400,
[data-apli-cart-drawer='1'] .text-gray-500,
[data-apli-cart-drawer='1'] .text-gray-600,
[data-apli-cart-drawer='1'] .text-gray-700 {
  color: #4b5563 !important;
  -webkit-text-fill-color: #4b5563 !important;
}
html[data-catalog-theme='lujo'] .fixed.inset-y-0.right-0 .text-red-600,
html[data-catalog-theme='lujo'] .fixed.right-0.top-0 .text-red-600,
[data-apli-cart-drawer='1'] .text-red-600 {
  color: #dc2626 !important;
  -webkit-text-fill-color: #dc2626 !important;
}
/* Gold/lime accent CTAs need dark label text */
html[data-catalog-theme='lujo'] .fixed button.text-white,
html[data-catalog-theme='lujo'] .fixed button[class*='text-white'],
html[data-catalog-theme='lujo'] button[style*='background'][class*='text-white'],
html[data-catalog-theme='lujo'] .fixed.inset-0 button[style*='background'],
html[data-catalog-theme='deportivo'] .fixed button.text-white,
html[data-catalog-theme='deportivo'] .fixed button[class*='text-white'],
html[data-catalog-theme='deportivo'] button[style*='background'][class*='text-white'],
[data-apli-cart-drawer='1'] button.text-white,
[data-apli-cart-drawer='1'] button[class*='text-white'],
[data-apli-variant-modal] button.text-white {
  color: #0b0b0b !important;
  -webkit-text-fill-color: #0b0b0b !important;
}
html[data-catalog-theme='lujo'] .fixed.inset-y-0.right-0 button[style*='background'],
html[data-catalog-theme='deportivo'] .fixed.inset-y-0.right-0 button[style*='background'],
[data-apli-cart-drawer='1'] button[style*='background'] {
  font-weight: 800 !important;
}
/* Lujo chrome subtitle: brighter */
[data-apli-theme-chrome='lujo-header'] .lux-sub {
  color: #e8d9b8 !important;
  opacity: 1 !important;
}
[data-apli-theme-chrome='lujo-header'] .lux-brand {
  color: #d4b483 !important;
}
`;

if (css.includes('Cart / modals: keep readable on dark design themes')) {
  css = css.replace(
    /\/\* Cart \/ modals: keep readable on dark design themes[\s\S]*?\[data-apli-theme-chrome='lujo-header'\] \.lux-brand \{[\s\S]*?\}\n?/,
    block
  );
} else {
  css += block;
}

fs.writeFileSync(cssPath, css);

let js = fs.readFileSync(jsPath, 'utf8');
// Accent CTA paint: dark text when accent is light (gold/lime)
js = js.replace(
  /color: isStreetwearLight\(theme\)\s*\n\s*\? '#ffffff'\s*\n\s*: isStreetwearFamily\(theme\)\s*\n\s*\? '#111111'\s*\n\s*: '#fff',/g,
  `color: isStreetwearLight(theme)
            ? '#ffffff'
            : isStreetwearFamily(theme)
              ? '#111111'
              : theme.id === 'lujo' || theme.id === 'deportivo' || theme.id === 'pop'
                ? '#0b0b0b'
                : '#fff',`
);

if (!js.includes('function ensureCartDrawerContrast')) {
  const fn = `
  function ensureCartDrawerContrast() {
    if (!isPublicCatalogPage()) return;
    document.querySelectorAll('.fixed.inset-y-0.right-0, .fixed.right-0.top-0').forEach(function (el) {
      if (!el || el.getAttribute('data-apli-cart-drawer') === '1') return;
      var t = String(el.textContent || '');
      if (/Tu pedido|Carrito|Total:|Ver opciones|Enviar compra|Limpiar/i.test(t)) {
        el.setAttribute('data-apli-cart-drawer', '1');
      }
    });
    document.querySelectorAll('.fixed.inset-0.z-\\[80\\], .fixed.inset-0[class*=\\'z-[80]\\']').forEach(function (el) {
      if (/Ver opciones|Agregar al carrito|talla|color/i.test(String(el.textContent || ''))) {
        el.setAttribute('data-apli-variant-modal', '1');
      }
    });
    var themeId = document.documentElement.getAttribute('data-catalog-theme') || '';
    if (themeId !== 'lujo' && themeId !== 'deportivo' && themeId !== 'pop') return;
    document.querySelectorAll('[data-apli-cart-drawer="1"] button, [data-apli-variant-modal] button').forEach(function (btn) {
      var st = String(btn.getAttribute('style') || '');
      var txt = String(btn.textContent || '').toLowerCase();
      if (st.indexOf('background') !== -1 || /ver opciones|enviar|ocultar|agregar/.test(txt)) {
        btn.style.setProperty('color', '#0b0b0b', 'important');
        btn.style.setProperty('-webkit-text-fill-color', '#0b0b0b', 'important');
      }
    });
  }
`;
  js = js.replace(
    '  function ensurePublicBrandBanner() {',
    fn + '\n  function ensurePublicBrandBanner() {'
  );
  js = js.replace(
    '    ensurePublicBrandBanner();\n    applyDesignChrome(theme);',
    '    ensurePublicBrandBanner();\n    ensureCartDrawerContrast();\n    applyDesignChrome(theme);'
  );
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
  if (!/^<!DOCTYPE html>/i.test(h)) h = h.replace(/^DOCTYPE html>/i, '<!DOCTYPE html>');
  h = h.replace(/catalog-themes\.css\?v=\d+/g, 'catalog-themes.css?v=' + bust);
  h = h.replace(/catalog-templates\.js\?v=\d+/g, 'catalog-templates.js?v=' + bust);
  fs.writeFileSync(p, h);
}
console.log('ok', bust, {
  css: css.includes('Cart / modals: keep readable'),
  jsFn: js.includes('ensureCartDrawerContrast'),
});
