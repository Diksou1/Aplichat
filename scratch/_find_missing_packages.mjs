import fs from 'fs';
import path from 'path';

const root = process.cwd();
const skip = new Set(['node_modules', 'dist', 'android', 'server', 'server-erp', 'scratch', '.git']);
const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
const declared = new Set([
  ...Object.keys(pkg.dependencies || {}),
  ...Object.keys(pkg.devDependencies || {}),
]);

function walk(dir, acc = []) {
  for (const name of fs.readdirSync(dir)) {
    if (skip.has(name)) continue;
    const full = path.join(dir, name);
    const st = fs.statSync(full);
    if (st.isDirectory()) walk(full, acc);
    else if (/\.(ts|tsx|js|jsx)$/.test(name)) acc.push(full);
  }
  return acc;
}

const missing = new Map();
for (const file of walk(root)) {
  const src = fs.readFileSync(file, 'utf8');
  const re = /from ['"]([^.'"][^'"]*)['"]|import\(['"]([^.'"][^'"]*)['"]\)/g;
  let m;
  while ((m = re.exec(src))) {
    const spec = m[1] || m[2];
    if (!spec || spec.startsWith('node:') || spec.startsWith('/')) continue;
    const name = spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0];
    if (!declared.has(name) && !fs.existsSync(path.join('node_modules', name))) {
      if (!missing.has(name)) missing.set(name, []);
      missing.get(name).push(`${path.relative(root, file)} -> ${spec}`);
    }
  }
}

for (const [k, v] of missing) {
  console.log(k);
  for (const line of v) console.log('  ' + line);
}
console.log('COUNT', missing.size);
