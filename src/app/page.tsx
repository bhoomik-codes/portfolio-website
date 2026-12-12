import Image from 'next/image';

const base = '/portfolio-website';
const resume = `${base}/files/BhoomikSevta_Resume.pdf`;
const github = 'https://github.com/bhoomik-codes';
const linkedIn = 'https://www.linkedin.com/in/bhoomik-sevta/';
const email = '2007bhoomiksevta11@gmail.com';

const work = [
  {
    id: 'drishti',
    name: 'Drishti',
    type: 'COMPUTER VISION / TEAM PROJECT',
    headline: 'From CCTV footage to reviewable evidence.',
    details: 'An offline workstation prototype for ATM footage review. Investigators align video with transaction time, review ranked frames, and export a traceable evidence package. A human makes the final call.',
    stack: 'Python · OpenCV · React',
    links: [{ name: 'Project source', href: `${github}/CYBER-HACK` }],
  },
  {
    id: 'guard',
    name: 'GuardSaaB',
    type: 'AGENT GOVERNANCE / TEAM PROTOTYPE',
    headline: 'A checkpoint between intent and execution.',
    details: 'A policy layer for integrated AI tools. Requests can be allowed, blocked, or held for human approval, with a decision trail. Enforcement applies to tools routed through the guard.',
    stack: 'TypeScript · MCP · PostgreSQL',
    links: [{ name: 'Project source', href: `${github}/codex-3-hackathon/tree/sentinel-guarded-triage` }],
  },
  {
    id: 'evenly',
    name: 'Evenly',
    type: 'FULL-STACK / LIVE WEB + ANDROID',
    headline: 'Shared expenses, without the spreadsheet.',
    details: 'A group expense tracker with QR invites, live balances, and settlement confirmation. The web and native Android apps share a Supabase backend so the group sees the same ledger.',
    stack: 'Kotlin · JavaScript · Supabase',
    links: [{ name: 'Live web app', href: 'https://evenly-expenses.onrender.com/' }, { name: 'Android source', href: `${github}/evenly-android` }],
  },
  {
    id: 'guddu',
    name: 'Guddu Prepper',
    type: 'EDTECH / NATIVE ANDROID PREVIEW',
    headline: 'Study anywhere, even offline.',
    details: 'A Class 10 social science study app with 4,085 practice items across 22 chapters. The native Kotlin app bundles quizzes, written-answer rubrics, and map drills for offline practice.',
    stack: 'Kotlin · Android Views · GitHub Actions',
    links: [{ name: 'Android preview', href: `${github}/Guddu-Prepper/releases/tag/android-preview-v1.1.0` }, { name: 'Web companion', href: 'https://bhoomik-codes.github.io/Guddu-Prepper/' }],
  },
];

function ProjectVisual({ id }: { id: string }) {
  if (id === 'drishti') return <div className="visual visual-drishti" aria-hidden="true">
    <div className="visual-label"><span>FRAME REVIEW</span><span>OFFLINE</span></div>
    <div className="frame-grid">
      <div className="review-frame"><div className="person"><i /><b /></div><span>FRAME 012</span></div>
      <div className="review-frame frame-active"><div className="person"><i /><b /></div><span>FRAME 019</span></div>
      <div className="review-frame"><div className="person"><i /><b /></div><span>FRAME 026</span></div>
    </div>
    <div className="visual-footer"><i /> <span>EXAMPLE REVIEW FLOW</span><b>02 / 03</b></div>
  </div>;
  if (id === 'guard') return <div className="visual visual-guard" aria-hidden="true">
    <div className="visual-label"><span>POLICY DECISIONS</span><span>PROTOTYPE</span></div>
    <div className="guard-flow"><span>TOOL REQUEST</span><i /><span>POLICY CHECK</span><i /><span>RESULT</span></div>
    <div className="guard-choices"><b>✓ ALLOW</b><b>• REVIEW</b><b>× BLOCK</b></div>
    <div className="visual-footer"><i /> <span>ROUTED TOOLS ONLY</span><b>MCP</b></div>
  </div>;
  if (id === 'evenly') return <div className="visual visual-evenly" aria-hidden="true">
    <div className="visual-label"><span>GROUP LEDGER</span><span>WEB + ANDROID</span></div>
    <div className="ledger"><div><span>EXAMPLE EXPENSE</span><strong>₹1,200</strong></div><div><small>Example split</small><b>₹400</b><b>₹400</b><b>₹400</b></div></div>
    <div className="visual-footer"><i /> <span>ONE SHARED BALANCE</span><b>03 MEMBERS</b></div>
  </div>;
  return <div className="visual visual-guddu" aria-hidden="true">
    <div className="visual-label"><span>STUDY SESSION</span><span>OFFLINE</span></div>
    <div className="study"><strong>04<span> / 10</span></strong><div className="study-bars">{Array.from({length:10}, (_, i)=><i key={i} className={i<4?'done':''}/>)}</div><small>PRACTICE ROUND</small></div>
    <div className="visual-footer"><i /> <span>CLASS 10 SOCIAL SCIENCE</span><b>22 CHAPTERS</b></div>
  </div>;
}

function Arrow({ down = false }: { down?: boolean }) {
  return <svg aria-hidden="true" viewBox="0 0 16 16" width="13" height="13" style={{display:'inline-block', verticalAlign:'-.13em', flexShrink:0}} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={down ? 'M8 2v11m-4-4 4 4 4-4' : 'M4 12l8-8M5 4h7v7'} /></svg>;
}

export default function Home() {
  return <>
    <a className="skip" href="#main">Skip to content</a>
    <header className="site-header wrap">
      <a href="#hero" className="brand" aria-label="Bhoomik Sevta, home"><b aria-hidden="true">BS</b><span>Bhoomik Sevta</span></a>
      <nav aria-label="Primary navigation"><a href="#projects">Work</a><a href="#about">About</a><a href="#contact">Contact</a></nav>
      <a className="top-resume" href={resume}>Résumé <Arrow down /></a>
    </header>
    <main id="main">
      <section className="hero wrap" id="hero" aria-labelledby="hero-title">
        <div className="hero-copy">
          <p className="kicker"><i /> SOFTWARE ENGINEERING · JAIPUR, INDIA</p>
          <h1 id="hero-title">Bhoomik<br />Sevta<span>.</span></h1>
          <p className="hero-description">I build software for shared expenses, offline learning, and AI workflows that need a human in charge.</p>
          <div className="hero-actions"><a className="button" href="#projects">Explore my work <Arrow /></a><a className="text-link" href={resume}>Download résumé <Arrow down /></a></div>
        </div>
        <figure className="portrait">
          <div className="portrait-frame"><Image src={`${base}/images/bhoomik-portrait.webp`} alt="Bhoomik Sevta" fill priority sizes="(max-width: 700px) 90vw, 365px" /></div>
          <figcaption><span>FIG. 01</span><span>BUILDER / CSE STUDENT</span></figcaption>
        </figure>
      </section>

      <section className="work-section wrap" id="projects" aria-labelledby="work-title">
        <div className="section-head"><p className="kicker">01 / SELECTED WORK</p><h2 id="work-title">What I’ve built</h2><p>Two team prototypes, a live expense app, and an offline Android study tool.</p></div>
        <div className="project-grid">{work.map((project, i) => <article className="project" id={project.id} key={project.id}>
          <ProjectVisual id={project.id} />
          <div className="project-content">
            <p className="project-index">0{i+1} / {project.type}</p>
            <h3>{project.name}</h3>
            <p className="project-headline">{project.headline}</p>
            <p className="project-description">{project.details}</p>
            <p className="project-stack">{project.stack}</p>
            <div className="project-links">{project.links.map(link => <a key={link.href} href={link.href}>{link.name} <Arrow /></a>)}</div>
          </div>
        </article>)}</div>
      </section>

      <section className="recognition wrap" id="recognition" aria-labelledby="recognition-title">
        <div className="section-head"><p className="kicker">02 / RECOGNITION</p><h2 id="recognition-title">Team awards</h2><p>Two hackathon builds and a university business pitch.</p></div>
        <ul className="awards">
          <li><strong>Cyber Security Hackathon 2026</strong><span>Team award · Rajasthan Police / R4C</span><span>Drishti · PS04</span></li>
          <li><strong>CodeX 3.0</strong><span>First runner-up · ₹40,000 team prize</span><span>GuardSaaB · Hackingly at PIET, Panipat</span></li>
          <li><strong>JECRC University</strong><span>Business pitch competition award</span></li>
        </ul>
      </section>

      <section className="about-section wrap" id="about" aria-labelledby="about-title">
        <div><p className="kicker">ABOUT / EXPERIENCE</p><h2 id="about-title">From classwork<br />to working software.</h2></div>
        <div><p>I’m studying Computer Science and Engineering at JECRC University, Jaipur, with a focus on AI and machine learning. At Vidhema Technologies, I worked on a Django attendance system with role-based dashboards and reporting.</p>
          <div className="toolkit" id="skills" aria-label="Core tools">
            {['Python','Django','TypeScript','React','Kotlin','PostgreSQL','GitHub Actions'].map(skill => <span key={skill}>{skill}</span>)}
          </div>
        </div>
      </section>

      <section className="contact" id="contact" aria-labelledby="contact-title">
        <div className="wrap contact-inner"><div><p className="kicker"><i /> OPEN TO TECHNICAL INTERNSHIPS</p><h2 id="contact-title">Let’s talk.</h2><p>Software engineering and applied AI roles in Jaipur, Delhi NCR, or remote.</p></div><a className="button" href={`mailto:${email}`}>Email me <Arrow /></a></div>
      </section>
    </main>
    <footer className="wrap footer"><span>© 2026 Bhoomik Sevta</span><div><a href={github}>GitHub <Arrow /></a><a href={linkedIn}>LinkedIn <Arrow /></a><a href={resume}>Résumé <Arrow down /></a></div></footer>
  </>;
}
