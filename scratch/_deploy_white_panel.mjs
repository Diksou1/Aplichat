import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const root = process.cwd();
const src = path.join(root, 'scratch/prod_deploy_popups_url');
const dest = path.join(root, 'dist');

const FILES = ['assets/social-publish-panel.js'];

for (const rel of FILES) {
  fs.copyFileSync(path.join(src, rel), path.join(dest, rel));
  console.log('Synced:', rel);
}

for (const htmlPath of [path.join(src, 'index.html'), path.join(dest, 'index.html')]) {
  if (!fs.existsSync(htmlPath)) continue;
  let html = fs.readFileSync(htmlPath, 'utf8');
  html = html.replace(/social-publish-panel\.js\?v=[^"']+/, `social-publish-panel.js?v=${Date.now()}`);
  fs.writeFileSync(htmlPath, html, 'utf8');
  console.log('Bumped cache:', htmlPath);
}

console.log('\nDeploying hosting:waami — white panel (1 file)...\n');
execSync('firebase deploy --only hosting:waami', { stdio: 'inherit', cwd: root });
