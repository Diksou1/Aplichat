import fs from 'fs';
import path from 'path';

const LABEL =
  '(et==="instagram"||et==="messenger"||et==="tiktok")&&n.jsx("div",{className:"px-4 py-2.5 text-[11px] font-black uppercase tracking-[0.12em] text-white/50 bg-[#1a2226] border-b border-[#1a1a1a]",children:et==="instagram"?"INSTAGRAM":et==="messenger"?"FACEBOOK":"TIKTOK"}),';

const OLD =
  'min-w-[240px] overflow-hidden",children:[n.jsxs("button",{onClick:()=>{Ge(!0),rn(!1)},';

const NEW =
  `min-w-[240px] overflow-hidden",children:[${LABEL}n.jsxs("button",{onClick:()=>{Ge(!0),rn(!1)},`;

const files = [
  path.resolve('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js'),
  path.resolve('dist/assets/index-DwFReim7-catselect.js'),
];

for (const fp of files) {
  if (!fs.existsSync(fp)) continue;
  let s = fs.readFileSync(fp, 'utf8');
  if (s.includes('INSTAGRAM":et==="messenger"?"FACEBOOK":"TIKTOK"')) {
    console.log('Already patched:', fp);
    continue;
  }
  const count = s.split(OLD).length - 1;
  if (count !== 1) throw new Error(`Expected 1 match in ${fp}, got ${count}`);
  s = s.replace(OLD, NEW);
  fs.writeFileSync(fp, s, 'utf8');
  console.log('Patched:', fp);
}

for (const htmlPath of [
  path.resolve('scratch/prod_deploy_popups_url/index.html'),
  path.resolve('dist/index.html'),
]) {
  if (!fs.existsSync(htmlPath)) continue;
  let html = fs.readFileSync(htmlPath, 'utf8');
  html = html.replace(/index-DwFReim7-catselect\.js\?v=[^"']+/, `index-DwFReim7-catselect.js?v=${Date.now()}`);
  fs.writeFileSync(htmlPath, html, 'utf8');
}

console.log('Done.');
