import fs from 'fs';

const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
let s = fs.readFileSync(p, 'utf8');

// Replace hardcoded weekly demo chart data with empty zeros (real data comes from API later via e.interactivityData if wired).
const fake =
  '[{name:"Lun",interactions:400,leads:24},{name:"Mar",interactions:300,leads:13},{name:"Mié",interactions:200,leads:98},{name:"Jue",interactions:278,leads:39},{name:"Vie",interactions:189,leads:48},{name:"Sáb",interactions:239,leads:38},{name:"Dom",interactions:349,leads:43}]';
const empty =
  '[{name:"Lun",interactions:0,leads:0},{name:"Mar",interactions:0,leads:0},{name:"Mié",interactions:0,leads:0},{name:"Jue",interactions:0,leads:0},{name:"Vie",interactions:0,leads:0},{name:"Sáb",interactions:0,leads:0},{name:"Dom",interactions:0,leads:0}]';

if (!s.includes(fake)) {
  // try without accent on Mie
  const fake2 = fake.replace('Mié', 'Mie');
  if (s.includes(fake2)) {
    s = s.split(fake2).join(empty);
    console.log('replaced fake2');
  } else {
    const idx = s.indexOf('interactions:400');
    console.log('fake not found, idx', idx, s.slice(idx - 80, idx + 120));
    process.exit(1);
  }
} else {
  s = s.split(fake).join(empty);
  console.log('replaced fake chart data');
}

// Prefer API interactivityData when present in Dashboard props `e`
const oldChart = 'AreaChart,{data:tw';
if (s.includes(oldChart)) {
  s = s.replaceAll(
    'AreaChart,{data:tw',
    'AreaChart,{data:(Array.isArray(e.interactivityData)&&e.interactivityData.length?e.interactivityData:tw)'
  );
  console.log('wired AreaChart to interactivityData');
}
const oldBar = 'BarChart,{data:tw';
if (s.includes(oldBar)) {
  s = s.replaceAll(
    'BarChart,{data:tw',
    'BarChart,{data:(Array.isArray(e.interactivityData)&&e.interactivityData.length?e.interactivityData.map(function(r,i){return{name:r.name,leads:(e.leadData&&e.leadData[i]&&e.leadData[i].leads)||r.leads||0}}):tw)'
  );
  console.log('wired BarChart to leadData');
}

fs.writeFileSync(p, s);
console.log('done');
