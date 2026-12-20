import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const root = 'C:/Users/Marihuana/Downloads/Apli Chat';
const src = path.join(root, 'scratch/prod_deploy_popups_url');
const dist = path.join(root, 'dist');

function copyFile(rel) {
  const from = path.join(src, rel);
  const to = path.join(dist, rel);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
}

copyFile('assets/whatsapp-embedded-onboard.js');
copyFile('index.html');

const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const checks = {
  scriptLinked: html.includes('whatsapp-embedded-onboard.js'),
  catselect: html.includes('catselect'),
  viteAccident: html.includes('index-CIf1I'),
  assetExists: fs.existsSync(path.join(dist, 'assets/whatsapp-embedded-onboard.js')),
};
console.log(checks);
if (!checks.scriptLinked || !checks.catselect || checks.viteAccident || !checks.assetExists) {
  console.error('Deploy aborted: CRM bundle checks failed');
  process.exit(1);
}

execSync('firebase deploy --only hosting:waami', {
  cwd: root,
  stdio: 'inherit',
  shell: true,
});
