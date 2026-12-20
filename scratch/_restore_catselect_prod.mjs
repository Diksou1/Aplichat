import fs from 'fs';
import path from 'path';

const root = 'C:/Users/Marihuana/Downloads/Apli Chat';
const scratch = path.join(root, 'scratch/prod_deploy_popups_url');
const dist = path.join(root, 'dist');
const bak = path.join(root, 'scratch/_overlay_bak_themes');

const catName = 'index-DwFReim7-catselect.js';
const catSrc = path.join(scratch, 'assets', catName);
if (!fs.existsSync(catSrc)) throw new Error('catselect missing in scratch');

// Ensure dist has all overlay assets + catselect
fs.mkdirSync(path.join(dist, 'assets'), { recursive: true });
fs.copyFileSync(catSrc, path.join(dist, 'assets', catName));

// Copy overlay JS/CSS from scratch (authoritative prod overlays)
for (const f of fs.readdirSync(path.join(scratch, 'assets'))) {
  if (
    f.endsWith('.js') ||
    f.endsWith('.css') ||
    f.endsWith('.map')
  ) {
    // Prefer scratch overlays; keep Dr-Xyala around but unused
    if (f.startsWith('index-Dr-')) continue;
    fs.copyFileSync(path.join(scratch, 'assets', f), path.join(dist, 'assets', f));
  }
}

// Also ensure catalog-templates from bak/public
const tplDirs = [
  path.join(bak, 'catalog-templates'),
  path.join(root, 'public/catalog-templates'),
  path.join(scratch, 'catalog-templates'),
];
fs.mkdirSync(path.join(dist, 'catalog-templates'), { recursive: true });
for (const d of tplDirs) {
  if (!fs.existsSync(d)) continue;
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    if (fs.statSync(p).isFile()) fs.copyFileSync(p, path.join(dist, 'catalog-templates', f));
  }
}

// Build index.html from bak (prod CRM html) with updated script refs
let html = fs.readFileSync(path.join(bak, 'index.html'), 'utf8');

// Point main module to catselect with new cache bust
html = html.replace(
  /src="\/assets\/index-[^"]+\.js[^"]*"/,
  `src="/assets/${catName}?v=1788604000005"`
);

// Ensure catalog theme assets
if (!html.includes('catalog-themes.css')) {
  html = html.replace(
    'href="/index.css"',
    'href="/index.css">\n  <link rel="stylesheet" href="/assets/catalog-themes.css?v=3"'
  );
}
if (!html.includes('catalog-templates.js')) {
  html = html.replace(
    '</body>',
    '  <script src="/assets/catalog-templates.js?v=1788602000004"></script>\n</body>'
  );
} else {
  html = html.replace(
    /catalog-templates\.js\?v=[^"]+/,
    'catalog-templates.js?v=1788602000005'
  );
}

// Ensure other overlays exist
const needed = [
  ['popups-ui.js', '40-mobile'],
  ['social-publish-panel.js', '1788185000000'],
  ['channel-ui-fix.js', '1788543000000'],
  ['instagram-token-banner.js', '1788075300000'],
  ['instagram-live-poll.js', '1788074000000'],
  ['tiktok-connect.js', '1788188000000'],
  ['gmail-connect.js', '1788193000000'],
  ['catalog-templates.js', '1788602000005'],
];
for (const [file, ver] of needed) {
  const re = new RegExp(`src="/assets/${file.replace('.', '\\.')}[^"]*"`);
  if (re.test(html)) {
    html = html.replace(re, `src="/assets/${file}?v=${ver}"`);
  } else {
    html = html.replace('</body>', `  <script src="/assets/${file}?v=${ver}"></script>\n</body>`);
  }
}

fs.writeFileSync(path.join(dist, 'index.html'), html);
fs.writeFileSync(path.join(scratch, 'index.html'), html);

console.log('Restored catselect + overlays');
const check = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const scripts = [...check.matchAll(/src="(\/assets\/[^"]+)"/g)].map((m) => m[1]);
console.log(scripts.join('\n'));
console.log('catselect in dist', fs.existsSync(path.join(dist, 'assets', catName)));
console.log('themes css', fs.existsSync(path.join(dist, 'assets', 'catalog-themes.css')));
console.log('templates js', fs.existsSync(path.join(dist, 'assets', 'catalog-templates.js')));
