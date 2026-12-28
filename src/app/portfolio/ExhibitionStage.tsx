'use client';
import {useEffect,useRef,useState} from 'react';
import type * as THREE from 'three';

type Selection = {id:string; name:string; media:string; color:string; type:string};
export default function ExhibitionStage({projects}:{projects:Selection[]}){
 const [selected,setSelected]=useState(0);
 const [ready,setReady]=useState(false);
 const canvasHost=useRef<HTMLDivElement>(null);
 const controls=useRef<{select:(p:Selection)=>void}|null>(null);
 const project=projects[selected];
 useEffect(()=>{controls.current?.select(project)},[project]);
 useEffect(()=>{
  const host=canvasHost.current;if(!host)return;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let dispose=()=>{};let cancelled=false;
  if(reduced.matches)return;
  import('three').then(T=>{
   if(cancelled)return;
   try{
    const renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});
    renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.6));
    renderer.outputColorSpace=T.SRGBColorSpace;
    renderer.setClearColor(0x000000,0);
    host.appendChild(renderer.domElement);
    const scene=new T.Scene();
    const camera=new T.PerspectiveCamera(36,1,0.1,60);camera.position.set(0,2.4,8.9);camera.lookAt(0,0.55,0);
    scene.add(new T.AmbientLight(0xffffff,2.2));
    const key=new T.DirectionalLight(0xffefdf,3.2);key.position.set(-3,5,5);scene.add(key);
    const rim=new T.DirectionalLight(0xa9b5ff,1.7);rim.position.set(5,2,-4);scene.add(rim);
    const group=new T.Group();scene.add(group);
    const material=(c:number)=>new T.MeshStandardMaterial({color:c,roughness:.43,metalness:.26});
    const makeBox=(w:number,h:number,d:number,x:number,y:number,z:number,mat:THREE.Material)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);group.add(m);return m};
    const dark=material(0x26282b), metal=material(0x6e7377), accent=material(0xe3fb78);
    const frame=makeBox(4.25,2.78,.2,0,.92,0,dark);
    frame.rotation.z=0;
    const screenMaterial=new T.MeshBasicMaterial({color:0xf5f4ee});
    const screen=new T.Mesh(new T.PlaneGeometry(3.96,2.475),screenMaterial);screen.position.set(0,.95,.112);group.add(screen);
    makeBox(.9,.065,.048,0,-.365,.115,accent);
    makeBox(.37,.66,.24,0,-.78,-.04,metal);
    makeBox(2.2,.14,1.45,0,-1.12,.12,dark);
    const plinth=new T.Mesh(new T.CylinderGeometry(2.15,2.34,.23,48),material(0x30353b));plinth.position.set(0,-1.32,.04);scene.add(plinth);
    const ring=new T.Mesh(new T.TorusGeometry(2.13,.022,8,96),new T.MeshBasicMaterial({color:0xd5f46e}));ring.rotation.x=Math.PI/2;ring.position.y=-1.19;scene.add(ring);
    const grid=new T.GridHelper(10,20,0x444950,0x373c45);grid.position.y=-1.45;scene.add(grid);
    let targetX=0,targetY=-.27,texture:THREE.Texture|null=null,token=0,visible=true,raf=0;
    const loader=new T.TextureLoader();
    controls.current={select(p){const n=++token;loader.load(p.media,t=>{if(cancelled||n!==token){t.dispose();return;}texture?.dispose();texture=t;t.colorSpace=T.SRGBColorSpace;t.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());screenMaterial.map=t;screenMaterial.needsUpdate=true;accent.color.set(p.color);setReady(true)},undefined,()=>{setReady(false)});}};
    controls.current.select(projects[0]);
    const resize=()=>{const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;camera.aspect=w/h;camera.position.z=w/h<1.16?10.5:8.9;camera.updateProjectionMatrix();renderer.setSize(w,h,false)};
    const ro=new ResizeObserver(resize);ro.observe(host);resize();
    const io=new IntersectionObserver(e=>{visible=e[0].isIntersecting;if(visible&&!raf)raf=requestAnimationFrame(tick);else if(!visible&&raf){cancelAnimationFrame(raf);raf=0}});io.observe(host);
    const pointer=(e:PointerEvent)=>{const r=host.getBoundingClientRect();targetY=-.26+(e.clientX-r.left-r.width/2)/r.width*.55;targetX=(e.clientY-r.top-r.height/2)/r.height*.14};
    const reset=()=>{targetX=0;targetY=-.26};
    host.addEventListener('pointermove',pointer);host.addEventListener('pointerleave',reset);
    group.rotation.y=-.26;
    function tick(){raf=0;if(cancelled||!visible)return;group.rotation.x+=(targetX-group.rotation.x)*.065;group.rotation.y+=(targetY-group.rotation.y)*.065;renderer.render(scene,camera);raf=requestAnimationFrame(tick)}
    tick();
    dispose=()=>{cancelled=true;ro.disconnect();io.disconnect();cancelAnimationFrame(raf);host.removeEventListener('pointermove',pointer);host.removeEventListener('pointerleave',reset);scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();const m=Array.isArray(o.material)?o.material:[o.material];m.forEach(x=>x.dispose())}});texture?.dispose();renderer.dispose();renderer.domElement.remove();controls.current=null};
   }catch{setReady(false)}
  }).catch(()=>setReady(false));
  return()=>{cancelled=true;dispose()};
 },[projects]);
 return <div className="ex-stage">
  <div className="ex-stage-top"><span><i/> THE WORKBENCH</span><span>FIG. {String(selected+1).padStart(2,'0')} / {String(projects.length).padStart(2,'0')}</span></div>
  <div className="ex-object" aria-hidden="true"><div className={'ex-stage-fallback'+(ready?' is-hidden':'')}><div className="ex-monitor"><img src={project.media} alt=""/></div><div className="ex-stand"/></div><div ref={canvasHost} className="ex-canvas"/></div>
  <div className="ex-stage-bottom"><div><small>{project.type}</small><a href={'#'+project.id}>{project.name} <svg className="ex-arrow" aria-hidden="true" width="15" height="15" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.7"><path d="M4 12 12 4M5 4h7v7"/></svg></a></div><div className="ex-stage-buttons" aria-label="Select project">{projects.map((p,i)=><button key={p.id} type="button" aria-label={'Display '+p.name} aria-pressed={selected===i} onClick={()=>{setSelected(i)}}>{String(i+1).padStart(2,'0')}</button>)}</div></div>
 </div>
}
