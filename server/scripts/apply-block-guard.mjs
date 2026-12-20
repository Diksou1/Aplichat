/**
 * Parchea dist en la imagen de producción.
 */
import fs from 'fs';
import path from 'path';

const ROOT = process.argv[2] || '/app/dist';

function read(rel) {
  return fs.readFileSync(path.join(ROOT, rel), 'utf8');
}
function write(rel, body) {
  const p = path.join(ROOT, rel);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  fs.writeFileSync(p, body, 'utf8');
  console.log('patched', rel);
}
function ensureImport(src, importLine) {
  if (src.includes('blockedUser.js')) return src;
  const m = src.match(/^(import .+;\n)+/m);
  if (m) return src.replace(m[0], m[0] + importLine + '\n');
  return importLine + '\n' + src;
}

write(
  'utils/blockedUser.js',
  `export function isUserBlocked(user) {
  return !!(user && user.is_blocked);
}
export function shouldDropBlockedIncoming(_messageType, user) {
  return isUserBlocked(user);
}
`
);

// Message.softDeleteFromUserSince
{
  let s = read('models/Message.js');
  if (!s.includes('softDeleteFromUserSince')) {
    if (!s.includes('deleteByUserId')) throw new Error('Message.deleteByUserId not found');
    s = s.replace(
      /static async deleteByUserId\([\s\S]*?\n    \}/,
      (block) =>
        block +
        `
    static async softDeleteFromUserSince(userId, since) {
        const result = await query(
            \`UPDATE messages
             SET is_deleted = true
             WHERE user_id = $1
               AND timestamp >= $2
               AND COALESCE(is_deleted, false) = false\`,
            [userId, since]
        );
        return result.rowCount || 0;
    }`
    );
    write('models/Message.js', s);
  } else {
    console.log('skip Message.js (already has softDeleteFromUserSince)');
  }
}

// User.blocked_at
{
  let s = read('models/User.js');
  if (!s.includes('blocked_at')) {
    if (!s.includes('is_blocked')) throw new Error('User.is_blocked update not found');
    s = s.replace(
      /if \(data\.is_blocked !== undefined\) \{\s*updates\.push\(`is_blocked = \$\$\{paramIndex\+\+\}`\);\s*values\.push\(data\.is_blocked\);\s*\}/,
      (block) =>
        block +
        `
            if (data.blocked_at !== undefined) {
                updates.push(\`blocked_at = $\${paramIndex++}\`);
                values.push(data.blocked_at);
            }`
    );
    // The replace above may fail due to escaping; try simpler insertion
    if (!s.includes('blocked_at')) {
      const needle = 'values.push(data.is_blocked);';
      const idx = s.indexOf(needle);
      if (idx < 0) throw new Error('cannot find is_blocked push');
      const insert =
        needle +
        `
            }
            if (data.blocked_at !== undefined) {
                updates.push(\`blocked_at = $\${paramIndex++}\`);
                values.push(data.blocked_at);`;
      // avoid breaking braces: insert after the whole is_blocked if-block closing
      s = s.replace(
        /values\.push\(data\.is_blocked\);\s*\}/,
        `values.push(data.is_blocked);
            }
            if (data.blocked_at !== undefined) {
                updates.push(\`blocked_at = $\${paramIndex++}\`);
                values.push(data.blocked_at);
            }`
      );
    }
    if (!s.includes('blocked_at')) throw new Error('failed to patch User.blocked_at');
    write('models/User.js', s);
  } else {
    console.log('skip User.js (already has blocked_at)');
  }
}

// usersController
{
  let s = read('controllers/usersController.js');
  if (!s.includes("MessageModel")) {
    s = s.replace(
      "import { UserModel } from '../models/User.js';",
      "import { UserModel } from '../models/User.js';\nimport { MessageModel } from '../models/Message.js';"
    );
  }
  if (!s.includes('blocked_at')) {
    s = s.replace(
      /if \(isBlocked\) \{\s*updateData\.is_bot_enabled = false;\s*updateData\.bot_paused_at = null;\s*\}/,
      `if (isBlocked) {
                updateData.is_bot_enabled = false;
                updateData.bot_paused_at = null;
                updateData.blocked_at = new Date();
            }
            else {
                updateData.blocked_at = null;
            }`
    );
    s = s.replace(
      'user = await UserModel.update(user.id, updateData);',
      `user = await UserModel.update(user.id, updateData);
            if (isBlocked === true && (user === null || user === void 0 ? void 0 : user.blocked_at)) {
                try {
                    const removed = await MessageModel.softDeleteFromUserSince(user.id, new Date(user.blocked_at));
                    logger.info('Mensajes ocultados tras bloqueo', { userId: user.id, removed });
                }
                catch (purgeErr) {
                    logger.warn('No se pudieron ocultar mensajes post-bloqueo', purgeErr);
                }
            }`
    );
    if (!s.includes('blocked_at')) throw new Error('failed to patch usersController');
    write('controllers/usersController.js', s);
  } else {
    console.log('skip usersController.js');
  }
}

// WhatsApp webhook
{
  let s = read('controllers/webhookController.js');
  s = ensureImport(s, "import { isUserBlocked } from '../utils/blockedUser.js';");
  if (!s.includes('usuario bloqueado')) {
    const fn = s.search(/function processIncomingMessages|async function processIncomingMessages/);
    if (fn < 0) throw new Error('processIncomingMessages not found');
    const fromIdx = s.indexOf('message.from', fn);
    if (fromIdx < 0) throw new Error('message.from not found');
    // insert after the statement that assigns phone from message.from
    const lineEnd = s.indexOf(';', fromIdx);
    if (lineEnd < 0) throw new Error('message.from statement end not found');
    const early = `
            const existingBlocked = await UserModel.findByPhone(message.from, 'whatsapp', slotId);
            if (isUserBlocked(existingBlocked)) {
                logger.info('Mensaje WhatsApp ignorado (usuario bloqueado)', {
                    phone: String(message.from || '').slice(-4),
                    mid: message.id,
                });
                continue;
            }`;
    s = s.slice(0, lineEnd + 1) + early + s.slice(lineEnd + 1);
    const fo = s.indexOf('UserModel.findOrCreate', fn);
    if (fo < 0) throw new Error('findOrCreate not found in webhook');
    const after = s.indexOf('});', fo);
    if (after < 0) throw new Error('findOrCreate end not found');
    const guard = `
            if (isUserBlocked(user)) {
                logger.info('Mensaje WhatsApp ignorado tras findOrCreate (bloqueado)', { userId: user.id });
                continue;
            }`;
    s = s.slice(0, after + 3) + guard + s.slice(after + 3);
    write('controllers/webhookController.js', s);
  } else {
    console.log('skip webhookController.js');
  }
}

// Instagram webhook persistIncomingDm
{
  let s = read('controllers/instagramWebhookController.js');
  s = ensureImport(s, "import { isUserBlocked } from '../utils/blockedUser.js';");
  if (!s.includes('DM ignorado')) {
    const fn = s.search(/function persistIncomingDm|async function persistIncomingDm/);
    if (fn < 0) throw new Error('persistIncomingDm not found');
    const fo2 = s.indexOf('UserModel.findOrCreate', fn);
    if (fo2 < 0) throw new Error('persistIncomingDm findOrCreate not found');
    const assignStart = s.lastIndexOf('\n', fo2);
    const after = s.indexOf('});', fo2);
    const before = `
  const existing = await UserModel.findByPhone(senderId, channel, slotId);
  if (isUserBlocked(existing)) {
    logger.info('DM ignorado (usuario bloqueado)', { channel, senderId: String(senderId || '').slice(0, 8) });
    return;
  }
`;
    const guard = `
  if (isUserBlocked(user)) {
    logger.info('DM ignorado tras findOrCreate (bloqueado)', { channel, userId: user.id });
    return;
  }`;
    s = s.slice(0, assignStart + 1) + before + s.slice(assignStart + 1, after + 3) + guard + s.slice(after + 3);
    write('controllers/instagramWebhookController.js', s);
  } else {
    console.log('skip instagramWebhookController.js');
  }
}

// IG sync
{
  const rel = 'services/instagramMessagingService.js';
  let s = read(rel);
  s = ensureImport(s, "import { isUserBlocked } from '../utils/blockedUser.js';");
  if (!s.includes('Sync IG ignorado')) {
    const fn = s.search(/function persistSyncedMessage|async function persistSyncedMessage/);
    if (fn < 0) throw new Error('persistSyncedMessage not found');
    const fo2 = s.indexOf('UserModel.findOrCreate', fn);
    if (fo2 < 0) throw new Error('persistSyncedMessage findOrCreate not found');
    const assignStart = s.lastIndexOf('\n', fo2);
    const after = s.indexOf('});', fo2);
    const before = `
  const existing = await UserModel.findByPhone(senderId, 'instagram', slotId);
  if (isUserBlocked(existing)) {
    logger.info('Sync IG ignorado (usuario bloqueado)', { senderId: String(senderId || '').slice(0, 8) });
    return;
  }
`;
    const guard = `
  if (isUserBlocked(user)) {
    logger.info('Sync IG ignorado tras findOrCreate (bloqueado)', { userId: user.id });
    return;
  }`;
    s = s.slice(0, assignStart + 1) + before + s.slice(assignStart + 1, after + 3) + guard + s.slice(after + 3);
    write(rel, s);
  } else {
    console.log('skip instagramMessagingService.js');
  }
}

// Twilio
{
  const rel = 'controllers/twilioWebhookController.js';
  if (fs.existsSync(path.join(ROOT, rel))) {
    let s = read(rel);
    s = ensureImport(s, "import { isUserBlocked } from '../utils/blockedUser.js';");
    if (!s.includes('SMS ignorado')) {
      const marker = 'const user = await UserModel.findOrCreate({';
      const fo2 = s.indexOf(marker);
      if (fo2 >= 0) {
        const after = s.indexOf('});', fo2);
        const before = `    const existing = await UserModel.findByPhone(from, 'sms', slotId);
    if (isUserBlocked(existing)) {
      logger.info('SMS ignorado (usuario bloqueado)', { from: String(from).slice(-4) });
      return;
    }
    `;
        const guard = `
    if (isUserBlocked(user)) {
      logger.info('SMS ignorado tras findOrCreate (bloqueado)', { userId: user.id });
      return;
    }`;
        s = s.slice(0, fo2) + before + s.slice(fo2, after + 3) + guard + s.slice(after + 3);
        write(rel, s);
      }
    } else {
      console.log('skip twilioWebhookController.js');
    }
  }
}

console.log('block-guard apply done');
