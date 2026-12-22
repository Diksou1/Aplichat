const header = Buffer.from(JSON.stringify({ alg: 'RS256', typ: 'JWT', kid: 'probe' })).toString('base64url');
const payload = Buffer.from(JSON.stringify({
  iss: 'https://accounts.google.com',
  aud: 'probe',
  email: 'probe@example.com',
  exp: Math.floor(Date.now() / 1000) + 3600,
})).toString('base64url');
const token = `${header}.${payload}.c2ln`;

const res = await fetch('https://apli-iqi1.onrender.com/api/saas/google-login', {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    Origin: 'https://apli-chats.web.app',
  },
  body: JSON.stringify({ credential: token }),
});
const text = await res.text();
console.log(res.status);
console.log(text);
