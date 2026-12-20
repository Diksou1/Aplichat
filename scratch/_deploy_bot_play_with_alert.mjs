import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const root = 'C:/Users/Marihuana/Downloads/Apli Chat';
const src = path.join(root, 'scratch/prod_deploy_popups_url');
const dist = path.join(root, 'dist');

function copyFile(rel) {
  fs.copyFileSync(path.join(src, rel), path.join(dist, rel));
}

copyFile('assets/chat-payment-alert.js');
copyFile('index.html');

const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
if (!html.includes('chat-payment-alert.js?v=1788769500001') || !html.includes('catselect')) {
  console.error('checks failed');
  process.exit(1);
}

execSync('firebase deploy --only hosting:waami', { cwd: root, stdio: 'inherit', shell: true });
execSync(
  'gcloud run deploy iconos-crm-backend --source server --region southamerica-east1 --allow-unauthenticated --env-vars-file server/env_prod.yaml',
  { cwd: root, stdio: 'inherit', shell: true }
);
