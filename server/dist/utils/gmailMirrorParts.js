function headerValue(headers, name) {
    const h = (headers || []).find((x) => (x.name || '').toLowerCase() === name.toLowerCase());
    return (h?.value || '').trim();
}
function extractCidRefs(html) {
    const refs = [];
    const re = /<img[^>]+src\s*=\s*["']cid:([^"']+)["']/gi;
    let m;
    while ((m = re.exec(html)))
        refs.push(m[1].replace(/^<|>$/g, '').trim());
    return refs;
}
function walkParts(part, out) {
    if (!part)
        return;
    const mime = String(part.mimeType || '').toLowerCase();
    if (mime.startsWith('image/')) {
        const attachmentId = part.body?.attachmentId;
        const inlineData = part.body?.data;
        if (attachmentId || inlineData) {
            out.push({
                mimeType: mime,
                attachmentId: attachmentId || undefined,
                inlineData: inlineData || undefined,
            });
        }
    }
    for (const child of part.parts || [])
        walkParts(child, out);
}
function findHtmlBody(part) {
    if (!part)
        return '';
    const mime = String(part.mimeType || '').toLowerCase();
    if ((mime === 'text/html' || mime === 'text/html; charset=utf-8') && part.body?.data) {
        return Buffer.from(part.body.data, 'base64').toString('utf8');
    }
    for (const child of part.parts || []) {
        const html = findHtmlBody(child);
        if (html)
            return html;
    }
    return '';
}
function partContentId(part) {
    const raw = headerValue(part.headers, 'Content-ID') || headerValue(part.headers, 'Content-Id');
    return raw.replace(/^<|>$/g, '').trim();
}
function collectByCidOrder(payload) {
    const html = findHtmlBody(payload);
    const cidRefs = extractCidRefs(html);
    const allImageParts = [];
    function walk(part) {
        if (!part)
            return;
        const mime = String(part.mimeType || '').toLowerCase();
        if (mime.startsWith('image/')) {
            const attachmentId = part.body?.attachmentId;
            const inlineData = part.body?.data;
            if (attachmentId || inlineData) {
                allImageParts.push({
                    mimeType: mime,
                    attachmentId: attachmentId || undefined,
                    inlineData: inlineData || undefined,
                    cid: partContentId(part) || undefined,
                });
            }
        }
        for (const child of part.parts || [])
            walk(child);
    }
    walk(payload);
    const ordered = [];
    const used = new Set();
    for (const cid of cidRefs) {
        const idx = allImageParts.findIndex((p, i) => !used.has(i) && p.cid === cid);
        if (idx >= 0) {
            used.add(idx);
            const { mimeType, attachmentId, inlineData } = allImageParts[idx];
            ordered.push({ mimeType, attachmentId, inlineData });
        }
    }
    allImageParts.forEach((p, i) => {
        if (used.has(i))
            return;
        ordered.push({ mimeType: p.mimeType, attachmentId: p.attachmentId, inlineData: p.inlineData });
    });
    return ordered;
}
export function collectOrderedImageParts(payload) {
    if (!payload)
        return [];
    const ordered = collectByCidOrder(payload);
    if (ordered.length > 0)
        return ordered;
    const fallback = [];
    walkParts(payload, fallback);
    return fallback;
}
//# sourceMappingURL=gmailMirrorParts.js.map