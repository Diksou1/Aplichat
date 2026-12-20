import fs from 'fs';
import { createRequire } from 'module';
const require = createRequire(import.meta.url);

// fetch acorn from CDN via https? use dynamic import from esm.sh won't work offline easily
// Manual bracket walk with template ${} support

const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');

function findBad() {
  let i = 0;
  const n = s.length;
  const stack = []; // {ch, pos}
  let mode = 'code';
  let esc = false;
  let tmplDepth = 0; // nested ${} inside templates

  const push = (ch) => stack.push({ ch, pos: i });
  const pop = (open) => {
    const top = stack.pop();
    if (!top || top.ch !== open) {
      return { error: `unexpected close for ${open}`, pos: i, top };
    }
    return null;
  };

  while (i < n) {
    const c = s[i];
    if (mode === 'code') {
      if (c === '"' || c === "'" || c === '`') {
        mode = c;
        esc = false;
        i++;
        continue;
      }
      if (c === '/' && s[i + 1] === '/') {
        i += 2;
        while (i < n && s[i] !== '\n') i++;
        continue;
      }
      if (c === '/' && s[i + 1] === '*') {
        i += 2;
        while (i < n - 1 && !(s[i] === '*' && s[i + 1] === '/')) i++;
        i += 2;
        continue;
      }
      // regex heuristic: skip
      if (c === '(' || c === '{' || c === '[') push(c);
      else if (c === ')') {
        const e = pop('(');
        if (e) return e;
      } else if (c === '}') {
        const e = pop('{');
        if (e) return e;
      } else if (c === ']') {
        const e = pop('[');
        if (e) return e;
      }
      i++;
      continue;
    }

    // string / template
    if (esc) {
      esc = false;
      i++;
      continue;
    }
    if (c === '\\') {
      esc = true;
      i++;
      continue;
    }
    if (mode === '`' && c === '$' && s[i + 1] === '{') {
      // enter expression inside template - switch to code with nested tracking
      stack.push({ ch: '${', pos: i });
      mode = 'code';
      i += 2;
      continue;
    }
    if (c === mode) {
      mode = 'code';
      i++;
      continue;
    }
    i++;
  }

  // If we closed ${} with }, need to return to template mode — this simple scanner is imperfect.
  return { error: 'eof', stack: stack.slice(-5), mode };
}

// Better: use node's vm with module wrap stripped of import.meta
const stripped = s.replace(/import\.meta/g, '({})');
try {
  new Function(stripped);
  console.log('new Function OK after strip');
} catch (e) {
  console.log('err', e.message);
}

// localize by binary search on characters around patch
const start = s.indexOf('Tarjetas Generic') - 200;
const end = s.indexOf(',(fe||K||re)&&u.trim()', start) + 30;
const region = s.slice(start, end);
fs.writeFileSync('scratch/_region.js', 'void 0,\n' + region + '\n,void 0');
try {
  new Function(fs.readFileSync('scratch/_region.js', 'utf8'));
  console.log('region alone OK — error elsewhere (QR?)');
} catch (e) {
  console.log('region BAD', e.message);
  console.log(region.slice(-80));
}

const qrStart = s.indexOf('if(k==="quick_replies"){const je=h.filter');
const qrRegion = s.slice(qrStart, qrStart + 500);
fs.writeFileSync('scratch/_qr.js', qrRegion + '\n null');
try {
  new Function(qrRegion + '\nnull');
  console.log('qr prefix OK');
} catch (e) {
  console.log('qr BAD', e.message, qrRegion);
}
