import fs from 'fs';

const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
const s = fs.readFileSync(p, 'utf8');

const i = s.indexOf('wt?Yl.map(b=>{');
// Find end of this map - next is `:e.filter` or similar for non-email
const snip = s.slice(i, i + 6000);
const endMarker = '}):e.filter';
const endMarker2 = '}):(';
let end = snip.indexOf('}):e.');
if (end < 0) end = snip.indexOf('}):e.filter');
if (end < 0) {
  // find closing of ternary wt?Yl.map... :
  let depth = 0;
  for (let k = 0; k < snip.length; k++) {
    // look for pattern after map closes
  }
  console.log('search alternate');
  console.log(snip.slice(2800, 3600));
} else {
  console.log('end at', end);
  console.log(snip.slice(end, end + 200));
}

// Also find max-w or padding on list header area
const pad = s.indexOf('wt&&n.jsx("div",{className:"px-3 pt-2 pb-1"');
console.log('compose pad', pad);
