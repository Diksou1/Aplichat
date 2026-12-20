import fs from 'fs';

const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
let s = fs.readFileSync(p, 'utf8');
let n = 0;
const fails = [];

function rep(oldStr, newStr, label) {
  if (!s.includes(oldStr)) {
    fails.push(label);
    console.error('MISSING:', label);
    console.error(oldStr.slice(0, 140));
    return false;
  }
  const c = s.split(oldStr).length - 1;
  s = s.split(oldStr).join(newStr);
  n += c;
  console.log('OK', label, 'x' + c);
  return true;
}

// 1) Shell
rep(
  'className:`flex flex-1 overflow-hidden h-full relative ${wt?"bg-white":""}`',
  'className:`flex flex-1 overflow-hidden h-full relative ${wt?"bg-white gmail-shell":""}`',
  'shell gmail-shell'
);

// 2) Inbox column — full width for email
rep(
  'className:`w-full ${wt?"md:w-[356px]":"md:w-[410px]"} shrink-0 flex flex-col ${wt?"bg-white border-r border-[#e8eaed]":"bg-[#161616]/[0.69] border-r border-[#1a1a1a]"}',
  'className:`w-full ${wt?"gmail-inbox-col flex-1 min-w-0":"md:w-[410px] shrink-0"} flex flex-col ${wt?"bg-white border-r border-[#e8eaed]":"bg-[#161616]/[0.69] border-r border-[#1a1a1a]"}',
  'inbox col'
);

// 3) Reading pane — find candidate
const paneRe = /className:`flex-1 flex flex-col relative \$\{wt\?"bg-white":"bg-\[#161616\]\/\[0\.69\]"\} z-10 transition-all duration-300 \$\{[^`]+\}`/g;
const panes = [...s.matchAll(paneRe)];
console.log('pane candidates', panes.length);
for (const m of panes) {
  console.log(' pane:', m[0].slice(0, 200));
}

if (panes.length >= 1) {
  // Prefer the one with ${o?"flex":"hidden md:flex"}
  let target = panes.find((m) => m[0].includes('hidden md:flex')) || panes[0];
  const oldPane = target[0];
  const newPane = oldPane
    .replace(
      'className:`flex-1 flex flex-col relative ${wt?"bg-white":"bg-[#161616]/[0.69]"} z-10',
      'className:`flex-1 flex flex-col relative gmail-reading-pane ${o?"gmail-has-thread":""} ${wt?"bg-white":"bg-[#161616]/[0.69]"} z-10'
    )
    .replace('${o?"flex":"hidden md:flex"}', '${o?"flex":wt?"hidden":"hidden md:flex"}');
  if (oldPane !== newPane && s.includes(oldPane)) {
    s = s.split(oldPane).join(newPane);
    n += 1;
    console.log('OK reading pane');
  } else {
    console.error('pane replace failed');
    fails.push('reading pane');
  }
} else {
  fails.push('reading pane not found');
}

// 4) Compose button wrap
rep(
  'wt&&n.jsx("div",{className:"px-3 pt-2 pb-1",children:n.jsxs("button",{type:"button",className:"inline-flex items-center gap-3 px-5 py-3 rounded-2xl bg-[#c2e7ff] hover:bg-[#a8d8ff] text-[#001d35] text-[14px] font-medium shadow-sm transition-colors w-full max-w-[140px]"',
  'wt&&n.jsx("div",{className:"gmail-compose-wrap px-4 pt-3 pb-2",children:n.jsxs("button",{type:"button",className:"gmail-compose-btn inline-flex items-center gap-3 px-6 py-3.5 rounded-2xl bg-[#c2e7ff] hover:bg-[#a8d8ff] text-[#001d35] text-[14px] font-medium shadow-sm transition-colors"',
  'compose'
);

// 5) Search toolbar
rep(
  'n.jsxs("div",{className:"p-2 space-y-2",children:[n.jsxs("div",{className:`${wt?"bg-[#eaf1fb] rounded-full',
  'n.jsxs("div",{className:`${wt?"gmail-toolbar px-4 pb-2 space-y-2":"p-2 space-y-2"}`,children:[n.jsxs("div",{className:`${wt?"bg-[#eaf1fb] rounded-full',
  'toolbar'
);

fs.writeFileSync(p, s);
console.log('replacements', n);
console.log('verify', {
  shell: s.includes('gmail-shell'),
  inbox: s.includes('gmail-inbox-col'),
  pane: s.includes('gmail-reading-pane'),
  thread: s.includes('gmail-has-thread'),
  hide: s.includes('wt?"hidden":"hidden md:flex"'),
  compose: s.includes('gmail-compose-btn'),
  toolbar: s.includes('gmail-toolbar'),
});
if (fails.length) {
  console.error('FAILS', fails);
  process.exitCode = 1;
}
