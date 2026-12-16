import * as T from 'three';
import { spots, type WorldId } from './data';
import {createDefaultPlayerSkin, createFirstPersonArm, createPlayerRig, disposePlayerModel, loadPlayerSkin, playerSkinDataUrl, readPlayerSkin, type PlayerSkin, type SkinModel} from './playerSkin';
import {createChunkWorld,BEDROCK_ID,isPlantBlock,isSolidBlock,WORLD_MIN_Y,WORLD_MAX_Y,type ChunkWorld,type BlockId} from './chunkWorld';
import {streamWilds} from './chunkStream';
import {crouchingHeight,moveSwimming,moveWild,overlapsWild,recoverWild,standingHeight,submergedAt,sweepHeight} from './wildPhysics';
import {createWildDaylight} from './wildDaylight';
import {createWildMobs} from './wildMobs';
import {createRedstoneWorld,redstoneDemoSeed} from './redstoneWorld';
import {createRedstoneView} from './redstoneView';
import {redstoneKind,type RedFacing} from './redstone';
import type {ContainerView} from './ContainerInventory';
import {adhesiveBlock,blockInfo,coreExtras,type BuildingBlock} from './creativePalette';
import type {VenueBuild} from './venue';
import {cabinScene} from './homeBuild';
import {atlasHeight,atlasWidth,blockPackUrl,terrainTiles,textureLocations} from './blockPack';

const base='/portfolio-website';
const rand=(x:number,z:number)=>{const a=Math.sin(x*127.1+z*311.7)*43758.5453;return a-Math.floor(a)};
export type Engine = ReturnType<typeof boot>;
type View = WorldId|'menu'|'studio';
export type PlayerView=0|1|2;
export type MenuMotionMode = 'system'|'on'|'off';
export type SceneBuild=VenueBuild;
const skinKey='bixpurr-player-skin-v1';
export function boot(host:HTMLElement, aimed:(index:number)=>void, lost:()=>void, onSwim:(wet:boolean)=>void, onWildLabel:(label:string)=>void, onFlight:(flying:boolean)=>void) {
  const r=new T.WebGLRenderer({antialias:false,powerPreference:'low-power'});
  r.setPixelRatio(Math.min(devicePixelRatio,1.35));r.outputColorSpace=T.SRGBColorSpace;
  host.appendChild(r.domElement);
  const contextLost=(e:Event)=>{e.preventDefault();lost()};
  r.domElement.addEventListener('webglcontextlost',contextLost);
  const camera=new T.PerspectiveCamera(99,1,.06,125);
  const handCamera=new T.PerspectiveCamera(53,1,.02,6);
  const handScene=new T.Scene();
  handScene.add(new T.HemisphereLight('#fff7e5','#7c83a6',2.5));
  const arm=new T.Group();arm.rotation.set(-.63,-.18,-.38);handScene.add(arm);
  let skin=createDefaultPlayerSkin();
  let hand=createFirstPersonArm(skin),rig=createPlayerRig(skin),portrait=createPlayerRig(skin);
  arm.add(hand);
  const portraitScene=new T.Scene(),portraitCam=new T.PerspectiveCamera(33,1,.02,20);
  portraitScene.add(portrait.group,new T.HemisphereLight('#fff8eb','#8c92b6',2.35));
  const portraitKey=new T.DirectionalLight('#fff2c5',1.15);portraitKey.position.set(-3,5,4);portraitScene.add(portraitKey);
  portraitCam.position.set(0,1.25,4.0);portraitCam.lookAt(0,.98,0);
  let portraitRenderer:T.WebGLRenderer|null=null,portraitHost:HTMLElement|null=null,portraitYaw=-.28;
  let skinRevision=0, stopped=false;
  function replaceSkin(next:PlayerSkin){
    arm.remove(hand);rig.group.removeFromParent();portrait.group.removeFromParent();
    [hand,rig.group,portrait.group].forEach(disposePlayerModel);skin.texture.dispose();skin=next;
    hand=createFirstPersonArm(skin);arm.add(hand);
    rig=createPlayerRig(skin);scene.add(rig.group);rig.group.visible=false;
    portrait=createPlayerRig(skin);portraitScene.add(portrait.group);
  }
  const boxgeo=new T.BoxGeometry(1,1,1);
  const plantGeo=new T.BufferGeometry();
  const edge=.34;
  plantGeo.setAttribute('position',new T.Float32BufferAttribute([
     -edge,-.5,-edge, edge,-.5,edge, edge,.5,edge, -edge,.5,-edge,
     edge,-.5,-edge, -edge,-.5,edge, -edge,.5,edge, edge,.5,-edge,
  ],3));
  plantGeo.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,1,1,0,1,0,0,1,0,1,1,0,1],2));
  plantGeo.setIndex([0,1,2,0,2,3,4,5,6,4,6,7]);plantGeo.computeVertexNormals();
  const mats:Record<string,T.MeshLambertMaterial>={};
  const texs:T.Texture[]=[];
  const colors:Record<string,string>={grass:'#9dba68',dirt:'#c8b39f',path:'#f0c59a',stone:'#d6d5dc',stone2:'#a2a7bb',clay:'#c97b59',planks:'#e8c49f',wood:'#c2a088',dark:'#846e69',yellow:'#ffe566',orange:'#ff9e45',red:'#e56743',leaf:'#a4bd72',sand:'#e1ca99',snow:'#fafbff',water:'#478fa6',wool:'#38547a',gold:'#ffca61',cyan:'#20ddd9',glass:'#addef1',cloud:'#ffffff',ember:'#d23229',purple:'#694c89'};
  const cc:Record<string,string>={grass:'grass',dirt:'dirt',path:'path',stone:'brick',stone2:'stone',clay:'dirt',planks:'oak',wood:'bark',dark:'oak',orange:'leaves',yellow:'leaves',red:'leaves',leaf:'leaves',snow:'snow'};
  const loader=new T.TextureLoader();
  const names=['grass','dirt','path','brick','stone','oak','bark','leaves','snow'];
  names.forEach(name=>{const map=loader.load(base+'/folio/tiles/'+name+'.png');map.colorSpace=T.SRGBColorSpace;map.magFilter=T.NearestFilter;map.minFilter=T.NearestMipmapNearestFilter;texs.push(map);});
  for(const [name,color] of Object.entries(colors)){
    const common=cc[name];let map=common?texs[names.indexOf(common)]:null;
    if(!common&&['yellow','orange','red','leaf','wool','purple'].includes(name)){
      const canvas=document.createElement('canvas');canvas.width=canvas.height=16;
      const ctx=canvas.getContext('2d')!;ctx.fillStyle='#fff';ctx.fillRect(0,0,16,16);
      for(let y=0;y<16;y++)for(let x=0;x<16;x++){ctx.fillStyle='rgba(0,0,0,'+(rand(x+y+7,y)*.29)+')';ctx.fillRect(x,y,1,1)}
      map=new T.CanvasTexture(canvas);map.magFilter=T.NearestFilter;texs.push(map);
    }
    mats[name]=new T.MeshLambertMaterial({color,map,alphaTest:common==='leaves'?.48:0,transparent:name==='glass',opacity:name==='glass'?.48:1,emissive:['gold','cyan','ember'].includes(name)?color:'#000',emissiveIntensity:name==='gold'?.50:.32, depthWrite:name!=='glass'});
  }
  const pack=loader.load(blockPackUrl);
  pack.colorSpace=T.SRGBColorSpace;pack.magFilter=pack.minFilter=T.NearestFilter;pack.generateMipmaps=false;texs.push(pack);
  function packMat(key:string,id:string){
    const box=textureLocations[id];
    if(!box)return mats[key]??mats.stone2;
    const map=pack.clone();map.offset.set((box[0]+.05)/atlasWidth,(atlasHeight-box[1]-15.95)/atlasHeight);map.repeat.set(15.9/atlasWidth,15.9/atlasHeight);map.needsUpdate=true;texs.push(map);
    const plant=key.startsWith('plant:'),flame=id==='folio_lantern_panel'||id==='redstone_lamp_on';
    const glass=id.includes('glass'),leaf=id.includes('leaves')&&!id.startsWith('folio_'),water=key==='wildWater';
    const tint=id==='grass_block_top'?'#9bbf6f':plant&&id.includes('grass')?'#8cae60':water?'#80b9df':'#fff';
    return mats[key]=new T.MeshLambertMaterial({map,transparent:glass||water,opacity:glass?.57:water?.73:1,depthWrite:!glass&&!water,alphaTest:leaf||plant?.42:0,side:plant?T.DoubleSide:T.FrontSide,color:tint,
      emissive:flame?'#ffcb82':'#000',emissiveMap:flame?map:null,emissiveIntensity:flame?.68:0});
  }
  const adventureMats:Record<string,string>={spruce:'spruce_planks',spruceBark:'spruce_log',poplar:'poplar_log',cobble:'cobblestone',deepslate:'deepslate_bricks',greenGlass:'green_stained_glass',flowerBlue:'cornflower',cutFresh:'cut_copper',cutExposed:'exposed_cut_copper',cutWeathered:'weathered_cut_copper',cutOxidized:'oxidized_cut_copper',chiselFresh:'chiseled_copper',chiselExposed:'exposed_chiseled_copper',chiselWeathered:'weathered_chiseled_copper',chiselOxidized:'oxidized_chiseled_copper'};
  for(const [k,v] of Object.entries(adventureMats))packMat(k,v);
  const materialFor=(key:string)=>mats[key]??(key.includes(':')?packMat(key,key.slice(key.indexOf(':')+1)):mats.stone2);
  mats.fixtureChain=new T.MeshLambertMaterial({color:'#475362'});
  const grassGeo=boxgeo.clone(),grassUv=grassGeo.getAttribute('uv');
  // All six faces sample the atlas in a single instanced draw.
  for(const [face,id] of ['folio_grass_side','folio_grass_side','folio_grass_top','dirt','folio_grass_side','folio_grass_side'].entries()){
    const [tx,ty]=textureLocations[id];
    for(let j=0;j<4;j++){
      const i=face*4+j,u=grassUv.getX(i),v=grassUv.getY(i);
      grassUv.setXY(i,(tx+.05+u*15.9)/atlasWidth,(atlasHeight-ty-15.95+v*15.9)/atlasHeight);
    }
  }
  grassUv.needsUpdate=true;grassGeo.clearGroups();
  mats['surface:grass']=new T.MeshLambertMaterial({map:pack});
  let scene=new T.Scene(), view:View='menu', active=false,automationLive=false, selected=-1,last=0,raf=0,menuElapsed=0;
  let yaw=0,pitch=.035,x=0,z=1.8,feet=0,velocity=0,stride=0,attack=-1000,axis=[0,0],eyeY=1.67;
  let swimming=false,waterClock=0,waterTool=false,baseFov=99,wTap=-Infinity,sprinting=false;
  let flying=false, jumpTap=-Infinity;
  let wildMobs:ReturnType<typeof createWildMobs>|null=null;
  let wildSky:ReturnType<typeof createWildDaylight>|null=null,dayClock=0,wildLabel='';
  let sun:T.DirectionalLight,ambient:T.HemisphereLight;
  const dayAnchor=new T.Vector3();
  let mode:PlayerView=0, seed='Wildermere', build:SceneBuild|null=null;
  type Circuit=ReturnType<typeof createRedstoneWorld>;
  const wildSaves=new Map<string,{world:ChunkWorld;circuit:Circuit}>();
  let circuit:Circuit|null=null,redView:ReturnType<typeof createRedstoneView>|null=null,redClock=0,redRevision=-1;
  const aimRay=new T.Vector3();
  let audio:AudioContext|null=null,daylightPower=15,wasBell=false;
  function enableNotes(){
    if(typeof AudioContext==='undefined')return;
    try{audio??=new AudioContext();if(audio.state==='suspended')void audio.resume().catch(()=>{});}catch{}
  }
  function playCircuitNote(note:number,nx:number,ny:number,nz:number,bell=false){
    if(!audio||audio.state!=='running')return;
    const distance=Math.hypot(nx-x,ny-feet,nz-z);
    if(distance>24)return;
    const oscillator=audio.createOscillator(),gain=audio.createGain(),start=audio.currentTime;
    oscillator.type=bell?'sine':'triangle';oscillator.frequency.value=185*2**(note/12);
    gain.gain.setValueAtTime(.19*(1-distance/25),start);
    gain.gain.exponentialRampToValueAtTime(.0001,start+(bell?.72:.22));
    oscillator.connect(gain);gain.connect(audio.destination);
    oscillator.start(start);oscillator.stop(start+(bell?.75:.24));
    oscillator.onended=()=>{oscillator.disconnect();gain.disconnect()};
  }
  function pointerFacing():RedFacing{
    sight.getWorldDirection(aimRay);
    return Math.abs(aimRay.x)>Math.abs(aimRay.z)?aimRay.x<0?'west':'east':aimRay.z<0?'north':'south';
  }
  function reach(includeWater=false){
    if(!wild||!active||mode===2)return null;
    sight.getWorldDirection(sightDirection);
    return wild.hitTest(sight.position,sightDirection,5.5,includeWater);
  }
  const wildMaterials:Record<string,T.Material>={};
  let wild:ChunkWorld|null=null,stream:ReturnType<typeof streamWilds>|null=null;
  const outlineBox=new T.BoxGeometry(1.008,1.008,1.008),outlineEdges=new T.EdgesGeometry(outlineBox);outlineBox.dispose();
  const selectOutline=new T.LineSegments(outlineEdges,new T.LineBasicMaterial({color:'#181820',transparent:true,opacity:.84}));
  selectOutline.visible=false;
  const sightDirection=new T.Vector3();
  const tintFog=new T.Color(),darkFog=new T.Color('#253044'),waterFog=new T.Color('#245974');
  let fogLevel=0,waterFogLevel=0;
  const diagnostics=(view:View)=>{r.domElement.dataset.realm=view;if(!stream){delete r.domElement.dataset.chunks;delete r.domElement.dataset.editedChunks;delete r.domElement.dataset.phase;delete r.domElement.dataset.mobs;delete r.domElement.dataset.biome;delete r.domElement.dataset.water;delete r.domElement.dataset.redLit;delete r.domElement.dataset.redSignal;delete r.domElement.dataset.height}};

  const sight=new T.PerspectiveCamera();
  const offset=new T.Vector3(),focus=new T.Vector3(),q=new T.Euler(0,0,0,'YXZ');
  let cabin:ReturnType<typeof cabinScene>|null=null;
  let bounds:{x:number;z:number;w:number;d:number}[]=[], targets:T.Object3D[]=[];
  const transient:T.Material[]=[];const labels:T.Texture[]=[];
  const exhibitHit=new T.MeshBasicMaterial({visible:false});
  const keys=new Set<string>(), ray=new T.Raycaster(), facing=new T.Vector2(), temp=new T.Object3D();
  let menuMotion:MenuMotionMode='system';
  const motionPreference=window.matchMedia('(prefers-reduced-motion: reduce)');
  function setFlying(next:boolean){
    if(flying===next)return;
    flying=next;velocity=0;jumpTap=-Infinity;onFlight(next);
  }
  function setJump(down:boolean){
    if(!down){keys.delete(' ');return;}
    if(!active||keys.has(' '))return;
    keys.add(' ');
    if(wild){
      const now=performance.now();
      if(now-jumpTap<=300)setFlying(!flying);
      else jumpTap=now;
    }
  }
  function compose(next:View){
    setFlying(false);jumpTap=-Infinity;
    redView?.dispose();redView=null;circuit=null;redClock=0;redRevision=-1;daylightPower=15;wasBell=false;
    wildMobs?.dispose();wildMobs=null;wildSky?.dispose();wildSky=null;
    stream?.dispose();stream=null;wild=null;cabin=null;selectOutline.visible=false;fogLevel=waterFogLevel=0;diagnostics(next);
    wTap=-Infinity;sprinting=false;dayClock=0;waterClock=0;if(wildLabel){wildLabel='';onWildLabel('');}
    if(swimming){swimming=false;onSwim(false)}
    scene.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose()});
    transient.splice(0).forEach(m=>m.dispose());labels.splice(0).forEach(t=>t.dispose());
    scene=new T.Scene();view=next;if(next==='menu')menuElapsed=0;bounds=[];targets=[];selected=-2;x=0;z=1.8;yaw=0;pitch=.035;feet=velocity=stride=0;eyeY=1.67;attack=-1000;scene.add(rig.group);rig.group.visible=false;
    const lab=next==='lab', cave=lab&&!build, hall=next==='trophy'&&!build;
    const sky=lab?'#192234':hall?'#819cb5':'#81b2ef';
    scene.background=new T.Color(sky);scene.fog=new T.Fog(sky,cave?12:next==='wilds'?24:28,cave?45:next==='wilds'?36:69);
    sun=new T.DirectionalLight(cave?'#a5b5e2':'#fff0cc',1.62);sun.position.set(-10,24,14);
    ambient=new T.HemisphereLight(cave?'#c0bde6':'#f5f4eb',cave?'#585072':'#94856f',cave?1.18:1.7);
    scene.add(sun,ambient);
    const groups:Record<string,T.Matrix4[]>={};
    const b=(material:string,bx:number,by:number,bz:number,w=1,h=1,d=1,solid=false)=>{
      temp.position.set(bx,by,bz);temp.scale.set(w,h,d);temp.updateMatrix();
      (groups[material]??=[]).push(temp.matrix.clone());if(solid)bounds.push({x:bx,z:bz,w,d});
    };
    const tree=(tx:number,tz:number,y:number,s:number,col:string)=>{
      for(let h=0;h<s;h++)b('wood',tx,y+h+.5,tz,1,1,1,h<2);
      for(let dy=-2;dy<=1;dy++)for(let ix=-2;ix<=2;ix++)for(let iz=-2;iz<=2;iz++){
        if(Math.abs(ix)+Math.abs(iz)+Math.max(0,dy)>3+rand(tx+ix*4,tz+iz*4))continue;
        b(rand(tx+ix,tz+iz)>.84?'leaf':col,tx+ix,y+s+dy+.5,tz+iz);
      }
    };
    if(build){
      cabin=cabinScene(build.structure,b);
      const {width,length,cx,cz}=cabin;
      const spawn=build.spawn??{x:cx,y:1,z:length+2,yaw:0};
      x=spawn.x-cx;z=spawn.z-cz;feet=spawn.y;eyeY=feet+1.67;yaw=spawn.yaw??0;
      const border=build.border??8;
      for(let bz=-cz-border-3;bz<length-cz+border+3;bz++)for(let bx=-cx-border-3;bx<width-cx+border+3;bx++){
        if(bx>=-cx&&bx<width-cx&&bz>=-cz&&bz<length-cz){b('pack:dirt',bx,-.5,bz);continue}
        b('surface:grass',bx,.5,bz);
        if(next==='home'&&rand(bx,bz)>.998&&(Math.abs(bx)>cx+5||bz<-cz-3))tree(bx,bz,1,4+Math.floor(rand(bz,bx)*3),['leaf','orange','yellow','red'][Math.floor(rand(bz,bx)*4)]);
      }
    }else if(next==='wilds'){
      let save=wildSaves.get(seed);
      if(!save){
        const world=createChunkWorld(seed,coreExtras);
        const simulation=createRedstoneWorld(world,(x,z)=>{if(wild===world)stream?.mark(x,z);},n=>playCircuitNote(n.note,n.x,n.y,n.z),n=>{playCircuitNote(13,n.x,n.y,n.z,true);playCircuitNote(25,n.x,n.y,n.z,true);});
        save={world,circuit:simulation};wildSaves.set(seed,save);
        if(seed.toLowerCase()===redstoneDemoSeed.toLowerCase())simulation.demo();
      }
      wild=save.world;circuit=save.circuit;
      redView=createRedstoneView(pack);scene.add(redView.group);
      if(!Object.keys(wildMaterials).length){
        for(const [k,v] of Object.entries(terrainTiles))wildMaterials[k]=materialFor('pack:'+v);
        wildMaterials['world:atlas']=mats['world:atlas']=new T.MeshLambertMaterial({map:pack,vertexColors:true});
        wildMaterials['world:plants']=mats['world:plants']=new T.MeshLambertMaterial({map:pack,vertexColors:true,alphaTest:.42,side:T.DoubleSide});
        const water=packMat('wildWater',terrainTiles.wildWater);
        wildMaterials.wildWater=water;
        for(const b of coreExtras)if(!b.material.startsWith('red:'))wildMaterials[b.material]=materialFor(b.material);
      }
      stream=streamWilds(wild,wildMaterials,motionPreference.matches&&innerWidth<650||matchMedia('(pointer:coarse)').matches?2:3);
      x=wild.spawn.x;z=wild.spawn.z;feet=wild.spawn.y;eyeY=feet+1.67;
      stream.focus(x,z);stream.renderNext();scene.add(stream.group,selectOutline);
      wildSky=createWildDaylight();scene.add(wildSky.group);
      wildMobs=createWildMobs(wild,base+'/folio/mobs-ppf.20261212.png',matchMedia('(pointer:coarse)').matches);scene.add(wildMobs.group);
    }else for(let iz=-38;iz<=(next==='menu'?30:16);iz++)for(let ix=-27;ix<=27;ix++){
      const grass=rand(ix,iz);const path=Math.abs(ix)<2&&iz>-30;
      const height= cave?.0 : Math.max(0,Math.floor((Math.abs(ix)-9)*(.2+Math.sin(iz*.16)*.09)));
      const pond=next==='menu'&&((ix-12)/5.5)**2+((iz-10)/6.8)**2<1.0;
      const rim=next==='menu'&&((ix-12)/6.5)**2+((iz-10)/7.8)**2<1.0;
      const tile=pond?'water':rim?'sand':cave?(path?'stone':'stone2'):path?'path':hall?(grass>.74?'stone':'snow'):grass>.89?'dirt':'grass';
      b(tile,ix,(pond?0:height)-.5,iz);if(height&&!pond)b(cave?'stone2':'dirt',ix,(height-1)/2-.5,iz,1,height,1);
      if(!path&&!rim&&Math.abs(ix)>6&&grass>.979&&(iz<8||next==='menu')&&!hall)tree(ix,iz,height,3+Math.floor(rand(iz,ix)*4),cave?'purple':['orange','yellow','red','leaf'][Math.floor(rand(iz,ix)*4)]);
      if(!hall&&!cave&&!path&&!rim&&grass>.933)b(grass>.97?'orange':'leaf',ix,height+.11,iz,.23,.22,.28);
    }
    if(!lab&&next!=='wilds'){
      b('gold',-29,21,-66,5.8,5.8,.8);
      for(let i=0;i<18;i++){const px=rand(i,23)*129-65,pz=-rand(i+8,10)*82; b('cloud',px,16+rand(i,18)*6,pz,5+rand(i,82)*9,.32,2+rand(i,7)*4)}
    }
    const lamp=(bx:number,bz:number)=>{b('wood',bx,.84,bz,.28,1.68,.28,true);b('gold',bx,1.79,bz,.39,.48,.39);b('dark',bx,2.07,bz,.48,.11,.48);};
    if(next==='menu'){
      [[-5,-3,5,'red'],[7,-7,5,'yellow'],[-8,-12,6,'orange'],[6,-2,4,'orange'],[9,-15,7,'red']].forEach(([tx,tz,s,col])=>tree(Number(tx),Number(tz),0,Number(s),String(col)));
      b('stone',0,.08,-11,9,.16,9);b('planks',0,.23,-11,8.8,.2,8.8);
      for(let iz=-15;iz<=-7;iz++){
        const edge=iz===-15||iz===-7;
        for(const ix of [-4,4])for(let y=0;y<3;y++){
          const window=y===1&&iz%3!==0;
          b(window?'glass':iz%4===0?'wood':'planks',ix,.5+y,iz,1,1,1,y===0);
        }
        if(edge)for(let ix=-3;ix<=3;ix++)for(let y=0;y<3;y++){
          if(iz===-7&&Math.abs(ix)<2)continue;
          b(y===1?'glass':ix%3?'planks':'wood',ix,.5+y,iz,1,1,1,y===0);
        }
      }
      for(let layer=0;layer<=5;layer++)for(const side of [-1,1])for(let iz=-16;iz<=-6;iz++){
        if(layer===5&&side===1)continue;
        b(layer%2?'dark':'wood',side*(5-layer),3+layer*.75,iz,1,.87,1);
      }
      for(let ix=-3;ix<=3;ix++){
        const height=2.52+(4-Math.abs(ix))*.75;
        const span=height-2.58;
        b(Math.abs(ix)<=1?'glass':'planks',ix,2.58+span/2,-7,.94,span,.14);
        b('planks',ix,2.58+span/2,-15,.96,span,.15);
      }
      for(let i=0;i<26;i++){
        const px=(i%2===0?-1:1)*(2.5+rand(i,4)*2.6),pz=1-rand(i,12)*7;
        b(i%4===0?'yellow':i%3===0?'leaf':'orange',px,.10,pz,.14+rand(i,5)*.29,.20,.19+rand(i,8)*.25);
      }
      for(let iz=-15;iz<-11;iz++)for(const ix of [-3,3])b('planks',ix,.65,iz,1,1,1,true);
      [[-2,0],[2,-4],[-3,-6],[3,-6]].forEach(([px,pz])=>lamp(px,pz));
    }
    if(next==='menu'){
      // Give every part of the title panorama a recognizable silhouette.
      for(const [tx,tz,h,c] of [[0,13,6,'yellow'],[-5,11,5,'orange'],[5,17,7,'red'],[-3,21,7,'leaf'],[8,21,5,'yellow'],[-12,5,6,'red'],[7,8,4,'leaf'],[-19,-1,7,'yellow']] as const)tree(tx,tz,0,h,c);
      for(const side of [-1,1]){
        for(let h=0;h<4;h++)b(h%3===0?'stone':'stone2',-12,h+.5,8+side*2);
        b('gold',-11.43,2.7,8+side*2,.26,.43,.32);
      }
      for(let i=-2;i<=2;i++)b('stone',-12,4.5,8+i);
      for(let i=0;i<=5;i++)b('planks',5.5+i*.55,.22,9,1,.21,2.2);
      for(const p of [[3,8],[6,7],[4,13],[-7,7],[-7,10],[1,12]] as const)lamp(p[0],p[1]);
      for(let i=0;i<10;i++){
        const dx=9+rand(i,15)*7,dz=7+rand(i,20)*6;
        b('leaf',dx,.015,dz,.34,.025,.34);
      }
    }
    if(hall){
      for(let iz=-30;iz<=-14;iz++){
        b('stone',0,.05,iz,10,.1,1);
        b('wool',0,.11,iz,2.3,.06,1);
        for(const side of [-1,1]){
          if(iz%4===0){for(let y=0;y<6;y++)b(y%5===0?'stone2':'stone',side*5,.5+y,iz,1,1,1,y===0);b('gold',side*4,2.2,iz,.42,.43,.42)}
          else for(let y=0;y<4;y++)b(y===2?'glass':'stone2',side*5,.5+y,iz,1,1,1,y===0);
        }
        for(let ix=-5;ix<=5;ix++)b(ix%2===0?'stone':'stone2',ix,6+Math.max(0,4-Math.abs(ix))*.35,iz);
      }
      for(let ix=-4;ix<=4;ix++)for(let y=0;y<5;y++)b(y===2?'glass':'stone',ix,.5+y,-30,1,1,1,y===0);
      for(let i=4;i<=13;i++){lamp(i%2===0?-2:2,-i);}
      for(let i=0;i<10;i++){const tx=(i%2===0?-1:1)*(8+rand(i,6)*8),tz=-7-i*2;tree(Math.round(tx),tz,1,4,i%2?'leaf':'red')}
    }
    if(cave){
      for(let i=0;i<28;i++){
        const tx=(i%2===0?-1:1)*(5+Math.floor(rand(i,8)*5)),tz=-i;
        for(let y=0;y<4+rand(i,2)*4;y++)b(y===2?'purple':'stone2',tx,y+.5,tz,1,1,1,y===0);
        if(i%3===0){b('ember',tx*.7,1,tz,.38,.65,.38);b('stone',tx*.7,.4,tz,.7,.7,.7);}
      }
      for(let iz=-33;iz<1;iz++)for(let ix=-10;ix<=10;ix++)b('stone2',ix,6+Math.floor(rand(ix,iz)*2),iz);
      for(let j=-24;j<0;j+=3)for(const bx of [-2,2])b('cyan',bx,.02,j,.27,.05,2.5);
    }
    const exhibits=build?.exhibits??(next==='menu'||next==='studio'?[]:spots[next]);
    for(const [i,s] of exhibits.entries()){
      const y=s.y??0;
      if(!build){
        b('stone',s.x,y+.44,s.z,.96,.86,.96,true);
        b('gold',s.x,y+.91,s.z,1.06,.12,1.06);
      }
      b(s.icon==='trophy'?'gold':'cyan',s.x,y+1.33,s.z,.43,.55,.34);
      const hotspot=new T.Mesh(boxgeo,exhibitHit);hotspot.position.set(s.x,y+1.39,s.z);hotspot.scale.set(.86,.84,.86);hotspot.userData.index=i;scene.add(hotspot);targets.push(hotspot);
      const image=document.createElement('canvas');image.width=512;image.height=80;
      const ctx=image.getContext('2d')!;ctx.fillStyle='rgba(13,15,18,.88)';ctx.fillRect(1,1,510,78);ctx.strokeStyle=s.color;ctx.lineWidth=4;ctx.strokeRect(2,2,508,76);ctx.fillStyle=s.color;ctx.font='bold 34px FolioPixel, monospace';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(s.title,256,42,483);
      const map=new T.CanvasTexture(image);map.colorSpace=T.SRGBColorSpace;map.magFilter=T.NearestFilter;labels.push(map);
      const m=new T.SpriteMaterial({map,fog:false});transient.push(m);const label=new T.Sprite(m);label.position.set(s.x,y+1.99,s.z);label.scale.set(2.75,.43,1);label.userData.index=i;scene.add(label);targets.push(label);
    }
    for(const [key,matrices] of Object.entries(groups)){
      const mesh=new T.InstancedMesh(key.startsWith('plant:')?plantGeo:key==='surface:grass'?grassGeo:boxgeo,materialFor(key),matrices.length);
      matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();scene.add(mesh);
    }
  }
  compose('menu');
  const resize=new ResizeObserver(()=>{const w=host.clientWidth,h=host.clientHeight||1;r.setSize(w,h,false);camera.aspect=handCamera.aspect=w/h;camera.updateProjectionMatrix();handCamera.updateProjectionMatrix()});resize.observe(host);
  const groundedAt=(bx:number,bz:number,maximum=Infinity)=>{
    if(cabin){const {cx,cz,width,length}=cabin;const y=cabin.floor(bx,bz,maximum);return (bx< -cx-.5||bz< -cz-.5||bx>=width-cx-.5||bz>=length-cz-.5)&&maximum>=1?Math.max(1,y):y;}
    if(wild){
      const ix=Math.round(bx),iz=Math.round(bz);
      const start=Math.floor(Math.min(WORLD_MAX_Y,maximum-.0001));
      for(let by=start;by>=WORLD_MIN_Y;by--)if(isSolidBlock(wild.getBlock(ix,by,iz)))return by+1;
      return WORLD_MIN_Y;
    }
    return 0;
  };
  const clips=(bx:number,bz:number,y:number,height=1.76,radius=.217)=>{
    if(cabin)return cabin.collision(bx,y,bz,radius,height);
    if(!wild)return false;
    for(const xx of new Set([Math.round(bx-radius),Math.round(bx+radius)]))for(const zz of new Set([Math.round(bz-radius),Math.round(bz+radius)])){
      for(let yy=Math.floor(y+.005); yy<y+height-.005; yy++)if(isSolidBlock(wild.getBlock(xx,yy,zz)))return true;
    }
    return false;
  };
  const blocksBody=(x:number,z:number,y:number)=>clips(x,z,y);
  const canWalk=(bx:number,bz:number)=>{
    if(cabin){
      const {cx,cz,width,length}=cabin;
      const pad=build?.border??8;const inside=bx>-cx-pad&&bx<width-cx+pad&&bz>-cz-pad&&bz<length-cz+pad;
      const higher=cabin.floor(bx,bz,feet+.58);
      return inside&&(!cabin.collision(bx,feet,bz)||higher>feet+.02&&!cabin.collision(bx,higher,bz));
    }
    return Math.abs(bx)<8.8&&bz>-29.1&&bz<12&&!bounds.some(v=>Math.abs(bx-v.x)<v.w*.5+.22&&Math.abs(bz-v.z)<v.d*.5+.22);
  };
  const draw=(time:number)=>{
    raf=requestAnimationFrame(draw);if(document.hidden||time-last<23)return;const elapsed=last?(time-last)/1000:.02,dt=Math.min(.05,elapsed);last=time;
    const reduce=motionPreference.matches;
    if(view==='menu'){
      camera.fov=73;camera.updateProjectionMatrix();
      const reducingMotion=menuMotion==='off'||(menuMotion==='system'&&reduce);
      if(!reducingMotion)menuElapsed+=dt;
      const heading=.138+menuElapsed*(2*Math.PI/78);
      camera.position.set(1.8,3.6,5);
      camera.lookAt(1.8-Math.sin(heading)*18,2,5-Math.cos(heading)*18);
    }else{
      let moving=0;
      const wet=!!wild&&submergedAt(wild,{x,y:feet,z});
      let crouch=keys.has('shift')&&!wet&&!flying;
      if(wild&&!crouch)crouch=overlapsWild(wild,{x,y:feet,z})&&!overlapsWild(wild,{x,y:feet,z},crouchingHeight);
      const height=crouch?crouchingHeight:standingHeight;
      const targetFov=keys.has('c')?Math.max(13,baseFov/4):baseFov;
      const nextFov=reduce||Math.abs(camera.fov-targetFov)<.03?targetFov:T.MathUtils.damp(camera.fov,targetFov,18,dt);
      if(nextFov!==camera.fov){camera.fov=nextFov;camera.updateProjectionMatrix();}
      r.domElement.dataset.fov=camera.fov.toFixed(1);
      if(active){
        let side=axis[0]+Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'));
        let forward=-axis[1]+Number(keys.has('w')||keys.has('arrowup'))-Number(keys.has('s')||keys.has('arrowdown'));
        const norm=Math.max(1,Math.hypot(side,forward));side/=norm;forward/=norm;
        const running=sprinting&&forward>0&&!crouch&&(flying||!wet);
        r.domElement.dataset.gait=flying?'fly':wet?'swim':crouch?'crouch':running?'sprint':'walk';
        const groundAdhesive=wild&&!flying?adhesiveBlock(wild.getBlock(Math.round(x),Math.floor(feet-.025),Math.round(z))):null;
        const speed=(flying?(running?15:9.5):wet?(keys.has(' ')?3.2:2.65):crouch?1.9:running?6.7:4.35)*dt*(groundAdhesive==='honey'?.42:1);
        let dx=(side*Math.cos(yaw)-forward*Math.sin(yaw))*speed,dz=(-side*Math.sin(yaw)-forward*Math.cos(yaw))*speed;
        if(wild){
          const safe=recoverWild(wild,{x,y:feet,z},height);
          if(safe.y!==feet||safe.x!==x||safe.z!==z)velocity=0;
          x=safe.x;z=safe.z;feet=safe.y;
          if(flying){
            const climb=Number(keys.has(' '))-Number(keys.has('shift')||keys.has('swimdown'));
            const flat=moveWild(wild,safe,dx,dz,height);
            const vertical=sweepHeight(wild,flat,climb*5.6*dt,height);
            dx=flat.x-x;dz=flat.z-z;x=flat.x;z=flat.z;feet=vertical.y;
            if(climb<0&&vertical.hit)setFlying(false);
          }else if(wet&&submergedAt(wild,safe)){
            const next=moveSwimming(wild,safe,velocity,dx,dz,height,keys.has(' '),keys.has('shift')||keys.has('swimdown'),dt);
            dx=next.position.x-x;dz=next.position.z-z;x=next.position.x;z=next.position.z;
            feet=next.position.y;velocity=next.velocity;
          }else{
            const p=moveWild(wild,safe,dx,dz,height);
            dx=p.x-x;dz=p.z-z;x=p.x;z=p.z;
            const grounded=sweepHeight(wild,p,-.032,height);
            if(grounded.hit&&velocity<=0){p.y=grounded.y;velocity=keys.has(' ')?(groundAdhesive==='honey'?3.2:6.15):0;}
            else velocity-=14*dt;
            if(velocity<-.9&&!grounded.hit){
              const y=Math.floor(feet+.1);
              if([[.29,0],[-.29,0],[0,.29],[0,-.29]].some(([dx,dz])=>adhesiveBlock(wild!.getBlock(Math.round(x+dx),y,Math.round(z+dz)))==='honey'))velocity=-.9;
            }
            const next=sweepHeight(wild,p,velocity*dt,height);
            feet=next.y;
            if(next.hit){
              const land=adhesiveBlock(wild.getBlock(Math.round(x),Math.floor(feet-.02),Math.round(z)));
              velocity=land==='slime'&&!crouch&&velocity<-2?Math.min(9,-velocity*.82):0;
            }
          }
        }else{
          if(!canWalk(x+dx,z))dx=0;
          if(dx){x+=dx;feet=Math.max(feet,groundedAt(x,z,feet+(cabin?.58:1.001)))}
          if(!canWalk(x,z+dz))dz=0;
          if(dz){z+=dz;feet=Math.max(feet,groundedAt(x,z,feet+(cabin?.58:1.001)))}
        }
        moving=flying?0:Math.min(1,Math.hypot(dx,dz)/Math.max(speed,.0001));
        if(moving)stride+=dt*(wet?7:crouch?9:running?15:12);
        const inWater=!!wild&&!flying&&submergedAt(wild,{x,y:feet,z});
        if(inWater!==swimming){swimming=inWater;onSwim(inWater)}
        if(!wild){
          const g=groundedAt(x,z,feet+.025);
          if(feet<=g+.018&&velocity<=0){feet=g;velocity=keys.has(' ')?5.1:0;}
          const nextY=Math.max(g,feet+velocity*dt);
          if(nextY>feet&&blocksBody(x,z,nextY)){velocity=0;}else feet=nextY;
          if(feet>g+.01)velocity-=14*dt;
        }
        const desiredEye=feet+(crouch?1.30:1.64);
        eyeY=T.MathUtils.damp(eyeY,desiredEye,wild?24:32,dt);
        if(wild&&(eyeY>feet+height-.045||eyeY<feet+.45))eyeY=desiredEye;
      }
      if(wild&&stream){
        waterClock+=active?Math.min(elapsed,.25):0;
        stream.focus(x,z);
        if(waterClock>=.09){
          waterClock%=.09;
          const flooded=new Set<string>();
          wild.tickWater((wx,wz)=>{stream?.mark(wx,wz);flooded.add(wx+','+wz);});
          circuit?.washColumns(flooded);
        }
        if((active||automationLive)&&circuit){
          redClock+=Math.min(elapsed,.25);
          if(redClock>=.1){redClock%=.1;circuit.tick({x,y:feet,z},daylightPower);}
          if(redRevision!==circuit.revision()){
            redRevision=circuit.revision();redView?.dirty();
            let lit=0;for(const n of circuit.sim.nodes())if(n.kind==='lamp'&&n.active)lit++;
            r.domElement.dataset.redLit=String(lit);
          }
          const ringing=circuit.bellAnimation(time);
          if(ringing||wasBell)redView?.dirty();
          wasBell=ringing;redView?.sync(circuit.sim,x,z,circuit.isShownOn,n=>circuit?.bellAngle(n,time)??0,n=>circuit?.containers.at(n.x,n.y,n.z)?.facing==='down');
        }
        r.domElement.dataset.height=String(Math.floor(feet));
        stream.renderNext();
        r.domElement.dataset.water=swimming?'swimming':'dry';
        r.domElement.dataset.chunks=String(stream.visible());r.domElement.dataset.editedChunks=String(wild.editedChunks());
        const below=wild.surfaceAt(Math.round(x),Math.round(z))-eyeY;
        fogLevel=T.MathUtils.damp(fogLevel,T.MathUtils.clamp((below-2)/7,0,1),6,dt);
        if(active)dayClock+=Math.min(.25,elapsed);
        const sky=wildSky?.update(dayClock,dayAnchor.set(x,eyeY,z),sun,ambient);
        if(sky){r.domElement.dataset.phase=sky.phase;daylightPower=Math.round(sky.daylight*15);}
        tintFog.copy(sky?.sky??darkFog).lerp(darkFog,fogLevel*.9);
        if(active)wildMobs?.update(dt,x,z,feet);
        if(wildMobs)r.domElement.dataset.mobs=wildMobs.species().join(',');
        const biome=wild.biomeAt(Math.round(x),Math.round(z));
        r.domElement.dataset.biome=biome;
        const label=biome[0].toUpperCase()+biome.slice(1)+' · '+(sky?.phase??'Day');
        if(label!==wildLabel){wildLabel=label;onWildLabel(label);}
        const underwater=submergedAt(wild,{x,y:eyeY,z});
        waterFogLevel=T.MathUtils.damp(waterFogLevel,underwater?1:0,10,dt);
        tintFog.lerp(waterFog,waterFogLevel*.94);
        if(scene.fog instanceof T.Fog){scene.fog.color.copy(tintFog);scene.fog.near=T.MathUtils.lerp(24-fogLevel*17,1.2,waterFogLevel);scene.fog.far=T.MathUtils.lerp(42-fogLevel*15,14,waterFogLevel);}
        if(scene.background instanceof T.Color)scene.background.copy(tintFog);
        if(feet<WORLD_MIN_Y-4){const p=wild.spawn;x=p.x;z=p.z;feet=p.y;velocity=0;}
      }
      if(!active)delete r.domElement.dataset.gait;
      const walking=reduce?0:Math.sin(stride)*moving, bob=walking*.028;
      const t=Math.min(1,(time-attack)/310), hitSwing=reduce?0:Math.sin(t*Math.PI);
      rig.group.visible=mode!==0;
      rig.group.position.set(x,feet,z);rig.group.rotation.y=yaw+Math.PI;
      rig.head.rotation.x=-pitch;rig.body.rotation.x=crouch?.17:0;
      rig.rightArm.rotation.x=walking*.67-hitSwing*1.2;rig.leftArm.rotation.x=-walking*.67;
      rig.rightLeg.rotation.x=-walking*.71;rig.leftLeg.rotation.x=walking*.71;
      sight.position.set(x,eyeY+bob,z);sight.rotation.set(pitch,yaw,0,'YXZ');sight.updateMatrixWorld();
      camera.position.copy(sight.position);camera.rotation.copy(sight.rotation);
      if(mode){
        focus.set(x,eyeY-.18,z);q.set(pitch,yaw,0,'YXZ');
        offset.set(0,0,mode===1?3.2:-3.0).applyEuler(q);
        let factor=1;
        for(let step=.14;step<=1;step+=.09){
          const bx=focus.x+offset.x*step,bz=focus.z+offset.z*step,by=focus.y+offset.y*step;
          if(by<groundedAt(bx,bz,by+.04)||blocksBody(bx,bz,by-.6)||bounds.some(v=>Math.abs(bx-v.x)<v.w*.5&&Math.abs(bz-v.z)<v.d*.5)){
            factor=Math.max(.17,step-.09);break;
          }
        }
        camera.position.copy(focus).addScaledVector(offset,factor);camera.lookAt(focus);
      }
      camera.updateMatrixWorld();
      if(wild&&active&&mode!==2){
        sight.getWorldDirection(sightDirection);
        const hit=wild.hitTest(sight.position,sightDirection,5.5,waterTool);
        const pointed=hit&&circuit?.sim.at(hit.hit.x,hit.hit.y,hit.hit.z);
        if(pointed)r.domElement.dataset.redSignal=String(pointed.power);else delete r.domElement.dataset.redSignal;
        selectOutline.visible=!!hit;
        if(hit)selectOutline.position.set(hit.hit.x,hit.hit.y+.5,hit.hit.z);
      }else selectOutline.visible=false;
      if(active){
        sight.fov=camera.fov;sight.aspect=camera.aspect;sight.updateProjectionMatrix();
        ray.setFromCamera(facing,sight);
        const hit=mode===2?undefined:ray.intersectObjects(targets).find(o=>{
          if(o.distance>9.5)return false;
          if(cabin)for(let d=.16;d<o.distance-.12;d+=.14){
            const bx=ray.ray.origin.x+ray.ray.direction.x*d,by=ray.ray.origin.y+ray.ray.direction.y*d,bz=ray.ray.origin.z+ray.ray.direction.z*d;
            if(cabin.blocksRay(bx,by,bz))return false;
          }
          return true;
        });
        const index=hit?.object.userData.index??-1;if(index!==selected){selected=index;aimed(index)}
      }
    }
    r.autoClear=true;r.render(scene,camera);
    if(view!=='menu'&&mode===0){
      const t=Math.min(1,(time-attack)/310);const swing=motionPreference.matches?0:Math.sin(t*Math.PI);
      const armBob=active&&!motionPreference.matches&&(axis.some(Boolean)||['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright'].some(k=>keys.has(k)))?Math.sin(stride)*.02:0;
      arm.position.set(Math.min(.74,.64*handCamera.aspect)-swing*Math.min(.42,.38*handCamera.aspect),-.645+swing*.2+armBob,-1.44-swing*.35);
      arm.rotation.set(.43+swing*.64,.34+swing*.28,-.18-swing*.24);
      r.autoClear=false;r.clearDepth();r.render(handScene,handCamera);
    }
    if(portraitRenderer&&portraitHost?.isConnected){
      const w=portraitHost.clientWidth,h=portraitHost.clientHeight;
      if(w&&h){const size=portraitRenderer.getSize(facing);if(size.x!==w||size.y!==h){portraitRenderer.setSize(w,h,false);portraitCam.aspect=w/h;portraitCam.updateProjectionMatrix()}facing.set(0,0);portrait.group.rotation.y=portraitYaw;portraitRenderer.render(portraitScene,portraitCam);}
    }
  };
  async function restore(){
    const v=++skinRevision;
    try{
      const raw=localStorage.getItem(skinKey);if(!raw)return null;
      const saved=JSON.parse(raw) as {png:string;model:SkinModel};
      if(saved.model!=='slim'&&saved.model!=='classic')return null;
      const result=await loadPlayerSkin(saved.png,saved.model);
      if(stopped||v!==skinRevision){result.texture.dispose();return null;}
      replaceSkin(result);return saved.model;
    }catch{return null;}
  }
  function containerAt(x:number,y:number,z:number):ContainerView|null{
    const bag=circuit?.containers,entry=bag?.at(x,y,z);
    if(!bag||!entry)return null;
    return {kind:entry.kind,facing:entry.facing,slots:entry.slots.slice(),x,y,z,signal:bag.signalAt(x,y,z),locked:entry.locked,revision:bag.revision()};
  }
  raf=requestAnimationFrame(draw);
  return {
    world(next:View,fov=99,seedValue='Wildermere',nextBuild?:SceneBuild){seed=seedValue;build=nextBuild??null;camera.fov=baseFov=fov;camera.updateProjectionMatrix();compose(next);aimed(-1);},
    perspective(next:PlayerView){mode=next;},
    circuitUse(rotate=false){
      if(!circuit||keys.has('shift')&&!rotate)return null;
      const hit=reach();if(!hit)return null;
      const p=hit.hit,n=circuit.sim.at(p.x,p.y,p.z);
      if(n&&!rotate)enableNotes();
      if(!n||!(rotate?circuit.sim.rotate(p.x,p.y,p.z):circuit.use(p)))return null;
      if(rotate)return 'Facing '+n.facing;
      if(n.kind==='lever')return n.active?'Lever on':'Lever off';
      if(n.kind==='repeater')return 'Repeater: '+n.delay+' tick'+(n.delay===1?'':'s');
      if(n.kind==='bell')return 'Bell rung';
      if(n.kind==='note')return 'Note: '+n.note;
      if(n.kind==='daylight')return n.subtract?'Daylight detector: inverted':'Daylight detector: normal';
      if(n.kind==='comparator')return n.subtract?'Comparator: subtract':'Comparator: compare';
      return 'Button pressed';
    },
    openContainer(){
      if(!circuit||keys.has('shift'))return null;
      const hit=reach();if(!hit)return null;
      const p=hit.hit,bag=containerAt(p.x,p.y,p.z);
      if(bag?.kind==='chest'&&wild){
        const above=wild.getBlock(p.x,p.y+1,p.z);
        if(above!==304&&isSolidBlock(above))return null;
      }
      return bag;
    },
    containerAt,
    adjustContainer(container:{x:number;y:number;z:number},slot:number,item:BuildingBlock,delta:number){
      if(!circuit||blockInfo(item).id!==item)return null;
      circuit.containers.adjust(container.x,container.y,container.z,slot,item,delta);
      return containerAt(container.x,container.y,container.z);
    },
    selectBlock(block:BuildingBlock|null){waterTool=!!block&&blockInfo(block).number===10;},
    editBlock(block:BuildingBlock|null){
      if(!active||view!=='wilds'||!wild||!stream||mode===2)return false;
      const next=(block?blockInfo(block).number:0) as BlockId;
      const bucket=waterTool||next===10;
      sight.getWorldDirection(sightDirection);
      const hit=wild.hitTest(sight.position,sightDirection,5.5,bucket);if(!hit)return false;
      // Like a bucket, only source water can be picked up; normal tools ignore liquid.
      if(!next&&bucket&&hit.id!==10)return false;
      if(next===10&&hit.id===10)return false;
      const p=next&&!isPlantBlock(hit.id)?hit.adjacent:hit.hit;
      if(p.y<=WORLD_MIN_Y||p.y>WORLD_MAX_Y)return false;
      const target=wild.getBlock(p.x,p.y,p.z);
      if(target===BEDROCK_ID||next&&(isSolidBlock(target)||circuit?.isPart(target)))return false;
      if(isSolidBlock(next)&&Math.abs(x-p.x)<.736&&Math.abs(z-p.z)<.736&&feet<p.y+1&&feet+standingHeight>p.y)return false;
      const component=redstoneKind(next);
      if(component){
        if(component==='note'||component==='bell')enableNotes();
        const look=pointerFacing();
        const flipped:Record<RedFacing,RedFacing>={north:'south',east:'west',south:'north',west:'east'};
        const fx=hit.hit.x-p.x,fz=hit.hit.z-p.z;
        const outlet=fx>0?'east':fx<0?'west':fz>0?'south':fz<0?'north':'down';
        return circuit?.place(p,component,component==='chest'?flipped[look]:component==='hopper'&&outlet!=='down'?outlet:look,outlet)??false;
      }
      if(!next&&circuit?.isPart(target))return circuit.breakAt(p);
      if(!wild.setBlock(p.x,p.y,p.z,next))return false;
      circuit?.edited(p);stream.mark(p.x,p.z);return true;
    },
    restore,
    async importSkin(file:Blob,model:SkinModel){
      const revision=++skinRevision;
      const normalized=await readPlayerSkin(file,model);
      const png=await playerSkinDataUrl(normalized);
      const next=await loadPlayerSkin(normalized,model);
      if(stopped||revision!==skinRevision){next.texture.dispose();return false;}
      replaceSkin(next);
      try{localStorage.setItem(skinKey,JSON.stringify({png,model}));return true}catch{return false;}
    },
    resetSkin(){skinRevision++;replaceSkin(createDefaultPlayerSkin());try{localStorage.removeItem(skinKey)}catch{}},
    portrait(node:HTMLElement|null){
      portraitHost=node;
      if(!node){portraitRenderer?.domElement.remove();return false;}
      try{
        if(!portraitRenderer){portraitRenderer=new T.WebGLRenderer({alpha:true,antialias:false,powerPreference:'low-power'});portraitRenderer.setPixelRatio(1);portraitRenderer.outputColorSpace=T.SRGBColorSpace;}
        node.appendChild(portraitRenderer.domElement);return true;
      }catch{return false;}
    },
    rotatePortrait(dx:number){portraitYaw+=dx*.018;},
    swimDown(down:boolean){if(down)keys.add('swimdown');else keys.delete('swimdown');},
    jump:setJump,

    setMenuMotion(mode:MenuMotionMode){menuMotion=mode;},
    fov(n:number){baseFov=n;camera.fov=n;camera.updateProjectionMatrix()},
    active(on:boolean,keepCircuits=false){active=on;automationLive=keepCircuits;keys.clear();axis=[0,0];wTap=jumpTap=-Infinity;sprinting=false;},
    key(k:string,down:boolean){
      if(k===' '){setJump(down);return;}
      if(down){
        if(active&&k==='w'&&!keys.has(k)){const now=performance.now();sprinting=now-wTap<=275;wTap=now;}
        if(k==='shift')sprinting=false;
        keys.add(k);
      }else{keys.delete(k);if(k==='w')sprinting=false;}
    },
    look(dx:number,dy:number){if(active){const gain=keys.has('c')?.00115:.0033;yaw-=dx*gain;pitch=T.MathUtils.clamp(pitch-dy*gain,-1.48,1.48)}},
    move(s:number,f:number){axis=[s,f]},
    swing(){attack=performance.now()},
    target(){return selected},
    stop(){stopped=true;[hand,rig.group,portrait.group].forEach(disposePlayerModel);skin.texture.dispose();wildMobs?.dispose();wildSky?.dispose();redView?.dispose();if(audio)void audio.close().catch(()=>{});stream?.dispose();wildSaves.clear();selectOutline.geometry.dispose();selectOutline.material.dispose();scene.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose()});portraitRenderer?.dispose();portraitRenderer?.forceContextLoss();portraitRenderer?.domElement.remove();cancelAnimationFrame(raf);resize.disconnect();r.domElement.removeEventListener('webglcontextlost',contextLost);r.dispose();boxgeo.dispose();plantGeo.dispose();grassGeo.dispose();exhibitHit.dispose();Object.values(mats).forEach(m=>m.dispose());texs.concat(labels).forEach(t=>t.dispose());transient.forEach(m=>m.dispose());r.domElement.remove()},
  };
}

