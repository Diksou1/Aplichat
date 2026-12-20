import fs from 'fs';
import path from 'path';

const OLD =
  '(et==="instagram"||et==="messenger"||et==="tiktok")&&n.jsx("button",{type:"button",onClick:()=>{rn(!1);try{window.dispatchEvent(new CustomEvent("open_social_publish",{detail:{channel:et}}))}catch(e){}},className:"w-full px-4 py-2.5 text-left text-[11px] font-black uppercase tracking-[0.12em] text-white/50 bg-[#1a2226] border-b border-[#1a1a1a] hover:bg-[#243038] hover:text-white/70 transition-colors cursor-pointer",children:et==="instagram"?"INSTAGRAM":et==="messenger"?"FACEBOOK":"TIKTOK"}),';

const NEW =
  '(et==="instagram"||et==="messenger"||et==="tiktok")&&n.jsx("button",{type:"button",onClick:()=>{rn(!1);try{window.dispatchEvent(new CustomEvent("open_social_publish",{detail:{channel:et}}))}catch(e){}},style:{backgroundColor:et==="instagram"?"#E4405F":et==="messenger"?"#0084FF":"#FE2C55"},className:"w-full px-4 py-2.5 text-left text-[11px] font-black uppercase tracking-[0.12em] text-white border-b border-black/10 hover:opacity-90 transition-opacity cursor-pointer",children:et==="instagram"?"INSTAGRAM":et==="messenger"?"FACEBOOK":"TIKTOK"}),';

const files = [
  path.resolve('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js'),
  path.resolve('dist/assets/index-DwFReim7-catselect.js'),
];

for (const fp of files) {
  if (!fs.existsSync(fp)) continue;
  let s = fs.readFileSync(fp, 'utf8');
  if (s.includes('backgroundColor:et==="instagram"?"#E4405F"')) {
    console.log('Already patched:', fp);
    continue;
  }
  if (!s.includes(OLD)) throw new Error(`Gray button not found in ${fp}`);
  s = s.replace(OLD, NEW);
  fs.writeFileSync(fp, s, 'utf8');
  console.log('Patched brand colors:', fp);
}

for (const htmlPath of [
  path.resolve('scratch/prod_deploy_popups_url/index.html'),
  path.resolve('dist/index.html'),
]) {
  if (!fs.existsSync(htmlPath)) continue;
  let html = fs.readFileSync(htmlPath, 'utf8');
  html = html.replace(/index-DwFReim7-catselect\.js\?v=[^"']+/, `index-DwFReim7-catselect.js?v=${Date.now()}`);
  fs.writeFileSync(htmlPath, html, 'utf8');
  console.log('Bumped cache:', htmlPath);
}

console.log('Done.');
