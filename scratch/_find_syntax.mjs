import fs from 'fs';
import { spawnSync } from 'child_process';
import os from 'os';
import path from 'path';

const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
const tmp = path.join(os.tmpdir(), 'apli-check.js');

function checkSlice(code) {
  fs.writeFileSync(tmp, code);
  const r = spawnSync(process.execPath, ['--check', tmp], { encoding: 'utf8', maxBuffer: 5e6 });
  if (r.status === 0) return null;
  const err = String(r.stderr || '');
  const m = err.match(/:(\d+)\n/);
  // node --check prints the line; for one long line, search "Unexpected"
  return err.includes('SyntaxError') ? err.split('\n').find(l => l.includes('SyntaxError')) || 'syntax' : null;
}

// The file is mostly one line. Use acorn if available.
let parserOk = false;
try {
  const acorn = await import('acorn');
  try {
    acorn.parse(s, { ecmaVersion: 'latest', sourceType: 'module' });
    console.log('acorn OK');
    parserOk = true;
  } catch (e) {
    console.log('acorn err', e.message, 'pos', e.pos);
    console.log('around', JSON.stringify(s.slice(Math.max(0, e.pos - 80), e.pos + 80)));
  }
} catch {
  console.log('no acorn');
}

if (!parserOk) {
  // try espree / just localize near our patch
  const i = s.indexOf('Tarjetas Generic');
  console.log('patch region', i);
  console.log(JSON.stringify(s.slice(i - 50, i + 100)));
  const j = s.indexOf('Añadir botón"]})]})]})]');
  console.log('end marker', j, JSON.stringify(s.slice(j, j + 40)));
  const qr = s.indexOf('if(k==="quick_replies"){const je=h.filter');
  console.log('qr', JSON.stringify(s.slice(qr, qr + 220)));
}
