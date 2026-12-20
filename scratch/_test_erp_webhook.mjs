import axios from 'axios';

const erpUrl = 'https://iconos-erp-backend-678007643078.southamerica-east1.run.app/api/webhooks/bot-crm';
const userId = '9d371cc1-bb0e-43cf-ad82-9ffa582d0636';

const payloads = [
  {
    label: 'minimal message_created',
    body: {
      event: 'message_created',
      data: {
        id: 'test-msg-1',
        userId,
        phone: '51984530905',
        channel: 'whatsapp',
        sender: 'user',
        type: 'text',
        text: 'Hola',
        timestamp: new Date().toISOString(),
        is_bot_enabled: true,
      },
    },
  },
  {
    label: 'with company context',
    body: {
      event: 'message_created',
      data: {
        id: 'test-msg-2',
        userId,
        phone: '51984530905',
        channel: 'whatsapp',
        sender: 'user',
        type: 'text',
        text: 'Hola',
        timestamp: new Date().toISOString(),
        is_bot_enabled: true,
        company_id: 'a9cd100b-ed74-421d-b417-d93d543cd387',
        erp_company_id: 'SZ0ItdQpW4LpzGEm0DtB',
        iconos_company_id: 'SZ0ItdQpW4LpzGEm0DtB',
        slot_id: 'slot-1',
      },
    },
  },
  {
    label: 'with parent company uuid',
    body: {
      event: 'message_created',
      data: {
        id: 'test-msg-3',
        userId,
        phone: '51984530905',
        channel: 'whatsapp',
        sender: 'user',
        type: 'text',
        text: 'Hola',
        timestamp: new Date().toISOString(),
        is_bot_enabled: true,
        company_id: 'a9cd100b-ed74-421d-b417-d93d543cd387',
        erp_company_id: 'dfb8db3d-7d7b-4eca-a44d-cc160195c3d3',
        iconos_company_id: 'SZ0ItdQpW4LpzGEm0DtB',
        slot_id: 'slot-1',
      },
    },
  },
];

for (const p of payloads) {
  try {
    const res = await axios.post(erpUrl, p.body, {
      timeout: 15000,
      headers: { 'Content-Type': 'application/json', 'X-CRM-Source': 'bot-crm' },
      validateStatus: () => true,
    });
    console.log('\n===', p.label, '===');
    console.log('status', res.status);
    console.log('data', JSON.stringify(res.data, null, 2));
  } catch (e) {
    console.log('\n===', p.label, 'ERROR ===');
    console.log(e.message);
  }
}
