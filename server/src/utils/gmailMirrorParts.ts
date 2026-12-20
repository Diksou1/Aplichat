export type GmailMirrorImagePart = {
  mimeType: string;
  attachmentId?: string;
  inlineData?: string;
};

type MimePart = {
  mimeType?: string;
  filename?: string;
  headers?: { name?: string; value?: string }[];
  body?: { attachmentId?: string; data?: string; size?: number };
  parts?: MimePart[];
};

function headerValue(headers: MimePart['headers'], name: string): string {
  const h = (headers || []).find((x) => (x.name || '').toLowerCase() === name.toLowerCase());
  return (h?.value || '').trim();
}

function extractCidRefs(html: string): string[] {
  const refs: string[] = [];
  const re = /<img[^>]+src\s*=\s*["']cid:([^"']+)["']/gi;
  let m;
  while ((m = re.exec(html))) refs.push(m[1].replace(/^<|>$/g, '').trim());
  return refs;
}

function walkParts(part: MimePart | undefined, out: GmailMirrorImagePart[]): void {
  if (!part) return;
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
  for (const child of part.parts || []) walkParts(child, out);
}

function findHtmlBody(part: MimePart | undefined): string {
  if (!part) return '';
  const mime = String(part.mimeType || '').toLowerCase();
  if ((mime === 'text/html' || mime === 'text/html; charset=utf-8') && part.body?.data) {
    return Buffer.from(part.body.data, 'base64').toString('utf8');
  }
  for (const child of part.parts || []) {
    const html = findHtmlBody(child);
    if (html) return html;
  }
  return '';
}

function partContentId(part: MimePart): string {
  const raw = headerValue(part.headers, 'Content-ID') || headerValue(part.headers, 'Content-Id');
  return raw.replace(/^<|>$/g, '').trim();
}

function collectByCidOrder(payload: MimePart): GmailMirrorImagePart[] {
  const html = findHtmlBody(payload);
  const cidRefs = extractCidRefs(html);
  const allImageParts: Array<GmailMirrorImagePart & { cid?: string }> = [];

  function walk(part: MimePart | undefined): void {
    if (!part) return;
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
    for (const child of part.parts || []) walk(child);
  }
  walk(payload);

  const ordered: GmailMirrorImagePart[] = [];
  const used = new Set<number>();

  for (const cid of cidRefs) {
    const idx = allImageParts.findIndex((p, i) => !used.has(i) && p.cid === cid);
    if (idx >= 0) {
      used.add(idx);
      const { mimeType, attachmentId, inlineData } = allImageParts[idx];
      ordered.push({ mimeType, attachmentId, inlineData });
    }
  }

  allImageParts.forEach((p, i) => {
    if (used.has(i)) return;
    ordered.push({ mimeType: p.mimeType, attachmentId: p.attachmentId, inlineData: p.inlineData });
  });

  return ordered;
}

export function collectOrderedImageParts(payload: MimePart | undefined): GmailMirrorImagePart[] {
  if (!payload) return [];
  const ordered = collectByCidOrder(payload);
  if (ordered.length > 0) return ordered;
  const fallback: GmailMirrorImagePart[] = [];
  walkParts(payload, fallback);
  return fallback;
}
