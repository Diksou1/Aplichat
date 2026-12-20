/**
 * Aplica parches mobile al Catalog / shell en el snapshot de producción.
 * Solo reemplazos con contexto único para no romper otras pantallas.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const targets = [
  path.resolve(__dirname, '../scratch/prod_deploy_popups_url/assets/index-DwFReim7.js'),
];

const replacements = [
  // Catalog root scroll + bottom nav clearance
  [
    'h-full w-full overflow-y-auto overflow-x-hidden custom-scrollbar ${',
    'h-full w-full overflow-y-auto overflow-x-hidden custom-scrollbar pb-20 md:pb-0 ${',
  ],
  // Catalog header padding
  [
    'px-4 md:px-8 py-6 md:py-8 border-b ${',
    'px-3 sm:px-4 md:px-8 py-4 sm:py-6 md:py-8 border-b ${',
  ],
  // Banner
  [
    'relative w-full h-44 md:h-52 rounded-xl overflow-hidden mb-6 group',
    'relative w-full h-36 sm:h-44 md:h-52 rounded-xl overflow-hidden mb-4 sm:mb-6 group',
  ],
  [
    'text-3xl md:text-5xl font-bold text-white tracking-tight drop-shadow-lg',
    'text-2xl sm:text-3xl md:text-5xl font-bold text-white tracking-tight drop-shadow-lg line-clamp-2',
  ],
  [
    'absolute bottom-4 right-4 z-20 inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/95 text-gray-900 text-sm font-semibold shadow-lg hover:bg-white transition disabled:opacity-60',
    'absolute bottom-3 right-3 sm:bottom-4 sm:right-4 z-20 inline-flex items-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-full bg-white/95 text-gray-900 text-xs sm:text-sm font-semibold shadow-lg hover:bg-white transition disabled:opacity-60 min-h-[40px]',
  ],
  // Public link card
  [
    'mb-6 p-4 rounded-xl bg-red-50 border border-red-100 flex flex-col sm:flex-row sm:items-center gap-3',
    'mb-4 sm:mb-6 p-3 sm:p-4 rounded-xl bg-red-50 border border-red-100 flex flex-col gap-3',
  ],
  [
    'Tu catálogo en internet',
    'Tu catálogo en internet',
  ],
  [
    'text-xs text-gray-600 truncate">{publicPageUrl}',
    'text-[13px] leading-snug text-gray-700 break-all">{publicPageUrl}',
  ],
  // Product image / edit affordances
  [
    'w-full h-48 object-cover',
    'w-full h-40 sm:h-48 object-cover',
  ],
  [
    'absolute top-2 right-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity',
    'absolute top-2 right-2 flex gap-1 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity',
  ],
  [
    'font-semibold text-lg text-gray-900 mb-2',
    'font-semibold text-base sm:text-lg text-gray-900 mb-1 sm:mb-2 line-clamp-2',
  ],
  [
    'bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition text-sm font-medium',
    'bg-red-600 text-white px-4 py-2.5 rounded-lg hover:bg-red-700 transition text-sm font-semibold min-h-[40px]',
  ],
  // Category / grid
  [
    'text-2xl font-bold text-gray-900 mb-8 text-center',
    'text-xl sm:text-2xl font-bold text-gray-900 mb-4 sm:mb-8 text-center',
  ],
  [
    'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6',
    'grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6',
  ],
  // Bottom nav touch targets
  [
    'p-1.5 md:p-3 rounded-xl transition-all ${',
    'p-2.5 md:p-3 rounded-xl transition-all min-h-[44px] min-w-[44px] flex items-center justify-center ${',
  ],
  [
    'md:hidden text-[8px] mt-0.5 font-bold truncate max-w-full px-1 ${',
    'md:hidden text-[10px] leading-tight mt-0.5 font-bold truncate max-w-full px-0.5 ${',
  ],
];

// Extra: unique replacements that use minified variable names (public URL truncate)
const dynamicPatches = [
  {
    // truncate URL next to "Tu catálogo en internet"
    find: /text-xs text-gray-600 truncate\}\,[^)]{0,40}xt\)/,
    // handled below with a simpler approach
  },
];

for (const file of targets) {
  if (!fs.existsSync(file)) {
    console.log('skip missing', file);
    continue;
  }
  let s = fs.readFileSync(file, 'utf8');
  let n = 0;
  for (const [from, to] of replacements) {
    if (from === to) continue;
    if (!s.includes(from)) {
      console.log('MISS', JSON.stringify(from).slice(0, 90));
      continue;
    }
    const count = s.split(from).length - 1;
    s = s.split(from).join(to);
    n += count;
    console.log('OK x' + count, JSON.stringify(from).slice(0, 70));
  }

  // Patch public URL text class near catalog label (minified)
  const marker = 'Tu catálogo en internet';
  const mi = s.indexOf(marker);
  if (mi >= 0) {
    const slice = s.slice(mi, mi + 500);
    if (slice.includes('text-xs text-gray-600 truncate')) {
      s = s.slice(0, mi) + slice.replace(
        'text-xs text-gray-600 truncate',
        'text-[13px] leading-snug text-gray-700 break-all'
      ) + s.slice(mi + 500);
      n += 1;
      console.log('OK public url class near marker');
    } else {
      console.log('MISS public url class near marker');
      console.log(slice.slice(0, 300));
    }
  }

  // Link action buttons near Copiar enlace
  const ci = s.indexOf('Copiar enlace');
  if (ci >= 0) {
    const start = Math.max(0, ci - 900);
    const end = Math.min(s.length, ci + 500);
    let chunk = s.slice(start, end);
    const before = chunk;
    chunk = chunk
      .replace(
        'flex flex-wrap gap-2 shrink-0',
        'grid grid-cols-2 sm:flex sm:flex-wrap gap-2'
      )
      .replace(
        'inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-medium border border-red-200 bg-white hover:bg-red-50 text-red-700',
        'inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full text-sm font-medium border border-red-200 bg-white hover:bg-red-50 text-red-700 min-h-[44px]'
      )
      .replace(
        'inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-sm font-semibold bg-red-600 hover:bg-red-700 text-white',
        'inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-full text-sm font-semibold bg-red-600 hover:bg-red-700 text-white min-h-[44px]'
      )
      .replace(
        'Copiar enlace',
        'Copiar'
      );
    if (chunk !== before) {
      s = s.slice(0, start) + chunk + s.slice(end);
      n += 1;
      console.log('OK link actions near Copiar');
    } else {
      console.log('MISS link actions near Copiar');
    }
  }

  // Search toolbar near "Buscar producto..."
  const bi = s.indexOf('Buscar producto...');
  if (bi >= 0) {
    const start = Math.max(0, bi - 200);
    const end = Math.min(s.length, bi + 200);
    let chunk = s.slice(start, end);
    const before = chunk;
    chunk = chunk.replace(
      'relative flex-1 min-w-[200px]',
      'relative w-full'
    ).replace(
      'w-full pl-10 pr-4 py-2.5 rounded-lg text-sm border outline-none focus:ring-2 focus:ring-red-500/30 focus:border-red-500 ',
      'w-full pl-10 pr-4 py-3 rounded-xl text-sm border outline-none focus:ring-2 focus:ring-red-500/30 focus:border-red-500 min-h-[44px] '
    );
    if (chunk !== before) {
      s = s.slice(0, start) + chunk + s.slice(end);
      n += 1;
      console.log('OK search field');
    } else {
      console.log('MISS search field');
      console.log(chunk);
    }
  }

  // Products section padding after empty catalog message
  if (s.includes('px-4 md:px-8 py-6 md:py-8')) {
    // only first two catalog-ish occurrences after banner — replace all identical is ok for catalog page sections
    const count = s.split('px-4 md:px-8 py-6 md:py-8').length - 1;
    // Prefer replacing the products container that precedes loading spinner
    s = s.replace(
      'px-4 md:px-8 py-6 md:py-8',
      'px-3 sm:px-4 md:px-8 py-4 sm:py-6 md:py-8'
    );
    n += count;
    console.log('OK products padding x' + count);
  }

  // Nav py
  if (s.includes('py-1 md:py-4 ')) {
    // could be rare
    const count = s.split('py-1 md:py-4 ').length - 1;
    if (count <= 3) {
      s = s.split('py-1 md:py-4 ').join('py-2 md:py-4 ');
      n += count;
      console.log('OK nav py x' + count);
    } else {
      console.log('SKIP nav py too many', count);
    }
  }

  fs.writeFileSync(file, s);
  console.log('wrote', path.basename(file), 'total~', n);
}
