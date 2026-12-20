import fs from 'fs';
import path from 'path';

const root = '/app';
const msgPath = path.join(root, 'dist/models/Message.js');
const svcDest = path.join(root, 'dist/services/supabaseMemoryService.js');
const svcSrc = '/tmp/supabaseMemoryService.js';

if (!fs.existsSync(msgPath)) {
  throw new Error('Message.js no encontrado: ' + msgPath);
}

fs.copyFileSync(svcSrc, svcDest);

let src = fs.readFileSync(msgPath, 'utf8');
if (src.includes('enqueueSupabaseMemory')) {
  console.log('Message.js ya tiene dual-write Supabase');
  process.exit(0);
}

const importNeedle = "from '../services/catalogOrderService.js';";
const importAlt = 'from "../services/catalogOrderService.js";';
if (src.includes(importNeedle)) {
  src = src.replace(
    importNeedle,
    importNeedle +
      "\nimport { enqueueSupabaseMemory } from '../services/supabaseMemoryService.js';"
  );
} else if (src.includes(importAlt)) {
  src = src.replace(
    importAlt,
    importAlt +
      '\nimport { enqueueSupabaseMemory } from "../services/supabaseMemoryService.js";'
  );
} else {
  // fallback: prepend import after first import block
  src =
    "import { enqueueSupabaseMemory } from '../services/supabaseMemoryService.js';\n" + src;
}

const hook = `
    // CEREBRO APLI (Supabase): memoria corta para la IA externa
    if (message.user_id && message.text) {
      enqueueSupabaseMemory(message);
    }
`;

const markers = [
  'return message;\n  }',
  'return message;\r\n  }',
];

let patched = false;
for (const m of markers) {
  if (src.includes(m) && src.includes('OutboundWebhookService.forwardMessage')) {
    // insert before the first "return message;" inside create()
    const idx = src.indexOf('OutboundWebhookService.forwardMessage');
    if (idx === -1) continue;
    const retIdx = src.indexOf('return message;', idx);
    if (retIdx === -1) continue;
    src = src.slice(0, retIdx) + hook + '\n    ' + src.slice(retIdx);
    patched = true;
    break;
  }
}

if (!patched) {
  // last resort: before every create's final return if we find skipSideEffects block end
  const needle = 'OutboundWebhookService.forwardMessage(message)';
  const i = src.indexOf(needle);
  if (i === -1) throw new Error('No se encontró OutboundWebhookService en Message.js');
  const retIdx = src.indexOf('return message;', i);
  if (retIdx === -1) throw new Error('No se encontró return message tras webhook');
  src = src.slice(0, retIdx) + hook + '\n    ' + src.slice(retIdx);
}

fs.writeFileSync(msgPath, src);
console.log('Patched Message.js + wrote supabaseMemoryService.js');
