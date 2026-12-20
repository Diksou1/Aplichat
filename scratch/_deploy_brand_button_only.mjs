import fs from 'fs';
import path from 'path';
import { execSync } from 'child_process';

const root = process.cwd();
const src = path.join(root, 'scratch/prod_deploy_popups_url');
const dest = path.join(root, 'dist');

const FILES = [
  'index.html',
  'assets/index-DwFReim7-catselect.js',
];

for (const rel of FILES) {
  const from = path.join(src, rel);
  const to = path.join(dest, rel);
  fs.copyFileSync(from, to);
  console.log('Synced:', rel);
}

console.log('\nDeploying hosting:waami — surgical (2 files)...\n');
execSync('firebase deploy --only hosting:waami', { stdio: 'inherit', cwd: root });
