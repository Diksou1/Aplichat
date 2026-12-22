import fs from 'fs';
import path from 'path';

const ORIGIN = 'https://apli-chats.web.app';
const OUT = path.resolve('scratch/live-apli-chats-render');
const OLD = 'https://iconos-crm-backend-678007643078.southamerica-east1.run.app';
const NEW = 'https://apli-iqi1.onrender.com';

const INTERCEPTOR = `<script>
(function () {
  var OLD = '${OLD}';
  var NEW = '${NEW}';
  function rewrite(u) {
    if (typeof u !== 'string') return u;
    if (u.indexOf(OLD) === 0) return NEW + u.slice(OLD.length);
    return u;
  }
  var origFetch = window.fetch;
  window.fetch = function (resource, config) {
    if (typeof resource === 'string') resource = rewrite(resource);
    else if (resource && typeof resource.url === 'string') {
      var next = rewrite(resource.url);
      if (next !== resource.url) resource = new Request(next, resource);
    }
    return origFetch.call(this, resource, config);
  };
  var origOpen = XMLHttpRequest.prototype.open;
  XMLHttpRequest.prototype.open = function (method, url) {
    arguments[1] = rewrite(url);
    return origOpen.apply(this, arguments);
  };
})();
</script>
`;

function localPathFromUrl(raw) {
  try {
    const u = new URL(raw, ORIGIN);
    if (u.origin !== ORIGIN) return null;
    let p = decodeURIComponent(u.pathname);
    if (!p || p === '/') return '/index.html';
    return p;
  } catch {
    return null;
  }
}

function collectRefs(text) {
  const refs = new Set();
  const re = /(?:src|href)=["']([^"']+)["']|["'](\/(?:assets|img)\/[^"']+)["']|url\((['"]?)(\/[^"')]+)\3\)/g;
  let m;
  while ((m = re.exec(text))) {
    const raw = m[1] || m[2] || m[4];
    const local = localPathFromUrl(raw);
    if (local) refs.add(local);
  }
  return refs;
}

async function download(localPath) {
  const url = ORIGIN + localPath;
  const res = await fetch(url);
  if (!res.ok) {
    console.warn('MISS', res.status, localPath);
    return null;
  }
  const buf = Buffer.from(await res.arrayBuffer());
  const dest = path.join(OUT, localPath.replace(/^\//, ''));
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  fs.writeFileSync(dest, buf);
  return buf;
}

function isText(localPath) {
  return /\.(html|js|css|json|txt|svg|map)$/i.test(localPath);
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

const queue = ['/index.html', '/apli_chat.png', '/index.css', '/2sw-catalog.js'];
const seen = new Set();

while (queue.length) {
  const localPath = queue.shift();
  if (seen.has(localPath)) continue;
  seen.add(localPath);
  const buf = await download(localPath);
  if (!buf || !isText(localPath)) continue;
  const text = buf.toString('utf8');
  for (const ref of collectRefs(text)) {
    if (!seen.has(ref)) queue.push(ref);
  }
}

const textFiles = [];
function walk(dir) {
  for (const name of fs.readdirSync(dir)) {
    const full = path.join(dir, name);
    if (fs.statSync(full).isDirectory()) walk(full);
    else if (isText(full)) textFiles.push(full);
  }
}
walk(OUT);

let replacements = 0;
for (const file of textFiles) {
  let text = fs.readFileSync(file, 'utf8');
  const count = text.split(OLD).length - 1;
  if (count) {
    text = text.split(OLD).join(NEW);
    replacements += count;
    fs.writeFileSync(file, text);
  }
}

const indexPath = path.join(OUT, 'index.html');
let index = fs.readFileSync(indexPath, 'utf8');
if (!index.includes(NEW) || index.includes(OLD)) {
  throw new Error('index.html still points at Cloud Run or missing Render URL');
}
index = index.replace('<head>', '<head>\n' + INTERCEPTOR);
fs.writeFileSync(indexPath, index);

console.log('FILES', seen.size);
console.log('REPLACEMENTS', replacements);
console.log('OUT', OUT);
