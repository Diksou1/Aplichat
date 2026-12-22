import fs from 'fs';

const s = fs.readFileSync('scratch/live-apli-chats-render/assets/index-DwFReim7-catselect.js', 'utf8');
console.log('len', s.length);
console.log('run.app', s.indexOf('run.app'));
console.log('onrender', s.indexOf('onrender'));
console.log('southamerica', s.indexOf('southamerica'));
console.log('iconos', s.indexOf('iconos-crm'));
console.log('google-login', s.indexOf('google-login'));
console.log('payment-method', s.indexOf('payment-method'));
const urls = s.match(/https?:\/\/[^"'`\s]+/g) || [];
console.log('http urls', [...new Set(urls)].filter((u) => /api|run\.app|onrender|backend/i.test(u)).slice(0, 20));
