import fs from 'fs';

const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
let s = fs.readFileSync(p, 'utf8');

const OLD_JU =
  'ju=e.filter(b=>{const T=b.name.toLowerCase().includes(y.toLowerCase())||b.phone.includes(y);return Ci(b)?S==="Favoritos"?T&&b.tags.includes("Priority"):S==="No leídos"?T&&!b.isBotEnabled:T:!1})';

if (!s.includes(OLD_JU)) {
  console.error('OLD_JU not found');
  const i = s.indexOf('ju=e.filter');
  console.log(s.slice(i, i + 280));
  process.exit(1);
}

// Match name, phone, email, and (email mode) subject/snippet across messages
const NEW_JU =
  'ju=e.filter(b=>{const q=(y||"").toLowerCase();const T=!q||String(b.name||"").toLowerCase().includes(q)||String(b.phone||"").toLowerCase().includes(q)||String(b.email||"").toLowerCase().includes(q)||(wt&&(b.messages||[]).some(m=>{const sub=String((m&&m.button&&m.button.emailSubject)||(m&&m.button&&m.button.subject)||"").toLowerCase();const snip=String((m&&m.button&&m.button.emailSnippet)||(m&&m.text)||"").toLowerCase();return sub.includes(q)||snip.includes(q)||String((m&&m.text)||"").toLowerCase().includes(q)}));return Ci(b)?S==="Favoritos"?T&&b.tags.includes("Priority"):S==="No leídos"?T&&!b.isBotEnabled:T:!1})';

s = s.replace(OLD_JU, NEW_JU);

// Also filter Yl rows by subject/snippet when searching in email mode
const OLD_YL =
  'Yl=x.useMemo(()=>{if(!wt)return[];const b=[];for(const T of ju){const I=(T.messages||[]).filter(De=>De.sender==="user"||De.sender==="human"||De.sender==="bot"),ce=U5(I);ce.length!==0&&ce.forEach((De,tt)=>{b.push({user:T,tabIndex:tt,group:De})})}return b.sort((T,I)=>I.group.maxTs-T.group.maxTs),b},[wt,ju])';

if (!s.includes(OLD_YL)) {
  console.error('OLD_YL not found');
  const i = s.indexOf('Yl=x.useMemo');
  console.log(s.slice(i, i + 350));
  process.exit(1);
}

const NEW_YL =
  'Yl=x.useMemo(()=>{if(!wt)return[];const q=(y||"").toLowerCase();const b=[];for(const T of ju){const I=(T.messages||[]).filter(De=>De.sender==="user"||De.sender==="human"||De.sender==="bot"),ce=U5(I);ce.length!==0&&ce.forEach((De,tt)=>{if(q){const nameHit=String(T.name||"").toLowerCase().includes(q)||String(T.phone||"").toLowerCase().includes(q)||String(T.email||"").toLowerCase().includes(q);const sub=String((De&&De.displaySubject)||"").toLowerCase();const last=De.messages&&De.messages.length?De.messages[De.messages.length-1]:null;const snip=last?String((last.button&&last.button.emailSnippet)||last.text||"").toLowerCase():"";if(!(nameHit||sub.includes(q)||snip.includes(q)))return}b.push({user:T,tabIndex:tt,group:De})})}return b.sort((T,I)=>I.group.maxTs-T.group.maxTs),b},[wt,ju,y])';

s = s.replace(OLD_YL, NEW_YL);

fs.writeFileSync(p, s);
console.log('Patched ju + Yl search');
console.log('NEW_JU present', s.includes('b.email||""'));
console.log('NEW_YL present', s.includes('[wt,ju,y]'));
