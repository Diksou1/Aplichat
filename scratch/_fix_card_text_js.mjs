import fs from 'fs';

const p =
  'C:/Users/Marihuana/Downloads/Apli Chat/scratch/prod_deploy_popups_url/assets/catalog-templates.js';
let s = fs.readFileSync(p, 'utf8');

const fn = `
  function ensureProductCardTextContrast() {
    if (!isPublicCatalogPage()) return;
    var themeId = document.documentElement.getAttribute('data-catalog-theme') || '';
    var dark =
      themeId === 'lujo' ||
      themeId === 'deportivo' ||
      themeId === 'noche' ||
      themeId === 'streetwear';
    if (!dark) return;
    var fg = themeId === 'deportivo' ? '#f5f5f5' : '#f8f1e3';
    var muted = themeId === 'deportivo' ? '#d0d0d0' : '#e8d9b8';
    var accent =
      themeId === 'deportivo' ? '#c8ff00' : themeId === 'lujo' ? '#c5a572' : '#ffffff';
    document
      .querySelectorAll('#catalog-products .grid > div, .catalog-product-card')
      .forEach(function (card) {
        card.style.setProperty('color', fg, 'important');
        card
          .querySelectorAll(
            'h3, h3 button, p, span, .text-gray-900, .text-gray-800, .text-gray-700, .text-gray-600, .text-gray-500, .text-gray-400'
          )
          .forEach(function (el) {
            if (el.closest && el.closest('button.inline-flex')) return;
            var txt = String(el.textContent || '');
            var isPrice =
              /S\\/\\s*\\d/.test(txt) ||
              (el.classList && el.classList.contains('text-xl'));
            var isMuted =
              el.tagName === 'P' ||
              (el.classList &&
                (el.classList.contains('text-xs') || el.classList.contains('text-sm')));
            var col = isPrice ? accent : isMuted ? muted : fg;
            el.style.setProperty('color', col, 'important');
            el.style.setProperty('-webkit-text-fill-color', col, 'important');
            el.style.setProperty('opacity', '1', 'important');
          });
        card.querySelectorAll('button').forEach(function (btn) {
          var t = String(btn.textContent || '').toLowerCase();
          if (t.indexOf('agregar') !== -1 || btn.classList.contains('inline-flex')) {
            btn.style.setProperty('background', accent, 'important');
            btn.style.setProperty('color', '#0b0b0b', 'important');
            btn.style.setProperty('-webkit-text-fill-color', '#0b0b0b', 'important');
          } else {
            btn.style.setProperty('background', 'transparent', 'important');
            btn.style.setProperty('color', fg, 'important');
            btn.style.setProperty('-webkit-text-fill-color', fg, 'important');
          }
        });
      });
    document.querySelectorAll('#catalog-products h2, #catalog-products .text-2xl').forEach(function (el) {
      el.style.setProperty('color', fg, 'important');
      el.style.setProperty('-webkit-text-fill-color', fg, 'important');
    });
    document.querySelectorAll('input[type="text"], input[type="search"]').forEach(function (el) {
      el.style.setProperty('color', fg, 'important');
      el.style.setProperty('-webkit-text-fill-color', fg, 'important');
    });
  }
`;

if (!s.includes('function ensureProductCardTextContrast')) {
  s = s.replace(
    '  function ensureCartDrawerContrast() {',
    fn + '\n  function ensureCartDrawerContrast() {'
  );
  s = s.replace(
    '    ensureCartDrawerContrast();\n    applyDesignChrome(theme);',
    '    ensureCartDrawerContrast();\n    applyDesignChrome(theme);\n    ensureProductCardTextContrast();'
  );
  if (!s.includes('ensureProductCardTextContrast();')) {
    s = s.replace(
      '    applyDesignChrome(theme);',
      '    applyDesignChrome(theme);\n    ensureProductCardTextContrast();'
    );
  }
  console.log('injected');
} else {
  console.log('already present');
}

fs.writeFileSync(p, s);
fs.copyFileSync(p, 'C:/Users/Marihuana/Downloads/Apli Chat/dist/assets/catalog-templates.js');
fs.copyFileSync(
  'C:/Users/Marihuana/Downloads/Apli Chat/scratch/prod_deploy_popups_url/assets/catalog-themes.css',
  'C:/Users/Marihuana/Downloads/Apli Chat/dist/assets/catalog-themes.css'
);

try {
  new Function(s);
  console.log('syntax ok');
} catch (e) {
  console.log('SYNTAX', e.message);
}

const bust = Date.now();
for (const html of [
  'C:/Users/Marihuana/Downloads/Apli Chat/scratch/prod_deploy_popups_url/index.html',
  'C:/Users/Marihuana/Downloads/Apli Chat/dist/index.html',
]) {
  let h = fs.readFileSync(html, 'utf8').replace(/^\uFEFF/, '');
  h = h.replace(/catalog-themes\.css\?v=\d+/g, 'catalog-themes.css?v=' + bust);
  h = h.replace(/catalog-templates\.js\?v=\d+/g, 'catalog-templates.js?v=' + bust);
  fs.writeFileSync(html, h);
}
console.log('bust', bust);
