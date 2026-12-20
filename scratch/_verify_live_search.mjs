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

const h = await get('https://apli-chats.web.app/index.html?cb=' + Date.now());
const m = h.d.match(/catselect\.js\?v=\d+/);
console.log('live html', m && m[0], 'cache', h.headers['cache-control']);
const v = (m && m[0].match(/v=(\d+)/) || [])[1];
const js = await get(
  'https://apli-chats.web.app/assets/index-DwFReim7-catselect.js?v=' + v + '&cb=' + Date.now()
);
console.log('js status', js.status, 'len', js.d.length);
console.log('has Yl dep', js.d.includes('[wt,ju,y]'));
console.log('has email search', js.d.includes('String(b.email||"")'));
const local = fs.readFileSync('dist/index.html', 'utf8').match(/catselect\.js\?v=\d+/);
console.log('local dist html', local && local[0]);
const localJs = fs.readFileSync('dist/assets/index-DwFReim7-catselect.js', 'utf8');
console.log('local dist patch', localJs.includes('[wt,ju,y]'));
