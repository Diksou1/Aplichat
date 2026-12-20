import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const s = fs.readFileSync(path.join(__dirname, 'prod_deploy_popups_url/assets/index-DwFReim7.js'), 'utf8');

const jt = s.indexOf('Jt=async He=>{if(confirm(`¿Eliminar "${He.name}"?`))');
// Search backwards for first useState of catalog - look for "Nuevo Producto" is late
// Look for hasUnpublishedChanges pattern Ye=x.useState
const ye = s.lastIndexOf('Ye=x.useState', jt);
console.log('Ye useState', ye);
fs.writeFileSync(path.join(__dirname, '_catalog_chunk_usestate.txt'), s.slice(ye - 1200, ye + 400));

// Also find return root className for catalog
const ret = s.indexOf('return n.jsxs("div",{className:`h-full w-full overflow-y-auto overflow-x-hidden custom-scrollbar', jt);
console.log('return root', ret);
fs.writeFileSync(path.join(__dirname, '_catalog_chunk_return.txt'), s.slice(ret, ret + 200));

// Find ProductFormModal end of catalog
const pfm = s.indexOf('ProductFormModal', jt);
console.log('ProductFormModal', pfm);
// maybe minified differently
const saved = s.indexOf('Producto actualizado', jt);
console.log('Producto actualizado', saved);
fs.writeFileSync(path.join(__dirname, '_catalog_chunk_end.txt'), s.slice(saved - 200, saved + 800));
