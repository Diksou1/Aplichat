import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
const needle = '[y,j]=x.useState(""),[S,N]=x.useState("Todos")';
const i = s.indexOf(needle);
console.log('found', i);
console.log(s.slice(i, i + 1200));
