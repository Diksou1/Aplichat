import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
const y = s.indexOf('[y,j]=x.useState(""),[S,N]=x.useState("Todos")');
const et = s.lastIndexOf('[et,Va]=x.useState', y);
console.log('et before y?', et, y, y - et);
console.log(s.slice(et, et + 120));
