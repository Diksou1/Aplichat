/**
 * Allow store IDs (Firestore) in CompanySetup onboarding — not only UUIDs.
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const file = path.join(__dirname, 'prod_deploy_popups_url/assets/index-DwFReim7-catselect.js');
let s = fs.readFileSync(file, 'utf8');

const once = (from, to, label) => {
  const n = s.split(from).length - 1;
  if (n !== 1) {
    console.log('FAIL', label, 'count=' + n);
    return false;
  }
  s = s.replace(from, to);
  console.log('OK', label);
  return true;
};

// Old: only UUID triggers lookup
const from =
  'x.useEffect(()=>{const N=setTimeout(async()=>{if(!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(a.iconos_company_id)){a.iconos_company_name&&l(E=>({...E,iconos_company_name:""}));return}m(!0),y(null);try{const E=o==="company"?`/saas/company-info/${a.iconos_company_id}`:`/saas/store-info/${a.iconos_company_id}`,D=await fetch(`${Bt}${E}`,{headers:{Authorization:`Bearer ${r}`}});if(D.ok){const M=await D.json();l($=>({...$,iconos_company_name:M.name}))}else l(M=>({...M,iconos_company_name:""})),y(`No se encontró ninguna ${o==="company"?"empresa":"tienda"} con ese ID.`)}catch(E){console.error("Error fetching company name:",E)}finally{m(!1)}},500);return()=>clearTimeout(N)},[a.iconos_company_id,r,o]);';

const to =
  'x.useEffect(()=>{const N=setTimeout(async()=>{const id=(a.iconos_company_id||"").trim(),uuid=/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id),fsId=/^[A-Za-z0-9_-]{8,64}$/.test(id),ok=o==="store"?fsId||uuid:uuid||fsId;if(!id||!ok)return;m(!0),y(null);try{const E=o==="company"?`/saas/company-info/${encodeURIComponent(id)}`:`/saas/store-info/${encodeURIComponent(id)}`,D=await fetch(`${Bt}${E}`,{headers:{Authorization:`Bearer ${r}`}});if(D.ok){const M=await D.json();l($=>({...$,iconos_company_name:M.name||$.iconos_company_name}))}else y(o==="company"?"No se encontró ninguna empresa con ese ID. Usa el UUID de ID DE EMPRESA (APLI).":"No se encontró ninguna tienda con ese ID. Copia el ID de tienda (CRM Bot).")}catch(E){console.error("Error fetching company name:",E),y("Error de red al buscar el ID.")}finally{m(!1)}},500);return()=>clearTimeout(N)},[a.iconos_company_id,r,o]);';

once(from, to, 'company setup lookup');

// Placeholder / labels if present
once(
  'placeholder:"xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"',
  'placeholder:o==="store"?"Ej: KNpmFDFX3ILXKJ1sI8xD":"xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx"',
  'placeholder'
);

fs.writeFileSync(file, s);
fs.copyFileSync(file, path.join(__dirname, 'prod_deploy_popups_url/assets/index-DwFReim7.js'));

const htmlPath = path.join(__dirname, 'prod_deploy_popups_url/index.html');
let html = fs.readFileSync(htmlPath, 'utf8');
html = html.replace(/index-DwFReim7-catselect\.js\?v=[^"]+/, 'index-DwFReim7-catselect.js?v=11-store-id');
html = html.replace(/index-DwFReim7\.js\?v=[^"]+/, 'index-DwFReim7-catselect.js?v=11-store-id');
fs.writeFileSync(htmlPath, html);

console.log('done', s.includes('store-info/${encodeURIComponent'));
