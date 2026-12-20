import fs from 'fs';
import path from 'path';

const root = 'C:/Users/Marihuana/Downloads/Apli Chat';
const src = path.join(root, 'scratch/prod_deploy_popups_url');
const dist = path.join(root, 'dist');
const bust = Date.now();

for (const f of ['catalog-templates.js', 'catalog-themes.css']) {
  fs.copyFileSync(path.join(src, 'assets', f), path.join(dist, 'assets', f));
}

let html = fs.readFileSync(path.join(src, 'index.html'), 'utf8').replace(/^\uFEFF/, '');
html = html.replace(/catalog-themes\.css\?v=\d+/g, `catalog-themes.css?v=${bust}`);
html = html.replace(/catalog-templates\.js\?v=\d+/g, `catalog-templates.js?v=${bust}`);
html = html.replace(/apli-catalog-themes-bust:\d+/g, `apli-catalog-themes-bust:${bust}`);
fs.writeFileSync(path.join(src, 'index.html'), html);
fs.writeFileSync(path.join(dist, 'index.html'), html);

const tpl = fs.readFileSync(path.join(dist, 'assets/catalog-templates.js'), 'utf8');
console.log({
  bust,
  hasEnsureCall: /ensurePublicBrandBanner\(\)/.test(tpl),
  hasAdminEnsure: tpl.includes('ensureAdminBannerMedia'),
  catselect: html.includes('catselect'),
  viteAccident: html.includes('index-CIf1I'),
});
