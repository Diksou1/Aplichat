import https from 'https';
import fs from 'fs';

function get(u) {
  return new Promise((res, rej) => {
    https
      .get(u, (r) => {
        let d = '';
        r.on('data', (c) => (d += c));
        r.on('end', () => res({ status: r.statusCode, d, headers: r.headers }));
      })
      .on('error', rej);
  });
}

const h = await get('https://apli-chats.web.app/index.html');
console.log('status', h.status, 'cache', h.headers['cache-control']);
const scripts = [...h.d.matchAll(/src="([^"]+)"/g)].map((m) => m[1]).filter((x) => /catselect|autofocus/i.test(x));
console.log('scripts', scripts);
for (const s of scripts) {
  const u = s.startsWith('http') ? s : 'https://apli-chats.web.app' + s;
  const r = await get(u);
  const flags = {
    yArm: r.d.includes('yArm'),
    V6: r.d.includes('__apliNoAutoKbV6'),
    msgCover: r.d.includes('data-apli-msg-cover'),
    button: r.d.includes('jArm(!0)'),
  };
  console.log(s, r.status, flags);
}
fs.writeFileSync('scratch/_live_index_snip.txt', h.d.slice(h.d.indexOf('<script type="module"'), h.d.indexOf('<script type="module"') + 500));
