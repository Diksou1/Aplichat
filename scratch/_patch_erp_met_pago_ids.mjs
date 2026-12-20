/**
 * Patch ERP Bolsa de Cobros: cada método se guarda con ID Met-pagoN
 * en companies/{id}/settings/cobros → linksByEntity.
 */
import fs from 'fs';

const files = [
  'C:/Users/Marihuana/Downloads/Apli/public/assets/index-apli-main.js',
  'C:/Users/Marihuana/Downloads/Apli/dist/assets/index-apli-main.js',
].filter((p) => fs.existsSync(p));

const OLD = `async function pXe(t,e=null){const r=await vC(e),o=t.entityName||Dg(t.method,t.paymentFields||{}),n={...(r==null?void 0:r.linksByEntity)||{}};if(o&&t.shortUrl){const s=n[o]||{};n[o]={shortUrl:t.shortUrl,longUrl:t.longUrl||"",method:t.method||"",avatarUrl:t.avatarUrl??s.avatarUrl??null,avatarDeleteUrl:t.avatarDeleteUrl??s.avatarDeleteUrl??null,updatedAt:t.updatedAt||new Date().toISOString()}}await pl(pS(e),{...t,entityName:o,linksByEntity:n,updatedAt:new Date().toISOString()},{merge:!0})}`;

const NEW = `async function pXe(t,e=null){const r=await vC(e),n={...(r==null?void 0:r.linksByEntity)||{}};const label=t.entityName||Dg(t.method,t.paymentFields||{});let o=String(t.metPagoId||"").trim();if(!/^Met-pago\\d*$/i.test(o)){const existing=Object.entries(n).find(([,v])=>v&&(v.method===t.method||v.entityLabel===label||v.entityName===label));if(existing&&/^Met-pago\\d*$/i.test(existing[0]))o=existing[0];else if(existing&&existing[1]&&/^Met-pago\\d*$/i.test(String(existing[1].metPagoId||"")))o=String(existing[1].metPagoId);else{let max=0;for(const k of Object.keys(n)){const m=/^Met-pago(\\d+)$/i.exec(k);if(m)max=Math.max(max,parseInt(m[1],10));const mid=n[k]&&n[k].metPagoId?String(n[k].metPagoId):"";const m2=/^Met-pago(\\d+)$/i.exec(mid);if(m2)max=Math.max(max,parseInt(m2[1],10))}o="Met-pago"+(max+1)}}if(o&&t.shortUrl){const s=n[o]||{};n[o]={shortUrl:t.shortUrl,longUrl:t.longUrl||"",method:t.method||"",entityLabel:label||"",entityName:label||"",metPagoId:o,avatarUrl:t.avatarUrl??s.avatarUrl??null,avatarDeleteUrl:t.avatarDeleteUrl??s.avatarDeleteUrl??null,updatedAt:t.updatedAt||new Date().toISOString()}}await pl(pS(e),{...t,entityName:o,metPagoId:o,linksByEntity:n,updatedAt:new Date().toISOString()},{merge:!0})}`;

const OLD_N4 = `function n4(t){if(!t)return[];const e=Object.entries(t.linksByEntity||{}).filter(([,r])=>r==null?void 0:r.shortUrl).map(([r,o])=>({entityName:r,shortUrl:o.shortUrl,longUrl:o.longUrl||"",method:o.method||"",avatarUrl:o.avatarUrl||"",avatarDeleteUrl:o.avatarDeleteUrl||"",updatedAt:o.updatedAt||""}));`;

const NEW_N4 = `function n4(t){if(!t)return[];const e=Object.entries(t.linksByEntity||{}).filter(([,r])=>r==null?void 0:r.shortUrl).map(([r,o])=>({entityName:o.entityLabel||o.entityName||r,metPagoId:o.metPagoId||r,shortUrl:o.shortUrl,longUrl:o.longUrl||"",method:o.method||"",avatarUrl:o.avatarUrl||"",avatarDeleteUrl:o.avatarDeleteUrl||"",updatedAt:o.updatedAt||""}));`;

for (const file of files) {
  let s = fs.readFileSync(file, 'utf8');
  let changes = 0;
  if (s.includes(OLD)) {
    s = s.replace(OLD, NEW);
    changes++;
  } else if (s.includes('metPagoId:o,linksByEntity')) {
    console.log('pXe already patched', file);
  } else {
    console.error('pXe pattern not found', file);
    process.exit(1);
  }
  if (s.includes(OLD_N4)) {
    s = s.replace(OLD_N4, NEW_N4);
    changes++;
  } else if (s.includes('metPagoId:o.metPagoId||r')) {
    console.log('n4 already patched', file);
  } else {
    console.warn('n4 pattern not found (non-fatal)', file);
  }
  fs.writeFileSync(file, s);
  console.log('patched', file, { changes });
}
