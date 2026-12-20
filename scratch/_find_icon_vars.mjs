import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const s = fs.readFileSync(path.join(__dirname, 'prod_deploy_popups_url/assets/index-DwFReim7.js'), 'utf8');

for (const icon of ['square-check-big', 'square', 'x']) {
  const i = s.indexOf(`We("${icon}"`);
  console.log('\n', icon, i);
  console.log(s.slice(i - 80, i + 60));
}
