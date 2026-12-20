import fs from 'fs';
import path from 'path';

const OLD =
  '(et==="instagram"||et==="messenger"||et==="tiktok")&&n.jsx("div",{className:"px-4 py-2.5 text-[11px] font-black uppercase tracking-[0.12em] text-white/50 bg-[#1a2226] border-b border-[#1a1a1a]",children:et==="instagram"?"INSTAGRAM":et==="messenger"?"FACEBOOK":"TIKTOK"}),';

const NEW =
  '(et==="instagram"||et==="messenger"||et==="tiktok")&&n.jsx("button",{type:"button",onClick:()=>{rn(!1);try{window.dispatchEvent(new CustomEvent("open_social_publish",{detail:{channel:et}}))}catch(e){}},className:"w-full px-4 py-2.5 text-left text-[11px] font-black uppercase tracking-[0.12em] text-white/50 bg-[#1a2226] border-b border-[#1a1a1a] hover:bg-[#243038] hover:text-white/70 transition-colors cursor-pointer",children:et==="instagram"?"INSTAGRAM":et==="messenger"?"FACEBOOK":"TIKTOK"}),';

const files = [
  path.resolve('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js'),
  path.resolve('dist/assets/index-DwFReim7-catselect.js'),
];

for (const fp of files) {
  if (!fs.existsSync(fp)) continue;
  let s = fs.readFileSync(fp, 'utf8');
  if (s.includes('open_social_publish')) {
    console.log('Already patched:', fp);
    continue;
  }
  if (!s.includes(OLD)) throw new Error(`Label div not found in ${fp}`);
  s = s.replace(OLD, NEW);
  fs.writeFileSync(fp, s, 'utf8');
  console.log('Patched menu button:', fp);
}

const htmlPaths = [
  path.resolve('scratch/prod_deploy_popups_url/index.html'),
  path.resolve('dist/index.html'),
];

const SCRIPT_TAG = '<script src="/assets/social-publish-panel.js?v=1"></script>';

for (const htmlPath of htmlPaths) {
  if (!fs.existsSync(htmlPath)) continue;
  let html = fs.readFileSync(htmlPath, 'utf8');
  if (!html.includes('social-publish-panel.js')) {
    html = html.replace(
      /<script src="\/assets\/popups-ui\.js[^"]*"><\/script>/,
      (m) => m + '\n  ' + SCRIPT_TAG
    );
  }
  html = html.replace(/index-DwFReim7-catselect\.js\?v=[^"']+/, `index-DwFReim7-catselect.js?v=${Date.now()}`);
  html = html.replace(/social-publish-panel\.js\?v=[^"']+/, `social-publish-panel.js?v=${Date.now()}`);
  fs.writeFileSync(htmlPath, html, 'utf8');
  console.log('Updated html:', htmlPath);
}

console.log('Done.');
