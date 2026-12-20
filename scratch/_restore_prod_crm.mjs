import fs from 'fs';
import path from 'path';

const root = 'C:/Users/Marihuana/Downloads/Apli Chat';
const src = path.join(root, 'scratch/prod_deploy_popups_url');
const dist = path.join(root, 'dist');

function copyFile(from, to) {
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
}

function copyDirFiles(fromDir, toDir) {
  if (!fs.existsSync(fromDir)) return;
  fs.mkdirSync(toDir, { recursive: true });
  for (const name of fs.readdirSync(fromDir)) {
    const from = path.join(fromDir, name);
    const st = fs.statSync(from);
    if (st.isFile()) {
      copyFile(from, path.join(toDir, name));
    }
  }
}

// 1) Restore production hosting tree from scratch (CRM catselect + overlays)
copyDirFiles(path.join(src, 'assets'), path.join(dist, 'assets'));
copyDirFiles(path.join(src, 'catalog-templates'), path.join(dist, 'catalog-templates'));

// copy root public assets that exist in scratch
for (const f of fs.readdirSync(src)) {
  const from = path.join(src, f);
  if (!fs.statSync(from).isFile()) continue;
  if (f === 'index.html') continue; // handle below
  copyFile(from, path.join(dist, f));
}

// 2) Restore index.html from scratch, then point overlays to latest bust
let html = fs.readFileSync(path.join(src, 'index.html'), 'utf8').replace(/^\uFEFF/, '');
if (!/^<!DOCTYPE html>/i.test(html)) {
  html = html.replace(/^DOCTYPE html>/i, '<!DOCTYPE html>');
  if (!/^<!DOCTYPE html>/i.test(html)) html = '<!DOCTYPE html>\n' + html;
}

const bust = Date.now();
html = html.replace(/catalog-themes\.css\?v=\d+/g, `catalog-themes.css?v=${bust}`);
html = html.replace(/catalog-templates\.js\?v=\d+/g, `catalog-templates.js?v=${bust}`);
html = html.replace(/apli-catalog-themes-bust:\d+/g, `apli-catalog-themes-bust:${bust}`);

// Keep catselect CRM bundle (do NOT use the accidental vite main bundle)
if (!html.includes('catselect') && html.includes('index-CIf1I')) {
  html = html.replace(/index-CIf1I[^"']+\.js[^"']*/g, 'index-DwFReim7-catselect.js?v=1788604000008');
}

fs.writeFileSync(path.join(src, 'index.html'), html);
fs.writeFileSync(path.join(dist, 'index.html'), html);

// Ensure video-capable overlay is present (already in scratch assets)
const tpl = fs.readFileSync(path.join(dist, 'assets/catalog-templates.js'), 'utf8');
console.log({
  indexCatselect: html.includes('catselect'),
  indexViteAccident: html.includes('index-CIf1I'),
  hasVideoAccept: tpl.includes('video/mp4'),
  hasMountBanner: tpl.includes('mountBannerMedia'),
  hasThemesCss: fs.existsSync(path.join(dist, 'assets/catalog-themes.css')),
  bust,
});
