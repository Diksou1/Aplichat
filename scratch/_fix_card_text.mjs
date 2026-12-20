import fs from 'fs';

const cssPath =
  'C:/Users/Marihuana/Downloads/Apli Chat/scratch/prod_deploy_popups_url/assets/catalog-themes.css';
let css = fs.readFileSync(cssPath, 'utf8');

// Replace the broken "all buttons dark" lujo rule with title vs CTA split
const oldLujoBtn =
  /html\[data-catalog-theme='lujo'\] \.min-h-screen \.grid > div button \{[\s\S]*?text-transform: uppercase !important;\n\}/;

const newLujoBtn = `html[data-catalog-theme='lujo'] .min-h-screen .grid > div button,
html[data-catalog-theme='lujo'] #catalog-products .grid > div button {
  background: transparent !important;
  color: #f8f1e3 !important;
  -webkit-text-fill-color: #f8f1e3 !important;
  border-radius: 0 !important;
  font-weight: 700 !important;
  letter-spacing: 0 !important;
  text-transform: none !important;
}
html[data-catalog-theme='lujo'] .min-h-screen .grid > div button.inline-flex,
html[data-catalog-theme='lujo'] #catalog-products .grid > div button.inline-flex,
html[data-catalog-theme='lujo'] .min-h-screen .grid > div .flex.items-center.justify-between button,
html[data-catalog-theme='lujo'] #catalog-products .grid > div .flex.items-center.justify-between button {
  background: #c5a572 !important;
  color: #0b0b0b !important;
  -webkit-text-fill-color: #0b0b0b !important;
  font-weight: 800 !important;
  letter-spacing: 0.06em !important;
  text-transform: uppercase !important;
  padding: 0.5rem 1rem !important;
}`;

if (oldLujoBtn.test(css)) {
  css = css.replace(oldLujoBtn, newLujoBtn);
  console.log('replaced lujo button rule');
} else {
  console.log('lujo button rule not found as expected');
}

// Same bug on deportivo
const oldDepBtn =
  /html\[data-catalog-theme='deportivo'\] \.min-h-screen \.grid > div button \{[\s\S]*?text-transform: uppercase !important;\n\}/;
const newDepBtn = `html[data-catalog-theme='deportivo'] .min-h-screen .grid > div button,
html[data-catalog-theme='deportivo'] #catalog-products .grid > div button {
  background: transparent !important;
  color: #f5f5f5 !important;
  -webkit-text-fill-color: #f5f5f5 !important;
  text-transform: none !important;
}
html[data-catalog-theme='deportivo'] .min-h-screen .grid > div button.inline-flex,
html[data-catalog-theme='deportivo'] #catalog-products .grid > div button.inline-flex,
html[data-catalog-theme='deportivo'] .min-h-screen .grid > div .flex.items-center.justify-between button {
  background: #c8ff00 !important;
  color: #0a0a0a !important;
  -webkit-text-fill-color: #0a0a0a !important;
  text-transform: uppercase !important;
  font-weight: 800 !important;
}`;
if (oldDepBtn.test(css)) {
  css = css.replace(oldDepBtn, newDepBtn);
  console.log('replaced deportivo button rule');
}

const forceBlock = `
/* FORCE readable product text on dark themes */
html[data-catalog-theme='lujo'] .catalog-product-card,
html[data-catalog-theme='lujo'] #catalog-products .grid > div,
html[data-catalog-theme='lujo'] .min-h-screen .grid > div {
  color: #f8f1e3 !important;
}
html[data-catalog-theme='lujo'] #catalog-products .grid > div h3,
html[data-catalog-theme='lujo'] #catalog-products .grid > div h3 button,
html[data-catalog-theme='lujo'] #catalog-products .grid > div .font-semibold,
html[data-catalog-theme='lujo'] #catalog-products .grid > div .text-lg,
html[data-catalog-theme='lujo'] #catalog-products .grid > div p,
html[data-catalog-theme='lujo'] #catalog-products .grid > div span,
html[data-catalog-theme='lujo'] #catalog-products .grid > div .text-gray-900,
html[data-catalog-theme='lujo'] #catalog-products .grid > div .text-gray-800,
html[data-catalog-theme='lujo'] #catalog-products .grid > div .text-gray-700,
html[data-catalog-theme='lujo'] #catalog-products .grid > div .text-gray-600,
html[data-catalog-theme='lujo'] #catalog-products .grid > div .text-gray-500,
html[data-catalog-theme='lujo'] #catalog-products .grid > div .text-gray-400,
html[data-catalog-theme='lujo'] #catalog-products .grid > div .text-xs,
html[data-catalog-theme='lujo'] #catalog-products .grid > div .text-sm,
html[data-catalog-theme='deportivo'] #catalog-products .grid > div h3,
html[data-catalog-theme='deportivo'] #catalog-products .grid > div h3 button,
html[data-catalog-theme='deportivo'] #catalog-products .grid > div p,
html[data-catalog-theme='deportivo'] #catalog-products .grid > div .text-gray-900,
html[data-catalog-theme='deportivo'] #catalog-products .grid > div .text-gray-500,
html[data-catalog-theme='deportivo'] #catalog-products .grid > div .text-gray-400,
html[data-catalog-theme='noche'] #catalog-products .grid > div h3,
html[data-catalog-theme='noche'] #catalog-products .grid > div p,
html[data-catalog-theme='streetwear'] #catalog-products .grid > div h3,
html[data-catalog-theme='streetwear'] #catalog-products .grid > div p {
  color: #f8f1e3 !important;
  -webkit-text-fill-color: #f8f1e3 !important;
  opacity: 1 !important;
  visibility: visible !important;
}
html[data-catalog-theme='lujo'] #catalog-products .grid > div .text-xl,
html[data-catalog-theme='lujo'] #catalog-products .grid > div .font-bold.text-xl,
html[data-catalog-theme='lujo'] #catalog-products .grid > div span.text-xl {
  color: #c5a572 !important;
  -webkit-text-fill-color: #c5a572 !important;
}
html[data-catalog-theme='lujo'] #catalog-products h2,
html[data-catalog-theme='lujo'] #catalog-products .text-2xl,
html[data-catalog-theme='deportivo'] #catalog-products h2,
html[data-catalog-theme='streetwear'] #catalog-products h2 {
  color: #f8f1e3 !important;
  -webkit-text-fill-color: #f8f1e3 !important;
  opacity: 1 !important;
}
html[data-catalog-theme='lujo'] input[type='text'],
html[data-catalog-theme='lujo'] input[type='search'],
html[data-catalog-theme='deportivo'] input[type='text'],
html[data-catalog-theme='streetwear'] input[type='text'] {
  color: #f8f1e3 !important;
  -webkit-text-fill-color: #f8f1e3 !important;
  background: #1a1612 !important;
  border-color: #c5a572 !important;
}
html[data-catalog-theme='lujo'] input::placeholder,
html[data-catalog-theme='deportivo'] input::placeholder,
html[data-catalog-theme='streetwear'] input::placeholder {
  color: #cbb892 !important;
  opacity: 1 !important;
}
html[data-catalog-theme='lujo'] #catalog-products .grid > div button.inline-flex,
html[data-catalog-theme='lujo'] #catalog-products .grid > div .flex.items-center.justify-between > button {
  color: #0b0b0b !important;
  -webkit-text-fill-color: #0b0b0b !important;
  background: #c5a572 !important;
}
`;

if (css.includes('FORCE readable product text on dark themes')) {
  css = css.replace(
    /\/\* FORCE readable product text on dark themes \*\/[\s\S]*?background: #c5a572 !important;\n\}\n?/,
    forceBlock
  );
} else {
  css += forceBlock;
}

fs.writeFileSync(cssPath, css);
fs.copyFileSync(cssPath, 'C:/Users/Marihuana/Downloads/Apli Chat/dist/assets/catalog-themes.css');

const bust = Date.now();
for (const p of [
  'C:/Users/Marihuana/Downloads/Apli Chat/scratch/prod_deploy_popups_url/index.html',
  'C:/Users/Marihuana/Downloads/Apli Chat/dist/index.html',
]) {
  let h = fs.readFileSync(p, 'utf8').replace(/^\uFEFF/, '');
  h = h.replace(/catalog-themes\.css\?v=\d+/g, 'catalog-themes.css?v=' + bust);
  fs.writeFileSync(p, h);
}
console.log('ok', bust);
