import fs from 'fs';
const j = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js','utf8');
// Find App component state near Envío Masivo nav - search for setActiveTab pattern with ee
const i = j.indexOf('label:"Envío Masivo"');
// Look for integration key variable nearby in same function - search backwards for useState activeIntegration
const chunk = j.slice(i-8000, i);
const hits = [];
for (const k of ['activeIntegrationKey','integrationSelectedKey','setActiveIntegration','ee=',',ee,', 'channelKey']) {
  const idx = chunk.lastIndexOf(k);
  hits.push([k, idx]);
}
console.log(hits);

// Find const Ot=e==="dark" context - that's near return of App
const ot = j.lastIndexOf('const Ot=e==="dark"', i);
console.log('Ot at', ot, 'distance', i-ot);
console.log(j.slice(ot-2000, ot+100));
