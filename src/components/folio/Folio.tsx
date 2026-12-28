'use client';

import {useEffect,useRef,useState} from 'react';
import type {ChangeEvent, CSSProperties,PointerEvent, ReactNode} from 'react';
import {Icon,Player,Brand} from './icons';
import {publicResume,spots,worlds,type Spot,type WorldId} from './data';
import type {Engine,MenuMotionMode,PlayerView,SceneBuild} from './engine';
import type {SkinModel} from './playerSkin';
import type {VenueBuild} from './venue';
import {loadVenue,loadVenueUrl,openVenueFile,markerExhibits} from './venue';
import {initialPalette,blockInfo,type BuildingBlock} from './creativePalette';
import {CreativeInventory,BucketIcon,buildDragType} from './CreativeInventory';
import {ContainerInventory,type ContainerView} from './ContainerInventory';
import {atlasHeight,atlasWidth,blockPackUrl,textureLocations} from './blockPack';
import './folio.css';

type Screen='boot'|'title'|'worlds'|'social'|'terrain'|'play'|'pause'|'inventory'|'options'|'guide'|'exhibit'|'discoveries'|'info'|'dressing'|'studio'|'container';
type PlayWorld=WorldId|'studio';
const viewNames=['First person','Third person · back','Third person · front'] as const;
const curated=worlds.flatMap(w=>spots[w.id]);
const makerName='Schematic Preview';
const HREF='/portfolio-website/portfolio';
const splashLines=[
 'Built block by block!', 'Punch a project!', 'No creepers. Probably.', 'Now with 99° FOV!',
 'Press E. There’s loot.', 'Local AI. Local blocks.', 'A wild résumé appears!',
 'Spawned in Jaipur!', 'One more build!', 'Still in adventure mode!', 'Wildermere awaits!',
];
const splashKey='bixpurr-last-title-splash';
const motionKey='bixpurr-menu-motion';
const socials=[
 {name:'GitHub',detail:'Source code and experiments',href:'https://github.com/bhoomik-codes'},
 {name:'LinkedIn',detail:'Work, hackathons and updates',href:'https://www.linkedin.com/in/bhoomik-sevta/'},
 {name:'Instagram',detail:'@bksevta123 · Personal profile',href:'https://www.instagram.com/bksevta123/'},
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
 const [screen,setScreen]=useState<Screen>('boot'),[world,setWorld]=useState<PlayWorld>('home'),[pick,setPick]=useState<WorldId>('home');
 const [returnTo,setReturnTo]=useState<Screen>('title'),[socialBack,setSocialBack]=useState<Screen>('title');
 const [selected,setSelected]=useState(0),[aim,setAim]=useState(-1),[opened,setOpened]=useState(-1);
 const [visits,setVisits]=useState<string[]>([]),[fov,setFov]=useState(99),[available,setAvailable]=useState(true),[query,setQuery]=useState('');
 const [swimming,setSwimming]=useState(false);
 const [flying,setFlying]=useState(false);
 const [wildLabel,setWildLabel]=useState(''),[container,setContainer]=useState<ContainerView|null>(null);
 const [view,setView]=useState<PlayerView>(0),[skinModel,setSkinModel]=useState<SkinModel>('classic');
 const [skinState,setSkinState]=useState(''),[skinBusy,setSkinBusy]=useState(false),[skinApplied,setSkinApplied]=useState(false);
 const [dressingBack,setDressingBack]=useState<Screen>('title'),[portraitOk,setPortraitOk]=useState(true);
 const [seed,setSeed]=useState('');
 const [palette,setPalette]=useState<BuildingBlock[]>(initialPalette),[buildSlot,setBuildSlot]=useState(0);
 const firstSeed=useRef('');
 const creative=world==='wilds';
 const lastDrag=useRef(false);
 const [buildUrl,setBuildUrl]=useState('');
 const [schematic,setSchematic]=useState<VenueBuild['structure']|null>(null),[buildName,setBuildName]=useState(''),[buildState,setBuildState]=useState(''),[buildBusy,setBuildBusy]=useState(false);
 const [worldError,setWorldError]=useState('');
 const worldLoad=useRef(0);
 const [assign,setAssign]=useState<Record<number,number>>({}),[studioExhibits,setStudioExhibits]=useState<Spot[]>([]);
 const portrait=useRef<HTMLDivElement>(null),portraitDrag=useRef<number|null>(null);
 const [toast,setToast]=useState(''),[swing,setSwing]=useState(false);
 const [splash,setSplash]=useState(splashLines[0]),lastSplash=useRef('');
 const [menuMotion,setMenuMotion]=useState<MenuMotionMode>('system'),[systemReduced,setSystemReduced]=useState(false);
 const host=useRef<HTMLDivElement>(null),surface=useRef<HTMLDivElement>(null),engine=useRef<Engine|null>(null);
 useEffect(()=>{engine.current?.selectBlock(creative?palette[buildSlot]:null);},[creative,palette,buildSlot,screen]);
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
       // A fresh browser session gets a fresh default seed. No world edits are stored.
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
       const api=boot(host.current,setAim,()=>{setAvailable(false);setScreen('title');if(document.pointerLockElement===surface.current)document.exitPointerLock?.();},setSwimming,setWildLabel,setFlying);
       engine.current=api;
       void api.restore().then(model=>{if(alive&&model){setSkinModel(model);setSkinApplied(true);setSkinState('Saved skin loaded.')}});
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
   engine.current?.active(screen==='play',screen==='container');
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
 useEffect(()=>{
   if(screen!=='dressing'&&(screen!=='inventory'||creative))return;
   const frame=requestAnimationFrame(()=>setPortraitOk(engine.current?.portrait(portrait.current)??false));
   return()=>{cancelAnimationFrame(frame);engine.current?.portrait(null);portraitDrag.current=null};
 },[screen,creative]);
 useEffect(()=>{
   if(screen!=='container'||!container)return;
   const {x,y,z}=container;
   const interval=window.setInterval(()=>{
     const next=engine.current?.containerAt(x,y,z)??null;
     if(!next){setContainer(null);setScreen('play');return;}
     setContainer(current=>current?.revision===next.revision&&current.locked===next.locked?current:next);
   },150);
   return ()=>window.clearInterval(interval);
 },[screen,container]);
 function perspective(){
   const next=((view+1)%3) as PlayerView;
   engine.current?.perspective(next);setView(next);say(viewNames[next]);
 }
 function dressing(from:Screen){setDressingBack(from);setScreen('dressing')}
 async function uploadSkin(e:ChangeEvent<HTMLInputElement>){
   const file=e.currentTarget.files?.[0],api=engine.current;e.currentTarget.value='';
   if(!file||!api)return;
   setSkinBusy(true);setSkinState('');
   try{
     const saved=await api.importSkin(file,skinModel);
     setSkinApplied(true);setSkinState(saved?'Skin applied and saved on this device.':'Skin applied for this session only.');
   }catch(error){setSkinState(error instanceof Error?error.message:'Could not read this skin.');}
   finally{setSkinBusy(false)}
 }
 async function uploadBuild(e:ChangeEvent<HTMLInputElement>){
   const file=e.currentTarget.files?.[0];e.currentTarget.value='';
   if(!file)return;
   setBuildBusy(true);setBuildState('');
   try {
     const next=await openVenueFile(file,file.name.toLowerCase().endsWith('.litematic')?'litematic':'schem');
     setSchematic(next);setBuildName(file.name.slice(0,90));setAssign({});
     if(!next.targets.length)setBuildState('No Target Blocks found. You can still walk through the build.');
   }catch(error){setBuildState(error instanceof Error?error.message:'Could not read this schematic.');}
   finally{setBuildBusy(false)}
 }
 async function loadBuildUrl(){
   if(!buildUrl.trim()||buildBusy)return;setBuildBusy(true);setBuildState('');
   try{
     const file=new URL(buildUrl.trim());
     if(file.protocol!=='https:'||file.username||file.password)throw new Error('Use a raw HTTPS file link.');
     const next=await loadVenueUrl(file.href);
     setSchematic(next);setBuildName(file.pathname.split('/').at(-1)?.slice(0,90)??'Linked build');setAssign({});
     if(!next.targets.length)setBuildState('No Target Blocks found. You can still walk through the build.');
   }catch(error){setBuildState(error instanceof Error?error.message:'Could not read this link.');}
   finally{setBuildBusy(false)}
 }
 function launchPreview(){
   if(!schematic)return;
   const mapping:Record<string,number>={};
   schematic.targets.forEach((m,i)=>{if(assign[i]!==undefined)mapping[`${m.x},${m.y},${m.z}`]=assign[i]});
   const exhibits=markerExhibits(schematic,curated,mapping);
   join('studio',{structure:schematic,exhibits});
 }
 function join(id:PlayWorld,build?:SceneBuild){
   if(!engine.current||!available)return;
   const seq=++worldLoad.current;
   window.clearTimeout(timer.current);engine.current.active(false);setScreen('terrain');setOpened(-1);setAim(-1);setWorld(id);if(id!=='studio')setPick(id);setToast('');setWorldError('');
   timer.current=window.setTimeout(async()=>{
     const frame=engine.current;if(!frame)return;
     try{
       const imported=build??(id==='studio'?undefined:await loadVenue(id));
       if(seq!==worldLoad.current||frame!==engine.current)return;
       const text=seed.trim()||firstSeed.current||(firstSeed.current=String(crypto.getRandomValues(new Uint32Array(1))[0]));
       if(id==='wilds'&&!seed.trim())setSeed(text);
       setStudioExhibits(imported?.exhibits??[]);
       frame.world(id,status.current.fov,text,imported);setScreen('play');say(id==='wilds'?(text.toLowerCase()==='redstone lab'?'Aim down at the lever and use it':'Creative · Break and place blocks'):id==='studio'?'Target Blocks mark exhibits':'WASD to move · E for inventory');
     }catch(error){
       if(seq!==worldLoad.current)return;
       setWorldError(error instanceof Error?error.message:'This room could not load.');setScreen('worlds');
     }
   },540);
 }
 function title(){
   worldLoad.current++;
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
   const spot=(world==='studio'||studioExhibits.length>0?studioExhibits:spots[world])[index];if(!spot)return;
   if(world!=='studio')mark(index);if(openRepo&&spot.href){window.open(spot.href,'_blank','noopener,noreferrer');return;}
   setOpened(index);setScreen('exhibit');
 }
 function punch(){
   if(creative&&view!==2){
     const item=palette[buildSlot];
     engine.current?.selectBlock(item);
     if(engine.current?.editBlock(null)&&item==='wildWater')say('Water source scooped');
   }
   engine.current?.swing();setSwing(true);window.clearTimeout(swingTimer.current);swingTimer.current=window.setTimeout(()=>setSwing(false),260);
   inspect(engine.current?.target()??-1,true);
 }
 function circuitAction(rotate=false){const label=engine.current?.circuitUse(rotate);if(!label)return false;say(label);return true;}
 function activateItem(index=selected){
   if(creative){
     if(screen==='play'&&view!==2){
       const item=palette[buildSlot];
       const opened=engine.current?.openContainer();
       if(opened){setContainer(opened);setScreen('container');return;}
       if(circuitAction())return;
       if(engine.current?.editBlock(item)){if(item==='wildWater')say('Water source placed');else if(item==='red:chest'||item==='red:hopper')say(blockInfo(item).name+' placed');}
     }
     return;
   }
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
   if(screen==='container'){setContainer(null);setScreen('play');return}
   if(screen==='pause'||screen==='inventory'||screen==='exhibit'){setScreen('play');return}
   if(screen==='options'||screen==='guide'||screen==='discoveries'||screen==='info'){setScreen(returnTo);return}
   if(screen==='social'){setScreen(socialBack);return}
   if(screen==='dressing'){setScreen(dressingBack);return}
   if(screen==='studio'){setScreen('worlds');return}
   if(screen==='worlds')title();
 }
 useEffect(()=>{
   function key(e:KeyboardEvent){
     if(e.altKey||e.metaKey||(e.ctrlKey&&screen!=='play'))return;
     if(e.key==='Escape'){if(screen!=='title'&&screen!=='boot'){e.preventDefault();escape()}return}
     if(e.target instanceof HTMLInputElement||e.target instanceof HTMLSelectElement)return;
     if(screen==='inventory'&&e.key.toLowerCase()==='e'){setScreen('play');return}
     if(screen!=='play')return;
     const k=e.key.toLowerCase();
     if(k==='f5'||k==='v'){e.preventDefault();if(!e.repeat)perspective();return}
     if(k==='e'){e.preventDefault();if(!e.repeat)setScreen('inventory');return}
     if(k==='r'){e.preventDefault();if(!e.repeat){if(creative)circuitAction(true);else inspect(engine.current?.target()??-1);}return}
     if(/^[1-9]$/.test(k)){e.preventDefault();(creative?setBuildSlot:setSelected)(Number(k)-1);return}
     if('wasd'.includes(k)||k.startsWith('arrow')||k===' '||k==='shift'||k==='c'){e.preventDefault();if(!e.repeat)engine.current?.key(k,true);}
   }
   const up=(e:KeyboardEvent)=>engine.current?.key(e.key.toLowerCase(),false);
   window.addEventListener('keydown',key);window.addEventListener('keyup',up);
   return()=>{window.removeEventListener('keydown',key);window.removeEventListener('keyup',up)};
 });
 function dragStart(e:PointerEvent<HTMLDivElement>){
   if(e.button===2){e.preventDefault();activateItem();return;}
   if(e.button!==0)return;
   lastDrag.current=false;
   if(document.pointerLockElement===e.currentTarget)return;
   motion.current={pointer:e.pointerId,x:e.clientX,y:e.clientY};e.currentTarget.setPointerCapture(e.pointerId);
 }
 function drag(e:PointerEvent<HTMLDivElement>){
   const m=motion.current;if(m.pointer!==e.pointerId||document.pointerLockElement===surface.current)return;
   if(Math.abs(e.clientX-m.x)+Math.abs(e.clientY-m.y)>2)lastDrag.current=true;
   engine.current?.look(e.clientX-m.x,e.clientY-m.y);m.x=e.clientX;m.y=e.clientY;
 }
 function dragEnd(e:PointerEvent<HTMLDivElement>){if(motion.current.pointer===e.pointerId)motion.current.pointer=-1}
 function joy(e:PointerEvent<HTMLButtonElement>){
   if(stick.current!==e.pointerId)return;
   const r=e.currentTarget.getBoundingClientRect(),dx=(e.clientX-r.left-r.width/2)/35,dy=(e.clientY-r.top-r.height/2)/35,limit=Math.max(1,Math.hypot(dx,dy));
   e.currentTarget.style.setProperty('--jx',dx/limit*26+'px');e.currentTarget.style.setProperty('--jy',dy/limit*26+'px');engine.current?.move(dx/limit,dy/limit);
 }
 function stopJoy(e:PointerEvent<HTMLButtonElement>){if(e.pointerId===stick.current){stick.current=-1;engine.current?.move(0,0);e.currentTarget.style.setProperty('--jx','0px');e.currentTarget.style.setProperty('--jy','0px')}}
 const swatch=(id:BuildingBlock)=>{
   if(id==='wildWater')return <BucketIcon/>;
   const b=blockInfo(id);
   const xy=textureLocations[b.texture],at=xy?{backgroundImage:`url(${blockPackUrl})`,backgroundSize:`${atlasWidth/16*100}% ${atlasHeight/16*100}%`,backgroundPosition:`${xy[0]/(atlasWidth-16)*100}% ${xy[1]/(atlasHeight-16)*100}%`}:{};
   return <i className="fg-block-swatch" style={{backgroundColor:'#8d8369',...at}} aria-hidden="true"/>;
 };
 const assignBuild=(id:BuildingBlock,slot:number)=>setPalette(current=>current.map((item,i)=>i===slot?id:item));
 const hot=(inventory=false)=> <div className={'fg-hot'+(inventory?' is-inv':'')} aria-label="Nine-slot hotbar">{creative?palette.map((item,n)=>
   <button key={n} type="button" title={blockInfo(item).name} aria-label={'Slot '+(n+1)+': '+blockInfo(item).name} aria-pressed={buildSlot===n} onClick={()=>setBuildSlot(n)} onDragOver={inventory?e=>{if(e.dataTransfer.types.includes(buildDragType)){e.preventDefault();e.dataTransfer.dropEffect='copy'}}:undefined} onDrop={inventory?e=>{e.preventDefault();const id=e.dataTransfer.getData(buildDragType);if(id&&blockInfo(id).id===id){assignBuild(id,n);setBuildSlot(n)}}:undefined}>{swatch(item)}{!inventory&&<small>{n+1}</small>}</button>
 ) :items.map((i,n)=><button key={i.name} type="button" title={i.name} aria-label={i.name} aria-pressed={selected===n} onClick={()=>inventory?activateItem(n):setSelected(n)} onContextMenu={e=>{e.preventDefault();activateItem(n)}}><Icon name={i.icon}/>{!inventory&&<small>{n+1}</small>}</button>)}</div>;
 const chosen=worlds.find(w=>w.id===pick)!;const currentName=world==='studio'?makerName:worlds.find(w=>w.id===world)!.name;
 const displays=world==='studio'||studioExhibits.length>0?studioExhibits:spots[world];
 const avatarPanel=(className:string)=><div ref={portrait} className={className} aria-label="3D player model. Drag to rotate." onPointerDown={e=>{portraitDrag.current=e.clientX;e.currentTarget.setPointerCapture(e.pointerId)}} onPointerMove={e=>{if(portraitDrag.current===null)return;engine.current?.rotatePortrait(e.clientX-portraitDrag.current);portraitDrag.current=e.clientX}} onLostPointerCapture={()=>{portraitDrag.current=null}} onPointerUp={()=>{portraitDrag.current=null}}>{!portraitOk&&<Player/>}</div>;
 const panel=['pause','inventory','exhibit','container'].includes(screen);
 const shown=opened>=0?displays[opened]:null;
 return <main className="folio-game" data-screen={screen} data-scene={world} data-menu-motion={menuMotion} data-perspective={view}>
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
       <Stone disabled={!available} onClick={()=>dressing('title')}>Dressing Room</Stone>
     </div>
     {!available&&<p className="fg-fallback">3D unavailable in this browser. <a href={HREF}>Open the portfolio index</a>.</p>}
     <footer className="fg-titlefooter"><span>Folio Edition 2.2</span><span>Unofficial · Bhoomik Sevta</span></footer>
   </div>}
   {screen==='worlds'&&<div className="fg-menu fg-listmenu">
     <h2>Select World</h2>
     <div className="fg-list">{worlds.map(w=><button key={w.id} className="fg-worldrow" aria-pressed={pick===w.id} onClick={()=>setPick(w.id)} onDoubleClick={()=>join(w.id)}>
       <span className={'fg-thumb '+w.id}><Icon name={w.icon}/></span><span><strong>{w.name}</strong><small>{w.sub}</small><small>{w.seed}{w.id==='wilds'?'':' · Adventure'}</small></span>
     </button>)}</div>
     {!available&&<p>3D unavailable. <a href={HREF}>View portfolio instead</a>.</p>}
     {worldError&&<p role="alert">{worldError}</p>}
     {pick==='wilds'&&<div className="fg-seed"><label>World Seed<input value={seed} maxLength={64} onChange={e=>setSeed(e.target.value)} placeholder="Random if blank"/></label><Stone onClick={()=>setSeed(String(crypto.getRandomValues(new Uint32Array(1))[0]))}>Randomize</Stone><Stone onClick={()=>setSeed('Redstone Lab')}>Redstone demo seed</Stone></div>}
     <div className="fg-row"><Stone disabled={!available} onClick={()=>join(chosen.id)}>Play Selected World</Stone><Stone onClick={title}>Back</Stone></div>
     <Stone disabled={!available} onClick={()=>setScreen('studio')}>Creator Studio</Stone>
   </div>}
   {screen==='social'&&<div className="fg-menu fg-listmenu"><h2>Social Servers</h2>
     <div className="fg-list">{socials.map(s=>{const body=<><span className="fg-socialicon"><Brand name={s.name}/></span><span><strong>{s.name}</strong><small>{s.detail}</small></span><small className={s.href?'fg-online':'fg-offline'}>{s.href?'● Link ready':'○ Not configured'}</small></>;return s.href?<a className="fg-worldrow" key={s.name} href={s.href} target="_blank" rel="noopener noreferrer">{body}</a>:<div className="fg-worldrow" key={s.name}>{body}</div>})}</div>
     <div className="fg-row"><Stone onClick={()=>setScreen(socialBack)}>Back</Stone></div>
   </div>}
   {screen==='terrain'&&<div className="fg-menu fg-terrain" role="status"><h2>Loading terrain…</h2><div className="fg-chunks">{Array.from({length:81},(_,n)=><i key={n} style={{'--d':(Math.max(Math.abs(n%9-4),Math.abs(Math.floor(n/9)-4)))*70+'ms'} as CSSProperties}/>)}</div><p>{currentName}</p></div>}
   {screen==='play'&&<>
     <div ref={surface} className="fg-surface" tabIndex={0} aria-label="Play area. WASD to move, drag to look, E inventory, Escape menu."
       onPointerDown={dragStart} onPointerMove={drag} onPointerUp={dragEnd} onPointerCancel={dragEnd}
       onContextMenu={e=>e.preventDefault()}
       onWheel={e=>{if(creative&&e.deltaY)setBuildSlot(n=>(n+(e.deltaY>0?1:8))%9)}}
       onClick={()=>{if(matchMedia('(pointer:coarse)').matches||lastDrag.current)return;punch();if(aim<0)lookLock()}}/>
     <div className="fg-top"><span>{currentName}{creative&&wildLabel?' · '+wildLabel:''}{flying?' · Flying':swimming?' · Swimming':''}</span><div><button onClick={perspective} aria-label={'Change camera: '+viewNames[view]}>◉</button><button onClick={()=>setScreen('inventory')} aria-label="Open inventory">E</button><button onClick={()=>setScreen('pause')} aria-label="Pause game"><span className="fg-pauseicon" aria-hidden="true"/></button></div></div>
     {view!==2&&<span className={'fg-cross'+(aim>=0?' fg-focus':'')+(swing?' fg-hit':'')} aria-hidden="true"/>}
     {aim>=0&&displays[aim]&&<div className="fg-target"><strong>{displays[aim].title}</strong><span>Click to {displays[aim].href?'open repo':'inspect'} · R to read</span></div>}
     <div className="fg-touch">
      <button aria-label="Drag joystick to move" className="fg-stick" onPointerDown={e=>{if(stick.current!==-1)return;stick.current=e.pointerId;e.currentTarget.setPointerCapture(e.pointerId);joy(e)}} onPointerMove={joy} onPointerUp={stopJoy} onPointerCancel={stopJoy} onLostPointerCapture={stopJoy}><i/></button>
      <div><button onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);engine.current?.jump(true)}} onPointerUp={()=>engine.current?.jump(false)} onLostPointerCapture={()=>engine.current?.jump(false)} onPointerCancel={()=>engine.current?.jump(false)}>{flying?'Ascend':'Jump / Swim'}</button>{creative&&(flying||swimming)&&<button onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);engine.current?.swimDown(true)}} onPointerUp={()=>engine.current?.swimDown(false)} onPointerCancel={()=>engine.current?.swimDown(false)} onLostPointerCapture={()=>engine.current?.swimDown(false)}>{flying?'Descend':'Dive'}</button>}<button onClick={punch}>{creative?(palette[buildSlot]==='wildWater'?'Scoop':'Break'):'Punch'}</button><button onClick={()=>activateItem()}>{creative?(palette[buildSlot]==='wildWater'?'Pour':'Place / Use'):'Use'}</button></div>
     </div>
     <div className="fg-hud">
       <span aria-live="polite" className="fg-itemname">{toast||(creative?blockInfo(palette[buildSlot]).name:items[selected].name)}</span>
       {creative?<div className="fg-creative-tag">Creative · {seed}</div>:<><div className="fg-meters" aria-hidden="true"><span>♥♥♥♥♥♥♥♥♥♥</span><span>◆◆◆◆◆◆◆◆◆◆</span></div>
       <div className="fg-xp" aria-hidden="true"><i style={{width:Math.max(6,visits.length/15*100)+'%'}}/></div></>}{hot()}
     </div>
   </>}
   {panel&&<div className="fg-shade"/>}
   {screen==='pause'&&<section className="fg-pause" aria-label="Game Menu"><h2>Game Menu</h2>
     <Stone onClick={()=>setScreen('play')}>Back to Game</Stone>
     <div className="fg-row"><Stone onClick={()=>discovery('pause')}>Discoveries</Stone><Stone onClick={()=>setScreen('inventory')}>Inventory</Stone></div>
     <div className="fg-row"><Stone onClick={()=>options('pause')}>Options…</Stone><Stone onClick={()=>setScreen('worlds')}>Change World</Stone></div>
     {world==='studio'&&<Stone onClick={()=>setScreen('studio')}>Back to Creator Studio</Stone>}
     <Stone onClick={title}>Save &amp; Quit to Title</Stone>
   </section>}
   {screen==='container'&&container&&<ContainerInventory data={container} hotbar={hot(true)} selected={palette[buildSlot]} swatch={swatch}
    adjust={(slot,item,delta)=>setContainer(engine.current?.adjustContainer(container,slot,item,delta)??container)}
    close={()=>{setContainer(null);setScreen('play');}}/>}
   {screen==='inventory'&&creative&&<CreativeInventory slot={buildSlot} selected={palette[buildSlot]} swatch={swatch} hotbar={hot(true)} assign={assignBuild} close={()=>setScreen('play')}/>}
   {screen==='inventory'&&!creative&&<section className="fg-invwrap" aria-label="Inventory">
     <div className="fg-recipe"><label>Search inventory<input placeholder="Search…" value={query} onChange={e=>setQuery(e.target.value)}/></label><div className="fg-recipes">{items.map((i,n)=>i.name.toLowerCase().includes(query.toLowerCase())&&<button key={i.name} type="button" title={i.name} aria-label={'Use '+i.name} onClick={()=>activateItem(n)}><Icon name={i.icon}/></button>)}</div></div>
     <div className="fg-inventory"><header><h2>Inventory</h2><button type="button" aria-label="Close inventory" onClick={()=>setScreen('play')}>×</button></header>
       <div className="fg-invtop"><div className="fg-armor">{['◇','♧','□','▧'].map(s=><span key={s}>{s}</span>)}</div>{avatarPanel('fg-player fg-avatar')}<div className="fg-crafting">Portfolio<div><Icon name={items[selected].icon}/></div><span>{items[selected].name}</span></div></div>
       <div className="fg-grid" aria-hidden="true">{Array.from({length:27},(_,i)=><i key={i}/>)}</div>{hot(true)}
       <div className="fg-invhelp"><small>Click an item to use it.</small><button type="button" onClick={()=>dressing('inventory')}>Change Skin</button></div>
     </div>
   </section>}
   {screen==='exhibit'&&shown&&<section className="fg-pause fg-exhibit"><Icon name={shown.icon}/><h2>{shown.title}</h2><p>{shown.detail}</p>{shown.href&&<a className="fg-button" href={shown.href} target="_blank" rel="noopener noreferrer">Open project ↗</a>}<Stone onClick={()=>setScreen('play')}>Back to Game</Stone></section>}
   {screen==='options'&&<section className="fg-menu"><div className="fg-pause"><h2>Options</h2><Stone onClick={()=>updateMenuMotion(menuMotion==='system'?'on':menuMotion==='on'?'off':'system')}>Menu Animations: {menuMotionLabel}</Stone><label className="fg-range">FOV: {fov}<input type="range" min="70" max="110" value={fov} onChange={e=>{const n=Number(e.target.value);setFov(n);engine.current?.fov(n)}}/></label><Stone onClick={()=>{setFov(99);engine.current?.fov(99)}}>Reset FOV to 99</Stone><Stone onClick={()=>{if(document.fullscreenElement)void document.exitFullscreen();else void document.querySelector('main.folio-game')?.requestFullscreen?.().catch(()=>say('Fullscreen not supported'))}}>Toggle Browser Fullscreen</Stone><Stone onClick={()=>setScreen(returnTo)}>Done</Stone>{toast&&<p role="status">{toast}</p>}</div></section>}
   {screen==='dressing'&&<section className="fg-menu"><div className="fg-pause fg-dressing">
     <h2>Dressing Room</h2>
     <p>Import a Minecraft Java skin. Drag your model to turn it.</p>
     <div className="fg-dressbody">{avatarPanel('fg-avatar fg-dressavatar')}<div className="fg-dresscontrols">
       <label>Arm style<select value={skinModel} disabled={skinBusy} onChange={e=>setSkinModel(e.target.value as SkinModel)}><option value="classic">Classic · 4 px</option><option value="slim">Slim · 3 px</option></select></label>
       <label className="fg-file">Import Skin PNG<input type="file" aria-label="Import Skin PNG" accept="image/png,.png" onChange={uploadSkin} disabled={skinBusy}/></label>
       <p>64 × 64 PNG, or legacy 64 × 32 with Classic arms. Choose the arm style before importing.</p>
       <Stone disabled={skinBusy||!skinApplied} onClick={()=>{engine.current?.resetSkin();setSkinApplied(false);setSkinModel('classic');setSkinState('Original Folio skin restored.')}}>Reset Skin</Stone>
     </div></div>
     <p className="fg-local">Skins stay in this browser. Nothing is uploaded.</p>
     <p role="status">{skinBusy?'Reading skin…':skinState}</p>
     <Stone onClick={()=>setScreen(dressingBack)}>Done</Stone>
   </div></section>}
   {screen==='studio'&&<section className="fg-menu"><div className="fg-pause fg-creator">
     <h2>Creator Studio</h2><p>Preview a WorldEdit build without touching the live worlds.</p>
     <label className="fg-file">Import Schematic<input type="file" aria-label="Import Schematic" accept=".schem,.litematic,application/gzip" disabled={buildBusy} onChange={uploadBuild}/></label>
     <div className="fg-build-link"><label>Or paste a raw file URL<input type="url" value={buildUrl} onChange={e=>setBuildUrl(e.target.value)} placeholder="https://…/build.litematic"/></label><Stone disabled={buildBusy||!buildUrl.trim()} onClick={()=>void loadBuildUrl()}>Load URL</Stone></div>
     <p className="fg-local">Litematica .litematic or WorldEdit .schem · Preview only · No upload</p>
     {schematic&&<><strong>{buildName}</strong><small>{schematic.width} × {schematic.height} × {schematic.length} · {schematic.targets.length} Target Blocks</small>
       <div className="fg-markers">{schematic.targets.map((m,i)=><label key={m.x+':'+m.y+':'+m.z}>Target {i+1} · {m.x}, {m.y}, {m.z}<select aria-label={'Assign Target '+(i+1)} value={assign[i]??''} onChange={e=>{const n=e.target.value;setAssign(old=>{const next={...old};if(n==='')delete next[i];else next[i]=Number(n);return next})}}><option value="">Unmapped</option>{curated.map((spot,index)=><option key={index} value={index}>{spot.title}</option>)}</select></label>)}</div>
       <small>Missing textures use defaults. Redstone, entities and complex block shapes are not simulated.</small></>}
     <p role="status">{buildBusy?'Reading schematic…':buildState}</p>
     <div className="fg-row"><Stone disabled={!schematic||buildBusy} onClick={launchPreview}>Walk Through Build</Stone><Stone onClick={()=>setScreen('worlds')}>Back</Stone></div>
   </div></section>}
   {screen==='info'&&<section className="fg-menu"><div className="fg-pause fg-exhibit fg-credits"><h2>Information</h2>
     <p>Folio Edition is a browser game by Bhoomik Sevta. The cabin, stronghold and lab were built for this game. It isn’t an official Minecraft release.</p>
     <h3>Soundtrack</h3>
     <p><a href="https://c418.bandcamp.com/album/minecraft-volume-alpha" target="_blank" rel="noopener noreferrer">Listen to C418’s Minecraft: Volume Alpha ↗</a> · Official album on Bandcamp.</p>
     <h3>Inspiration &amp; resources</h3>
     <ul>
       <li><a href="https://www.youtube.com/watch?v=lf9ZBsi24m4" target="_blank" rel="noopener noreferrer">Andrew Woan’s tutorial</a> · Block-build composition and the Blender-to-browser workflow.</li>
       <li><a href="https://github.com/Moo-Ack-Productions/MCprep" target="_blank" rel="noopener noreferrer">MCprep</a> · Blender add-on used in Woan’s workflow. Folio’s worlds are built in code instead.</li>
       <li><a href="https://github.com/mark-wiemer/mineclonia/blob/main/LEGAL.md" target="_blank" rel="noopener noreferrer">Pixel Perfection via Mineclonia</a> · 16×16 game textures. CC BY-SA 4.0.</li>
       <li><a href="https://www.dafont.com/minecraft.font" target="_blank" rel="noopener noreferrer">JDGraphics / Jacob Debono</a> · The menu font used by Woan. Pixelify Sans is used for the custom title.</li>
       <li><a href="https://modrinth.com/resourcepack/pixel-perfection-fidelity/version/R2.0-88.97" target="_blank" rel="noopener noreferrer">Pixel Perfection Fidelity 26.3</a> · Shared block textures for imported rooms and Creative.</li>
       <li><a href="/portfolio-website/folio/CREDITS.txt" target="_blank" rel="noopener noreferrer">Full asset credits</a> · Licenses and pinned sources.</li>
     </ul><Stone onClick={()=>setScreen(returnTo)}>Back</Stone>
   </div></section>}
   {screen==='guide'&&<section className="fg-menu"><div className="fg-pause fg-exhibit"><h2>How to Play</h2><p>WASD moves. Click to capture the mouse, or drag the view to look around. Space jumps or swims. Hold Shift to crouch, double-tap and hold W to sprint, and hold C to zoom. Press F5 or V to switch camera views.</p><p>1–9 selects an item. Right-click uses it. Point at a display and click to open it, or press R to read it. E opens inventory and Esc pauses.</p><p>Wildermere Creative: click to break, right-click to place. E opens the block inventory. Choose a Water Bucket to pour with right-click and scoop a source with left-click. Double-tap Space (or Jump on touch) to toggle flight. Hold Space to ascend and Shift to descend; landing ends flight. In water, hold Space to rise or Shift to dive. Your builds survive chunk unloading, not page reloads.</p><p>Redstone: right-click flips a lever, presses a button, adjusts a repeater, or changes comparator mode. Shift + right-click places against components; R rotates directional parts. Open a chest or hopper with right-click, then add hotbar items to test transfer and comparator output. In Wildermere, enter the seed Redstone Lab to try a prebuilt lever and lamp.</p><p>On a phone: drag the left joystick to move, swipe the scene to look, and tap Jump / Swim, Use or Punch. Tap the camera icon to switch view.</p><Stone onClick={()=>setScreen(returnTo)}>Back</Stone></div></section>}
   {screen==='discoveries'&&<section className="fg-menu"><div className="fg-pause fg-exhibit"><h2>Discoveries</h2><p>{visits.length} of {Object.values(spots).flat().length} displays found</p><ul>{worlds.flatMap(w=>spots[w.id].map((s,i)=>visits.includes(w.id+':'+i)?<li key={w.id+':'+i}>{s.title}</li>:null))}</ul><Stone onClick={()=>setScreen(returnTo)}>Back</Stone></div></section>}
 </main>;
}

