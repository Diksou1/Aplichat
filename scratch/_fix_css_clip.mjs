import fs from 'fs';

const p =
  'C:/Users/Marihuana/Downloads/Apli Chat/scratch/prod_deploy_popups_url/assets/catalog-themes.css';
let css = fs.readFileSync(p, 'utf8');

// Fix broken expansions:
//   html[data-catalog-theme='X'], [data-catalog-theme='X'] .foo
// → html[data-catalog-theme='X'] .foo, [data-catalog-theme='X'] .foo
//
// Also:
//   html[data-catalog-theme='X'], [data-catalog-theme='X']#id
// → html[data-catalog-theme='X']#id, [data-catalog-theme='X']#id  (rare)

const themes = ['streetwear', 'streetwear-blanco'];
let fixes = 0;

for (const theme of themes) {
  const bare = `html[data-catalog-theme='${theme}']`;
  const alt = `[data-catalog-theme='${theme}']`;
  // Match: bare, alt + continuation that is a descendant/combinator (space, >, +, ~, ., #, [)
  const re = new RegExp(
    String.raw`${bare.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')},\s*${alt.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}(?=[\s.#[:>+~])`,
    'g'
  );
  css = css.replace(re, (match) => {
    // We'll expand each occurrence in a second pass by finding what follows
    return match; // placeholder - do proper replace below
  });
}

// Proper line-based / occurrence-based fix
for (const theme of themes) {
  const bare = `html[data-catalog-theme='${theme}']`;
  const alt = `[data-catalog-theme='${theme}']`;
  const needle = `${bare}, ${alt}`;
  let idx = 0;
  let out = '';
  let last = 0;
  while ((idx = css.indexOf(needle, last)) !== -1) {
    const afterPos = idx + needle.length;
    const next = css[afterPos] || '';
    // If next char starts a continuation of the SECOND selector (descendant), fix it
    if (next === ' ' || next === '.' || next === '#' || next === '[' || next === '>' || next === '+' || next === '~' || next === ':') {
      // Find end of this selector segment (until comma or {)
      let end = afterPos;
      while (end < css.length && css[end] !== '{' && css[end] !== ',') end++;
      // But be careful with commas inside :not() - simple approach: read until { or newline+html
      // Simpler: take rest until `,` at depth 0 or `{`
      end = afterPos;
      let depth = 0;
      while (end < css.length) {
        const ch = css[end];
        if (ch === '(' || ch === '[') depth++;
        else if (ch === ')' || ch === ']') depth = Math.max(0, depth - 1);
        else if ((ch === ',' || ch === '{') && depth === 0) break;
        end++;
      }
      const rest = css.slice(afterPos, end); // includes leading space/.etc
      const fixed = `${bare}${rest}, ${alt}${rest}`;
      out += css.slice(last, idx) + fixed;
      last = end;
      fixes++;
    } else {
      // Intentional: bare html OR element with exact attribute (no continuation)
      out += css.slice(last, afterPos);
      last = afterPos;
    }
  }
  out += css.slice(last);
  css = out;
}

// Ensure html never gets transform/skew/max-width from leftover rules
const safety = `

/* ===== ANTI-CLIP: html/body nunca skew ni max-width ===== */
html[data-catalog-theme='streetwear'],
html[data-catalog-theme='streetwear-blanco'] {
  max-width: none !important;
  width: 100% !important;
  min-width: 100% !important;
  margin: 0 !important;
  padding: 0 !important;
  transform: none !important;
  overflow-x: hidden !important;
  overflow-y: auto !important;
  clip-path: none !important;
  display: block !important;
  grid-template-columns: none !important;
}
html[data-catalog-theme='streetwear'] body,
html[data-catalog-theme='streetwear-blanco'] body,
html[data-catalog-theme='streetwear'] #root,
html[data-catalog-theme='streetwear-blanco'] #root,
html[data-catalog-theme='streetwear'] #root > div,
html[data-catalog-theme='streetwear-blanco'] #root > div,
html[data-catalog-theme='streetwear'] .min-h-screen,
html[data-catalog-theme='streetwear-blanco'] .min-h-screen {
  max-width: none !important;
  width: 100% !important;
  min-width: 100% !important;
  margin: 0 !important;
  transform: none !important;
  overflow-x: clip !important;
  clip-path: none !important;
}
html[data-catalog-theme='streetwear'] nav.sticky,
html[data-catalog-theme='streetwear-blanco'] nav.sticky {
  overflow: visible !important;
  width: 100% !important;
  max-width: none !important;
  padding-left: 12px !important;
  padding-right: 12px !important;
  box-sizing: border-box !important;
}
html[data-catalog-theme='streetwear'] nav.sticky .max-w-7xl,
html[data-catalog-theme='streetwear-blanco'] nav.sticky .max-w-7xl,
html[data-catalog-theme='streetwear'] #catalog-products .max-w-7xl,
html[data-catalog-theme='streetwear-blanco'] #catalog-products .max-w-7xl {
  max-width: 100% !important;
  width: 100% !important;
  padding-left: 16px !important;
  padding-right: 16px !important;
  box-sizing: border-box !important;
  overflow: visible !important;
}
html[data-catalog-theme='streetwear'] #apli-pub-filter-bar,
html[data-catalog-theme='streetwear-blanco'] #apli-pub-filter-bar {
  overflow-x: auto !important;
  overflow-y: visible !important;
  padding-left: 4px !important;
  padding-right: 4px !important;
}
html[data-catalog-theme='streetwear'] #apli-pub-filter-bar button,
html[data-catalog-theme='streetwear-blanco'] #apli-pub-filter-bar button,
html[data-catalog-theme='streetwear'] nav.sticky button,
html[data-catalog-theme='streetwear-blanco'] nav.sticky button {
  transform: none !important; /* skew cortaba el logo/filtros */
}
html[data-catalog-theme='streetwear'] section.bg-cover,
html[data-catalog-theme='streetwear'] section.h-64,
html[data-catalog-theme='streetwear'] section.h-80,
html[data-catalog-theme='streetwear-blanco'] section.bg-cover,
html[data-catalog-theme='streetwear-blanco'] section.h-64,
html[data-catalog-theme='streetwear-blanco'] section.h-80 {
  width: 100% !important;
  max-width: none !important;
  overflow: hidden !important; /* recorte natural de la imagen, a todo el ancho */
  background-size: cover !important;
  background-position: center !important;
  margin-left: 0 !important;
  margin-right: 0 !important;
}
html[data-catalog-theme='streetwear'] section.bg-cover h1,
html[data-catalog-theme='streetwear-blanco'] section.bg-cover h1 {
  max-width: min(92vw, 40rem) !important;
}
`;

css = css.replace(/\n\/\* ===== ANTI-CLIP:[\s\S]*$/, '');
css += safety;

fs.writeFileSync(p, css);
console.log('fixes', fixes, 'len', css.length);
// sanity: count bare html + transform in same rule is hard; check remaining broken pattern count
const broken = (css.match(/html\[data-catalog-theme='streetwear-blanco'\], \[data-catalog-theme='streetwear-blanco'\] /g) || []).length;
const broken2 = (css.match(/html\[data-catalog-theme='streetwear'\], \[data-catalog-theme='streetwear'\] /g) || []).length;
console.log('remaining broken blanco', broken, 'streetwear', broken2);
