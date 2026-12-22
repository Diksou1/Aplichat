export const SUPPORTED_CHANNELS = [
    'whatsapp',
    'telegram',
    'instagram',
    'messenger',
    'email',
    'sms',
    'tiktok',
    'leeme',
    'chatlive',
];
export const SEND_TEXT_CHANNELS = [
    'whatsapp',
    'telegram',
    'instagram',
    'messenger',
    'email',
    'sms',
    'tiktok',
];
export const SEND_MEDIA_CHANNELS = [
    'whatsapp',
    'telegram',
    'instagram',
    'messenger',
    'sms',
];
export function parseSupportedChannel(raw) {
    const v = String(raw || '').trim().toLowerCase();
    if (!v)
        return null;
    return SUPPORTED_CHANNELS.includes(v) ? v : null;
}
