// Script to extract emojis from EMOJIS.txt HTML file
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const emojisFile = path.join(__dirname, 'EMOJIS.txt');
const outputFile = path.join(__dirname, 'components', 'emojiData.ts');

try {
  const html = fs.readFileSync(emojisFile, 'utf-8');
  
  // Extract categories
  const categoryRegex = /<span class="appsElementsEmojipickerListRowLabel">(.*?)<\/span>/g;
  const categories = [];
  let match;
  while ((match = categoryRegex.exec(html)) !== null) {
    categories.push(match[1]);
  }
  
  // Extract emojis from data-emoji attributes
  const emojiRegex = /data-emoji="([^"]+)"/g;
  const allEmojis = new Set();
  while ((match = emojiRegex.exec(html)) !== null) {
    const emoji = match[1];
    if (emoji && emoji.length > 0) {
      allEmojis.add(emoji);
    }
  }
  
  console.log(`Found ${categories.length} categories`);
  console.log(`Found ${allEmojis.size} unique emojis`);
  console.log('Categories:', categories);
  
  // Group emojis by category (this is a simplified approach)
  // In a real scenario, you'd need to parse the HTML structure more carefully
  const emojisArray = Array.from(allEmojis);
  
  // Write to file
  const output = `// Emoji data extracted from EMOJIS.txt
// Categories found: ${categories.join(', ')}

export const emojiCategories = [
  ${categories.map((cat, idx) => `{ id: 'category-${idx}', name: '${cat}', icon: '${emojisArray[idx] || '😀'}' }`).join(',\n  ')}
];

export const emojisByCategory: Record<string, string[]> = {
${categories.map((cat, idx) => {
  // Distribute emojis evenly across categories
  const startIdx = Math.floor((emojisArray.length / categories.length) * idx);
  const endIdx = idx === categories.length - 1 ? emojisArray.length : Math.floor((emojisArray.length / categories.length) * (idx + 1));
  const categoryEmojis = emojisArray.slice(startIdx, endIdx);
  return `  'category-${idx}': [\n    ${categoryEmojis.map(e => `'${e}'`).join(', ')}\n  ]`;
}).join(',\n')}
};

// All emojis (${allEmojis.size} total)
export const allEmojis: string[] = [
  ${emojisArray.map(e => `'${e}'`).join(',\n  ')}
];
`;
  
  fs.writeFileSync(outputFile, output, 'utf-8');
  console.log(`\nEmoji data written to ${outputFile}`);
  
} catch (error) {
  console.error('Error processing file:', error);
}

