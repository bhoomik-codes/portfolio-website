import * as T from 'three';
import {isSolidBlock, type ChunkWorld} from './chunkWorld';

export const speciesList=['sheep','pig','cow','chicken'] as const;
type Species=typeof speciesList[number];
type Tex='sheep'|'wool'|'pig'|'cow'|'chicken';
type Patch=readonly [number,number,number,number];
type Part={texture:Tex; u:number; v:number; w:number; h:number; d:number; x:number; y:number; z:number; pitch:number; inflate:number; swing:number; center:number; paint?:Patch};
type Mob={kind:Species;x:number;y:number;z:number;ox:number;oz:number;heading:number;target:number;timer:number;step:number;movement:number;phase:number};
const atlas: Record<Tex,readonly [number,number]>={sheep:[0,0],wool:[0,32],pig:[64,0],cow:[0,64],chicken:[64,64]};
const sizes:Record<Species,number>={sheep:.064,pig:.059,cow:.074,chicken:.052};
const speed:Record<Species,number>={sheep:.62,pig:.78,cow:.51,chicken:.94};
const part=(texture:Tex,u:number,v:number,w:number,h:number,d:number,x:number,y:number,z:number,pitch=0,inflate=0,swing=0,center=0,paint?:Patch):Part=>({texture,u,v,w,h,d,x,y,z,pitch,inflate,swing,center,paint});
const legs=(texture:Tex,u:number,v:number,w:number,h:number,d:number,x:number,front:number,back:number,inflate=0,shorten=0)=>
 [-1,1].flatMap(side=>[part(texture,u,v,w,h,d,x*side,h+shorten,front,0,inflate,side,-h/2),part(texture,u,v,w,h,d,x*side,h+shorten,back,0,inflate,-side,-h/2)]);

const recipes:Record<Species,Part[]>={
 sheep:[
  part('sheep',28,8,8,16,6,0,14,0,-Math.PI/2),part('wool',28,8,8,16,6,0,14,0,-Math.PI/2,2.5),
  part('sheep',0,0,6,6,8,0,18,8),part('wool',0,0,6,6,6,0,18,7,0,1.05),
  ...legs('sheep',0,16,4,12,4,3,4.9,-5.5),...legs('wool',0,16,4,6,4,3,4.9,-5.5,.75,6)],
 pig:[
  part('pig',28,8,10,16,8,0,11,0,-Math.PI/2),
  part('pig',0,0,8,8,8,0,13,8),part('pig',16,16,4,3,1,0,12,12.4),
  ...legs('pig',0,16,4,6,4,3,5,-5.5)],
 cow:[
  part('cow',18,4,12,18,10,0,14.5,0,-Math.PI/2),part('cow',0,0,8,8,6,0,19,9),
  part('cow',22,0,1,3,1,-4.1,23,9),part('cow',22,0,1,3,1,4.1,23,9),
  part('cow',52,0,4,6,1,0,9.25,-5,Math.PI/2),
  ...legs('cow',0,16,4,12,4,4,6,-6)],
 chicken:[
  part('chicken',0,9,6,8,6,0,7.8,0,-Math.PI/2),
  part('chicken',0,0,4,6,3,0,11.8,3.5),part('chicken',14,0,4,2,2,0,11.7,5.6),
  part('chicken',14,4,2,2,2,0,9.9,5.5),part('chicken',24,13,1,4,6,-3.3,7.9,-.4),
  part('chicken',24,13,1,4,6,3.3,7.9,-.4),
  ...[-1,1].flatMap(side=>[
   part('chicken',0,0,1,5,1,side*1.65,5,-.35,0,0,side,-2.5,[36,3,1,5]),
   part('chicken',0,0,3,1,2,side*1.65,5,.38,0,0,side,-4.5,[32,1,3,2])
  ])],
};

function geometry(p:Part,c:Species){
 const {u,v,w,h,d,inflate,center}=p, unit=sizes[c], [ox,oy]=atlas[p.texture];
 const box=new T.BoxGeometry((w+inflate)*unit,(h+inflate)*unit,(d+inflate)*unit);
 box.translate(0,center*unit,0);box.clearGroups();
 const uv=box.getAttribute('uv');
 // Entity PNG Java cuboid net, rotated around each part's own joint; +Z is muzzle/front.
 const regions=[
  [u+d+w,v+d,d,h], [u,v+d,d,h],
  [u+d,v,w,d], [u+d+w,v,w,d],
  [u+d,v+d,w,h], [u+w+d*2,v+d,w,h],
 ];
 for(let face=0;face<regions.length;face++){
  const [ru,rv,rw,rh]=p.paint??regions[face];
  for(let corner=0;corner<4;corner++){
   const x=corner&1,y=face===3?1-(corner>>1):(corner>>1);
   uv.setXY(face*4+corner,(ox+ru+.045+x*(rw-.09))/128,1-(oy+rv+.045+y*(rh-.09))/128);
  }
 }
 return box;
}

const cellSize=14;
const step=(n:number)=>Math.sign(n)*Math.min(Math.abs(n),1);
export function createWildMobs(world:ChunkWorld,url:string,compact=false,texture?:T.Texture){
 const group=new T.Group();group.name='Wildermere passive animals';
 const map=texture??new T.TextureLoader().load(url);
 map.colorSpace=T.SRGBColorSpace;map.magFilter=map.minFilter=T.NearestFilter;map.generateMipmaps=false;
 const mat=new T.MeshLambertMaterial({map,alphaTest:.35});
 const limit=compact?14:22;
 const batches=speciesList.map(kind=>({
  kind,
  parts:recipes[kind].map(def=>{
   const mesh=new T.InstancedMesh(geometry(def,kind),mat,limit);
   mesh.count=0;mesh.frustumCulled=false;mesh.name=kind;
   mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
   group.add(mesh);return {mesh,def};
  })
 }));
 const entities=new Map<string,Mob>();const model=new T.Object3D(), pose=new T.Object3D();
 const seed=Array.from(world.seed).reduce((h,c)=>Math.imul(h^(c.codePointAt(0)??0),16777619),2166136261);
 function random(a:number,b:number,k:number){
  let m=seed^Math.imul(a,0x45d9f3b)^Math.imul(b,0x5f356495)^Math.imul(k,0x1f123bb5);
  m=Math.imul(m^(m>>>16),0x7feb352d);
  return ((m^(m>>>15))>>>0)/4294967296;
 }
 function isFluid(x:number,y:number,z:number){return world.getBlock(x,y,z)===10}
 function bodySize(kind:Species){return kind==='cow'?1.72:kind==='sheep'?1.4:1.07}
 function floor(x:number,z:number,y:number,kind:Species){
  const h=bodySize(kind);
  // Check both clearance and dry support so a lag spike or a block edit can't swallow a mob.
  const centerX=Math.round(x),centerZ=Math.round(z),radius=kind==='chicken'?.16:.31;
  if(!isSolidBlock(world.getBlock(centerX,y-1,centerZ)))return false;
  const nearX=Math.floor(x-radius+.5),farX=Math.floor(x+radius+.5);
  const nearZ=Math.floor(z-radius+.5),farZ=Math.floor(z+radius+.5);
  for(let xx=nearX;xx<=farX;xx++)for(let zz=nearZ;zz<=farZ;zz++){
   for(let yy=y;yy<y+h;yy++)if(isSolidBlock(world.getBlock(xx,yy,zz))||isFluid(xx,yy,zz))return false;
  }
  return true;
 }
 function spawn(kind:Species,ox:number,oz:number,salt:number){
  for(let i=0;i<15;i++){
   const x=ox+(i?Math.round(8*(random(ox,oz,salt+i*2)-.5)):0),
         z=oz+(i?Math.round(8*(random(ox,oz,salt+i*2+1)-.5)):0);
   const y=world.surfaceAt(x,z);
   if(!floor(x,z,y,kind))continue;
   const n=random(x,z,110),heading=(n-.5)*Math.PI;
   return {kind,x,y,z,ox:x,oz:z,heading,target:heading,timer:1+n*2.8,step:0,movement:0,phase:n};
  }
 }
 let reconsider=0;
 function populate(x:number,z:number){
  const cX=Math.floor(x/cellSize),cZ=Math.floor(z/cellSize);
  const choices:{id:string;kind:Species;x:number;z:number;salt:number}[]=[];
  // A starter pasture puts one of each animal near a new player, independent of seed.
  const sp=world.spawn;
  for(const [i,[dx,dz]] of [[-3,-4],[4,-3],[-4,2],[3,3]].entries()){
   choices.push({id:'pasture'+i,kind:speciesList[i],x:sp.x+dx,z:sp.z+dz,salt:i*37+150});
  }
  for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++){
   const cx=cX+dx,cz=cZ+dz;
   if((!cx&&!cz)||random(cx,cz,500)<.19)continue;
   const px=cx*cellSize+2+Math.floor(random(cx,cz,570)*10),pz=cz*cellSize+2+Math.floor(random(cx,cz,571)*10);
   choices.push({id:cx+':'+cz,kind:speciesList[Math.floor(random(cx,cz,572)*4)],x:px,z:pz,salt:573});
  }
  const local=choices.map(c=>({...c,d:Math.hypot(c.x-x,c.z-z)})).filter(c=>c.d<(compact?27:36)).sort((a,b)=>a.d-b.d).slice(0,limit);
  const wanted=new Set(local.map(c=>c.id));
  for(const id of entities.keys())if(!wanted.has(id))entities.delete(id);
  for(const c of local)if(!entities.has(c.id)){
   const mob=spawn(c.kind,c.x,c.z,c.salt);if(mob)entities.set(c.id,mob);
  }
 }
 function update(dt:number,x:number,z:number,playerFeet:number){
  const delta=Math.max(0,Math.min(.08,dt));
  reconsider-=delta;if(reconsider<=0){populate(x,z);reconsider=1;}
  for(const [id,m] of entities){
   if(!floor(m.x,m.z,Math.round(m.y),m.kind)){
    const near=[Math.round(m.y)-1,Math.round(m.y)+1].find(y=>floor(m.x,m.z,y,m.kind));
    if(near===undefined){entities.delete(id);continue;}m.y=near;
   }
   m.timer-=delta;
   const dx=m.x-x,dz=m.z-z,close=Math.abs(playerFeet-m.y)<1.7&&Math.hypot(dx,dz)<1.6;
   if(close){m.target=Math.atan2(dx,dz);m.timer=.9;}
   if(m.timer<=0){
    m.phase+=1;
    const n=random(m.ox,m.oz,900+Math.floor(m.phase));
    m.target=Math.hypot(m.x-m.ox,m.z-m.oz)>4.6?Math.atan2(m.ox-m.x,m.oz-m.z):n*Math.PI*2;
    m.timer=1.7+n*3.5;
   }
   const diff=Math.atan2(Math.sin(m.target-m.heading),Math.cos(m.target-m.heading));
   m.heading+=step(diff/(delta*4+.001))*delta*4;
   const moving=m.timer>(1.1+m.phase%1*.7)||close;
   const stride=speed[m.kind]*delta*(close?1.33:1);
   const nx=m.x+Math.sin(m.heading)*stride,nz=m.z+Math.cos(m.heading)*stride;
   let walked=false;
   if(delta&&moving&&Math.abs(diff)<1.4){
    for(const y of [m.y,m.y+1,m.y-1]){
     if(!floor(nx,nz,Math.round(y),m.kind))continue;
     m.x=nx;m.z=nz;m.y=Math.round(y);m.step+=delta*8;walked=true;break;
    }
    if(!walked)m.timer=.1;
   }
   m.movement=T.MathUtils.damp(m.movement,walked?1:0,10,delta);
  }
  for(const batch of batches){
   let i=0;
   for(const m of entities.values()){
    if(m.kind!==batch.kind)continue;
    const unit=sizes[m.kind];
    model.position.set(m.x,m.y,m.z);
    model.rotation.set(0,m.heading,0);
    model.updateMatrix();
    const swing=Math.sin(m.step)*m.movement*.39;
    for(const {mesh,def} of batch.parts){
     pose.position.set(def.x*unit,def.y*unit,def.z*unit);
     pose.rotation.set(def.pitch+def.swing*swing,0,0);
     pose.updateMatrix();
     pose.matrix.premultiply(model.matrix);
     mesh.setMatrixAt(i,pose.matrix);
    }
    i++;
   }
   for(const {mesh} of batch.parts){mesh.count=i;if(i)mesh.instanceMatrix.needsUpdate=true;}
  }
 }
 return {group,update,
  count:()=>entities.size,
  species:()=>speciesList.filter(kind=>[...entities.values()].some(m=>m.kind===kind)),
  dispose(){
   for(const batch of batches)for(const {mesh} of batch.parts){mesh.geometry.dispose();mesh.dispose();}
   mat.dispose();if(!texture)map.dispose();group.removeFromParent();group.clear();entities.clear();
  }
 };
}
