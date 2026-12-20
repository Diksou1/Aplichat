import fs from 'fs';
import path from 'path';

const root = 'C:/Users/Marihuana/Downloads/Apli Chat';
const src = path.join(root, 'scratch/prod_deploy_popups_url');
const dist = path.join(root, 'dist');

fs.copyFileSync(
  path.join(src, 'assets/instagram-chat-bubbles.js'),
  path.join(dist, 'assets/instagram-chat-bubbles.js')
);
fs.copyFileSync(path.join(src, 'index.html'), path.join(dist, 'index.html'));

const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
console.log({
  scriptLinked: html.includes('instagram-chat-bubbles.js'),
  catselect: html.includes('catselect'),
  viteAccident: html.includes('index-CIf1I'),
  assetExists: fs.existsSync(path.join(dist, 'assets/instagram-chat-bubbles.js')),
});
