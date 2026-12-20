const fs = require('fs');
const a = fs.readFileSync('dist/assets/index-DwFReim7.js', 'utf8');
const b = fs.readFileSync('dist/assets/index-DwFReim7-catselect.js', 'utf8');
console.log('DwF', a.length, 'cat', b.length);
const needles = [
  'ProductVariant', 'SocialPublish', 'mesas', 'paymentMethod', 'apli_force',
  'max-w-[100%]', 'max-w-[85%] sm', 'flex shrink-0', 'AYUDA', 'Popups',
  'bg-white shadow-md px-2', 'hidden md:flex",children:kd', 'gmail', 'tiktok'
];
for (const n of needles) {
  const ca = a.split(n).length - 1;
  const cb = b.split(n).length - 1;
  if (ca !== cb) console.log(n + ': DwF=' + ca + ' cat=' + cb);
}
