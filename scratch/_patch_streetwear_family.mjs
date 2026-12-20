import fs from 'fs';

const p =
  'C:/Users/Marihuana/Downloads/Apli Chat/scratch/prod_deploy_popups_url/assets/catalog-templates.js';
let c = fs.readFileSync(p, 'utf8');

const reps = [
  ["var isSw = theme && theme.id === 'streetwear';", 'var isSw = isStreetwearFamily(theme);'],
  ["var isSw = !!(theme && theme.id === 'streetwear');", 'var isSw = isStreetwearFamily(theme);'],
  ["var isSw = theme.id === 'streetwear';", 'var isSw = isStreetwearFamily(theme);'],
  ["if (!theme || theme.id !== 'streetwear') return;", 'if (!isStreetwearFamily(theme)) return;'],
  [
    "document.documentElement.getAttribute('data-catalog-theme') === 'streetwear'",
    "isStreetwearFamily(document.documentElement.getAttribute('data-catalog-theme'))",
  ],
];

for (const [a, b] of reps) {
  const n = c.split(a).length - 1;
  console.log('replace', n, a.slice(0, 50));
  c = c.split(a).join(b);
}

const oldBtn = `'background-color': theme.id === 'streetwear' ? '#ffffff' : theme.accentColor,
          'border-radius': theme.buttonRadius,
          color: theme.id === 'streetwear' ? '#111111' : '#fff',
          'font-family':
            theme.id === 'streetwear'
              ? 'system-ui, -apple-system, Segoe UI, sans-serif'
              : theme.bodyFont,
          'font-weight': '700',
          'letter-spacing': '0.01em',
          'text-transform': theme.id === 'streetwear' ? 'none' : 'uppercase',`;

const newBtn = `'background-color': isStreetwearLight(theme)
            ? '#111111'
            : isStreetwearFamily(theme)
              ? '#ffffff'
              : theme.accentColor,
          'border-radius': theme.buttonRadius,
          color: isStreetwearLight(theme)
            ? '#ffffff'
            : isStreetwearFamily(theme)
              ? '#111111'
              : '#fff',
          'font-family': isStreetwearFamily(theme)
            ? 'system-ui, -apple-system, Segoe UI, sans-serif'
            : theme.bodyFont,
          'font-weight': '700',
          'letter-spacing': '0.01em',
          'text-transform': isStreetwearFamily(theme) ? 'none' : 'uppercase',`;

if (!c.includes(oldBtn)) {
  console.log('BTN BLOCK MISSING');
} else {
  c = c.split(oldBtn).join(newBtn);
  console.log('btn ok');
}

// Drawer: dark for streetwear, light for blanco
const oldDrawer = `var isStreet =
      isStreetwearFamily(document.documentElement.getAttribute('data-catalog-theme'));
    var drawerBg = isStreet ? '#0a0a0a' : '#fff';
    var drawerFg = isStreet ? '#fafafa' : '#111';
    var drawerMuted = isStreet ? 'rgba(255,255,255,.55)' : '#9ca3af';
    var drawerBorder = isStreet ? 'rgba(255,255,255,.2)' : '#f3f4f6';
    var rowHover = isStreet ? 'rgba(255,255,255,.08)' : '#fef2f2';
    var rowActiveFg = isStreet ? '#fff' : '#dc2626';`;

const newDrawer = `var themeAttr = document.documentElement.getAttribute('data-catalog-theme');
    var isStreet = isStreetwearFamily(themeAttr);
    var isLight = isStreetwearLight(themeAttr);
    var drawerBg = isStreet ? (isLight ? '#ffffff' : '#0a0a0a') : '#fff';
    var drawerFg = isStreet ? (isLight ? '#111111' : '#fafafa') : '#111';
    var drawerMuted = isStreet ? (isLight ? 'rgba(0,0,0,.45)' : 'rgba(255,255,255,.55)') : '#9ca3af';
    var drawerBorder = isStreet ? (isLight ? 'rgba(0,0,0,.2)' : 'rgba(255,255,255,.2)') : '#f3f4f6';
    var rowHover = isStreet ? (isLight ? 'rgba(0,0,0,.06)' : 'rgba(255,255,255,.08)') : '#fef2f2';
    var rowActiveFg = isStreet ? (isLight ? '#111' : '#fff') : '#dc2626';`;

if (!c.includes(oldDrawer)) {
  console.log('DRAWER BLOCK MISSING');
  const i = c.indexOf('isStreetwearFamily(document.documentElement.getAttribute');
  console.log('near', c.slice(i, i + 400));
} else {
  c = c.split(oldDrawer).join(newDrawer);
  console.log('drawer ok');
}

// Also fix border-right for drawer that uses isStreet ? '#fafafa'
c = c.replace(
  "(isStreet ? '#fafafa' : '#e5e7eb')",
  "(isStreet ? (isLight ? '#111111' : '#fafafa') : '#e5e7eb')"
);

fs.writeFileSync(p, c);
console.log('done');
