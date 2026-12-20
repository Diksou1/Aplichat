import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
const i = s.indexOf('return n.jsxs("div",{className:`h-full w-full overflow-y-auto overflow-x-hidden custom-scrollbar ${vS?"pb-36":"pb-20"} md:pb-0 ${');
console.log(s.slice(i, i + 900));
