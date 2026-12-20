import fs from 'fs';

const cssPath =
  'C:/Users/Marihuana/Downloads/Apli Chat/scratch/prod_deploy_popups_url/assets/catalog-themes.css';
const jsPath =
  'C:/Users/Marihuana/Downloads/Apli Chat/scratch/prod_deploy_popups_url/assets/catalog-templates.js';

let css = fs.readFileSync(cssPath, 'utf8');

// Force-show brand banner for design themes (overrides earlier display:none)
const showBlock = `
/* Brand banner image must stay visible on design themes */
html[data-catalog-theme='industrial'] section.bg-cover,
html[data-catalog-theme='industrial'] section.h-64,
html[data-catalog-theme='industrial'] section.h-80,
html[data-catalog-theme='deportivo'] section.bg-cover,
html[data-catalog-theme='deportivo'] section.h-64,
html[data-catalog-theme='deportivo'] section.h-80,
html[data-catalog-theme='lujo'] section.bg-cover,
html[data-catalog-theme='lujo'] section.h-64,
html[data-catalog-theme='lujo'] section.h-80,
html[data-catalog-theme='pop'] section.bg-cover,
html[data-catalog-theme='pop'] section.h-64,
html[data-catalog-theme='pop'] section.h-80,
html[data-catalog-theme='tinta'] section.bg-cover,
html[data-catalog-theme='tinta'] section.h-64,
html[data-catalog-theme='tinta'] section.h-80,
[data-catalog-theme='industrial'] section.bg-cover,
[data-catalog-theme='deportivo'] section.bg-cover,
[data-catalog-theme='lujo'] section.bg-cover,
[data-catalog-theme='pop'] section.bg-cover,
[data-catalog-theme='tinta'] section.bg-cover,
section[data-apli-brand-banner='1'] {
  display: flex !important;
  visibility: visible !important;
  opacity: 1 !important;
  min-height: 16rem !important;
  background-size: cover !important;
  background-position: center !important;
}
`;

if (css.includes('Brand banner image must stay visible on design themes')) {
  css = css.replace(
    /\/\* Brand banner image must stay visible on design themes \*\/[\s\S]*?section\[data-apli-brand-banner='1'\][\s\S]*?\}\n?/,
    showBlock
  );
} else {
  css += showBlock;
}

fs.writeFileSync(cssPath, css);

let js = fs.readFileSync(jsPath, 'utf8');

const injectFn = `
  function ensurePublicBrandBanner() {
    if (!isPublicCatalogPage()) return;
    var brand = (publicCatalogCache && publicCatalogCache.brand) || {};
    var url = String(brand.backgroundUrl || '').trim();
    if (!url || url.indexOf('css:') === 0) return;
    var existing =
      document.querySelector('section[data-apli-brand-banner="1"]') ||
      document.querySelector('section.bg-cover.h-64, section.bg-cover.h-80, section.h-64.bg-cover, section.h-80.bg-cover');
    var name = normalizeStoreName(brand.name || cachedStoreName || '');
    if (existing) {
      existing.style.backgroundImage = 'url(' + url + ')';
      existing.style.backgroundSize = 'cover';
      existing.style.backgroundPosition = 'center';
      existing.style.display = 'flex';
      existing.setAttribute('data-apli-brand-banner', '1');
      return;
    }
    var nav = document.querySelector('nav.sticky') || document.querySelector('nav');
    var section = document.createElement('section');
    section.setAttribute('data-apli-brand-banner', '1');
    section.className = 'relative h-64 md:h-80 flex items-center justify-center bg-cover bg-center';
    section.style.cssText =
      'position:relative;min-height:16rem;display:flex;align-items:center;justify-content:center;background-image:url(' +
      url +
      ');background-size:cover;background-position:center;';
    section.innerHTML =
      '<div style="position:absolute;inset:0;background:linear-gradient(to bottom,rgba(0,0,0,.35),rgba(0,0,0,.45));pointer-events:none"></div>' +
      '<div style="position:relative;z-index:10;text-align:center;padding:0 1rem">' +
      '<h1 style="margin:0;font:700 clamp(2rem,6vw,3.5rem)/1.1 system-ui,sans-serif;color:#fff;letter-spacing:-0.02em;text-shadow:0 2px 12px rgba(0,0,0,.55)">' +
      (name || '') +
      '</h1></div>';
    var products = document.getElementById('catalog-products');
    if (nav && nav.parentNode) {
      if (nav.nextSibling) nav.parentNode.insertBefore(section, nav.nextSibling);
      else nav.parentNode.appendChild(section);
    } else if (products && products.parentNode) {
      products.parentNode.insertBefore(section, products);
    } else {
      document.body.insertBefore(section, document.body.firstChild);
    }
  }
`;

if (!js.includes('function ensurePublicBrandBanner')) {
  js = js.replace(
    '  function applyThemeToDocument(theme) {',
    injectFn + '\n  function applyThemeToDocument(theme) {'
  );
}

if (!js.includes('ensurePublicBrandBanner()')) {
  js = js.replace(
    '    applyDesignChrome(theme);',
    '    ensurePublicBrandBanner();\n    applyDesignChrome(theme);'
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
console.log('ok', {
  bust,
  hasFn: js.includes('function ensurePublicBrandBanner'),
  hasCall: js.includes('ensurePublicBrandBanner()'),
  cssOk: css.includes('Brand banner image must stay visible'),
});
