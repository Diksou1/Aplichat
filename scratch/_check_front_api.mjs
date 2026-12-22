const res = await fetch('https://aplichat.onrender.com/assets/index-DJflmg6i.js');
const s = await res.text();
console.log('status', res.status, 'len', s.length);
console.log('render api', s.includes('https://apli-iqi1.onrender.com/api'));
console.log('cloud run', s.includes('iconos-crm-backend'));
console.log('saas/login', s.includes('/saas/login'));
