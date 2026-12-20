import fs from 'fs';

const p =
  'C:/Users/Marihuana/Downloads/Apli Chat/scratch/prod_deploy_popups_url/assets/catalog-templates.js';
let s = fs.readFileSync(p, 'utf8');

s = s.replace(
  /document\.querySelectorAll\('\.fixed\.inset-0[^']*'\)\.forEach\(function \(el\) \{/,
  "document.querySelectorAll('.fixed.inset-0').forEach(function (el) {"
);

s = s.replace(
  "if (!el || el.getAttribute('data-apli-cart-drawer') === '1') return;",
  'if (!el) return;'
);

fs.writeFileSync(p, s);
fs.copyFileSync(p, 'C:/Users/Marihuana/Downloads/Apli Chat/dist/assets/catalog-templates.js');

try {
  // eslint-disable-next-line no-new-func
  new Function(s);
  console.log('js syntax ok');
} catch (e) {
  console.log('SYNTAX ERROR', e.message);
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
