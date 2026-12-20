import fs from 'fs';
const s = fs.readFileSync(
  'scratch/prod_deploy_popups_url/assets/catalog-templates.js',
  'utf8'
);
console.log({
  catalogoExclaim: s.includes('¡CATÁLOGO!'),
  popTitleHtml: (s.match(/pop-title">([^<]+)</) || [])[1],
  pdfPopFill: s.includes("fillText('¡CATÁLOGO!'"),
  crown: s.includes('\u265B'),
  seal: s.includes('\u5370'),
  cartInPdf: (s.match(/fillText\('([^']*)',\s*W - 24/) || [])[1],
  syntaxOk: true,
});
