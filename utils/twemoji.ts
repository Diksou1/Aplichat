// Twemoji utility for rendering emojis as SVG images
// This ensures flags and all emojis render correctly across all browsers
import twemoji from 'twemoji';
import DOMPurify from 'dompurify';

/**
 * Parse emojis in a text string and convert them to Twemoji images
 * @param text - The text containing emojis
 * @returns HTML string with emojis converted to images
 */
export const parseEmojis = (text: string): string => {
  const sanitized = DOMPurify.sanitize(text);
  return twemoji.parse(sanitized, {
    folder: 'svg',
    ext: '.svg',
    className: 'emoji',
    size: 'svg'
  }) as string;
};

/**
 * Parse emojis in a DOM element (in-place) - WhatsApp Web style
 * @param element - The DOM element to parse
 */
export const parseEmojisInElement = (element: HTMLElement): void => {
  twemoji.parse(element, {
    folder: 'svg',
    ext: '.svg',
    className: 'emoji',
    size: 'svg'
  });
};
