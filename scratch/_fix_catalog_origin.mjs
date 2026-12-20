import fs from 'fs';
import path from 'path';

const root = path.resolve('C:/Users/Marihuana/Downloads/Apli Chat');
const OLD = 'https://apli-menu.web.app';
const NEW = 'https://apli-catalogo.web.app';

const files = [
  'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js',
  'scratch/prod_deploy_popups_url/assets/popups-ui.js',
  'scratch/prod_deploy_popups_url/assets/catalog-templates.js',
  'dist/assets/index-DwFReim7-catselect.js',
  'dist/assets/popups-ui.js',
  'dist/assets/catalog-templates.js',
  'components/PopupsPush.tsx',
  'components/PopupCreator.tsx',
  'constants/mesasPublic.ts',
  'server/src/utils/catalogIntent.ts',
  'index.html',
];

for (const rel of files) {
  const fp = path.join(root, rel);
  if (!fs.existsSync(fp)) {
    console.log('SKIP missing', rel);
    continue;
  }
  const before = fs.readFileSync(fp, 'utf8');
  if (!before.includes('apli-menu.web.app')) {
    console.log('OK no menu', rel);
    continue;
  }
  const after = before.split(OLD).join(NEW);
  // also catch bare host without scheme in some places
  const after2 = after.split('apli-menu.web.app').join('apli-catalogo.web.app');
  fs.writeFileSync(fp, after2);
  const n = (before.match(/apli-menu\.web\.app/g) || []).length;
  console.log('PATCHED', rel, 'replacements=', n);
}
