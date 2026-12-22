import fs from 'fs';

const s = fs.readFileSync('scratch/live-apli-chats-render/assets/index-DwFReim7-catselect.js', 'utf8');
const i = s.indexOf('children:l');
console.log('children:l', i);
const j = s.indexOf('text-red', s.indexOf('Bienvenido de nuevo'));
console.log('text-red', j);
console.log(s.slice(j - 200, j + 400));
