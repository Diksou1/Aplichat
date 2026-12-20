import fs from 'fs';
import path from 'path';

const root = 'C:/Users/Marihuana/Downloads/Apli Chat';
const scratchAssets = path.join(root, 'scratch/prod_deploy_popups_url/assets');
const distAssets = path.join(root, 'dist/assets');
const overlays = [
  'catalog-templates.js',
  'catalog-themes.css',
  'popups-ui.js',
  'social-publish-panel.js',
  'channel-ui-fix.js',
  'instagram-token-banner.js',
  'instagram-live-poll.js',
  'tiktok-connect.js',
  'gmail-connect.js',
];

for (const f of overlays) {
  const src = path.join(scratchAssets, f);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(distAssets, f));
    console.log('copied', f);
  } else {
    console.log('missing', f);
  }
}

const bust = Date.now();
let h = fs.readFileSync(path.join(root, 'dist/index.html'), 'utf8').replace(/^\uFEFF/, '');

if (!h.includes('catalog-themes.css')) {
  h = h.replace(
    '<link rel="stylesheet" href="/index.css">',
    `<link rel="stylesheet" href="/index.css">\n  <link rel="stylesheet" href="/assets/catalog-themes.css?v=${bust}">`
  );
} else {
  h = h.replace(/catalog-themes\.css\?v=\d+/g, `catalog-themes.css?v=${bust}`);
}

if (!h.includes('catalog-templates.js')) {
  h = h.replace(
    '</body>',
    `  <script src="/assets/popups-ui.js?v=40-mobile"></script>
  <script src="/assets/social-publish-panel.js?v=1788185000000"></script>
  <script src="/assets/channel-ui-fix.js?v=1788543000000"></script>
  <script src="/assets/instagram-token-banner.js?v=1788075300000"></script>
  <script src="/assets/instagram-live-poll.js?v=1788074000000"></script>
  <script src="/assets/tiktok-connect.js?v=1788188000000"></script>
  <script src="/assets/gmail-connect.js?v=1788193000000"></script>
  <script src="/assets/catalog-templates.js?v=${bust}"></script>
</body>`
  );
} else {
  h = h.replace(/catalog-templates\.js\?v=\d+/g, `catalog-templates.js?v=${bust}`);
}

fs.writeFileSync(path.join(root, 'dist/index.html'), h);
console.log({
  hasThemes: h.includes('catalog-themes.css'),
  hasTpl: h.includes('catalog-templates.js'),
  hasVite: /index-.*\.js/.test(h),
  bust,
});
