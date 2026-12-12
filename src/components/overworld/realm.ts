import * as T from 'three';

export const marks = [
  { id:'drishti', name:'Drishti', place:'Observatory', x:-8, z:-5, y:6.1, sigil:'◇', color:'#f8c881' },
  { id:'guard', name:'GuardSaaB', place:'Gatehouse', x:7, z:-6, y:5.8, sigil:'▣', color:'#93dbd0' },
  { id:'kurumi', name:'KURUMI', place:'Workshop', x:-7, z:7, y:5.0, sigil:'✦', color:'#d2aaf7' },
  { id:'ibvap', name:'IBVAP', place:'Archive', x:7, z:6, y:5.9, sigil:'≡', color:'#f2a79d' },
  { id:'recognition', name:'Trophy Hall', place:'Trophy Hall', x:0, z:-11.25, y:5.1, sigil:'★', color:'#ffe097' },
  { id:'about', name:'About', place:'Builder’s Cabin', x:0, z:10.5, y:5.4, sigil:'◉', color:'#fce7b1' },
] as const;

type Cube = {x:number;y:number;z:number;w:number;h:number;d:number;mat:string};
const clamp = (n:number,a:number,b:number) => Math.max(a,Math.min(n,b));
const noise = (x:number,z:number) => ((Math.imul(1779033703,x+601)^Math.imul(277803737,z+307))>>>0)%989/989;

export function createRealm(host:HTMLElement, status:{
  position:(points:{x:number;y:number;visible:boolean}[])=>void;
  nearest:(idx:number)=>void;
  entered:(idx:number)=>void;
  unavailable:()=>void;
}) {
  const renderer = new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio,1.55));
  renderer.setClearColor(0x000000,0);
  renderer.outputColorSpace=T.SRGBColorSpace;
  renderer.domElement.setAttribute('aria-hidden','true');
  host.appendChild(renderer.domElement);
  const lost=(event:Event)=>{event.preventDefault(); status.unavailable();};
  renderer.domElement.addEventListener('webglcontextlost',lost);
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-20,20,20,-20,.1,160);
  const hemi = new T.HemisphereLight('#ffe0b9','#655097',2.05);
  const sun=new T.DirectionalLight('#ffd6a3',2.25); sun.position.set(-20,21,10);
  const rim=new T.DirectionalLight('#9a9be5',1.12);rim.position.set(8,12,-16);
  scene.add(hemi,sun,rim);
  const basic = new Set(['#ffd480','#a7fff0','#eaabff','#ffac9a','#f1c472','#d485c2','#7bcac5','#fff2bc']);
  const softClouds = new Set(['#ffcab5','#ffd7af','#e79bb6','#bda7dc']);
  const cubes:Cube[]=[];
  const box=(x:number,y:number,z:number,w:number,h:number,d:number,mat:string)=>cubes.push({x,y,z,w,h,d,mat});
  const block=(x:number,y:number,z:number,mat:string)=>box(x,y,z,1,1,1,mat);
  const mat=(choices:string[],t:number)=>choices[Math.floor(t*choices.length)]!;
  const cells=new Set<string>();
  const inside=(x:number,z:number)=>cells.has(Math.round(x)+':'+Math.round(z));
  const wood='#8b5038', timber='#503542', oak='#a16347', brass='#e6a265', stone='#87929c', stoneDark='#50566b', cream='#ddc796';
  const grass=['#5d8a5b','#67935f','#6c9b61','#71995e','#5b865e','#7c9d68'];
  const soils=['#786253','#644c49','#77595b','#8b6659','#4f4455','#5c4c52'];
  const road=(x:number,z:number)=>Math.abs(x)<1.7||Math.abs(z)<1.55||
    (Math.abs(z+5)<1.5&&x>-9&&x<8)||
    (Math.abs(z-6)<1.35&&x>-8&&x<8)||
    ((Math.abs(x+7)<1.7||Math.abs(x-7)<1.6)&&Math.abs(z)<8);
  for(let z=-14;z<=14;z++) for(let x=-15;x<=15;x++){
    const t=noise(x,z), r=Math.abs(x/16.1)**2.45+Math.abs(z/14.5)**2.4;
    if(r>0.96+t*.115)continue;
    cells.add(x+':'+z);
    const top=road(x,z)?mat(['#bb9e69','#ae925f','#c2a97b','#bea371'],t):mat(grass,t);
    box(x,-.42,z,.998,.82,.998,top);
    let depth=Math.floor((1-Math.min(r,1))*4.5+1.05+t*2.1);
    while(depth>0){block(x,-depth-.31,z,mat(soils,noise(x+depth*41,z-depth*15)));depth--}
    if(!road(x,z)&&t>.936&&r>.73){box(x,.13,z,.13,.25,.13,'#426c58');box(x,.29,z,.20,.117,.20,t>.97?'#eaabff':'#ffd480')}
    if(!road(x,z)&&t>.99)box(x,.19,z,.42,.38,.42,'#6d777a');
  }
  // Exaggerated block-built silhouettes: observatory, gatehouse, workshop, archive.
  const window=(x:number,y:number,z:number,col:string)=>box(x,y,z,.53,.64,.07,col);
  function foundation(x:number,z:number,w:number,d:number){
    box(x,.19,z,w+.45,.38,d+.45,stoneDark);box(x,.43,z,w,.18,d,stone);
    for(let i=-3;i<=3;i++) for(let j=0;j<4;j++) if((i+j)%2===0) box(x+i*.63,.437,z+j*.51-1.0,.56,.012,.46,'#a19da1');
  }
  function lantern(x:number,y:number,z:number,c='#ffd480'){
    box(x,y+.06,z,.32,.12,.32,timber);box(x,y-.28,z,.36,.10,.36,timber);
    box(x,y-.11,z,.24,.29,.24,c);
  }
  function tree(x:number,z:number,kind=0){
    const l=kind?['#85678a','#a4779c','#bd8aa8','#cca2ae']:['#437762','#48896a','#5c9b72','#74a879'];
    box(x,1.0,z,.41,2,.39,kind?'#6d4f58':wood);
    for(let i=0;i<13;i++){const t=noise(i+x*8,z),q=noise(i*11,x+z), v=noise(i+81,z*13);box(x+(t-.5)*2.4,1.72+v*1.55,z+(q-.5)*2.0,.68+t*.35,.72+q*.38,.75+v*.22,mat(l,t))}
  }
  function pathLight(x:number,z:number){
    box(x,.55,z,.15,1.1,.15,timber);
    box(x,1.08,z,.46,.083,.18,timber);
    lantern(x+.19,1.05,z);
  }

  // Observatory: white stone tower over a gilded stepped dome.
  {
    const x=-8,z=-5;
    foundation(x,z,4.15,4.2);box(x,1.6,z,3.5,2.3,3.5,'#c7bab4');box(x,2.44,z,3.72,.24,3.72,stone);
    for(const sx of [-1.39,1.39])for(const sz of [-1.4,1.4])box(x+sx,1.61,z+sz,.32,2.24,.32,'#9a939b');
    box(x,1.19,z+1.79,.68,1.25,.08,'#584956');[x-.93,x+.93].forEach(i=>window(i,1.86,z+1.79,'#ffd480'));
    for(let i=0;i<4;i++)box(x,2.85+i*.36,z,3.83-i*.75,.39,3.83-i*.75,mat(['#bd7257','#d49367','#d8a26d','#eead70'],i/4));
    box(x,4.01,z,.82,.35,.92,'#d49367');box(x,4.46,z,.16,.64,.16,brass);
    box(x-.26,4.55,z-.32,.61,.16,.83,'#556786');box(x-.56,4.65,z-.69,.41,.33,.44,'#9fb4cc');
    lantern(x-1.32,1.01,z+2.19);lantern(x+1.32,1.01,z+2.19);
  }
  // Gatehouse: monumental arch with turquoise lintel.
  {
    const x=7,z=-6;
    foundation(x,z,5,3.85);
    for(const side of [-1,1]){
      const px=x+side*1.64;
      box(px,1.55,z,1.25,2.65,2.35,stoneDark);
      for(let j=1;j<=4;j++)box(px,.64+j*.48,z,.04+1.27,.12,2.43,stone);
      box(px,3.02,z,1.63,.34,2.7,stone);
      for(const zz of [-.95,0,.95])box(px,3.42,z+zz,.52,.55,.57,'#a7b1a6');
      lantern(px,.97,z+1.44,'#a7fff0');
    }
    box(x,2.68,z,3.9,.53,2.38,'#779397');
    box(x,2.68,z+1.19,1.93,.33,.076,'#a7fff0');
    for(const dx of [-.89,0,.89])box(x+dx,3.05,z+.96,.44,.27,.46,'#4b6d77');
    box(x,3.86,z, .19,1.58,.19,timber);
    box(x+.42,4.31,z,.85,.56,.094,'#7bcac5');
  }
  // Workshop: low timber frontage and high plum gable.
  {
    const x=-7,z=7;
    foundation(x,z,4.2,3.1);box(x,1.38,z,3.85,1.74,2.64,oak);
    for(const xx of [-1.74,1.74])for(const zz of [-1.2,1.2])box(x+xx,1.45,z+zz,.23,1.92,.23,timber);
    box(x,1.03,z-1.35,.69,1.18,.085,'#51394e');window(x-.96,1.54,z-1.35,'#eaabff');window(x+1.02,1.54,z-1.35,'#ffd480');
    for(let i=0;i<4;i++)box(x,2.37+i*.22,z,4.31-i*.90,.25,3.44,mat(['#6d4a72','#8b6089','#a579aa','#bd85aa'],i/4));
    box(x+.94,3.02,z+.80,.48,.8,.48,'#81606e');
    box(x+.94,3.45,z+.8,.57,.12,.57,'#4f3c58');
    box(x+2.28,.29,z-1.2,.51,.58,.55,wood);box(x+2.29,.31,z-.58,.61,.62,.57,oak);
    lantern(x-1.63,.95,z-1.66,'#eaabff');lantern(x+1.63,.95,z-1.66);
  }
  // Archive: terracotta stacks, pillars, and a shelf behind the entry.
  {
    const x=7,z=6;
    foundation(x,z,4.02,3.75);
    box(x,1.45,z+.30,3.57,1.95,2.64,'#c29a85');
    for(const side of [-1.43,1.43]){box(x+side,1.45,z-1.41,.31,2.28,.35,cream);box(x+side,2.48,z-1.41,.53,.17,.48,'#b49079')}
    box(x,1.36,z-1.027,1.24,1.68,.08,'#6e484d');
    for(const dy of [.90,1.28,1.65])for(let k=0;k<4;k++)box(x-.46+k*.31,dy,z-1.08,.175,.25,.125,mat(['#f2c594','#dd927e','#deabb5','#e3a479'],noise(k,Math.round(dy*10))));
    box(x,2.65,z,4.12,.28,3.83,'#a16c69');
    box(x,2.97,z+.34,3.69,.41,2.78,'#b08080');
    box(x+.91,3.57,z+.46,1.22,.87,1.12,'#bf988d');box(x+.91,4.12,z+.46,1.59,.31,1.51,'#9e6a71');
    box(x+.91,4.42,z+.39,.94,.31,.95,'#bd7f84');
    lantern(x-1.23,1.45,z-1.51,'#ffac9a');lantern(x+1.25,1.45,z-1.51);
  }
  // A walk-up trophy hall with three glazed cases and a separate builder cabin.
  {
    const z=-11.20;
    foundation(0,z,5.15,3.38);
    box(0,1.60,z-1.27,4.75,2.24,.38,'#876556');
    for(const x of [-2.23,2.23]){
      box(x,1.52,z,.38,2.34,2.95,'#9a7163');
      box(x,1.58,z+1.44,.45,2.38,.45,timber);
      lantern(x,1.9,z+1.72);
    }
    // Pavilion-inspired open colonnade, built from our own geometry.
    for(const x of [-1.30,1.30]){box(x,1.40,z+1.47,.16,1.91,.17,oak);box(x,.58,z+1.47,.29,.20,.27,stone)}
    box(0,2.65,z,5.02,.35,3.43,timber);
    for(let i=0;i<4;i++)box(0,2.96+i*.22,z,5.33-i*.92,.26,3.76,mat(['#593d55','#795570','#916980','#9f7087'],i/4));
    const y=1.2;
    for(const x of [-1.47,0,1.47]){
      box(x,.66,z-1.0,1.15,.39,.91,'#705063');
      box(x,y,z-1.17,.79,.74,.20,'#896a79');
      box(x,.96,z-.74,.87,.09,.56,timber);
      box(x,1.43,z-.74,.87,.08,.56,timber);
      box(x-.42,y,z-.74,.065,.48,.53,timber);box(x+.42,y,z-.74,.065,.48,.53,timber);
      box(x,1.10,z-.69,.45,.14,.36,brass);
      box(x,1.27,z-.69,.37,.18,.35,'#f1c472');
      box(x,1.19,z-.42,.79,.39,.032,'#9ad9d8');
    }
    box(0,2.73,z+1.86,1.31,.43,.074,timber);
    box(0,2.73,z+1.91,.22,.22,.031,'#f1c472');
  }
  {
    // Builder’s Cabin: an original small-scale take on the Aspen A-Frame silhouette.
    const x=0,z=10.25;
    foundation(x,z,3.18,3.63);
    box(x,1.47,z-1.24,3.03,1.96,.38,oak);
    for(const side of [-1,1]){
      box(x+side*1.38,1.28,z,.34,1.66,2.72,wood);
      box(x+side*1.33,1.51,z+1.45,.30,2.11,.34,timber);
      lantern(x+side*1.31,1.78,z+1.68);
      box(x+side*.77,1.40,z+1.40,.97,1.49,.035,'#9ad9d8');
    }
    box(x,2.28,z+1.43,2.81,.13,.15,timber);
    box(x,1.23,z+1.40,.07,1.44,.12,timber);
    box(x,2.50,z+1.39,1.44,.45,.043,'#9ad9d8');
    box(x,2.82,z+1.42,.81,.22,.045,'#9ad9d8');
    box(x-.58,.73,z+.53,1.15,.34,.58,oak);
    box(x+.78,.99,z+.01,.29,.78,.41,'#6c5369');
    for(let i=0;i<8;i++){
      const shade=mat(['#4d4559','#5c5367','#67596f','#725e72'],i/8);
      box(x,2.18+i*.28,z,3.98-i*.44,.305,3.84,shade);
    }
    box(x,4.20,z,.16,.24,3.84,timber);
    box(x+1.12,.55,z+1.70,.61,.22,.58,'#767360');
  }
  {
    for(let i=0;i<8;i++){const a=i*Math.PI/4;box(Math.cos(a)*.59,.14,3.1+Math.sin(a)*.59,.32,.26,.32,stoneDark)}
    box(0,.24,3.1,.36,.45,.35,'#ee965b');box(0,.44,3.1,.23,.49,.23,'#fff2bc');
    for(const sign of [-1,1]){box(sign*1.48,.28,3.1,.40,.47,1.32,wood);box(sign*1.49,.52,3.1,.50,.11,1.45,oak)}
  }

  for(const [x,z,k] of [[-12,-3,0],[-12,-7,1],[11,-7,1],[11,-2,0],[-12,5,0],[-10,10,1],[11,5,1],[11,9,0],[-4,-10,1],[4,-11,0],[-6,11,0],[5,12,1],[-1,12,0],[-11,0,0],[12,1,1]])tree(x,z,k);
  for(const [x,z] of [[-2.1,-2.5],[2.0,-3.0],[-2.0,-7.0],[2.0,-9.0],[-4.1,1.75],[4,1.76],[-4.3,-2.0],[4.1,-2.3],[-2.0,7.3],[2.1,8.4]])pathLight(x,z);
  // Low-poly drifting cloud banks, staggered under the island.
  for(const [x,y,z,p] of [[-17,-5,4,0],[-12,-7,14,1],[18,-7,-8,1],[20,-5,8,0],[4,-8,18,0],[-19,-5,-12,0],[8,-6,-17,1],[-18,-9,10,1],[23,-8,0,1],[-9,-10,-19,1]]){
    const col=p?'#bda7dc':'#ffd7af';
    for(let i=0;i<5;i++){const v=noise(i+x,z);box(x+i*.64-1.36,y+v*1.14,z+(v-.5)*2,2.8+v*1.8,.62+v*.64,1.45+v*.89,col)}
  }

  const cube=new T.BoxGeometry(1,1,1), dummy=new T.Object3D();
  // Original Kenney Voxel Pack tiles (CC0), served from this static site only.
  const tileLoader=new T.TextureLoader();
  const textureSets=new Map<string,T.Texture>();
  let redrawTextures=()=>{};
  const tile=(kind:string)=>{
    const cached=textureSets.get(kind);if(cached)return cached;
    const tex=tileLoader.load('/portfolio-website/overworld-textures/'+kind+'.png',()=>redrawTextures(),undefined,()=>{});
    tex.colorSpace=T.SRGBColorSpace;tex.magFilter=T.NearestFilter;tex.minFilter=T.NearestMipmapNearestFilter;
    textureSets.set(kind,tex);return tex;
  };
  const tileFor=(b:Cube)=>{
    const col=b.mat,size=Math.max(b.w,b.h,b.d);
    if(grass.includes(col))return 'grass';
    if(soils.includes(col))return 'dirt';
    if((col===stone||col===stoneDark)&&size<2.9)return 'stone';
    if((col===wood||col===oak)&&size<4.0)return 'wood';
    return '';
  };
  const paperLight=new T.Color('#fff4df');
  const materials:T.Material[]=[];
  const batches=new Map<string,Cube[]>();
  for(const b of cubes){
    const key=b.mat+'|'+tileFor(b);
    if(!batches.has(key))batches.set(key,[]);
    batches.get(key)!.push(b);
  }
  for(const [key, group] of batches){
    const [col,kind]=key.split('|');
    const m=col==='#9ad9d8'?new T.MeshBasicMaterial({color:col,transparent:true,opacity:.27,depthWrite:false}):softClouds.has(col)?new T.MeshBasicMaterial({color:col,transparent:true,opacity:.50,depthWrite:false}):basic.has(col)?new T.MeshBasicMaterial({color:col}):new T.MeshLambertMaterial(kind?{color:new T.Color(col).lerp(paperLight,kind==='grass'?.48:.58),map:tile(kind)}:{color:col});
    materials.push(m);
    const inst=new T.InstancedMesh(cube,m,group.length);
    group.forEach((b,i)=>{dummy.position.set(b.x,b.y,b.z);dummy.scale.set(b.w,b.h,b.d);dummy.updateMatrix();inst.setMatrixAt(i,dummy.matrix)});
    scene.add(inst);
  }

  const avatar=new T.Group(), legs:T.Group[]=[];
  const hand=new T.Group();hand.position.set(.43,1.23,0);avatar.add(hand);
  function avatarPart(parent:T.Group,x:number,y:number,z:number,w:number,h:number,d:number,col:string){
    const m=new T.MeshLambertMaterial({color:col});materials.push(m);
    const a=new T.Mesh(cube,m);a.position.set(x,y,z);a.scale.set(w,h,d);parent.add(a);
  }
  avatarPart(avatar,0,1.00,0,.66,.61,.45,'#6a9ebc');avatarPart(avatar,0,1.61,0,.52,.52,.49,'#ecb08a');
  avatarPart(avatar,0,1.91,-.01,.56,.13,.52,'#583e4f');avatarPart(avatar,-.119,1.65,.253,.056,.06,.021,'#47374c');avatarPart(avatar,.119,1.65,.253,.056,.06,.021,'#47374c');
  for(const side of [-1,1]){
    const leg=new T.Group();legs.push(leg);avatar.add(leg);leg.position.set(side*.18,.69,0);
    avatarPart(leg,0,-.26,0,.26,.55,.37,'#5a5679');avatarPart(leg,0,-.55,.04,.32,.16,.45,'#3e394c');
    if(side<0)avatarPart(avatar,side*.43,.99,0,.17,.56,.32,'#8ab5c6');
    else avatarPart(hand,0,-.24,0,.17,.56,.32,'#8ab5c6');
  }
  avatar.position.set(0,0,4.0);scene.add(avatar);
  const sparkMat=new T.MeshBasicMaterial({color:'#ffd480'});materials.push(sparkMat);
  const sparks = new T.InstancedMesh(cube,sparkMat,25);scene.add(sparks);
  const temp = new T.Vector3();
  const ray=new T.Raycaster(), ground=new T.Plane(new T.Vector3(0,1,0),0), ndc=new T.Vector2();
  const target=new T.Vector3(), aim=new T.Vector3(), eye=new T.Vector3();
  const keys=new Set<string>();
  let ax=0,az=0;
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let goal:T.Vector3|null=null, playing=false, frame=0, width=0,height=0, last=0, oldNearest=-3, visible=true, ready=false;
  let night=false, currentNight=0, yaw=.43, lastLabels=0, punchedAt=0;
  redrawTextures=()=>{ready=false};
  const endMap=new Map([['w','up'],['arrowup','up'],['s','down'],['arrowdown','down'],['a','left'],['arrowleft','left'],['d','right'],['arrowright','right']]);
  const walk=(x:number,z:number)=>inside(x,z)&&!marks.slice(0,4).some((m,i)=>Math.abs(x-m.x)<(i===1?2.4:1.9)&&Math.abs(z-m.z)<1.52)&&!(Math.abs(x)<.8&&Math.abs(z-3.1)<.75);
  const updateCamera=(time:number,dt:number)=>{
    const a=playing?.52: .46+(reduced.matches?0:Math.sin(time*.00024)*.16);
    yaw+= (a-yaw)*Math.min(1,dt*3);
    const portrait=width/height<1.16;
    const w=playing?22:(portrait?36:40);
    const hh=playing?15:(portrait?27:31);
    const half=Math.max(hh/2,w*height/Math.max(width,1)/2);
    camera.left=-half*width/Math.max(height,1);camera.right=-camera.left;camera.bottom=-half;camera.top=half;camera.updateProjectionMatrix();
    target.set(playing?avatar.position.x*0.58:0,playing?.15:-1.45,playing?avatar.position.z*.64:0);
    aim.lerp(target,dt*Math.min(10,1/Math.max(dt,.001)));
    eye.set(aim.x+Math.sin(yaw)*38,aim.y+30,aim.z+Math.cos(yaw)*38);
    camera.position.copy(eye);camera.lookAt(aim);camera.updateMatrixWorld();
  };
  const tick=(time:number)=>{
    frame=requestAnimationFrame(tick);
    if(!visible||document.hidden||width===0||height===0)return;
    if(reduced.matches&&!playing&&ready&&Math.abs(currentNight-(night?1:0))<.015)return;
    if(time-last<28)return;
    const dt=Math.min(.045,last?(time-last)/1000:.016);last=time;
    let vx=ax,vz=az;
    for(const k of keys){if(k==='up')vz--;else if(k==='down')vz++;else if(k==='left')vx--;else if(k==='right')vx++}
    if(vx||vz){goal=null;const x=vx*Math.cos(yaw)+vz*Math.sin(yaw),z=-vx*Math.sin(yaw)+vz*Math.cos(yaw);vx=x;vz=z}
    if(playing&&goal){
      const dx=goal.x-avatar.position.x,dz=goal.z-avatar.position.z;
      if(Math.hypot(dx,dz)<.24)goal=null;else{vx=dx;vz=dz}
    }
    const len=Math.hypot(vx,vz);
    if(playing&&len){
      const throttle=keys.size||goal?1:Math.min(1,len);
      const dx=vx/len*dt*6*throttle,dz=vz/len*dt*6*throttle;let moved=false;
      if(walk(avatar.position.x+dx,avatar.position.z)){avatar.position.x+=dx;moved=true}
      if(walk(avatar.position.x,avatar.position.z+dz)){avatar.position.z+=dz;moved=true}
      if(!moved)goal=null;
      avatar.rotation.y=Math.atan2(vx,vz);
      legs.forEach((leg,i)=>leg.rotation.x=Math.sin(time*.013+i*Math.PI)*.40);
    } else legs.forEach(leg=>leg.rotation.x=0);
    let nearest=-1,dist=3.95;
    if(playing)marks.forEach((m,i)=>{const d=Math.hypot(m.x-avatar.position.x,m.z-avatar.position.z);if(d<dist){nearest=i;dist=d}});
    if(oldNearest!==nearest){status.nearest(nearest);oldNearest=nearest}
    currentNight+=(Number(night)-currentNight)*Math.min(1,dt*2.1);
    hemi.intensity=2.05-currentNight*.9;sun.intensity=2.25-currentNight*1.8;rim.intensity=1.12+currentNight*.2;
    avatar.visible=playing;
    const punchT=(time-punchedAt)/300;hand.rotation.x=punchedAt&&punchT<1?-Math.sin(punchT*Math.PI)*1.67:0;
    updateCamera(time,dt);
    if(!reduced.matches||!ready) {
      for(let i=0;i<25;i++){
        const p=(time*(.00021+i%3*.00009)+i*.161)%1;
        const n=noise(i,12),q=noise(i,40);
        dummy.position.set((n-.5)*(i<10?1.31:25)+(i<10?.63*(p-.5):0),.38+p*(i<10?2.65:4.2),i<10?3.1+(q-.5)*.86:(q-.5)*23);
        dummy.scale.setScalar((i<10?.095:.067)*(1-.58*p));dummy.updateMatrix();sparks.setMatrixAt(i,dummy.matrix);
      }
      sparks.instanceMatrix.needsUpdate=true;
    }
    renderer.render(scene,camera);ready=true;
    if(time-lastLabels>52||!lastLabels){
      status.position(marks.map(m=>{
        temp.set(m.x,m.y,m.z).project(camera);
        return {x:(temp.x+1)*50,y:(1-temp.y)*50,visible:temp.x>-.87&&temp.x<.87&&temp.y>-.8&&temp.y<.83};
      }));
      lastLabels=time;
    }
  };
  const resize=new ResizeObserver(()=>{width=host.clientWidth;height=host.clientHeight;renderer.setSize(width,height,false);ready=false});
  resize.observe(host);
  const observer=new IntersectionObserver(entries=>{visible=entries[0]?.isIntersecting??true;last=0;ready=false},{rootMargin:'100px'});observer.observe(host);
  frame=requestAnimationFrame(tick);
  return {
    play(active:boolean){playing=active;keys.clear();goal=null;ax=az=0;ready=false},
    key(k:string,on:boolean){const direction=endMap.get(k);if(!direction)return false;if(on)keys.add(direction);else keys.delete(direction);return true},
    clear(){keys.clear();goal=null;ax=az=0},
    axis(x:number,z:number){ax=x;az=z;if(x||z)goal=null},
    inspect(){if(oldNearest>=0)status.entered(oldNearest)},
    punch(){punchedAt=performance.now()},
    jump(idx:number){
      const m=marks[idx];if(!m)return;
      avatar.position.set(m.x,0,m.z+(m.z>0?-2.35:2.35));ax=az=0;goal=null;ready=false;
    },
    groundClick(clientX:number,clientY:number){
      if(!playing)return;
      const rect=renderer.domElement.getBoundingClientRect();
      ndc.set((clientX-rect.left)/rect.width*2-1,-((clientY-rect.top)/rect.height)*2+1);
      ray.setFromCamera(ndc,camera);
      const point=ray.ray.intersectPlane(ground,new T.Vector3());
      if(point&&inside(point.x,point.z)){
        point.x=clamp(point.x,-14,14);point.z=clamp(point.z,-13,13);
        goal=point;
      }
    },
    night(on:boolean){night=on;ready=false},
    shutdown(){cancelAnimationFrame(frame);observer.disconnect();resize.disconnect();cube.dispose();textureSets.forEach(tex=>tex.dispose());materials.forEach(m=>m.dispose());renderer.domElement.removeEventListener('webglcontextlost',lost);renderer.dispose();renderer.domElement.remove()},
  };
}
