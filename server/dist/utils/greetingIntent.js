function normalize(text) {
    return text
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/[^\w\s?!]/g, ' ')
        .replace(/\s+/g, ' ')
        .trim();
}
const GREETING_SHORT_EXACT = new Set([
    'hola',
    'holaa',
    'holaaa',
    'ola',
    'hi',
    'hello',
    'hey',
    'buenas',
    'saludos',
    'saludo',
    'hola?',
    'hi?',
    'que tal',
    'q tal',
    'como estas',
    'como esta',
    'como andas',
    'como andas?',
    'como estas?',
    'como esta?',
    'buenos dias',
    'buen dia',
    'buenas tardes',
    'buenas noches',
    'buen dia',
    'good morning',
    'good afternoon',
    'good evening',
]);
const GREETING_PHRASES = [
    'hola',
    'buenos dias',
    'buen dia',
    'buenas tardes',
    'buenas noches',
    'buenas',
    'que tal',
    'como estas',
    'como esta',
    'como te va',
    'como van las cosas',
    'como andas',
    'como has estado',
    'como ha estado',
    'como va todo',
    'todo bien',
    'como te encuentras',
    'saludos',
    'un saludo',
    'muy buenos dias',
    'muy buenas tardes',
    'muy buenas noches',
    'que hay',
    'que hubo',
    'hey',
    'hello',
    'hi there',
    'good morning',
    'good afternoon',
    'good evening',
    'good night',
    'holi',
    'holis',
    'holaa',
    'holaaa',
    'ola k ase',
    'ola que tal',
    'hola buenos dias',
    'hola buenas tardes',
    'hola buenas noches',
    'hola como estas',
    'hola como esta',
    'hola que tal',
    'hola buenas',
    'hola a todos',
    'hola equipo',
    'hola amigo',
    'hola amiga',
];
const GREETING_PATTERNS = [
    /^(hola|holaa+|ola|hi|hey|hello|buenas?)\b/,
    /\b(buenos dias|buen dia|buenas tardes|buenas noches)\b/,
    /\b(como estas|como esta|como andas|como te va|que tal)\b/,
    /^(hola|hi|hey)\b.{0,40}(como estas|como esta|que tal|buenos dias|buenas)/,
];
/** Saludo o cortesía inicial (no es consulta de producto ni pedido de catálogo). */
export function isGreetingMessage(text) {
    if (!text?.trim())
        return false;
    const t = normalize(text);
    if (!t)
        return false;
    // Mensajes largos con preguntas de producto no son solo saludo
    if (t.length > 80 && /\b(precio|producto|stock|catalogo|comprar|pedido)\b/.test(t)) {
        return false;
    }
    if (t.length <= 45 && GREETING_SHORT_EXACT.has(t))
        return true;
    if (GREETING_PHRASES.some((p) => t === p || t.startsWith(p + ' ') || t.endsWith(' ' + p))) {
        return true;
    }
    // Mensaje corto que empieza con saludo típico
    if (t.length <= 60 && GREETING_PATTERNS.some((re) => re.test(t)))
        return true;
    return false;
}
//# sourceMappingURL=greetingIntent.js.map