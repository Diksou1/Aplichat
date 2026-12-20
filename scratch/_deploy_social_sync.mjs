import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const root = process.cwd();

console.log('Building server...');
execSync('npm run build', { stdio: 'inherit', cwd: path.join(root, 'server') });

console.log('\nDeploying backend to Cloud Run...');
execSync(
  'gcloud run deploy iconos-crm-backend --source server --region southamerica-east1 --allow-unauthenticated --env-vars-file server/env_prod.yaml',
  { stdio: 'inherit', cwd: root }
);

const src = path.join(root, 'scratch/prod_deploy_popups_url');
const dest = path.join(root, 'dist');
fs.copyFileSync(
  path.join(src, 'assets/social-publish-panel.js'),
  path.join(dest, 'assets/social-publish-panel.js')
);
for (const htmlPath of [path.join(src, 'index.html'), path.join(dest, 'index.html')]) {
  let html = fs.readFileSync(htmlPath, 'utf8');
  html = html.replace(/social-publish-panel\.js\?v=[^"']+/, `social-publish-panel.js?v=${Date.now()}`);
  fs.writeFileSync(htmlPath, html, 'utf8');
}

console.log('\nDeploying hosting:waami...');
execSync('firebase deploy --only hosting:waami', { stdio: 'inherit', cwd: root });
