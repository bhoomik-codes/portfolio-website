'use client';

import {useEffect,useRef,useState} from 'react';
import type {CSSProperties,PointerEvent, ReactNode} from 'react';
import {Icon,Player,Brand} from './icons';
import {publicResume,spots,worlds,type WorldId} from './data';
import type {Engine,MenuMotionMode} from './engine';
import './folio.css';

type Screen='boot'|'title'|'worlds'|'social'|'terrain'|'play'|'pause'|'inventory'|'options'|'guide'|'exhibit'|'discoveries'|'info';
const HREF='/portfolio-website/portfolio';
const splashLines=[
 'Built block by block!', 'Punch a project!', 'No creepers. Probably.', 'Now with 99° FOV!',
 'Press E. There’s loot.', 'Local AI. Local blocks.', 'A wild résumé appears!',
 'Spawned in Jaipur!', 'One more build!', 'Still in adventure mode!', 'Three worlds to explore!',
];
const splashKey='bixpurr-last-title-splash';
const motionKey='bixpurr-menu-motion';
const socials=[
 {name:'GitHub',detail:'Source code and experiments',href:'https://github.com/bhoomik-codes'},
 {name:'LinkedIn',detail:'Work, hackathons and updates',href:'https://www.linkedin.com/in/bhoomik-sevta/'},
 {name:'Instagram',detail:'Profile link not added yet',href:''},
];
const items=[
 {name:'Résumé',icon:'book'},{name:'Home',icon:'cabin',world:'home'},{name:'Trophy Room',icon:'trophy',world:'trophy'},
 {name:'Redstone Lab',icon:'lab',world:'lab'},{name:'Social Servers',icon:'compass'},
 {name:'Field Guide',icon:'shield'},{name:'Discoveries',icon:'star'},{name:'Portfolio index',icon:'gem'},{name:'Title screen',icon:'door'},
] as const;
function Stone({children,onClick,href,disabled=false,download=false}:{
 children:ReactNode;onClick?:()=>void;href?:string;disabled?:boolean;download?:boolean;
}) {
 return href?<a className="fg-button" href={href} download={download||undefined}>{children}</a>:
 <button className="fg-button" disabled={disabled} type="button" onClick={onClick}>{children}</button>;
}
export default function Folio(){
 const [screen,setScreen]=useState<Screen>('boot'),[world,setWorld]=useState<WorldId>('home'),[pick,setPick]=useState<WorldId>('home');
 const [returnTo,setReturnTo]=useState<Screen>('title'),[socialBack,setSocialBack]=useState<Screen>('title');
 const [selected,setSelected]=useState(0),[aim,setAim]=useState(-1),[opened,setOpened]=useState(-1);
 const [visits,setVisits]=useState<string[]>([]),[fov,setFov]=useState(99),[available,setAvailable]=useState(true),[query,setQuery]=useState('');
 const [toast,setToast]=useState(''),[swing,setSwing]=useState(false);
 const [splash,setSplash]=useState(splashLines[0]),lastSplash=useRef('');
 const [menuMotion,setMenuMotion]=useState<MenuMotionMode>('system'),[systemReduced,setSystemReduced]=useState(false);
 const host=useRef<HTMLDivElement>(null),surface=useRef<HTMLDivElement>(null),engine=useRef<Engine|null>(null);
 const resume=useRef<HTMLAnchorElement>(null),timer=useRef(0),messageTimer=useRef(0),swingTimer=useRef(0);
 const motion=useRef({pointer:-1,x:0,y:0}),stick=useRef<number>(-1);
 const status=useRef({screen,fov}),locked=useRef(false);
 useEffect(()=>{status.current={screen,fov}},[screen,fov]);
 useEffect(()=>{
   const setting=window.matchMedia('(prefers-reduced-motion: reduce)');
   const sync=()=>setSystemReduced(setting.matches);
   const frame=requestAnimationFrame(()=>{
     sync();
     try {
       const saved=localStorage.getItem(motionKey);
       if(saved==='on'||saved==='off'||saved==='system')setMenuMotion(saved);
     }catch{}
   });
   setting.addEventListener('change',sync);
   return()=>{cancelAnimationFrame(frame);setting.removeEventListener('change',sync)};
 },[]);
 useEffect(()=>{engine.current?.setMenuMotion(menuMotion)},[menuMotion,screen]);
 useEffect(()=>{
   let alive=true;let ready=false;let minimum=false;
   const finish=()=>{if(alive&&ready&&minimum)setScreen('title')};
   const startup=window.setTimeout(()=>{minimum=true;finish()},700);
   (async()=>{
     try{const list=JSON.parse(localStorage.getItem('folio-visits')||'[]');if(Array.isArray(list))setVisits(list.filter(x=>typeof x==='string'));}catch{}
     try{
       await Promise.race([Promise.all([document.fonts.load('600 34px FolioPixel'),document.fonts.load('34px FolioUI')]),new Promise(resolve=>window.setTimeout(resolve,1600))]);
       const {boot}=await import('./engine');if(!alive||!host.current)return;
       engine.current=boot(host.current,setAim,()=>{setAvailable(false);setScreen('title');if(document.pointerLockElement===surface.current)document.exitPointerLock?.();});
     }catch(error){console.error("Folio renderer failed:",error);if(alive)setAvailable(false)}
     finally{ready=true;finish()}
   })();
   const onBlur=()=>{if(status.current.screen==='play'){engine.current?.active(false);setScreen('pause')}};
   window.addEventListener('blur',onBlur);
   return()=>{alive=false;window.clearTimeout(startup);[timer,messageTimer,swingTimer].forEach(t=>window.clearTimeout(t.current));engine.current?.stop();engine.current=null;window.removeEventListener('blur',onBlur)};
 },[]);
 useEffect(()=>{
   if(screen!=='title')return;
   const frame=requestAnimationFrame(()=>{
     let previous=lastSplash.current;
     try{previous=sessionStorage.getItem(splashKey)||previous}catch{}
     const choices=splashLines.filter(line=>line!==previous);
     const next=choices[Math.floor(Math.random()*choices.length)];
     lastSplash.current=next;
     try{sessionStorage.setItem(splashKey,next)}catch{}
     setSplash(next);
   });
   return()=>cancelAnimationFrame(frame);
 },[screen]);
 useEffect(()=>{
   engine.current?.active(screen==='play');
   if(screen==='play'){surface.current?.focus({preventScroll:true});}
   else{motion.current.pointer=-1;stick.current=-1;if(surface.current&&document.pointerLockElement===surface.current)document.exitPointerLock?.();}
 },[screen]);
 useEffect(()=>{
   const lockChanged=()=>{const now=!!surface.current&&document.pointerLockElement===surface.current;if(!now&&locked.current&&status.current.screen==='play'){motion.current.pointer=-1;setScreen('pause')}locked.current=now};
   document.addEventListener('pointerlockchange',lockChanged);
   const look=(e:MouseEvent)=>{if(surface.current&&document.pointerLockElement===surface.current){motion.current.pointer=-2;engine.current?.look(e.movementX,e.movementY)}};
   document.addEventListener('mousemove',look);
   return()=>{document.removeEventListener('pointerlockchange',lockChanged);document.removeEventListener('mousemove',look)};
 },[]);
 function say(s:string){setToast(s);window.clearTimeout(messageTimer.current);messageTimer.current=window.setTimeout(()=>setToast(''),2600);}
 function join(id:WorldId){
   if(!engine.current||!available)return;
   window.clearTimeout(timer.current);engine.current.active(false);setScreen('terrain');setOpened(-1);setAim(-1);setWorld(id);setPick(id);setToast('');
   timer.current=window.setTimeout(()=>{
     const frame=engine.current;if(!frame)return;
     frame.world(id,status.current.fov);setScreen('play');say('WASD to move · E for inventory');
   },540);
 }
 function title(){
   window.clearTimeout(timer.current);engine.current?.world('menu');setOpened(-1);setAim(-1);setScreen('title');
 }
 function updateMenuMotion(mode:MenuMotionMode){
   setMenuMotion(mode);
   engine.current?.setMenuMotion(mode);
   try{localStorage.setItem(motionKey,mode)}catch{}
 }
 const menuStill=menuMotion==='off'||(menuMotion==='system'&&systemReduced);
 const menuMotionLabel=menuMotion==='system'?'Auto':menuMotion==='on'?'On':'Off';
 function options(from:Screen){setReturnTo(from);setScreen('options')}
 function guide(from:Screen){setReturnTo(from);setScreen('guide')}
 function discovery(from:Screen){setReturnTo(from);setScreen('discoveries')}
 function lookLock(){
   const s=surface.current;if(!s?.requestPointerLock||document.pointerLockElement===s||matchMedia('(pointer:coarse)').matches)return;
   try{const task=s.requestPointerLock();if(task)void task.catch(()=>say('Drag the scene to look'));}catch{say('Drag the scene to look')}
 }
 function mark(index:number){const id=world+':'+index;setVisits(old=>{if(old.includes(id))return old;const next=[...old,id];try{localStorage.setItem('folio-visits',JSON.stringify(next))}catch{}return next});}
 function inspect(index:number,openRepo=false){
   if(index<0)return;
   const spot=spots[world][index];if(!spot)return;
   mark(index);if(openRepo&&spot.href){window.open(spot.href,'_blank','noopener,noreferrer');return;}
   setOpened(index);setScreen('exhibit');
 }
 function punch(){
   engine.current?.swing();setSwing(true);window.clearTimeout(swingTimer.current);swingTimer.current=window.setTimeout(()=>setSwing(false),260);
   inspect(engine.current?.target()??-1,true);
 }
 function activateItem(index=selected){
   setSelected(index);
   const item=items[index];
   if('world' in item){join(item.world);return}
   if(index===0){resume.current?.click();say('Résumé · PDF');return}
   if(index===4){setSocialBack(screen);setScreen('social');return}
   if(index===5){guide(screen);return}
   if(index===6){discovery(screen);return}
   if(index===7){window.open(HREF,'_blank','noopener,noreferrer');return}
   title();
 }
 function escape(){
   if(screen==='terrain'){title();return}
   if(screen==='play'){setScreen('pause');return}
   if(screen==='pause'||screen==='inventory'||screen==='exhibit'){setScreen('play');return}
   if(screen==='options'||screen==='guide'||screen==='discoveries'||screen==='info'){setScreen(returnTo);return}
   if(screen==='social'){setScreen(socialBack);return}
   if(screen==='worlds')title();
 }
 useEffect(()=>{
   function key(e:KeyboardEvent){
     if(e.altKey||e.ctrlKey||e.metaKey)return;
     if(e.key==='Escape'){if(screen!=='title'&&screen!=='boot'){e.preventDefault();escape()}return}
     if(e.target instanceof HTMLInputElement)return;
     if(screen==='inventory'&&e.key.toLowerCase()==='e'){setScreen('play');return}
     if(screen!=='play')return;
     const k=e.key.toLowerCase();
     if(k==='e'){e.preventDefault();if(!e.repeat)setScreen('inventory');return}
     if(k==='f'){e.preventDefault();if(!e.repeat)activateItem();return}
     if(k==='r'){e.preventDefault();if(!e.repeat)inspect(engine.current?.target()??-1);return}
     if(/^[1-9]$/.test(k)){e.preventDefault();setSelected(Number(k)-1);return}
     if('wasd'.includes(k)||k.startsWith('arrow')||k===' '||k==='shift'){e.preventDefault();engine.current?.key(k,true);}
   }
   const up=(e:KeyboardEvent)=>engine.current?.key(e.key.toLowerCase(),false);
   window.addEventListener('keydown',key);window.addEventListener('keyup',up);
   return()=>{window.removeEventListener('keydown',key);window.removeEventListener('keyup',up)};
 });
 function dragStart(e:PointerEvent<HTMLDivElement>){
   if(e.button!==0||document.pointerLockElement===e.currentTarget)return;
   motion.current={pointer:e.pointerId,x:e.clientX,y:e.clientY};e.currentTarget.setPointerCapture(e.pointerId);
 }
 function drag(e:PointerEvent<HTMLDivElement>){
   const m=motion.current;if(m.pointer!==e.pointerId||document.pointerLockElement===surface.current)return;
   engine.current?.look(e.clientX-m.x,e.clientY-m.y);m.x=e.clientX;m.y=e.clientY;
 }
 function dragEnd(e:PointerEvent<HTMLDivElement>){if(motion.current.pointer===e.pointerId)motion.current.pointer=-1}
 function joy(e:PointerEvent<HTMLButtonElement>){
   if(stick.current!==e.pointerId)return;
   const r=e.currentTarget.getBoundingClientRect(),dx=(e.clientX-r.left-r.width/2)/35,dy=(e.clientY-r.top-r.height/2)/35,limit=Math.max(1,Math.hypot(dx,dy));
   e.currentTarget.style.setProperty('--jx',dx/limit*26+'px');e.currentTarget.style.setProperty('--jy',dy/limit*26+'px');engine.current?.move(dx/limit,dy/limit);
 }
 function stopJoy(e:PointerEvent<HTMLButtonElement>){if(e.pointerId===stick.current){stick.current=-1;engine.current?.move(0,0);e.currentTarget.style.setProperty('--jx','0px');e.currentTarget.style.setProperty('--jy','0px')}}
 const hot=(inventory=false)=> <div className={'fg-hot'+(inventory?' is-inv':'')} aria-label="Nine-slot hotbar">{items.map((i,n)=><button key={i.name} type="button" title={i.name} aria-label={i.name} aria-pressed={selected===n} onClick={()=>inventory?activateItem(n):setSelected(n)} onContextMenu={e=>{e.preventDefault();activateItem(n)}}><Icon name={i.icon}/>{!inventory&&<small>{n+1}</small>}</button>)}</div>;
 const chosen=worlds.find(w=>w.id===pick)!;const current=worlds.find(w=>w.id===world)!;
 const panel=['pause','inventory','exhibit'].includes(screen);
 const shown=opened>=0?spots[world][opened]:null;
 return <main className="folio-game" data-screen={screen} data-scene={world} data-menu-motion={menuMotion}>
   <a ref={resume} href={publicResume} download hidden>Download résumé</a>
   <div ref={host} className="fg-canvas" aria-hidden="true"/>
   {screen==='boot'&&<div className="fg-boot"><div className="fg-bootmark"><Icon name="cabin"/><strong>BIXPURR</strong><span>FOLIO STUDIO</span></div><div className="fg-progress"><i/></div><span>Starting game…</span></div>}
   {screen==='title'&&<div className="fg-title">
     <button className="fg-info" type="button" onClick={()=>{setReturnTo('title');setScreen('info')}}>ⓘ Info</button>
     {menuStill&&<button className="fg-info fg-enable-motion" type="button" onClick={()=>updateMenuMotion('on')}>Enable Menu Animations</button>}
     <div className="fg-logo"><h1>BIXPURR</h1><strong>FOLIO EDITION</strong><span>{splash}</span></div>
     <div className="fg-titlebuttons">
       <Stone onClick={()=>setScreen('worlds')}>Explore Folio</Stone>
       <Stone onClick={()=>{setSocialBack('title');setScreen('social')}}>Social Servers</Stone>
       <Stone href={publicResume} download>Download Résumé</Stone>
       <div className="fg-row"><Stone onClick={()=>options('title')}>Options…</Stone><Stone onClick={()=>guide('title')}>How to Play</Stone></div>
     </div>
     {!available&&<p className="fg-fallback">3D unavailable in this browser. <a href={HREF}>Open the portfolio index</a>.</p>}
     <footer className="fg-titlefooter"><span>Folio Edition 2.0</span><span>Unofficial · Bhoomik Sevta</span></footer>
   </div>}
   {screen==='worlds'&&<div className="fg-menu fg-listmenu">
     <h2>Select World</h2>
     <div className="fg-list">{worlds.map(w=><button key={w.id} className="fg-worldrow" aria-pressed={pick===w.id} onClick={()=>setPick(w.id)} onDoubleClick={()=>join(w.id)}>
       <span className={'fg-thumb '+w.id}><Icon name={w.icon}/></span><span><strong>{w.name}</strong><small>{w.sub}</small><small>{w.seed} · Adventure</small></span>
     </button>)}</div>
     {!available&&<p>3D unavailable. <a href={HREF}>View portfolio instead</a>.</p>}
     <div className="fg-row"><Stone disabled={!available} onClick={()=>join(chosen.id)}>Play Selected World</Stone><Stone onClick={title}>Back</Stone></div>
   </div>}
   {screen==='social'&&<div className="fg-menu fg-listmenu"><h2>Social Servers</h2>
     <div className="fg-list">{socials.map(s=>{const body=<><span className="fg-socialicon"><Brand name={s.name}/></span><span><strong>{s.name}</strong><small>{s.detail}</small></span><small className={s.href?'fg-online':'fg-offline'}>{s.href?'● Link ready':'○ Not configured'}</small></>;return s.href?<a className="fg-worldrow" key={s.name} href={s.href} target="_blank" rel="noopener noreferrer">{body}</a>:<div className="fg-worldrow" key={s.name}>{body}</div>})}</div>
     <div className="fg-row"><Stone onClick={()=>setScreen(socialBack)}>Back</Stone></div>
   </div>}
   {screen==='terrain'&&<div className="fg-menu fg-terrain" role="status"><h2>Loading terrain…</h2><div className="fg-chunks">{Array.from({length:81},(_,n)=><i key={n} style={{'--d':(Math.max(Math.abs(n%9-4),Math.abs(Math.floor(n/9)-4)))*70+'ms'} as CSSProperties}/>)}</div><p>{current.name}</p></div>}
   {screen==='play'&&<>
     <div ref={surface} className="fg-surface" tabIndex={0} aria-label="Play area. WASD to move, drag to look, E inventory, Escape menu."
       onPointerDown={dragStart} onPointerMove={drag} onPointerUp={dragEnd} onPointerCancel={dragEnd}
       onContextMenu={e=>{e.preventDefault();activateItem()}}
       onClick={e=>{if(matchMedia('(pointer:coarse)').matches)return;if(aim>=0){punch();return}if(Math.abs(e.movementX)+Math.abs(e.movementY)<5){punch();lookLock()}}}/>
     <div className="fg-top"><span>{current.name}</span><div><button onClick={()=>setScreen('inventory')} aria-label="Open inventory">E</button><button onClick={()=>setScreen('pause')} aria-label="Pause game">Ⅱ</button></div></div>
     <span className={'fg-cross'+(aim>=0?' fg-focus':'')+(swing?' fg-hit':'')} aria-hidden="true"/>
     {aim>=0&&<div className="fg-target"><strong>{spots[world][aim].title}</strong><span>Click to {spots[world][aim].href?'open repo':'inspect'} · R to read</span></div>}
     <div className="fg-touch">
      <button aria-label="Drag joystick to move" className="fg-stick" onPointerDown={e=>{if(stick.current!==-1)return;stick.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);joy(e)}} onPointerMove={joy} onPointerUp={stopJoy} onPointerCancel={stopJoy} onLostPointerCapture={stopJoy}><i/></button>
      <div><button onClick={punch}>Punch</button><button onClick={()=>activateItem()}>Use</button></div>
     </div>
     <div className={'fg-held'+(swing?' fg-swing':'')} aria-hidden="true"><Icon name={items[selected].icon}/></div>
     <div className="fg-hud">
       <span aria-live="polite" className="fg-itemname">{toast||items[selected].name}</span>
       <div className="fg-meters" aria-hidden="true"><span>♥♥♥♥♥♥♥♥♥♥</span><span>◆◆◆◆◆◆◆◆◆◆</span></div>
       <div className="fg-xp" aria-hidden="true"><i style={{width:Math.max(6,visits.length/15*100)+'%'}}/></div>{hot()}
     </div>
   </>}
   {panel&&<div className="fg-shade"/>}
   {screen==='pause'&&<section className="fg-pause" aria-label="Game Menu"><h2>Game Menu</h2>
     <Stone onClick={()=>setScreen('play')}>Back to Game</Stone>
     <div className="fg-row"><Stone onClick={()=>discovery('pause')}>Discoveries</Stone><Stone onClick={()=>setScreen('inventory')}>Inventory</Stone></div>
     <div className="fg-row"><Stone onClick={()=>options('pause')}>Options…</Stone><Stone onClick={()=>setScreen('worlds')}>Change World</Stone></div>
     <Stone onClick={title}>Save &amp; Quit to Title</Stone>
   </section>}
   {screen==='inventory'&&<section className="fg-invwrap" aria-label="Inventory">
     <div className="fg-recipe"><label>Search inventory<input placeholder="Search…" value={query} onChange={e=>setQuery(e.target.value)}/></label><div className="fg-recipes">{items.map((i,n)=>i.name.toLowerCase().includes(query.toLowerCase())&&<button key={i.name} type="button" title={i.name} aria-label={'Use '+i.name} onClick={()=>activateItem(n)}><Icon name={i.icon}/></button>)}</div></div>
     <div className="fg-inventory"><header><h2>Inventory</h2><button type="button" aria-label="Close inventory" onClick={()=>setScreen('play')}>×</button></header>
       <div className="fg-invtop"><div className="fg-armor">{['◇','♧','□','▧'].map(s=><span key={s}>{s}</span>)}</div><div className="fg-player"><Player/></div><div className="fg-crafting">Portfolio<div><Icon name={items[selected].icon}/></div><span>{items[selected].name}</span></div></div>
       <div className="fg-grid" aria-hidden="true">{Array.from({length:27},(_,i)=><i key={i}/>)}</div>{hot(true)}
       <small>Click an item to use it.</small>
     </div>
   </section>}
   {screen==='exhibit'&&shown&&<section className="fg-pause fg-exhibit"><Icon name={shown.icon}/><h2>{shown.title}</h2><p>{shown.detail}</p>{shown.href&&<a className="fg-button" href={shown.href} target="_blank" rel="noopener noreferrer">Open project ↗</a>}<Stone onClick={()=>setScreen('play')}>Back to Game</Stone></section>}
   {screen==='options'&&<section className="fg-menu"><div className="fg-pause"><h2>Options</h2><Stone onClick={()=>updateMenuMotion(menuMotion==='system'?'on':menuMotion==='on'?'off':'system')}>Menu Animations: {menuMotionLabel}</Stone><label className="fg-range">FOV: {fov}<input type="range" min="70" max="110" value={fov} onChange={e=>{const n=Number(e.target.value);setFov(n);engine.current?.fov(n)}}/></label><Stone onClick={()=>{setFov(99);engine.current?.fov(99)}}>Reset FOV to 99</Stone><Stone onClick={()=>{if(document.fullscreenElement)void document.exitFullscreen();else void document.querySelector('main.folio-game')?.requestFullscreen?.().catch(()=>say('Fullscreen not supported'))}}>Toggle Browser Fullscreen</Stone><Stone onClick={()=>setScreen(returnTo)}>Done</Stone>{toast&&<p role="status">{toast}</p>}</div></section>}
   {screen==='info'&&<section className="fg-menu"><div className="fg-pause fg-exhibit fg-credits"><h2>Information</h2>
     <p>Folio Edition is a first-person game by Bhoomik Sevta. The cabin, stronghold and lab were built for this game. It isn’t an official Minecraft release.</p>
     <h3>Soundtrack</h3>
     <p><a href="https://c418.bandcamp.com/album/minecraft-volume-alpha" target="_blank" rel="noopener noreferrer">Listen to C418’s Minecraft: Volume Alpha ↗</a> · Official album on Bandcamp.</p>
     <h3>Inspiration &amp; resources</h3>
     <ul>
       <li><a href="https://www.youtube.com/watch?v=lf9ZBsi24m4" target="_blank" rel="noopener noreferrer">Andrew Woan’s tutorial</a> · Block-build composition and the Blender-to-browser workflow.</li>
       <li><a href="https://github.com/Moo-Ack-Productions/MCprep" target="_blank" rel="noopener noreferrer">MCprep</a> · Blender add-on used in Woan’s workflow. Folio’s worlds are built in code instead.</li>
       <li><a href="https://github.com/mark-wiemer/mineclonia/blob/main/LEGAL.md" target="_blank" rel="noopener noreferrer">Pixel Perfection via Mineclonia</a> · 16×16 game textures. CC BY-SA 4.0.</li>
       <li><a href="https://www.dafont.com/minecraft.font" target="_blank" rel="noopener noreferrer">JDGraphics / Jacob Debono</a> · The menu font used by Woan. Pixelify Sans is used for the custom title.</li>
       <li><a href="/portfolio-website/folio/CREDITS.txt" target="_blank" rel="noopener noreferrer">Full asset credits</a> · Licenses and pinned sources.</li>
     </ul><Stone onClick={()=>setScreen(returnTo)}>Back</Stone>
   </div></section>}
   {screen==='guide'&&<section className="fg-menu"><div className="fg-pause fg-exhibit"><h2>How to Play</h2><p>WASD moves. Click to capture the mouse, or drag the view to look around. Space jumps and Shift sprints.</p><p>1–9 selects an item. Right-click or F uses it. Point at a display and click to open it, or press R to read it. E opens inventory and Esc pauses.</p><p>On a phone: drag the left joystick to move, swipe the scene to look, and tap Use or Punch.</p><Stone onClick={()=>setScreen(returnTo)}>Back</Stone></div></section>}
   {screen==='discoveries'&&<section className="fg-menu"><div className="fg-pause fg-exhibit"><h2>Discoveries</h2><p>{visits.length} of {Object.values(spots).flat().length} displays found</p><ul>{worlds.flatMap(w=>spots[w.id].map((s,i)=>visits.includes(w.id+':'+i)?<li key={w.id+':'+i}>{s.title}</li>:null))}</ul><Stone onClick={()=>setScreen(returnTo)}>Back</Stone></div></section>}
 </main>;
}
