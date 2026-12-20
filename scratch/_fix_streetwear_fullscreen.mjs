import fs from 'fs';

const p =
  'C:/Users/Marihuana/Downloads/Apli Chat/scratch/prod_deploy_popups_url/assets/catalog-themes.css';
let css = fs.readFileSync(p, 'utf8');
css = css.replace(/\n\/\* ===== STREETWEAR FULLSCREEN[\s\S]*$/, '');

const block = `

/* ===== STREETWEAR FULLSCREEN (arregla html con max-width 56rem por selectores rotos) ===== */
html[data-catalog-theme='streetwear'],
html[data-catalog-theme='streetwear-blanco'] {
  max-width: none !important;
  width: 100% !important;
  margin: 0 !important;
  padding: 0 !important;
  display: block !important;
  grid-template-columns: none !important;
}
html[data-catalog-theme='streetwear'] body,
html[data-catalog-theme='streetwear'] #root,
html[data-catalog-theme='streetwear'] #root > div,
html[data-catalog-theme='streetwear'] .min-h-screen {
  max-width: none !important;
  width: 100% !important;
  margin: 0 !important;
  background-color: #050505 !important;
}
html[data-catalog-theme='streetwear-blanco'] body,
html[data-catalog-theme='streetwear-blanco'] #root,
html[data-catalog-theme='streetwear-blanco'] #root > div,
html[data-catalog-theme='streetwear-blanco'] .min-h-screen,
[data-catalog-theme='streetwear-blanco'].min-h-screen,
[data-catalog-theme='streetwear-blanco'] {
  max-width: none !important;
  width: 100% !important;
  margin: 0 !important;
  background-color: #ffffff !important;
}
html[data-catalog-theme='streetwear'] .max-w-7xl,
html[data-catalog-theme='streetwear-blanco'] .max-w-7xl,
[data-catalog-theme='streetwear'] .max-w-7xl,
[data-catalog-theme='streetwear-blanco'] .max-w-7xl {
  max-width: 100% !important;
  width: 100% !important;
  padding-left: 1.25rem !important;
  padding-right: 1.25rem !important;
}
html[data-catalog-theme='streetwear'] [data-apli-theme-chrome='streetwear-header'],
html[data-catalog-theme='streetwear-blanco'] [data-apli-theme-chrome='streetwear-header'],
html[data-catalog-theme='streetwear'] [data-apli-theme-chrome='streetwear-footer'],
html[data-catalog-theme='streetwear-blanco'] [data-apli-theme-chrome='streetwear-footer'] {
  max-width: 100% !important;
  width: 100% !important;
  margin-left: 0 !important;
  margin-right: 0 !important;
}
html[data-catalog-theme='streetwear'] #catalog-products .grid,
html[data-catalog-theme='streetwear'] section.py-12 .grid,
html[data-catalog-theme='streetwear'] section.py-16 .grid,
html[data-catalog-theme='streetwear'] .min-h-screen .grid.grid-cols-1,
html[data-catalog-theme='streetwear-blanco'] #catalog-products .grid,
html[data-catalog-theme='streetwear-blanco'] section.py-12 .grid,
html[data-catalog-theme='streetwear-blanco'] section.py-16 .grid,
html[data-catalog-theme='streetwear-blanco'] .min-h-screen .grid.grid-cols-1,
[data-catalog-theme='streetwear'] .grid,
[data-catalog-theme='streetwear-blanco'] .grid {
  max-width: 100% !important;
  width: 100% !important;
  margin-left: 0 !important;
  margin-right: 0 !important;
  grid-template-columns: repeat(auto-fill, minmax(240px, 1fr)) !important;
}
@media (min-width: 1100px) {
  html[data-catalog-theme='streetwear'] #catalog-products .grid,
  html[data-catalog-theme='streetwear'] section.py-12 .grid,
  html[data-catalog-theme='streetwear-blanco'] #catalog-products .grid,
  html[data-catalog-theme='streetwear-blanco'] section.py-12 .grid,
  [data-catalog-theme='streetwear'] .grid,
  [data-catalog-theme='streetwear-blanco'] .grid {
    grid-template-columns: repeat(4, minmax(0, 1fr)) !important;
  }
}
@media (min-width: 1400px) {
  html[data-catalog-theme='streetwear'] #catalog-products .grid,
  html[data-catalog-theme='streetwear'] section.py-12 .grid,
  html[data-catalog-theme='streetwear-blanco'] #catalog-products .grid,
  html[data-catalog-theme='streetwear-blanco'] section.py-12 .grid,
  [data-catalog-theme='streetwear'] .grid,
  [data-catalog-theme='streetwear-blanco'] .grid {
    grid-template-columns: repeat(5, minmax(0, 1fr)) !important;
  }
}
`;

fs.writeFileSync(p, css + block);
console.log('ok', (css + block).length);
