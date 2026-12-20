import fs from 'fs';
import path from 'path';
const s = fs.readFileSync('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js','utf8');
const i = s.indexOf('if(ge==="instagram")');
console.log(s.slice(i, i+500));
console.log('has config_id ig', s.slice(i,i+800).includes('config_id'));
console.log('has instagram_manage_comments', s.includes('instagram_manage_comments'));
