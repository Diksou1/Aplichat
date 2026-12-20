import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const root = 'C:/Users/Marihuana/Downloads/Apli Chat';
const src = path.join(root, 'scratch/prod_deploy_popups_url');
const dist = path.join(root, 'dist');

// 1) Patch "Iniciar Asistente Meta" → Meta hosted onboard URL
execSync('node scratch/_patch_wa_asistente_btn.mjs', { cwd: root, stdio: 'inherit' });

function copyFile(rel) {
  const from = path.join(src, rel);
  const to = path.join(dist, rel);
  fs.mkdirSync(path.dirname(to), { recursive: true });
  fs.copyFileSync(from, to);
}

copyFile('assets/whatsapp-embedded-onboard.js');
copyFile('assets/index-DwFReim7-catselect.js');
copyFile('index.html');

const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const bundle = fs.readFileSync(path.join(dist, 'assets/index-DwFReim7-catselect.js'), 'utf8');
const checks = {
  scriptLinked: html.includes('whatsapp-embedded-onboard.js?v=1788769000002'),
  catselect: html.includes('catselect'),
  btnPatched: bundle.includes('config_id=1083209567507083') && bundle.includes('Iniciar Asistente Meta'),
  oldFbLoginGone: !bundle.includes('whatsapp_embedded_signup",version:2'),
  viteAccident: html.includes('index-CIf1I'),
};
console.log(checks);
if (!checks.scriptLinked || !checks.catselect || !checks.btnPatched || checks.viteAccident) {
  console.error('Deploy aborted');
  process.exit(1);
}

execSync('firebase deploy --only hosting:waami', {
  cwd: root,
  stdio: 'inherit',
  shell: true,
});
