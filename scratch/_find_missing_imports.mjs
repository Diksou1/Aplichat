import fs from 'fs';
import path from 'path';

const root = process.cwd();
const skip = new Set(['node_modules', 'dist', 'android', 'server', 'server-erp', 'scratch', '.git']);
const exts = ['', '.ts', '.tsx', '.js', '.jsx', '.json'];

function exists(p) {
  return exts.some((e) => fs.existsSync(p + e))
    || fs.existsSync(path.join(p, 'index.ts'))
    || fs.existsSync(path.join(p, 'index.tsx'));
}

function walk(dir, acc = []) {
  for (const name of fs.readdirSync(dir)) {
    if (skip.has(name)) continue;
    const full = path.join(dir, name);
    const st = fs.statSync(full);
    if (st.isDirectory()) walk(full, acc);
    else if (/\.(ts|tsx)$/.test(name)) acc.push(full);
  }
  return acc;
}

const missing = [];
for (const file of walk(root)) {
  const src = fs.readFileSync(file, 'utf8');
  const re = /from ['"](\.[^'"]+)['"]/g;
  let m;
  while ((m = re.exec(src))) {
    const target = path.resolve(path.dirname(file), m[1]);
    if (!exists(target)) missing.push(`${path.relative(root, file)} -> ${m[1]}`);
  }
}

console.log(missing.join('\n') || 'NONE');
console.log('COUNT', missing.length);
