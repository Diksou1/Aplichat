import fs from 'fs';

const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
const s = fs.readFileSync(p, 'utf8');

// Find !o in reading region - what shows when no selection
const region = s.slice(819000, 880000);

// Look for patterns: !o&&  o?  !V
const pats = ['!o&&', '!o?', 'o===null', '!V&&', 'V?', '!V?', 'o?n.', ':n.jsx'];
for (const pat of pats) {
  let i = 0, c = 0;
  while ((i = region.indexOf(pat, i)) >= 0 && c < 6) {
    console.log(pat, 819000 + i, region.slice(i, i + 200).replace(/\n/g, ' ').slice(0, 200));
    i += pat.length;
    c++;
  }
}

// Search for about text usage in UI
const about = s.indexOf('Cuenta Gmail conectada');
console.log('exact about', about);
const about2 = s.toLowerCase().indexOf('cuenta gmail conectada');
console.log('lower about', about2, about2 >= 0 ? s.slice(about2 - 100, about2 + 200) : '');

// WhatsAppProfileView empty center?
const wp = s.indexOf('WhatsAppProfile');
console.log('WhatsAppProfile', wp);

// Search purple square / speech bubble empty - might be profile
const aboutField = region.indexOf('.about');
console.log('about in region', aboutField, region.slice(aboutField - 50, aboutField + 150));
