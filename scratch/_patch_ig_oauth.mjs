import fs from 'fs';
import path from 'path';

const IG_SCOPES = [
  'pages_show_list',
  'pages_messaging',
  'pages_read_engagement',
  'pages_read_user_content',
  'pages_manage_posts',
  'pages_manage_engagement',
  'pages_manage_metadata',
  'instagram_basic',
  'instagram_manage_messages',
  'instagram_manage_comments',
  'instagram_content_publish',
].join(',');

const MS_SCOPES = [
  'pages_show_list',
  'pages_messaging',
  'pages_read_engagement',
  'pages_read_user_content',
  'pages_manage_posts',
  'pages_manage_engagement',
  'pages_manage_metadata',
].join(',');

const filePath = path.resolve('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js');
const s = fs.readFileSync(filePath, 'utf8');
const start = s.indexOf('if(ge==="instagram")');
const end = s.indexOf('const he=((Ge=_1.find', start);
const OLD = s.slice(start, end);

const NEW =
  `if(ge==="instagram"){const dt="${IG_SCOPES}",kt=()=>{window.FB.login(en=>{en.authResponse&&en.authResponse.accessToken&&ke("instagram",en.authResponse.accessToken)},{scope:dt,return_scopes:!0})};if(typeof window.FB>"u"){const en=document.createElement("script");en.src="https://connect.facebook.net/es_LA/sdk.js",en.async=!0,en.defer=!0,en.onload=()=>{window.FB.init({appId:Ye,cookie:!0,xfbml:!0,version:"v21.0"}),kt()},document.body.appendChild(en)}else kt();return}if(ge==="messenger"){const dt="${MS_SCOPES}",kt=()=>{window.FB.login(en=>{en.authResponse&&en.authResponse.accessToken&&ke("messenger",en.authResponse.accessToken)},{scope:dt,return_scopes:!0})};if(typeof window.FB>"u"){const en=document.createElement("script");en.src="https://connect.facebook.net/es_LA/sdk.js",en.async=!0,en.defer=!0,en.onload=()=>{window.FB.init({appId:Ye,cookie:!0,xfbml:!0,version:"v21.0"}),kt()},document.body.appendChild(en)}else kt();return}`;

if (!OLD.includes('oauth/complete')) {
  console.log('Block already accessToken-based or unexpected format');
  process.exit(0);
}

const files = [
  path.resolve('scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js'),
  path.resolve('dist/assets/index-DwFReim7-catselect.js'),
];

for (const fp of files) {
  if (!fs.existsSync(fp)) continue;
  let content = fs.readFileSync(fp, 'utf8');
  const count = content.split(OLD).length - 1;
  if (count !== 1) {
    throw new Error(`Match count ${count} in ${fp}`);
  }
  content = content.replace(OLD, NEW);
  fs.writeFileSync(fp, content, 'utf8');
  console.log('Patched accessToken flow:', fp);
}

for (const htmlPath of [
  path.resolve('scratch/prod_deploy_popups_url/index.html'),
  path.resolve('dist/index.html'),
]) {
  let html = fs.readFileSync(htmlPath, 'utf8');
  html = html.replace(/index-DwFReim7-catselect\.js\?v=[^"']+/, `index-DwFReim7-catselect.js?v=${Date.now()}`);
  fs.writeFileSync(htmlPath, html, 'utf8');
}

console.log('Done.');
