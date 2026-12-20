import fs from 'fs';

function markers(label, p) {
  const s = fs.readFileSync(p, 'utf8');
  const m = {
    label,
    len: s.length,
    CrearBotón: s.includes('Crear Botón'),
    TarjetasGeneric: s.includes('Tarjetas Generic'),
    MessengerKind: s.includes('Messenger Kind'),
    InstagramKind: s.includes('Instagram Kind'),
    whatsappInteractive: s.includes('whatsappInteractive'),
    telegramTemplate: s.includes('telegramTemplate'),
    COBROS: s.includes('COBROS_PAY') || s.includes('Met-pago'),
    embeddedSignup: /embedded.?signup|FB\.login|config_id/i.test(s),
    catselect: /cat.?select|Seleccionar categor/i.test(s),
    pollCreator: s.includes('Crear una encuesta') || s.includes('pollsHistory'),
    gmail: s.includes('gmailReplyToMessageId'),
    channelSend: s.includes('channel:tt') || s.includes('channel:'),
  };
  console.log(JSON.stringify(m, null, 2));
}

markers('current-broken-base', 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js');
markers('aug28-DwFReim7', 'scratch/prod_deploy_popups_url/assets/index-DwFReim7.js');
markers('live-js-check', 'scratch/_live_js_check.js');
markers('bak-pre-attrs', 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js.bak-pre-attrs');
