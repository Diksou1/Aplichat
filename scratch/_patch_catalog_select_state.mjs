import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const file = path.join(__dirname, 'prod_deploy_popups_url/assets/index-DwFReim7.js');
let s = fs.readFileSync(file, 'utf8');

const from = '[ge,Ye]=x.useState(!1),he=x.useRef(null),ct=x.useRef(null),Ge=t==="dark",dt={Authorization:`Bearer ${e}`,"x-slot-id":r||"slot-1"}';
const to = '[ge,Ye]=x.useState(!1),[vS,vSS]=x.useState(!1),[vI,vSI]=x.useState([]),[vB,vSB]=x.useState(!1),he=x.useRef(null),ct=x.useRef(null),Ge=t==="dark",dt={Authorization:`Bearer ${e}`,"x-slot-id":r||"slot-1"}';

const n = s.split(from).length - 1;
console.log('count', n);
if (n !== 1) {
  // find both
  let i = 0, c = 0;
  while ((i = s.indexOf('[ge,Ye]=x.useState(!1)', i)) >= 0 && c < 5) {
    console.log('---', c, i);
    console.log(s.slice(i, i + 160));
    i++; c++;
  }
  process.exit(1);
}
s = s.replace(from, to);
fs.writeFileSync(file, s);
console.log('OK state hooks added', s.includes('[vS,vSS]=x.useState(!1)'));
