import Image from 'next/image';
import { hallShelf, labBuilds, realmAwards, upstreamWork } from '@/components/overworld/exhibits';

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
    id: 'kurumi',
    name: 'KURUMI',
    type: 'LOCAL AI / DESKTOP SOFTWARE',
    headline: 'A desktop workspace for local models.',
    details: 'An Electron client for running and managing local AI models. The interface brings together streaming Ollama chat, model discovery, and document retrieval, with chat history saved in SQLite.',
    stack: 'Electron · TypeScript · Ollama · SQLite',
    links: [{ name: 'Project source', href: `${github}/kurumi` }],
  },
  {
    id: 'ibvap',
    name: 'IBVAP',
    type: 'SMART INDIA HACKATHON / TEAM PROTOTYPE',
    headline: 'An incident timeline built for review.',
    details: 'A Smart India Hackathon 2026 prototype (PS 26187) for reviewing CCTV incidents. Human operators can inspect a timeline and see the evidence records attached to each event.',
    stack: 'Case review · Event timeline · Evidence records',
    links: [{ name: 'Project source', href: `${github}/sih-2026-raw` }],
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
  if (id === 'ibvap') return <div className="visual visual-ibvap" aria-hidden="true">
    <div className="visual-label"><span>INCIDENT REVIEW</span><span>PROTOTYPE</span></div>
    <div className="event-console"><span>CASE OPENED</span><span>EVIDENCE LOGGED</span><span>REVIEW COMPLETE</span></div>
    <div className="visual-footer"><i /> <span>ILLUSTRATIVE WORKFLOW</span><b>PS 26187</b></div>
  </div>;
  return <div className="visual visual-kurumi" aria-hidden="true">
    <div className="visual-label"><span>MODEL CONSOLE</span><span>LOCAL RUNTIME</span></div>
    <div className="model-console"><span>OLLAMA SESSION</span><div>› Prompt</div><div className="stream-line">‹ Streaming reply <b /></div></div>
    <div className="visual-footer"><i /> <span>DESKTOP WORKSPACE</span><b>SQLITE HISTORY</b></div>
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
      <nav aria-label="Primary navigation"><a href="#projects">Work</a><a href="#recognition">Awards</a><a href="#contact">Contact</a></nav>
      <a className="top-resume" href={resume} download>Résumé <Arrow down /></a>
    </header>
    <main id="main">
      <section className="hero wrap realm-hero" id="hero" aria-labelledby="hero-title">
        <div className="realm-intro">
          <div>
            <p className="kicker"><i /> BOOTING PERSONAL WORLD <span aria-hidden="true">/</span> CHAPTER 01</p>
            <h1 id="hero-title">Bixpurr’s <span>Overworld</span></h1>
            <p className="hero-description"><strong>Bhoomik Sevta.</strong> I build local AI tools, review workflows, and controls for automated decisions.</p>
          </div>
          <div className="hero-actions"><a className="button" href="#projects">See selected work <Arrow /></a><a className="text-link" href={resume} download>Download résumé <Arrow down /></a></div>
        </div>
        <a className="button" href="/portfolio-website/">Return to Folio Edition</a>
        <p className="world-credit">Original island and builds · <a href="https://kenney.nl/assets/voxel-pack">Voxel Pack textures by Kenney (CC0)</a> · Build references: <a href="https://minecraftblueprints.org/build/aspen-aframe">Aspen A-Frame</a>, <a href="https://minecraftblueprints.org/build/park-pavilion">Park Pavilion</a></p>
      </section>

      <section className="work-section wrap" id="projects" aria-labelledby="work-title">
        <div className="section-head"><p className="kicker">01 / SELECTED WORK</p><h2 id="work-title">What I’ve built</h2><p>Computer vision, policy controls for AI tools, and a desktop workspace for local models.</p></div>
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
        <div className="section-head"><p className="kicker">02 / ACHIEVEMENTS</p><h2 id="recognition-title">The trophy room</h2><p><strong>10+ hackathons participated in</strong> · <strong>3 awards</strong></p></div>
        <ul className="awards">{realmAwards.map(a=><li key={a.title}><strong>{a.title}</strong><span>{a.mark}</span><span>{a.detail}</span></li>)}</ul>
        <h3 className="bookshelf-title">Project shelf</h3>
        <ul className="project-shelf">{hallShelf.map(item=><li key={item.title}><a href={item.href}>{item.title} <Arrow /></a><span>{item.detail}</span></li>)}</ul>
        <h3 className="bookshelf-title" id="redstone-lab">Redstone Lab</h3>
        <ul className="project-shelf">{labBuilds.map(item=><li key={item.title}><a href={item.href}>{item.title} <Arrow /></a><span>{item.detail}</span></li>)}</ul>
        <h3 className="bookshelf-title" id="open-source">Open-source contributions</h3>
        <ul className="project-shelf">{upstreamWork.map(item=><li key={item.title}><a href={item.href}>{item.title} <Arrow /></a><span>{item.detail}<br />{item.links.map((link,i)=><span key={link.href}>{i>0?' · ':''}<a href={link.href}>{link.name}</a></span>)}</span></li>)}</ul>
        <p><a className="text-link" href={`${base}/folio/worlds/bixpurr-redstone-lab.schem`} download>Download the Redstone Lab schematic <Arrow down /></a></p>
      </section>

      <section className="about-section wrap" id="about" aria-labelledby="about-title">
        <div><p className="kicker">ABOUT / EXPERIENCE</p><h2 id="about-title">From classwork<br />to working software.</h2></div>
        <div className="about-detail"><Image src={`${base}/images/bhoomik-portrait.webp`} alt="Bhoomik Sevta" width={64} height={64} /><p>I’m studying Computer Science and Engineering at JECRC University, Jaipur, with a focus on AI and machine learning. At Vidhema Technologies, I worked on a Django attendance system with role-based dashboards and reporting.</p>
          <div className="toolkit" id="skills" aria-label="Core tools">
            {['Python','Django','TypeScript','React','Kotlin','PostgreSQL','GitHub Actions'].map(skill => <span key={skill}>{skill}</span>)}
          </div>
        </div>
      </section>

      <section className="contact" id="contact" aria-labelledby="contact-title">
        <div className="wrap contact-inner"><div><p className="kicker"><i /> OPEN TO TECHNICAL INTERNSHIPS</p><h2 id="contact-title">Let’s talk.</h2><p>Software engineering and applied AI roles in Jaipur, Delhi NCR, or remote.</p></div><a className="button" href={`mailto:${email}`}>Email me <Arrow /></a></div>
      </section>
    </main>
    <footer className="wrap footer"><span>© 2026 Bhoomik Sevta</span><div><a href={github}>GitHub <Arrow /></a><a href={linkedIn}>LinkedIn <Arrow /></a><a href={resume} download>Résumé <Arrow down /></a></div></footer>
  </>;
}
