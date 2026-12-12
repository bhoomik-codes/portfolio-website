import * as T from 'three';
import { spots, type WorldId, type Spot } from './data';
import {createDefaultPlayerSkin, createFirstPersonArm, createPlayerRig, disposePlayerModel, loadPlayerSkin, playerSkinDataUrl, readPlayerSkin, type PlayerSkin, type SkinModel} from './playerSkin';
import {createTerrainGround, createWaterSurface, generateTerrain, type Terrain} from './terrain';
import type {Schematic} from './schematic';

const base='/portfolio-website';
const rand=(x:number,z:number)=>{const a=Math.sin(x*127.1+z*311.7)*43758.5453;return a-Math.floor(a)};
export type Engine = ReturnType<typeof boot>;
type View = WorldId|'menu'|'studio';
export type PlayerView=0|1|2;
export type SceneBuild={schematic:Schematic; exhibits:Spot[]};
const skinKey='bixpurr-player-skin-v1';
function schematicTile(id:string) {
  const name=id.slice(id.indexOf(':')+1);
  if(name==='target')return 'target';
  if(name.includes('glass')||name.includes('ice'))return 'glass';
  if(name.includes('leaves'))return 'leaf';
  if(name.includes('snow')||name.includes('quartz')||name.includes('calcite'))return 'snow';
  if(/log|stem|wood/.test(name))return 'wood';
  if(/planks|stairs|slab|door|fence/.test(name)&&/oak|birch|spruce|jungle|mangrove|acacia|bamboo|cherry|crimson|warped/.test(name))return /dark|spruce/.test(name)?'dark':'planks';
  if(/redstone|lava/.test(name))return 'ember';
  if(/gold|lamp|torch|lantern|glowstone/.test(name))return 'gold';
  if(/diamond|prismarine|copper/.test(name))return 'cyan';
  if(/grass|moss/.test(name))return 'grass';
  if(/sand|end_stone/.test(name))return 'sand';
  if(/dirt|mud|rooted/.test(name))return 'dirt';
  if(/deepslate|blackstone|basalt|obsidian|stone$/.test(name))return 'stone2';
  if(/brick|cobble|stone/.test(name))return 'stone';
  if(/water/.test(name))return 'water';
  if(/clay|terracotta/.test(name))return 'clay';
  for(const color of ['yellow','orange','red','purple','cyan'] as const)if(name.startsWith(color+'_'))return color;
  return 'planks';
}
export type MenuMotionMode = 'system'|'on'|'off';
export function boot(host:HTMLElement, aimed:(index:number)=>void, lost:()=>void, onSwim:(wet:boolean)=>void) {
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
  const targetCanvas=document.createElement('canvas');targetCanvas.width=targetCanvas.height=16;
  const targetCtx=targetCanvas.getContext('2d')!;
  targetCtx.fillStyle='#eadab3';targetCtx.fillRect(0,0,16,16);
  for(const [inset,color] of [[2,'#aa3f34'],[4,'#ebc9a1'],[6,'#b34136'],[7,'#f3e4c7']] as const){targetCtx.fillStyle=color;targetCtx.fillRect(inset,inset,16-inset*2,16-inset*2)}
  const targetTex=new T.CanvasTexture(targetCanvas);targetTex.colorSpace=T.SRGBColorSpace;targetTex.magFilter=T.NearestFilter;texs.push(targetTex);
  mats.target=new T.MeshLambertMaterial({map:targetTex});
  let scene=new T.Scene(), view:View='menu', active=false, selected=-1,last=0,raf=0,menuElapsed=0;
  let yaw=0,pitch=.035,x=0,z=1.8,feet=0,velocity=0,stride=0,attack=-1000,axis=[0,0],eyeY=1.67;
  let swimming=false;
  let mode:PlayerView=0, terrain:Terrain|null=null, water:ReturnType<typeof createWaterSurface>|null=null, ground:ReturnType<typeof createTerrainGround>|null=null, seed='Wildermere', build:SceneBuild|null=null;
  const voxel=new Map<number,Set<number>>();
  const voxelKey=(x:number,z:number)=>(x+160)*320+z+160;
  const sight=new T.PerspectiveCamera();
  const offset=new T.Vector3(),focus=new T.Vector3(),q=new T.Euler(0,0,0,'YXZ');
  let bounds:{x:number;z:number;w:number;d:number}[]=[], targets:T.Object3D[]=[];
  const transient:T.Material[]=[];const labels:T.Texture[]=[];
  const exhibitHit=new T.MeshBasicMaterial({visible:false});
  const keys=new Set<string>(), ray=new T.Raycaster(), facing=new T.Vector2(), temp=new T.Object3D();
  let menuMotion:MenuMotionMode='system';
  const motionPreference=window.matchMedia('(prefers-reduced-motion: reduce)');
  function compose(next:View){
    ground?.dispose();water?.dispose();ground=null;water=null;terrain=null;voxel.clear();
    if(swimming){swimming=false;onSwim(false)}
    scene.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose()});
    transient.splice(0).forEach(m=>m.dispose());labels.splice(0).forEach(t=>t.dispose());
    scene=new T.Scene();view=next;if(next==='menu')menuElapsed=0;bounds=[];targets=[];selected=-2;x=0;z=1.8;yaw=0;pitch=.035;feet=velocity=stride=0;eyeY=1.67;attack=-1000;scene.add(rig.group);rig.group.visible=false;
    const cave=next==='lab', hall=next==='trophy';
    const sky=cave?'#192234':hall?'#819cb5':'#81b2ef';
    scene.background=new T.Color(sky);scene.fog=new T.Fog(sky,cave?12:next==='wilds'?23:28,cave?45:next==='wilds'?41:69);
    const sunlight=new T.DirectionalLight(cave?'#a5b5e2':'#fff0cc',1.62);sunlight.position.set(-10,24,14);
    scene.add(sunlight,new T.HemisphereLight(cave?'#c0bde6':'#f5f4eb',cave?'#585072':'#94856f',cave?1.18:1.7));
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
    if(next==='wilds'){
      terrain=generateTerrain(seed);x=terrain.spawn.x;z=terrain.spawn.z;feet=terrain.groundAt(x,z);eyeY=feet+1.67;
      ground=createTerrainGround(terrain,mats);water=createWaterSurface(terrain);scene.add(ground.mesh,water.mesh);
      for(const t of terrain.trees)tree(t.x,t.z,t.top,t.height,t.color);
    }else if(next==='studio'&&build){
      const {schematic}=build,cx=Math.floor(schematic.width/2),cz=Math.floor(schematic.length/2);
      const special=new Set(['glass','water']);
      const occupied=new Set(schematic.blocks.map(v=>((v.y*schematic.length+v.z)*schematic.width+v.x)));
      const exists=(x:number,y:number,z:number)=>x>=0&&x<schematic.width&&z>=0&&z<schematic.length&&y>=0&&y<schematic.height&&occupied.has((y*schematic.length+z)*schematic.width+x);
      for(const v of schematic.blocks){
        const bx=v.x-cx,bz=v.z-cz,tile=schematicTile(v.id),key=voxelKey(bx,bz);
        if(tile!=='water'){let ys=voxel.get(key);if(!ys){ys=new Set();voxel.set(key,ys)}ys.add(v.y)}
        if(!special.has(tile)&&exists(v.x+1,v.y,v.z)&&exists(v.x-1,v.y,v.z)&&exists(v.x,v.y+1,v.z)&&exists(v.x,v.y-1,v.z)&&exists(v.x,v.y,v.z-1)&&exists(v.x,v.y,v.z+1))continue;
        b(tile,bx,v.y+.5,bz);
      }
      z=schematic.length-cz+2;
      if(schematic.width>40)pitch=.12;
      for(let bz=-cz-8;bz<schematic.length-cz+8;bz++)for(let bx=-cx-8;bx<schematic.width-cx+8;bx++)b(rand(bx,bz)>.94?'dirt':'grass',bx,-.5,bz);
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
    if(!cave){
      b('gold',-29,21,-66,5.8,5.8,.8);
      for(let i=0;i<18;i++){const px=rand(i,23)*129-65,pz=-rand(i+8,10)*82; b('cloud',px,16+rand(i,18)*6,pz,5+rand(i,82)*9,.32,2+rand(i,7)*4)}
    }
    const lamp=(bx:number,bz:number)=>{b('wood',bx,.84,bz,.28,1.68,.28,true);b('gold',bx,1.79,bz,.39,.48,.39);b('dark',bx,2.07,bz,.48,.11,.48);};
    if(next==='home'||next==='menu'){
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
    const exhibits=next==='menu'?[]:next==='studio'?build?.exhibits??[]:spots[next];
    for(const [i,s] of exhibits.entries()){
      const y=s.y??0;
      if(next!=='studio'){
        b(next==='home'?'wood':'stone',s.x,y+.44,s.z,.96,.86,.96,true);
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
      const mesh=new T.InstancedMesh(boxgeo,mats[key],matrices.length);
      matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();scene.add(mesh);
    }
  }
  compose('menu');
  const resize=new ResizeObserver(()=>{const w=host.clientWidth,h=host.clientHeight||1;r.setSize(w,h,false);camera.aspect=handCamera.aspect=w/h;camera.updateProjectionMatrix();handCamera.updateProjectionMatrix()});resize.observe(host);
  const groundedAt=(bx:number,bz:number,maximum=Infinity)=>{
    if(terrain)return terrain.groundAt(bx,bz);
    if(view!=='studio')return 0;
    const ys=voxel.get(voxelKey(Math.round(bx),Math.round(bz)));
    let best=0;
    if(ys)for(const v of ys)if(v+1<=maximum&&v+1>best)best=v+1;
    return best;
  };
  const blocksBody=(bx:number,bz:number,y:number)=>{
    if(view!=='studio')return false;
    for(const ox of [-.22,.22])for(const oz of [-.22,.22]){
      const ys=voxel.get(voxelKey(Math.round(bx+ox),Math.round(bz+oz)));
      for(let by=Math.floor(y+.04);by<y+1.79;by++)if(ys?.has(by))return true;
    }
    return false;
  };
  const canWalk=(bx:number,bz:number)=>{
    if(terrain)return Math.abs(bx)<terrain.radius+.15&&Math.abs(bz)<terrain.radius+.15&&!bounds.some(v=>Math.abs(bx-v.x)<v.w*.5+.22&&Math.abs(bz-v.z)<v.d*.5+.22);
    if(view==='studio'&&build){
      const cx=Math.floor(build.schematic.width/2),cz=Math.floor(build.schematic.length/2);
      return bx>-cx-7&&bx<build.schematic.width-cx+7&&bz>-cz-7&&bz<build.schematic.length-cz+7&&(!blocksBody(bx,bz,feet)||(!blocksBody(bx,bz,feet+1)&&groundedAt(bx,bz,feet+1)===feet+1));
    }
    return Math.abs(bx)<8.8&&bz>-29.1&&bz<12&&!bounds.some(v=>Math.abs(bx-v.x)<v.w*.5+.22&&Math.abs(bz-v.z)<v.d*.5+.22);
  };
  const draw=(time:number)=>{
    raf=requestAnimationFrame(draw);if(document.hidden||time-last<23)return;const dt=Math.min(.05,last?(time-last)/1000:.02);last=time;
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
      const crouch=keys.has('control')||keys.has('c');
      if(active){
        let side=axis[0]+Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'));
        let forward=-axis[1]+Number(keys.has('w')||keys.has('arrowup'))-Number(keys.has('s')||keys.has('arrowdown'));
        const norm=Math.max(1,Math.hypot(side,forward));side/=norm;forward/=norm;
        const level=terrain?.waterAt(x,z)??null;
        const wet=level!==null&&feet<level-.29;
        const running=keys.has('shift')&&!crouch;
        const speed=(wet?2.35:crouch?1.9:running?6.7:4.35)*dt;
        let dx=(side*Math.cos(yaw)-forward*Math.sin(yaw))*speed,dz=(-side*Math.sin(yaw)-forward*Math.cos(yaw))*speed;
        if(!canWalk(x+dx,z))dx=0;
        if(dx){x+=dx;feet=Math.max(feet,groundedAt(x,z,feet+1.001))}
        if(!canWalk(x,z+dz))dz=0;
        if(dz){z+=dz;feet=Math.max(feet,groundedAt(x,z,feet+1.001))}
        moving=Math.min(1,Math.hypot(dx,dz)/Math.max(speed,.0001));
        if(moving)stride+=dt*(wet?7:crouch?9:running?15:12);
        const g=groundedAt(x,z,feet+.025),liquid=terrain?.waterAt(x,z)??null;
        const inWater=liquid!==null&&feet<liquid-.28;
        if(inWater!==swimming){swimming=inWater;onSwim(inWater)}
        if(inWater){
          const desired=Math.max(g,liquid-(keys.has(' ')? .52:1.29));
          feet=T.MathUtils.damp(feet,desired,6,dt);velocity=0;
        }else{
          if(feet<=g+.018&&velocity<=0){feet=g;velocity=keys.has(' ')?5.1:0;}
          const nextY=Math.max(g,feet+velocity*dt);
          if(nextY>feet&&blocksBody(x,z,nextY)){velocity=0;}else feet=nextY;
          if(feet>g+.01)velocity-=14*dt;
        }
        eyeY=T.MathUtils.damp(eyeY,feet+(crouch?1.39:1.67),terrain?19:32,dt);
      }
      water?.update(reduce?0:time/1000);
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
          if(by<groundedAt(bx,bz)||blocksBody(bx,bz,by-.6)||bounds.some(v=>Math.abs(bx-v.x)<v.w*.5&&Math.abs(bz-v.z)<v.d*.5)){
            factor=Math.max(.17,step-.09);break;
          }
        }
        camera.position.copy(focus).addScaledVector(offset,factor);camera.lookAt(focus);
      }
      camera.updateMatrixWorld();
      if(active){
        sight.fov=camera.fov;sight.aspect=camera.aspect;sight.updateProjectionMatrix();
        ray.setFromCamera(facing,sight);
        const hit=mode===2?undefined:ray.intersectObjects(targets).find(o=>{
          if(o.distance>9.5)return false;
          if(view==='studio')for(let d=.16;d<o.distance-.12;d+=.14){
            const bx=Math.round(ray.ray.origin.x+ray.ray.direction.x*d),by=Math.floor(ray.ray.origin.y+ray.ray.direction.y*d),bz=Math.round(ray.ray.origin.z+ray.ray.direction.z*d);
            if(voxel.get(voxelKey(bx,bz))?.has(by))return false;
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
  raf=requestAnimationFrame(draw);
  return {
    world(next:View,fov=99,seedValue='Wildermere',nextBuild?:SceneBuild){seed=seedValue;build=nextBuild??null;camera.fov=fov;camera.updateProjectionMatrix();compose(next);aimed(-1);},
    perspective(next:PlayerView){mode=next;},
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
    jump(down:boolean){if(down)keys.add(' ');else keys.delete(' ');},

    setMenuMotion(mode:MenuMotionMode){menuMotion=mode;},
    fov(n:number){camera.fov=n;camera.updateProjectionMatrix()},
    active(on:boolean){active=on;keys.clear();axis=[0,0];},
    key(k:string,down:boolean){if(down)keys.add(k);else keys.delete(k)},
    look(dx:number,dy:number){if(active){yaw-=dx*.0033;pitch=T.MathUtils.clamp(pitch-dy*.0033,-1.48,1.48)}},
    move(s:number,f:number){axis=[s,f]},
    swing(){attack=performance.now()},
    target(){return selected},
    stop(){stopped=true;[hand,rig.group,portrait.group].forEach(disposePlayerModel);skin.texture.dispose();ground?.dispose();water?.dispose();scene.traverse(o=>{if(o instanceof T.InstancedMesh)o.dispose()});portraitRenderer?.dispose();portraitRenderer?.forceContextLoss();portraitRenderer?.domElement.remove();cancelAnimationFrame(raf);resize.disconnect();r.domElement.removeEventListener('webglcontextlost',contextLost);r.dispose();boxgeo.dispose();exhibitHit.dispose();Object.values(mats).forEach(m=>m.dispose());texs.concat(labels).forEach(t=>t.dispose());transient.forEach(m=>m.dispose());r.domElement.remove()},
  };
}

