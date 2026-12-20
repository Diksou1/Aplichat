import fs from 'fs';
import path from 'path';

const filePath = path.resolve('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js');
const s = fs.readFileSync(filePath, 'utf8');
const start = s.indexOf('if(ge==="instagram")');
const end = s.indexOf('const he=((Ge=_1.find', start);
console.log('start', start, 'end', end, 'len', end - start);
fs.writeFileSync(path.resolve('scratch/_ig_block_exact.txt'), s.slice(start, end), 'utf8');
