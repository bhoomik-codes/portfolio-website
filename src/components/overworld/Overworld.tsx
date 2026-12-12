'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import type { KeyboardEvent, PointerEvent } from 'react';
import type { createRealm } from './realm';
import { exhibits, hallShelf, publicResume, realmAwards } from './exhibits';

const slots = [
  { title:'Résumé', sigil:'▤', color:'#fbe6b4', stop:-1, href:publicResume },
  { title:'About', sigil:'⌂', color:exhibits[5].color, stop:5, href:'#about' },
  ...exhibits.slice(0,4).map((e,i)=>({title:e.title,sigil:e.sigil,color:e.color,stop:i,href:'#'+e.id})),
  { title:'Trophy Hall', sigil:'★', color:exhibits[4].color, stop:4, href:'#recognition' },
];
const watched = 'bixpurr-overworld-discoveries-v1';
type Engine = ReturnType<typeof createRealm>;

export default function Overworld(){
  const stage=useRef<HTMLDivElement>(null), surface=useRef<HTMLDivElement>(null), panel=useRef<HTMLDivElement>(null);
  const start=useRef<HTMLButtonElement>(null), close=useRef<HTMLButtonElement>(null), download=useRef<HTMLAnchorElement>(null);
  const stickPointer=useRef<number|null>(null);
  const engine=useRef<Engine|null>(null), pins=useRef<(HTMLAnchorElement|null)[]>([]), hitTimer=useRef<number>(0);
  const [mode,setMode]=useState<'loading'|'three'|'atlas'>('loading');
  const [playing,setPlaying]=useState(false), [night,setNight]=useState(false);
  const [nearest,setNearest]=useState(-1), [selected,setSelected]=useState(0), [opened,setOpened]=useState(-1), [hit,setHit]=useState(-1);
  const [visited,setVisited]=useState<string[]>([]);
  const [hint,setHint]=useState('Campfire landing · 4 builds to discover');
  const [showGuide,setShowGuide]=useState(false);

  const remember=useCallback((id:string)=>{
    setVisited(past=>{
      if(past.includes(id))return past;
      const next=[...past,id];
      try{localStorage.setItem(watched,JSON.stringify(next))}catch{}
      return next;
    });
  },[]);
  const showExhibit=useCallback((i:number)=>{
    const exhibit=exhibits[i];
    if(!exhibit)return;
    engine.current?.clear();setOpened(i);remember(exhibit.id);
    setHint('Discovered · '+exhibit.place);
    requestAnimationFrame(()=>close.current?.focus({preventScroll:true}));
  },[remember]);

  useEffect(()=>{
    let alive=true;
    const host=stage.current;
    async function init(){
      if(!host)return;
      try{
        const {createRealm}=await import('./realm');
        if(!alive)return;
        engine.current=createRealm(host,{position(points){
          points.forEach((p,i)=>{
            const el=pins.current[i];if(!el)return;
            el.style.left=p.x+'%';el.style.top=p.y+'%';
            el.dataset.shown=String(p.visible);
          });
        },nearest:setNearest,entered:showExhibit,unavailable:()=>{
          if(alive){setMode('atlas');setPlaying(false);setOpened(-1);setHint('Atlas mode · choose a destination');engine.current?.play(false)}
        }});
        setMode('three');
      }catch{
        if(alive){setMode('atlas');setHint('Atlas mode · choose a destination')}
      }
    }
    void init();
    const loadJournal=requestAnimationFrame(()=>{
      try{
        const saved=JSON.parse(localStorage.getItem(watched)||'[]') as unknown;
        if(alive&&Array.isArray(saved))setVisited(saved.filter((x):x is string=>typeof x==='string'&&exhibits.some(y=>y.id===x)));
      }catch{}
    });
    return ()=>{alive=false;cancelAnimationFrame(loadJournal);window.clearTimeout(hitTimer.current);engine.current?.shutdown();engine.current=null};
  },[showExhibit]);

  function stop(refocus=true){
    stickPointer.current=null;engine.current?.play(false);setPlaying(false);setNearest(-1);setOpened(-1);
    if(refocus)requestAnimationFrame(()=>start.current?.focus({preventScroll:true}));
  }
  function begin(){
    if(mode==='atlas'){setHint('Atlas mode · choose a destination');panel.current?.querySelector<HTMLAnchorElement>('.world-slot')?.focus();return}
    if(!engine.current)return;
    setPlaying(true);engine.current.play(true);setHint('Exploring · click to choose an item, right-click or F to use');
    surface.current?.focus({preventScroll:true});
  }
  function closeExhibit(){
    setOpened(-1);
    requestAnimationFrame(()=>surface.current?.focus({preventScroll:true}));
  }
  function select(i:number){
    setSelected(i);setHint(slots[i].title+' selected · right-click or F to use');
    surface.current?.focus({preventScroll:true});
  }
  function activateSlot(i=selected){
    if(!playing)return;
    const slot=slots[i];
    if(!slot)return;
    setSelected(i);
    if(slot.stop<0){download.current?.click();setHint('Résumé download requested · PDF');return}
    engine.current?.jump(slot.stop);setOpened(-1);
    setHint('Arrived · '+exhibits[slot.stop].place+' · press E to inspect');
    requestAnimationFrame(()=>surface.current?.focus({preventScroll:true}));
  }
  function punch(i:number){
    const exhibit=exhibits[i];
    if(!exhibit)return;
    engine.current?.punch();setHit(i);remember(exhibit.id);
    setHint('Discovered · '+exhibit.place);
    window.clearTimeout(hitTimer.current);
    hitTimer.current=window.setTimeout(()=>setHit(-1),270);
  }
  function direct(i:number){
    const item=exhibits[i];remember(item.id);setHint('Discovered · '+item.place);
    if(playing)stop(false);
  }
  function key(event:KeyboardEvent,down:boolean){
    if(!playing||event.altKey||event.ctrlKey||event.metaKey)return;
    const k=event.key.toLowerCase();
    if(k==='escape'&&down){event.preventDefault();if(opened>=0)closeExhibit();else stop();return}
    if(event.target!==surface.current||opened>=0)return;
    if(k==='e'&&down&&!event.repeat){event.preventDefault();engine.current?.inspect();return}
    if(k==='f'&&down&&!event.repeat){event.preventDefault();activateSlot();return}
    const number=Number(k);
    if(Number.isInteger(number)&&number>=1&&number<=slots.length&&down&&!event.repeat){event.preventDefault();select(number-1);return}
    if(engine.current?.key(k,down))event.preventDefault();
  }
  function moveStick(event:PointerEvent<HTMLButtonElement>){
    if(stickPointer.current!==event.pointerId)return;
    const el=event.currentTarget,box=el.getBoundingClientRect();
    const dx=event.clientX-(box.left+box.width/2),dy=event.clientY-(box.top+box.height/2);
    const distance=Math.hypot(dx,dy),radius=box.width*.31,limit=Math.min(distance,radius);
    const ux=distance?dx/distance:0,uy=distance?dy/distance:0;
    el.style.setProperty('--stick-x',ux*limit+'px');el.style.setProperty('--stick-y',uy*limit+'px');
    const strength=Math.max(0,(limit/radius-.14)/.86);
    engine.current?.axis(ux*strength,uy*strength);
  }
  function startStick(event:PointerEvent<HTMLButtonElement>){
    if(stickPointer.current!==null)return;
    event.preventDefault();
    stickPointer.current=event.pointerId;
    event.currentTarget.setPointerCapture(event.pointerId);
    moveStick(event);
  }
  function endStick(event:PointerEvent<HTMLButtonElement>){
    if(stickPointer.current!==event.pointerId)return;
    stickPointer.current=null;
    event.currentTarget.style.setProperty('--stick-x','0px');event.currentTarget.style.setProperty('--stick-y','0px');
    engine.current?.axis(0,0);
  }

  const found=visited.filter(id=>exhibits.slice(0,4).some(e=>e.id===id)).length;
  const openItem=opened>=0?exhibits[opened]:null;
  return <section className="world-shell" aria-label="Interactive Overworld" data-mode={mode} data-playing={playing} data-night={night} ref={panel}
    onKeyDown={event=>key(event,true)} onKeyUp={event=>key(event,false)}
    onBlur={event=>{if(!event.currentTarget.contains(event.relatedTarget as Node|null))engine.current?.clear()}}>
    <div className="world-chrome">
      <span className="world-ident"><b aria-hidden="true" /> <i aria-hidden="true" /> <strong>BIXPURR’S OVERWORLD</strong></span>
      <span className="world-coordinate">ISLAND 01 <b>·</b> JAIPUR, IN</span>
      <button className="world-toggle" type="button" onClick={()=>{setNight(!night);engine.current?.night(!night)}} aria-pressed={night} aria-label="Night mode"><span aria-hidden="true">{night?'◈':'❂'}</span> {night?'Night':'Sunset'}</button>
    </div>
    <div className="world-view">
      <div className="world-sun" aria-hidden="true" />
      <div className="world-horizon" aria-hidden="true" />
      <div className="world-atlas" aria-hidden="true" />
      <div ref={stage} className="world-render" aria-hidden="true" />
      <div className="world-surface" ref={surface} tabIndex={playing?0:-1} aria-label="Explore with W A S D or arrow keys. E to inspect, F to use your selected item, Escape to exit"
        onContextMenu={event=>{if(playing){event.preventDefault();activateSlot()}}}
        onPointerDown={event=>{if(event.button!==0||opened>=0||!playing)return;
          if(event.pointerType==='touch')engine.current?.groundClick(event.clientX,event.clientY);
          else engine.current?.punch();
        }} />
      <div className="world-pin-layer">
        {exhibits.map((l,i)=>{
          const live=playing&&nearest===i&&l.href;
          return <a key={l.id} ref={element=>{pins.current[i]=element}} className={'world-pin'+(i>=4?' special-pin':'')+(i===4?' award-pin':'')}
            style={{left:l.pos[0]+'%',top:l.pos[1]+'%',color:l.color}} href={live?l.href!:'#'+l.id}
            target={live?'_blank':undefined} rel={live?'noopener noreferrer':undefined}
            data-live={Boolean(live)} data-hit={hit===i}
            onClick={event=>{if(!playing){direct(i);return}
              if(live){punch(i);return}
              event.preventDefault();
              if(nearest===i)showExhibit(i);else activateSlot(slots.findIndex(slot=>slot.stop===i));
            }}
            aria-label={(live?'Punch '+l.title+' hologram (opens GitHub)':l.title+' · '+l.place)}>
            <span aria-hidden="true">{i===4?'★':i===5?'⌂':'0'+(i+1)}</span><b>{live?'Punch · '+l.title:l.place}</b>
          </a>;
        })}
      </div>
      <div className="world-badges" aria-hidden="true"><span>✧ WORLD 01</span><span>VOXEL PORTFOLIO</span></div>
      {!playing&&<button className="world-play" type="button" ref={start} disabled={mode==='loading'} onClick={begin}>
        <span aria-hidden="true">{mode==='atlas'?'▦':'▶'}</span>{mode==='loading'?'Loading world…':mode==='atlas'?'Browse atlas':'Enter world'}
      </button>}
      {playing&&<div className="playing-hud">
        <button type="button" className="world-exit" onClick={()=>stop()}>Exit <kbd>Esc</kbd></button>
        {nearest>=0&&!openItem&&<button type="button" className="world-inspect" onClick={()=>engine.current?.inspect()}>Inspect {exhibits[nearest].place} <kbd>E</kbd></button>}
        {!openItem&&<>
          <button type="button" className="touch-joystick" aria-label="Drag joystick to move"
            onPointerDown={startStick} onPointerMove={moveStick} onPointerUp={endStick} onPointerCancel={endStick} onLostPointerCapture={endStick}><span aria-hidden="true" /></button>
          <div className="touch-actions" aria-label="Touch item controls">
            <button type="button" onClick={()=>activateSlot()}>{selected===0?'PDF':'Use'}</button>
            {nearest>=0&&exhibits[nearest].href?
              <a href={exhibits[nearest].href!} target="_blank" rel="noopener noreferrer" onClick={()=>punch(nearest)}>Punch ↗</a>
              :<button type="button" onClick={()=>{engine.current?.punch();if(nearest>=0)showExhibit(nearest)}}>{nearest>=0?'Inspect':'Punch'}</button>}
          </div>
        </>}
      </div>}
      <span className="world-mode">{mode==='three'?'REAL-TIME 3D':mode==='atlas'?'ATLAS MODE':'VOXEL ATLAS'}</span>
      {openItem&&<div className="world-exhibit" role="dialog" aria-labelledby="guest-hologram-title">
        <button className="exhibit-close" type="button" aria-label="Close exhibit" onClick={closeExhibit} ref={close}>×</button>
        <p className="exhibit-index">{openItem.sigil} / {openItem.place}</p><h2 id="guest-hologram-title">{openItem.title}</h2><p>{openItem.detail}</p>
        {openItem.href&&<div className="exhibit-links"><a className="holo-button" data-hit={hit===opened} href={openItem.href} target="_blank" rel="noopener noreferrer" onClick={()=>punch(opened)}>Punch hologram ↗</a><a href={'#'+openItem.id} onClick={()=>direct(opened)}>View case study ↓</a></div>}
        {openItem.id==='about'&&<div className="exhibit-links"><p>I’m Bhoomik, a CSE student in Jaipur. I build local AI tools and software that helps people review evidence and stay in charge of automated decisions.</p><a href="#about" onClick={()=>direct(opened)}>Read the full bio ↓</a></div>}
        {openItem.id==='recognition'&&<><ul className="exhibit-awards">{realmAwards.map(a=><li key={a.title}><span aria-hidden="true">★</span><div><strong>{a.title}</strong><small>{a.mark}</small></div></li>)}</ul>
          <h3>Project shelf</h3><p className="shelf-hint">Punch a plaque to open its GitHub project.</p>
          <ul className="exhibit-shelf">{hallShelf.map(a=><li key={a.title}><a href={a.href} target="_blank" rel="noopener noreferrer" onClick={()=>punch(opened)}>{a.title} ↗</a><small>{a.detail}</small></li>)}</ul>
        </>}
      </div>}
    </div>
    <div className="world-console">
      <a className="resume-trigger" ref={download} href={publicResume} download="BhoomikSevta_Resume.pdf" aria-hidden="true" tabIndex={-1}>Download PDF</a>
      <div className="world-inventory" aria-label="Project hotbar">
        {slots.map((l,i)=><a key={l.title} className="world-slot" data-open={l.stop<0?'resume':exhibits[l.stop].id}
          data-selected={playing&&selected===i} href={l.href} download={l.stop<0?'BhoomikSevta_Resume.pdf':undefined}
          aria-current={playing&&selected===i?'true':undefined} onClick={event=>{if(playing){event.preventDefault();select(i)}else if(l.stop>=0)direct(l.stop)}}
          onContextMenu={event=>{if(playing){event.preventDefault();activateSlot(i)}}} style={{'--slot-ink':l.color} as React.CSSProperties}>
          <small aria-hidden="true">{i+1}</small><span aria-hidden="true">{l.sigil}</span><strong>{l.title}</strong>{l.stop>=0&&visited.includes(exhibits[l.stop].id)&&<i aria-label="Discovered">✓</i>}
        </a>)}
      </div>
      <div className="world-status"><span aria-live="polite">{hint}</span><span>{found}/4 builds found</span><button aria-expanded={showGuide} type="button" onClick={()=>setShowGuide(!showGuide)}>Controls <span aria-hidden="true">{showGuide?'−':'+'}</span></button></div>
      {playing&&<div className="world-use"><p>Equipped: <strong>{slots[selected].title}</strong><span> · Right-click or <kbd>F</kbd></span></p><button type="button" onClick={()=>activateSlot()}>{selected===0?'Download PDF ↓':'Use item ↗'}</button></div>}
      {showGuide&&<p className="world-guide">Walk with WASD or arrow keys. On touch, drag the joystick or tap the ground. Select a hotbar slot with a click or <kbd>1</kbd>–<kbd>7</kbd>. Right-click, press <kbd>F</kbd>, or tap Use to activate it. At a landmark, press <kbd>E</kbd> or tap Inspect. Left-click its hologram or tap Punch to open the repo. <kbd>Esc</kbd> exits.</p>}
    </div>
  </section>;
}
