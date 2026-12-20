import fs from 'fs';
const file = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
let s = fs.readFileSync(file, 'utf8');

const once = (from, to, label) => {
  const n = s.split(from).length - 1;
  if (n !== 1) { console.log('FAIL', label, n); return false; }
  s = s.replace(from, to);
  console.log('OK', label);
  return true;
};

once(
  '[vM,vSM]=x.useState(!1),he=x.useRef(null),ct=x.useRef(null),vPend=x.useRef(null)',
  '[vM,vSM]=x.useState(!1),[vTick,vSetTick]=x.useState(0),he=x.useRef(null),ct=x.useRef(null),vPend=x.useRef(null)',
  'tick state'
);

once(
  'vGo=He=>{vSM(!1),j(null);if(!He){vPend.current=null;return}vPend.current=He},Xe=',
  'vGo=He=>{vSM(!1),j(null);if(!He){vPend.current=null;return}vPend.current=He,vSetTick(je=>je+1)},Xe=',
  'vGo tick'
);

once(
  '},[u,Ft,S]);const Xn=',
  '},[u,Ft,S,vTick]);const Xn=',
  'effect deps'
);

fs.writeFileSync(file, s);
fs.copyFileSync(file, 'scratch/prod_deploy_popups_url/assets/index-DwFReim7.js');
console.log('synced');
