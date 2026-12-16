export const hallShelf = [
  { title:'NODE0', detail:'Research explorer for Jaipur’s startup ecosystem', href:'https://github.com/bhoomik-codes/web-data-hackathon' },
  { title:'WHY', detail:'Repository history and decision explorer', href:'https://github.com/bhoomik-codes/hackfront-prototype' },
  { title:'Ragify', detail:'Builder for document-based chat apps', href:'https://github.com/bhoomik-codes/ragify' },
  { title:'Commons', detail:'Campus resource exchange prototype', href:'https://github.com/bhoomik-codes/sdg-ai-hackathon' },
  { title:'Windows Toolbox', detail:'Catalog and launcher for command-line tools', href:'https://github.com/bhoomik-codes/windows-toolbox-tui' },
];

export const labBuilds = [
  { title:'Guddu Prepper', detail:'Offline-first Class 10 Social Science practice on Android, with a playable web edition.', href:'https://bhoomik-codes.github.io/Guddu-Prepper/' },
  { title:'Evenly', detail:'Shared expense tracking with group balances and settlements across web and Android.', href:'https://evenly-expenses.onrender.com/' },
  { title:'NPTEL Prep Suite', detail:'Wildlife Ecology study suite with weekly practice, flashcards and timed mock exams.', href:'https://bhoomik-codes.github.io/nptel-prep/' },
  { title:'HighStriker', detail:'A timing-based carnival arcade game packaged for desktop with Rust and Tauri.', href:'https://github.com/bhoomik-codes/highstriker-game' },
  { title:'CampusEcho', detail:'A campus chat prototype with temporary channels and file sharing over Socket.IO.', href:'https://github.com/bhoomik-codes/campus-echo' },
  { title:'KURUMI Native', detail:'A Rust and Slint experiment in building a native desktop client for local AI.', href:'https://github.com/bhoomik-codes/kurumi-slint' },
];

export const upstreamWork = [
  { title:'Futon', detail:'My Kotlin JSON theme importer, dynamic theming and parser tests shipped in Futon 10.0.', href:'https://github.com/AppFuton/Futon/releases/tag/v10.0', links:[{name:'Merged PR #133',href:'https://github.com/AppFuton/Futon/pull/133'}] },
  { title:'IdleFantasy', detail:'Three merged Android fixes: offline task catch-up, atomic quest rewards and reliable dungeon unlocks.', href:'https://github.com/tristinbaker/IdleFantasy/pulls?q=is%3Apr+is%3Amerged+author%3Abhoomik-codes', links:[
    {name:'Offline catch-up',href:'https://github.com/tristinbaker/IdleFantasy/pull/529'},
    {name:'Quest rewards',href:'https://github.com/tristinbaker/IdleFantasy/pull/715'},
    {name:'Dungeon unlocks',href:'https://github.com/tristinbaker/IdleFantasy/pull/781'},
  ] },
];

export const realmAwards = [
  { title:'Cyber Security Hackathon 2026', mark:'Team award', detail:'Rajasthan Police / R4C · Drishti · PS04' },
  { title:'CodeX 3.0', mark:'First runner-up · ₹40,000 team prize', detail:'GuardSaaB · Hackingly at PIET, Panipat' },
  { title:'JECRC University', mark:'Business pitch competition award', detail:'University competition' },
];

export const exhibits = [
  { id:'drishti', title:'Drishti', place:'Observatory', sigil:'◇', color:'#ffcd8b', pos:[31,37], href:'https://github.com/bhoomik-codes/CYBER-HACK', detail:'Review CCTV frame candidates offline and assemble the selected evidence for human review.' },
  { id:'guard', title:'GuardSaaB', place:'Gatehouse', sigil:'▣', color:'#a4f1df', pos:[65,35], href:'https://github.com/bhoomik-codes/codex-3-hackathon/tree/sentinel-guarded-triage', detail:'Decide whether a routed AI tool request should run, be blocked, or wait for human approval.' },
  { id:'kurumi', title:'KURUMI', place:'Workshop', sigil:'✦', color:'#e3bcff', pos:[27,62], href:'https://github.com/bhoomik-codes/kurumi', detail:'Work with local Ollama models and document retrieval in a desktop client.' },
  { id:'ibvap', title:'IBVAP', place:'Archive', sigil:'≡', color:'#ffc2ab', pos:[67,62], href:'https://github.com/bhoomik-codes/sih-2026-raw', detail:'Review a CCTV incident timeline and its evidence records in this SIH prototype.' },
  { id:'recognition', title:'Trophy Hall', place:'Trophy Hall', sigil:'★', color:'#ffdf88', pos:[50,24], href:null, detail:'10+ hackathons participated in · 3 awards' },
  { id:'about', title:'About', place:'Builder’s Cabin', sigil:'⌂', color:'#fff2c8', pos:[46,72], href:null, detail:'Meet the person behind the builds.' },
] as const;

export const publicResume = '/portfolio-website/files/BhoomikSevta_Resume.pdf';
