// Component to render text with emojis using Twemoji (WhatsApp Web style)
import React, { useEffect, useState } from 'react';
import twemoji from 'twemoji';
import DOMPurify from 'dompurify';

interface EmojiTextProps {
  text: string;
  className?: string;
  onUrlClick?: (url: string) => void;
}

export const EmojiText: React.FC<EmojiTextProps> = ({ text, className = '', onUrlClick }) => {
  const [parsedHtml, setParsedHtml] = useState<string>('');

  useEffect(() => {
    if (text) {
      // Cobros dump: no renderizar URL kilométrica (rompe el layout del chat).
      const payDump = text.match(
        /^(Pagar\s+en\s+[^\n:]+)\s*[:\-]?\s*(https?:\/\/\S*(?:sistema-cobros|\/api\/public\/pay\/)\S*)/i
      );
      const longUrlOnly =
        !payDump &&
        /https?:\/\/\S{120,}/i.test(text) &&
        (/sistema-cobros/i.test(text) || /\?d=[A-Za-z0-9_-]{80,}/.test(text));

      let textWithLinks: string;
      if (payDump) {
        const label = payDump[1].trim();
        const fullUrl = payDump[2].trim();
        textWithLinks =
          `${label}<br>` +
          `<a href="${fullUrl}" class="url-link text-[#00e676] hover:underline cursor-pointer font-medium" target="_blank" rel="noopener noreferrer" data-url="${fullUrl}">${label.slice(0, 20)}</a>`;
      } else if (longUrlOnly) {
        const urlMatch = text.match(/https?:\/\/\S+/i);
        const fullUrl = urlMatch ? urlMatch[0] : '#';
        const label = (text.replace(fullUrl, '').trim() || 'Abrir enlace').slice(0, 40);
        textWithLinks =
          `${label}<br>` +
          `<a href="${fullUrl}" class="url-link text-[#00e676] hover:underline cursor-pointer font-medium" target="_blank" rel="noopener noreferrer" data-url="${fullUrl}">Abrir pago</a>`;
      } else {
        // 1. Detect URLs and wrap them in <a> tags
        const urlRegex = /(https?:\/\/[^\s]+|www\.[^\s]+)/g;
        textWithLinks = text.replace(urlRegex, (url) => {
          const fullUrl = url.startsWith('http') ? url : `https://${url}`;
          const display =
            fullUrl.length > 64 ? `${fullUrl.slice(0, 40)}…${fullUrl.slice(-12)}` : url;
          return `<a href="${fullUrl}" class="url-link text-[#53bdeb] hover:underline cursor-pointer" target="_blank" rel="noopener noreferrer" data-url="${fullUrl}" style="overflow-wrap:anywhere;word-break:break-word">${display}</a>`;
        });
      }

      // 2. Replace newlines with <br> for proper rendering
      const textWithBreaks = textWithLinks.replace(/\n/g, '<br>');
      
      // 3. Sanitize (Allow <a> tag and necessary attributes)
      const sanitizedText = DOMPurify.sanitize(textWithBreaks, {
        ALLOWED_TAGS: ['br', 'a'],
        ALLOWED_ATTR: ['href', 'class', 'target', 'rel', 'data-url', 'style']
      });
      
      // 4. Parse emojis to HTML string (doesn't modify DOM directly)
      const parsed = twemoji.parse(sanitizedText, {
        folder: 'svg',
        ext: '.svg',
        className: 'emoji',
        size: 'svg'
      }) as string;
      
      setParsedHtml(parsed);
    } else {
      setParsedHtml('');
    }
  }, [text]);

  const handleSpanClick = (e: React.MouseEvent<HTMLSpanElement>) => {
    // Event delegation to catch clicks on injected <a> tags
    const target = e.target as HTMLElement;
    const link = target.closest('a');
    
    if (link && onUrlClick) {
      e.preventDefault();
      e.stopPropagation();
      const url = link.getAttribute('data-url') || link.getAttribute('href');
      if (url) {
        onUrlClick(url);
      }
    }
  };

  return (
    <span 
      className={className}
      onClick={handleSpanClick}
      dangerouslySetInnerHTML={{ __html: parsedHtml }}
    />
  );
};

