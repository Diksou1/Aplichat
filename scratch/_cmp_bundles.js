const fs = require('fs');
const a = fs.readFileSync('dist/assets/index-DwFReim7.js', 'utf8');
const b = fs.readFileSync('dist/assets/index-DwFReim7-catselect.js', 'utf8');
console.log('DwF size', a.length, 'catselect', b.length);
const needles = [
  'ProductVariant', 'gmail-compose', 'SocialPublish', 'mesas', 'SESI',
  'paymentMethod', 'apli_force', 'max-w-[100%]', 'max-w-[85%] sm',
  'flex shrink-0', 'AYUDA', 'GRACIAS', 'Popups', 'twilio', 'embedded',
  'tiktok-inbox', 'Ver cat', 'bg-white shadow-md px-2', 'hidden md:flex",children:kd',
  'channel-ui', 'catalog-templates', 'mobile-kb', 'android-back'
];
for (const n of needles) {
  const ca = a.split(n).length - 1;
  const cb = b.split(n).length - 1;
  if (ca !== cb) console.log(n + ': DwF=' + ca + ' cat=' + cb);
}
// unique-ish longer markers
function sample(label, s) {
  const keys = ['SESI', 'ventana de 24', '24 horas', 'Método de pago', 'Cobros', 'Instagram Live'];
  for (const k of keys) {
    const i = s.indexOf(k);
    if (i >= 0) console.log(label, k, 'at', i);
  }
}
sample('DwF', a);
sample('cat', b);
