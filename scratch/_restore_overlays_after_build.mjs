import fs from 'fs';
import path from 'path';

const root = 'C:/Users/Marihuana/Downloads/Apli Chat';
const dist = path.join(root, 'dist');
const bak = path.join(root, 'scratch/_overlay_bak_themes');
const scratch = path.join(root, 'scratch/prod_deploy_popups_url');

const assets = fs.readdirSync(path.join(dist, 'assets'));
const mainJs = assets.find((f) => /^index-.*\.js$/.test(f) && !f.includes('worker'));
if (!mainJs) throw new Error('main js not found');
const jsPath = path.join(dist, 'assets', mainJs);
const js = fs.readFileSync(jsPath, 'utf8');
console.log('built', mainJs, 'len', js.length);
console.log('Buscar marca', js.includes('Buscar marca, color'));
console.log('Iniciar', js.includes('Iniciar sesi'));
console.log('data-catalog-theme', js.includes('data-catalog-theme'));
console.log('Buscar producto', js.includes('Buscar producto...'));

function copyDirFiles(from, to) {
  if (!fs.existsSync(from)) return;
  fs.mkdirSync(to, { recursive: true });
  for (const f of fs.readdirSync(from)) {
    const src = path.join(from, f);
    if (fs.statSync(src).isFile()) fs.copyFileSync(src, path.join(to, f));
  }
}

copyDirFiles(path.join(bak, 'assets'), path.join(dist, 'assets'));
copyDirFiles(path.join(bak, 'catalog-templates'), path.join(dist, 'catalog-templates'));
copyDirFiles(path.join(root, 'public/catalog-templates'), path.join(dist, 'catalog-templates'));

let html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
if (!html.includes('catalog-themes.css')) {
  if (html.includes('href="/index.css"')) {
    html = html.replace(
      'href="/index.css"',
      'href="/index.css">\n  <link rel="stylesheet" href="/assets/catalog-themes.css?v=3"'
    );
  } else {
    html = html.replace('</head>', '  <link rel="stylesheet" href="/assets/catalog-themes.css?v=3">\n</head>');
  }
}

const names = [
  'popups-ui.js?v=40-mobile',
  'social-publish-panel.js?v=1788185000000',
  'channel-ui-fix.js?v=1788543000000',
  'instagram-token-banner.js?v=1788075300000',
  'instagram-live-poll.js?v=1788074000000',
  'tiktok-connect.js?v=1788188000000',
  'gmail-connect.js?v=1788193000000',
  'catalog-templates.js?v=1788602000004',
];
html = html.replace(/\s*<script src="\/assets\/(popups-ui|social-publish-panel|channel-ui-fix|instagram-token-banner|instagram-live-poll|tiktok-connect|gmail-connect|catalog-templates)[^"]*"><\/script>/g, '');
const inject = names.map((n) => `  <script src="/assets/${n}"></script>`).join('\n');
html = html.replace('</body>', `${inject}\n</body>`);
html = html.replace(/src="(\/assets\/index-[^"?]+\.js)(\?[^"]*)?"/, `src="$1?v=1788603000004"`);

fs.writeFileSync(path.join(dist, 'index.html'), html);

// Keep scratch in sync
fs.copyFileSync(path.join(dist, 'index.html'), path.join(scratch, 'index.html'));
fs.copyFileSync(jsPath, path.join(scratch, 'assets', mainJs));
fs.copyFileSync(path.join(dist, 'assets', 'catalog-templates.js'), path.join(scratch, 'assets', 'catalog-templates.js'));
fs.copyFileSync(path.join(dist, 'assets', 'catalog-themes.css'), path.join(scratch, 'assets', 'catalog-themes.css'));

const check = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
for (const k of ['catalog-templates.js', 'catalog-themes.css', mainJs, 'gmail-connect', 'channel-ui-fix']) {
  console.log(k, check.includes(k.split('?')[0]));
}
