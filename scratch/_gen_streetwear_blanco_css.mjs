import fs from 'fs';

const cssPath =
  'C:/Users/Marihuana/Downloads/Apli Chat/scratch/prod_deploy_popups_url/assets/catalog-themes.css';
let css = fs.readFileSync(cssPath, 'utf8');

// Remove previous generated block if re-run
css = css.replace(/\n\/\* ===== STREETWEAR BLANCO \(auto\) ===== \*\/[\s\S]*$/, '');

const marker = "data-catalog-theme='streetwear'";
const blancoMarker = "data-catalog-theme='streetwear-blanco'";

// Also cover sim attribute
const simMarker = "data-apli-catalog-sim='streetwear'";
const simBlanco = "data-apli-catalog-sim='streetwear-blanco'";

function invertColors(block) {
  // Protect placeholders
  let s = block;
  const map = [
    [/rgba\(255,\s*255,\s*255,/g, 'rgba(__INK__,'],
    [/rgba\(0,\s*0,\s*0,/g, 'rgba(__PAPER__,'],
    [/#fafafa/gi, '__FAFA__'],
    [/#f5f5f5/gi, '__F5__'],
    [/#ffffff/gi, '__WHITE__'],
    [/#fff(?![0-9a-f])/gi, '__WHITE__'],
    [/#050505/gi, '__050__'],
    [/#0a0a0a/gi, '__0A__'],
    [/#111111/gi, '__111__'],
    [/#000000/gi, '__BLACK__'],
    [/#000(?![0-9a-f])/gi, '__BLACK__'],
    [/#d4d4d4/gi, '__MUTED__'],
    [/#a3a3a3/gi, '__MUTED2__'],
  ];
  for (const [re, tok] of map) s = s.replace(re, tok);

  const back = [
    ['rgba(__INK__,', 'rgba(0,0,0,'],
    ['rgba(__PAPER__,', 'rgba(255,255,255,'],
    ['__FAFA__', '#111111'],
    ['__F5__', '#171717'],
    ['__WHITE__', '#111111'],
    ['__050__', '#ffffff'],
    ['__0A__', '#ffffff'],
    ['__111__', '#f5f5f5'],
    ['__BLACK__', '#ffffff'],
    ['__MUTED__', '#525252'],
    ['__MUTED2__', '#737373'],
  ];
  for (const [tok, val] of back) s = s.split(tok).join(val);
  return s;
}

// Build blanco sheet: duplicate every rule set that mentions streetwear theme/sim
// Simple approach: if a selector line (or multi) contains streetwear marker, transform whole file line-by-line for selectors
const lines = css.split('\n');
const out = [];
let i = 0;
while (i < lines.length) {
  const line = lines[i];
  // Detect start of a rule that references streetwear theme (not chrome-only without html theme)
  if (
    (line.includes(marker) || line.includes(simMarker)) &&
    !line.includes(blancoMarker) &&
    !line.includes(simBlanco)
  ) {
    // Collect until closing brace of this rule (may be multi-selector continuing)
    let chunk = [line];
    i++;
    // If this line doesn't have { yet, keep collecting selectors
    while (i < lines.length && !chunk.join('\n').includes('{')) {
      chunk.push(lines[i]);
      i++;
    }
    // Now collect until brace depth 0
    let depth = (chunk.join('\n').match(/{/g) || []).length - (chunk.join('\n').match(/}/g) || []).length;
    while (i < lines.length && depth > 0) {
      chunk.push(lines[i]);
      depth += (lines[i].match(/{/g) || []).length;
      depth -= (lines[i].match(/}/g) || []).length;
      i++;
    }
    let block = chunk.join('\n');
    let blanco = block.split(marker).join(blancoMarker).split(simMarker).join(simBlanco);
    blanco = invertColors(blanco);
    out.push(block);
    out.push(blanco);
    continue;
  }
  out.push(line);
  i++;
}

// Chrome (header/footer) is theme-agnostic; add light overrides
const chromeLight = `

/* ===== STREETWEAR BLANCO chrome (header/footer) ===== */
html[data-catalog-theme='streetwear-blanco'] [data-apli-theme-chrome='streetwear-header'] .sw-title {
  color: #111 !important;
  text-shadow: 3px 3px 0 #fff, -1px -1px 0 rgba(0,0,0,0.15), 5px 5px 0 rgba(0,0,0,0.08);
  -webkit-text-stroke: 1px rgba(255,255,255,0.35);
}
html[data-catalog-theme='streetwear-blanco'] [data-apli-theme-chrome='streetwear-header'] .sw-title::after {
  background: #111;
  box-shadow: 3px 3px 0 #fff;
}
html[data-catalog-theme='streetwear-blanco'] [data-apli-theme-chrome='streetwear-header'] .sw-crown,
html[data-catalog-theme='streetwear-blanco'] [data-apli-theme-chrome='streetwear-header'] .sw-slogan {
  color: #111 !important;
  text-shadow: 2px 2px 0 #fff;
  filter: drop-shadow(1px 1px 0 #fff);
}
html[data-catalog-theme='streetwear-blanco'] [data-apli-theme-chrome='streetwear-footer'] {
  border-top-color: #111;
  color: #111;
}
html[data-catalog-theme='streetwear-blanco'] [data-apli-theme-chrome='streetwear-footer'] .sw-brand {
  text-shadow: 2px 2px 0 #fff;
}
html[data-catalog-theme='streetwear-blanco'] .min-h-screen .grid > div button,
html[data-catalog-theme='streetwear-blanco'] section.py-12 .grid > div button,
html[data-catalog-theme='streetwear-blanco'] #catalog-products .grid button {
  background: #111 !important;
  color: #fff !important;
}
`;

let result = out.join('\n');
if (!result.includes('STREETWEAR BLANCO chrome')) {
  result += chromeLight;
}

fs.writeFileSync(cssPath, result);
console.log('written', result.length, 'had blanco', result.includes("streetwear-blanco"));
