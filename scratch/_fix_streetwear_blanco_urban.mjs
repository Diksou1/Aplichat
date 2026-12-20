import fs from 'fs';

const cssPath =
  'C:/Users/Marihuana/Downloads/Apli Chat/scratch/prod_deploy_popups_url/assets/catalog-themes.css';
let css = fs.readFileSync(cssPath, 'utf8');

// Broaden selectors: html[data-...] OR [data-...] (React puts attr on div)
css = css.replace(
  /html\[data-catalog-theme='streetwear-blanco'\]/g,
  "html[data-catalog-theme='streetwear-blanco'], [data-catalog-theme='streetwear-blanco']"
);
css = css.replace(
  /html\[data-catalog-theme='streetwear'\](?!-)/g,
  "html[data-catalog-theme='streetwear'], [data-catalog-theme='streetwear']"
);

// Append strong urban overrides for blanco (ink on paper) — wins over weak invert
const urbanBlanco = `

/* ===== STREETWEAR BLANCO — look urbano forzado ===== */
html[data-catalog-theme='streetwear-blanco'] body,
html[data-catalog-theme='streetwear-blanco'] .min-h-screen,
[data-catalog-theme='streetwear-blanco'].min-h-screen,
[data-catalog-theme='streetwear-blanco'] {
  background-color: #ffffff !important;
  background-image:
    radial-gradient(ellipse at 10% 0%, rgba(0,0,0,0.04), transparent 40%),
    radial-gradient(ellipse at 90% 100%, rgba(0,0,0,0.03), transparent 38%),
    url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3' stitchTiles='stitch'/%3E%3CfeColorMatrix values='0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0 0.04 0'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E") !important;
  background-size: auto, auto, 140px 140px !important;
  color: #111 !important;
}

html[data-catalog-theme='streetwear-blanco'] nav.sticky,
[data-catalog-theme='streetwear-blanco'] nav.sticky {
  background: #fff !important;
  color: #111 !important;
  border-bottom: 3px solid #111 !important;
  box-shadow: 0 3px 0 rgba(0,0,0,0.12) !important;
}

html[data-catalog-theme='streetwear-blanco'] nav.sticky span,
html[data-catalog-theme='streetwear-blanco'] nav.sticky .font-bold,
[data-catalog-theme='streetwear-blanco'] nav.sticky span,
[data-catalog-theme='streetwear-blanco'] nav.sticky .font-bold {
  color: #111 !important;
  font-family: 'Oswald', Impact, sans-serif !important;
  text-transform: uppercase !important;
  letter-spacing: 0.06em !important;
}

html[data-catalog-theme='streetwear-blanco'] nav.sticky button,
[data-catalog-theme='streetwear-blanco'] nav.sticky button,
html[data-catalog-theme='streetwear-blanco'] #apli-pub-filter-bar button,
[data-catalog-theme='streetwear-blanco'] #apli-pub-filter-bar button {
  color: #111 !important;
  border: 2px solid #111 !important;
  border-radius: 0 !important;
  background: transparent !important;
  font-family: 'Oswald', sans-serif !important;
  letter-spacing: 0.08em !important;
  text-transform: uppercase !important;
  transform: skewX(-6deg);
  box-shadow: 2px 2px 0 rgba(0,0,0,0.2) !important;
  opacity: 1 !important;
}

html[data-catalog-theme='streetwear-blanco'] #apli-pub-filter-bar,
[data-catalog-theme='streetwear-blanco'] #apli-pub-filter-bar {
  border-top: 2px solid #111 !important;
  background: #fff !important;
}

html[data-catalog-theme='streetwear-blanco'] #apli-pub-filter-bar button:first-child,
[data-catalog-theme='streetwear-blanco'] #apli-pub-filter-bar button:first-child {
  background: #111 !important;
  color: #fff !important;
}

html[data-catalog-theme='streetwear-blanco'] nav.sticky input,
html[data-catalog-theme='streetwear-blanco'] input[type='text'],
[data-catalog-theme='streetwear-blanco'] nav.sticky input,
[data-catalog-theme='streetwear-blanco'] input[type='text'] {
  border: 2px solid #111 !important;
  border-radius: 0 !important;
  background: #fff !important;
  color: #111 !important;
  font-family: 'Oswald', system-ui, sans-serif !important;
  box-shadow: 3px 3px 0 #111 !important;
}

html[data-catalog-theme='streetwear-blanco'] section.bg-cover h1,
[data-catalog-theme='streetwear-blanco'] section.bg-cover h1 {
  background: #111 !important;
  color: #fff !important;
  border: 2px solid #111 !important;
  box-shadow: 5px 5px 0 #fff, 8px 8px 0 #111 !important;
}

html[data-catalog-theme='streetwear-blanco'] [data-apli-theme-chrome='streetwear-header'],
[data-catalog-theme='streetwear-blanco'] [data-apli-theme-chrome='streetwear-header'] {
  display: block !important;
  visibility: visible !important;
  opacity: 1 !important;
  color: #111 !important;
}

html[data-catalog-theme='streetwear-blanco'] [data-apli-theme-chrome='streetwear-header'] .sw-title,
[data-catalog-theme='streetwear-blanco'] [data-apli-theme-chrome='streetwear-header'] .sw-title {
  color: #111 !important;
  text-shadow: 4px 4px 0 #fff, 6px 6px 0 rgba(0,0,0,0.15) !important;
  -webkit-text-stroke: 0 !important;
}

html[data-catalog-theme='streetwear-blanco'] [data-apli-theme-chrome='streetwear-header'] .sw-title::after,
[data-catalog-theme='streetwear-blanco'] [data-apli-theme-chrome='streetwear-header'] .sw-title::after {
  background: #111 !important;
  box-shadow: 3px 3px 0 #fff !important;
}

html[data-catalog-theme='streetwear-blanco'] [data-apli-theme-chrome='streetwear-header'] .sw-crown,
html[data-catalog-theme='streetwear-blanco'] [data-apli-theme-chrome='streetwear-header'] .sw-slogan,
[data-catalog-theme='streetwear-blanco'] [data-apli-theme-chrome='streetwear-header'] .sw-crown,
[data-catalog-theme='streetwear-blanco'] [data-apli-theme-chrome='streetwear-header'] .sw-slogan {
  color: #111 !important;
  text-shadow: 2px 2px 0 #fff !important;
  filter: none !important;
}

html[data-catalog-theme='streetwear-blanco'] .min-h-screen h2,
html[data-catalog-theme='streetwear-blanco'] section.py-12 h2,
[data-catalog-theme='streetwear-blanco'] h2 {
  font-family: Impact, 'Arial Black', 'Oswald', sans-serif !important;
  text-transform: uppercase !important;
  letter-spacing: 0.1em !important;
  color: #111 !important;
  transform: skewX(-4deg);
  text-shadow: 2px 2px 0 #fff, 3px 3px 0 rgba(0,0,0,0.12) !important;
}

html[data-catalog-theme='streetwear-blanco'] .min-h-screen .grid > div,
html[data-catalog-theme='streetwear-blanco'] section.py-12 .grid > div,
[data-catalog-theme='streetwear-blanco'] .grid > div {
  background: #fff !important;
  border: 2px solid #111 !important;
  border-radius: 0 !important;
  box-shadow: 4px 4px 0 #111 !important;
  color: #111 !important;
}

html[data-catalog-theme='streetwear-blanco'] .min-h-screen .grid > div::before,
[data-catalog-theme='streetwear-blanco'] .grid > div::before {
  content: attr(data-apli-card-num);
  background: #111 !important;
  color: #fff !important;
  box-shadow: 3px 3px 0 #fff !important;
}

html[data-catalog-theme='streetwear-blanco'] .min-h-screen .grid > div::after,
[data-catalog-theme='streetwear-blanco'] .grid > div::after {
  border: 1px solid rgba(0,0,0,0.35) !important;
}

html[data-catalog-theme='streetwear-blanco'] .min-h-screen .grid > div button,
[data-catalog-theme='streetwear-blanco'] .grid > div button {
  background: #111 !important;
  color: #fff !important;
  border-radius: 2px !important;
  font-family: system-ui, sans-serif !important;
  font-weight: 700 !important;
  text-transform: none !important;
  transform: none !important;
}

html[data-catalog-theme='streetwear-blanco'] [data-apli-theme-chrome='streetwear-footer'],
[data-catalog-theme='streetwear-blanco'] [data-apli-theme-chrome='streetwear-footer'] {
  border-top: 3px solid #111 !important;
  color: #111 !important;
}
`;

if (!css.includes('STREETWEAR BLANCO — look urbano forzado')) {
  css += urbanBlanco;
}

fs.writeFileSync(cssPath, css);
console.log('css updated', css.length);
