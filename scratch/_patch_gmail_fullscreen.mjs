/**
 * Make Gmail inbox fill the main area (mail.google-style), not WA/IG chat layout.
 * - List column: gmail-inbox-col (flex full when no thread)
 * - Shell: gmail-shell
 * - Reading pane: hidden when email && no selection; marked gmail-reading-pane / gmail-has-thread
 */
import fs from 'fs';

const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
let s = fs.readFileSync(p, 'utf8');
let n = 0;

function rep(oldStr, newStr, label) {
  if (!s.includes(oldStr)) {
    console.error('MISSING:', label);
    console.error(oldStr.slice(0, 120));
    process.exitCode = 1;
    return;
  }
  const c = s.split(oldStr).length - 1;
  s = s.split(oldStr).join(newStr);
  n += c;
  console.log('OK', label, 'x' + c);
}

// 1) Shell class
rep(
  'className:`flex flex-1 overflow-hidden h-full relative ${wt?"bg-white":""}`',
  'className:`flex flex-1 overflow-hidden h-full relative ${wt?"bg-white gmail-shell":""}`',
  'shell gmail-shell'
);

// 2) Inbox column width — drop fixed 356px for email
rep(
  'className:`w-full ${wt?"md:w-[356px]":"md:w-[410px]"} shrink-0 flex flex-col ${wt?"bg-white border-r border-[#e8eaed]":"bg-[#161616]/[0.69] border-r border-[#1a1a1a]"}',
  'className:`w-full ${wt?"gmail-inbox-col":"md:w-[410px] shrink-0"} flex flex-col ${wt?"bg-white border-r border-[#e8eaed]":"bg-[#161616]/[0.69] border-r border-[#1a1a1a]"}',
  'inbox col class'
);

// 3) Reading pane: hide on desktop when email + no selection; mark classes
rep(
  'className:`flex-1 flex flex-col relative ${wt?"bg-white":"bg-[#161616]/[0.69]"} z-10 transition-all duration-300 ${o?"flex":"hidden md:flex"}`',
  'className:`flex-1 flex flex-col relative gmail-reading-pane ${o?"gmail-has-thread":""} ${wt?"bg-white":"bg-[#161616]/[0.69]"} z-10 transition-all duration-300 ${o?"flex":wt?"hidden":"hidden md:flex"}`',
  'reading pane visibility'
);

fs.writeFileSync(p, s);
console.log('patched replacements:', n);

// verify
for (const m of ['gmail-shell', 'gmail-inbox-col', 'gmail-reading-pane', 'gmail-has-thread', 'wt?"hidden":"hidden md:flex"']) {
  console.log('has', m, s.includes(m));
}
