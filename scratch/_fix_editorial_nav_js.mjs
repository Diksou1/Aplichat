import fs from 'fs';

const p =
  'C:/Users/Marihuana/Downloads/Apli Chat/scratch/prod_deploy_popups_url/assets/catalog-templates.js';
let s = fs.readFileSync(p, 'utf8');

s = s.replace(
  /function themeUsesDarkNav\(themeOrId\) \{[\s\S]*?\n  \}/,
  `function themeUsesDarkNav(themeOrId) {
    var id =
      typeof themeOrId === 'string'
        ? themeOrId
        : themeOrId && themeOrId.id
          ? themeOrId.id
          : '';
    return (
      id === 'streetwear' ||
      id === 'deportivo' ||
      id === 'lujo' ||
      id === 'pop' ||
      id === 'noche' ||
      id === 'editorial'
    );
  }`
);

if (!s.includes('function ensureEditorialNavContrast')) {
  const fn = `
  function ensureEditorialNavContrast() {
    if (!isPublicCatalogPage()) return;
    var id = document.documentElement.getAttribute('data-catalog-theme') || '';
    if (id !== 'editorial' && id !== 'noche') return;
    document.querySelectorAll('nav.sticky button, #apli-pub-filter-bar button').forEach(function (btn) {
      var txt = String(btn.textContent || '').toLowerCase();
      var isTodo = txt.indexOf('todo') !== -1;
      if (isTodo) {
        btn.style.setProperty('background', '#ffffff', 'important');
        btn.style.setProperty('color', '#0c0a09', 'important');
        btn.style.setProperty('-webkit-text-fill-color', '#0c0a09', 'important');
        btn.style.setProperty('border-color', '#ffffff', 'important');
      } else {
        btn.style.setProperty('color', '#ffffff', 'important');
        btn.style.setProperty('-webkit-text-fill-color', '#ffffff', 'important');
        btn.style.setProperty('border-color', 'rgba(255,255,255,.85)', 'important');
        btn.style.setProperty('background', 'transparent', 'important');
        btn.style.setProperty('opacity', '1', 'important');
      }
    });
    document
      .querySelectorAll('nav.sticky .text-gray-800, nav.sticky .text-gray-900, nav.sticky .text-gray-700, nav.sticky span, nav.sticky svg')
      .forEach(function (el) {
        var parentBtn = el.closest ? el.closest('button') : null;
        if (parentBtn && /todo/i.test(String(parentBtn.textContent || ''))) return;
        el.style.setProperty('color', '#ffffff', 'important');
        el.style.setProperty('-webkit-text-fill-color', '#ffffff', 'important');
        if (el.tagName === 'svg' || el.tagName === 'SVG') {
          el.style.setProperty('stroke', '#ffffff', 'important');
        }
      });
  }
`;
  s = s.replace(
    '  function ensureCartDrawerContrast() {',
    fn + '\n  function ensureCartDrawerContrast() {'
  );
  s = s.replace(
    '    ensureCartDrawerContrast();',
    '    ensureCartDrawerContrast();\n    ensureEditorialNavContrast();'
  );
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
for (const h of [
  'C:/Users/Marihuana/Downloads/Apli Chat/scratch/prod_deploy_popups_url/index.html',
  'C:/Users/Marihuana/Downloads/Apli Chat/dist/index.html',
]) {
  let t = fs.readFileSync(h, 'utf8').replace(/^\uFEFF/, '');
  t = t.replace(/catalog-themes\.css\?v=\d+/g, 'catalog-themes.css?v=' + bust);
  t = t.replace(/catalog-templates\.js\?v=\d+/g, 'catalog-templates.js?v=' + bust);
  fs.writeFileSync(h, t);
}
console.log({
  bust,
  hasEditorial: /id === 'editorial'/.test(s),
  hasFn: s.includes('ensureEditorialNavContrast'),
});
