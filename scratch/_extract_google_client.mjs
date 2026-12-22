import fs from 'fs';

const s = fs.readFileSync('scratch/live-apli-chats-render/assets/index-DwFReim7-catselect.js', 'utf8');
const ids = [...s.matchAll(/[0-9]+-[a-z0-9]+\.apps\.googleusercontent\.com/g)].map((m) => m[0]);
console.log([...new Set(ids)]);
console.log('google-login idx', s.indexOf('/saas/google-login'));
const i = s.indexOf('google-login');
console.log(s.slice(Math.max(0, i - 200), i + 250));
