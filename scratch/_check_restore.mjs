import fs from 'fs';
import path from 'path';

const root = 'C:/Users/Marihuana/Downloads/Apli Chat';
const scratch = path.join(root, 'scratch/prod_deploy_popups_url');
const dist = path.join(root, 'dist');
const bak = path.join(root, 'scratch/_overlay_bak_themes');

const catselect = path.join(scratch, 'assets/index-DwFReim7-catselect.js');
const catselectDist = path.join(dist, 'assets/index-DwFReim7-catselect.js');
const catselectBak = path.join(root, 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js.bak-pre-select');

function info(p) {
  if (!fs.existsSync(p)) return { exists: false };
  const c = fs.readFileSync(p, 'utf8');
  return {
    exists: true,
    len: c.length,
    css: c.includes('startsWith("css:")'),
    plantilla: c.includes('Enviar Plantilla') || c.includes('Plantilla de Inicio'),
    bot: c.includes('BOT ACTIVO') || c.includes('Bot Activo') || c.includes('bot activo'),
    marca: c.includes('Buscar marca, color'),
    producto: c.includes('Buscar producto...'),
    iniciar: c.includes('Iniciar sesi'),
  };
}

console.log('scratch catselect', info(catselect));
console.log('dist catselect', info(catselectDist));
console.log('bak-pre-select', info(catselectBak));

// List index backups
for (const f of fs.readdirSync(path.join(scratch, 'assets'))) {
  if (f.startsWith('index-')) {
    const p = path.join(scratch, 'assets', f);
    const st = fs.statSync(p);
    console.log(f, st.size, st.mtime.toISOString());
  }
}

// Check overlay bak index
if (fs.existsSync(path.join(bak, 'index.html'))) {
  const h = fs.readFileSync(path.join(bak, 'index.html'), 'utf8');
  const m = h.match(/src="\/assets\/index-[^"]+"/);
  console.log('bak index script', m && m[0]);
}
