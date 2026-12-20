import fs from 'fs';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js', 'utf8');
const marker = 'Busca un chat o inicia uno nuevo';
const i = s.indexOf('data-apli-chat-search');
console.log('SEARCH JSX:\n', s.slice(i - 80, i + 450));

// Find value:y,onChange:b=>j(  — y and j are the state pair
const chunk = s.slice(Math.max(0, i - 80000), i);
// Find declarations of ,y] or [y,
const hits = [];
let re = /\[y,([a-zA-Z0-9_$]+)\]=x\.useState/g;
let m;
while ((m = re.exec(chunk))) hits.push({ idx: m.index, text: m[0], setter: m[1] });
console.log('y useState hits', hits.slice(-5));

re = /\[([a-zA-Z0-9_$]+),j\]=x\.useState/g;
hits.length = 0;
while ((m = re.exec(chunk))) hits.push({ idx: m.index, text: m[0] });
console.log('j as setter hits', hits.slice(-5));

// Broader: last 30 useState in chunk
const all = [...chunk.matchAll(/\[([a-zA-Z0-9_$]+),([a-zA-Z0-9_$]+)\]=x\.useState\(([^)]*)\)/g)];
console.log('last 25 useStates:');
all.slice(-25).forEach((x) => console.log(x[0]));
