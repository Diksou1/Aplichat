import fs from 'fs';

const p = 'scratch/prod_deploy_popups_url/assets/index-DwFReim7-catselect.js';
let s = fs.readFileSync(p, 'utf8');

// Ensure email: when thread open, hide inbox list completely
const oldVis =
  '${wt?"gmail-inbox-col":"md:w-[410px] shrink-0"} flex flex-col ${wt?"bg-white border-r border-[#e8eaed]":"bg-[#161616]/[0.69] border-r border-[#1a1a1a]"} transition-all duration-300 relative ${wt&&o&&!Mn&&!$&&!W?"hidden":o&&!Mn&&!$&&!W?"hidden md:flex":"flex"}';
const newVis =
  '${wt?"gmail-inbox-col":"md:w-[410px] shrink-0"} flex flex-col ${wt?"bg-white border-r border-[#e8eaed]":"bg-[#161616]/[0.69] border-r border-[#1a1a1a]"} transition-all duration-300 relative ${wt&&o&&!Mn&&!$&&!W?"hidden":o&&!Mn&&!$&&!W?"hidden md:flex":"flex"}';

if (!s.includes('wt&&o&&!Mn&&!$&&!W?"hidden"')) {
  // older pattern without email full-screen
  const older =
    '${wt?"gmail-inbox-col":"md:w-[410px] shrink-0"} flex flex-col ${wt?"bg-white border-r border-[#e8eaed]":"bg-[#161616]/[0.69] border-r border-[#1a1a1a]"} transition-all duration-300 relative ${o&&!Mn&&!$&&!W?"hidden md:flex":"flex"}';
  if (s.includes(older.replace(/\$\{/g, '${').slice(0, 50))) {
    // try exact older
  }
  const needle = 'transition-all duration-300 relative ${o&&!Mn&&!$&&!W?"hidden md:flex":"flex"}`,children:[n.jsxs("div",{className:`absolute inset-0 z-[120]';
  const repl = 'transition-all duration-300 relative ${wt&&o&&!Mn&&!$&&!W?"hidden":o&&!Mn&&!$&&!W?"hidden md:flex":"flex"}`,children:[n.jsxs("div",{className:`absolute inset-0 z-[120]';
  if (s.includes(needle)) {
    s = s.split(needle).join(repl);
    console.log('patched older visibility');
  } else {
    console.log('already has wt&&o or unknown pattern');
    const i = s.indexOf('gmail-inbox-col');
    console.log(s.slice(i, i + 280));
  }
} else {
  console.log('visibility already correct');
}

// Reading pane: ensure full flex when open on email
const rp =
  'className:`flex-1 flex flex-col relative gmail-reading-pane ${o?"gmail-has-thread":""} ${wt?"bg-white":"bg-[#161616]/[0.69]"} z-10 transition-all duration-300 ${o?"flex":wt?"hidden":"hidden md:flex"}`';
if (!s.includes(rp.slice(0, 80))) {
  console.log('reading pane class missing snippet');
} else {
  console.log('reading pane ok');
}

// Fix highlight: checkbox sel vs open thread (ce) — only exact open row, not all of user
const bad = '${sel||ce?"bg-[#c2dbff]":"hover:bg-[#f2f6fc] bg-white"}';
const good = '${sel?"bg-[#c2dbff]":ce?"bg-[#e8f0fe]":"hover:bg-[#f2f6fc] bg-white"}';
if (s.includes(bad)) {
  s = s.split(bad).join(good);
  console.log('highlight fixed');
} else if (s.includes(good)) {
  console.log('highlight already ok');
} else {
  console.log('highlight pattern not found');
  const i = s.indexOf('sel||ce');
  console.log('sel||ce', i, i >= 0 ? s.slice(i, i + 80) : '');
}

fs.writeFileSync(p, s);

// Strengthen CSS
let html = fs.readFileSync('scratch/prod_deploy_popups_url/index.html', 'utf8');
const cssOld = `    .gmail-shell:has(.gmail-has-thread) .gmail-inbox-col {
      display: none !important;
      width: 0 !important;
      max-width: 0 !important;
      flex: 0 0 0 !important;
      border: none !important;
      overflow: hidden !important;
      pointer-events: none !important;
    }
    .gmail-shell .gmail-reading-pane.gmail-has-thread {
      flex: 1 1 auto !important;
      width: 100% !important;
      max-width: none !important;
      min-width: 0 !important;
      background: #fff !important;
      display: flex !important;
    }`;

const cssNew = `    .gmail-shell:has(.gmail-has-thread) .gmail-inbox-col,
    .gmail-shell.gmail-reading-open .gmail-inbox-col {
      display: none !important;
      width: 0 !important;
      max-width: 0 !important;
      flex: 0 0 0 !important;
      min-width: 0 !important;
      border: none !important;
      overflow: hidden !important;
      pointer-events: none !important;
      visibility: hidden !important;
      position: absolute !important;
      left: -9999px !important;
    }
    .gmail-shell .gmail-reading-pane.gmail-has-thread,
    .gmail-shell.gmail-reading-open .gmail-reading-pane {
      flex: 1 1 100% !important;
      width: 100% !important;
      max-width: none !important;
      min-width: 0 !important;
      background: #fff !important;
      display: flex !important;
    }`;

if (html.includes(cssOld)) {
  html = html.replace(cssOld, cssNew);
  console.log('css strengthened');
} else if (html.includes('gmail-reading-open')) {
  console.log('css already strong');
} else {
  // try replace just the has-thread block
  const re = /\.gmail-shell:has\(\.gmail-has-thread\) \.gmail-inbox-col \{[\s\S]*?\}\s*\.gmail-shell \.gmail-reading-pane\.gmail-has-thread \{[\s\S]*?\}/;
  if (re.test(html)) {
    html = html.replace(re, cssNew.trim());
    console.log('css replaced via regex');
  } else {
    console.log('css block not matched — inserting after .gmail-inbox-col block');
  }
}

html = html.replace(
  /index-DwFReim7-catselect\.js\?v=[0-9]+/,
  'index-DwFReim7-catselect.js?v=1788784400001'
);

fs.writeFileSync('scratch/prod_deploy_popups_url/index.html', html);
console.log('done');
