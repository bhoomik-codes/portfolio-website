import {BEDROCK_ID,isPlantBlock,isSolidBlock,WORLD_MIN_Y,WORLD_MAX_Y,type ChunkWorld} from './chunkWorld';
import {createRedstone,redDirections,redstoneIds,redstoneKind,type RedFacing,type RedKind,type RedNode} from './redstone';
import {standingHeight,type Position} from './wildPhysics';
import {adhesiveBlock,pistonImmovable} from './creativePalette';
import {planPistonMove,type PistonMove} from './pistonPlan';
import {createRedContainers,type ContainerFacing} from './redContainers';

const lowerOpen=297,upperClosed=296,upperOpen=298,trapOpen=299,head=300;
const k=(p:Position)=>p.x+','+p.y+','+p.z;
const onFloor=(kind:RedKind)=>['dust','lever','button','plate','torch','repeater','comparator','door','bell'].includes(kind);
const empty=(id:number)=>id===0||isPlantBlock(id);
const piston=(kind:RedKind)=>kind==='piston'||kind==='stickyPiston';
export const redstoneDemoSeed='Redstone Lab';

export function createRedstoneWorld(world:ChunkWorld,mark:(x:number,z:number)=>void,playNote?:(n:RedNode)=>void,playBell?:(n:RedNode)=>void){
 const bellStarts=new Map<string,number>();
 const fuse=new Map<string,{n:RedNode;due:number}>();
 let age=0,flash=0;
 function prime(n:RedNode,delay=40){if(!fuse.has(k(n))){fuse.set(k(n),{n,due:age+delay});revision++;}}
 function ring(node:RedNode){bellStarts.set(k(node),performance.now());playBell?.(node);}
 const containers=createRedContainers((x,y,z)=>sim.changedBlock(x,y,z));
 const sim=createRedstone((x,y,z)=>isSolidBlock(world.getBlock(x,y,z)),(node,previous)=>{
   if(node.kind==='note'&&node.active&&!previous?.active&&!isSolidBlock(world.getBlock(node.x,node.y+1,node.z)))playNote?.(node);
   if(node.kind==='bell'&&node.active&&!previous?.active)ring(node);
   if(node.kind==='tnt'&&node.active)prime(node);
 },(x,y,z)=>containers.at(x,y,z)?containers.signalAt(x,y,z):undefined);
 const active=new Map<string,RedNode>(),arms=new Set<string>(),open=new Set<string>();
 let player:Position|undefined,revision=0;
 function write(p:Position,id:number){
  if(!world.setBlock(p.x,p.y,p.z,id))return false;
  sim.changedBlock(p.x,p.y,p.z);mark(p.x,p.z);return true;
 }
 function occupied(p:Position){
  return !!player&&Math.abs(player.x-p.x)<.736&&Math.abs(player.z-p.z)<.736&&player.y<p.y+1&&player.y+standingHeight>p.y;
 }
 function place(p:Position,kind:RedKind,facing:RedFacing,hopperFacing:ContainerFacing='down'){
  if(p.y<=WORLD_MIN_Y||p.y>WORLD_MAX_Y||!empty(world.getBlock(p.x,p.y,p.z)))return false;
  if(onFloor(kind)&&!isSolidBlock(world.getBlock(p.x,p.y-1,p.z)))return false;
  if(isSolidBlock(redstoneIds[kind])&&occupied(p))return false;
  const upper={...p,y:p.y+1};
  if(kind==='door'&&(upper.y>WORLD_MAX_Y||occupied(upper)||!empty(world.getBlock(upper.x,upper.y,upper.z))))return false;
  if(!sim.place(p.x,p.y,p.z,kind,facing))return false;
  if(!write(p,redstoneIds[kind])){sim.remove(p.x,p.y,p.z);return false;}
  if(kind==='door')write(upper,upperClosed);
  if(kind==='chest'||kind==='hopper')containers.place(p.x,p.y,p.z,kind,kind==='hopper'?hopperFacing:facing);
  if(piston(kind)||kind==='door'||kind==='trapdoor')active.set(k(p),sim.at(p.x,p.y,p.z)!);
  revision++;return true;
 }
 function front(n:RedNode,distance=1){
  const [dx,dz]=redDirections[n.facing];
  return {x:n.x+dx*distance,y:n.y,z:n.z+dz*distance};
 }
 function isMovable(id:number){
  return isSolidBlock(id)&&id!==BEDROCK_ID&&!pistonImmovable.has(id)&&!(id>=281&&id<=306);
 }
 function applyMoves(plan:PistonMove[]){
  for(const {from,to,id} of plan){
   const occupiedBy=world.getBlock(to.x,to.y,to.z);
   if(occupiedBy>=281&&occupiedBy<=305&&!isSolidBlock(occupiedBy))breakAt(to);
   write(to,id);write(from,0);
   dropWithoutSupport({...from,y:from.y+1});
  }
 }
 function arm(n:RedNode,extend:boolean,pull=true){
  const key=k(n),tip=front(n),[dx,dz]=redDirections[n.facing];
  const direction={x:dx,y:0,z:dz};
  const plan=(mode:'push'|'pull')=>planPistonMove({
   origin:n,direction,mode,
   read:p=>world.getBlock(p.x,p.y,p.z),
   isEmpty:id=>empty(id)||id===10||id>=281&&id<=306&&!isSolidBlock(id),
   isMovable,adhesive:adhesiveBlock,canEnter:p=>!occupied(p)&&p.y>WORLD_MIN_Y&&p.y<=WORLD_MAX_Y,
  });
  if(extend){
   if(occupied(tip))return false;
   const moves=plan('push');if(!moves)return false;
   applyMoves(moves);
   if(sim.at(tip.x,tip.y,tip.z))breakAt(tip);
   if(!write(tip,head))return false;
   arms.add(key);
  }else{
   if(world.getBlock(tip.x,tip.y,tip.z)===head)write(tip,0);
   if(pull&&n.kind==='stickyPiston'){
    const moves=plan('pull');if(moves)applyMoves(moves);
   }
   arms.delete(key);
  }
  revision++;return true;
 }
 function breakAt(p:Position):boolean{
  const id=world.getBlock(p.x,p.y,p.z);
  if(id===head)return false;
  const origin=id===upperClosed||id===upperOpen?{...p,y:p.y-1}:p;
  const n=sim.at(origin.x,origin.y,origin.z);
  if(n){
   if(piston(n.kind)&&arms.has(k(n)))arm(n,false,false);
   if(n.kind==='door')write({...origin,y:origin.y+1},0);
   sim.remove(n.x,n.y,n.z);containers.remove(n.x,n.y,n.z);active.delete(k(n));open.delete(k(n));bellStarts.delete(k(n));fuse.delete(k(n));
  }
  if(!write(origin,0))return false;
  dropWithoutSupport({...origin,y:origin.y+1});
  revision++;return true;
 }
 function dropWithoutSupport(p:Position){
  const n=sim.at(p.x,p.y,p.z);
  if(n&&onFloor(n.kind)&&!isSolidBlock(world.getBlock(n.x,n.y-1,n.z)))breakAt(n);
 }
 function use(p:Position){
  const target=sim.at(p.x,p.y,p.z);
  if(target?.kind==='bell'){ring(target);return true;}
  if(!sim.use(p.x,p.y,p.z))return false;
  const n=sim.at(p.x,p.y,p.z);
  if(n?.kind==='note'&&!isSolidBlock(world.getBlock(n.x,n.y+1,n.z)))playNote?.(n);
  return true;
 }
 function blast(n:RedNode){
  if(!breakAt(n))return;
  const clear:Position[]=[];
  const resistant=(id:number)=>id===BEDROCK_ID||pistonImmovable.has(id);
  for(let dy=-4;dy<=4;dy++)for(let dz=-4;dz<=4;dz++)for(let dx=-4;dx<=4;dx++){
   const radius=Math.hypot(dx,dy,dz);
   if(radius===0||radius>3.65||n.y+dy<=WORLD_MIN_Y||n.y+dy>WORLD_MAX_Y)continue;
   const p={x:n.x+dx,y:n.y+dy,z:n.z+dz};
   const id=world.getBlock(p.x,p.y,p.z);
   if(!id||id===10||id===head||resistant(id))continue;
   let blocked=false;
   for(let d=.4;d<radius-.38;d+=.4)
    if(resistant(world.getBlock(n.x+Math.round(dx*d/radius),n.y+Math.round(dy*d/radius),n.z+Math.round(dz*d/radius)))){blocked=true;break;}
   if(blocked)continue;
   const nearby=sim.at(p.x,p.y,p.z);
   if(nearby?.kind==='tnt'){prime(nearby,6+((Math.abs(p.x*13+p.z*17+p.y*7))%9));continue;}
   clear.push(p);
  }
  for(const p of clear)breakAt(p);
  revision++;
 }
 function tick(p:Position,light=15){
  age++;
  if(fuse.size&&flash!==Math.floor(age/2)%2){flash=Math.floor(age/2)%2;revision++;}
  player=p;sim.tick(p,light);
  containers.tick((x,y,z)=>!!sim.at(x,y,z)?.active);
  let explosions=0;
  for(const {n,due} of fuse.values())if(due<=age){
    blast(n);if(++explosions>=3)break;
  }
  for(const [key,n] of active){
   if(piston(n.kind)){
    if(n.active!==arms.has(key))arm(n,n.active);
   }else if(n.active!==open.has(key)){
    const upper={...n,y:n.y+1};
    if(!n.active&&(occupied(n)||n.kind==='door'&&occupied(upper)))continue;
    write(n,n.kind==='door'?(n.active?lowerOpen:redstoneIds.door):(n.active?trapOpen:redstoneIds.trapdoor));
    if(n.kind==='door')write(upper,n.active?upperOpen:upperClosed);
    if(n.active)open.add(key);else open.delete(key);
    revision++;
   }
  }
 }
 function edited(p:Position){sim.changedBlock(p.x,p.y,p.z);dropWithoutSupport({...p,y:p.y+1});}
 function demo(){
  for(let x=-1;x<=4;x++){
   const p={x,y:6,z:-3},below={...p,y:5};
   if(!isSolidBlock(world.getBlock(x,5,-3)))write(below,3);
   if(world.getBlock(x,6,-3)!==0)write(p,0);
   place(p,x===0?'lever':x===4?'lamp':'dust','east');
  }
 }
 return {
  sim,containers,place,breakAt,use,tick,edited,demo,
  bellAnimation(now:number){
    for(const [key,at] of bellStarts)if(now-at>980)bellStarts.delete(key);
    return bellStarts.size>0;
  },
  bellAngle(n:RedNode,now:number){
    const start=bellStarts.get(k(n));if(start===undefined)return 0;
    const t=(now-start)/1000;
    return .43*Math.sin(31*t)*Math.exp(-4.8*t);
  },
  isPart:(id:number)=>!!redstoneKind(id)||id>=296&&id<=300,
  isShownOn(n:RedNode){return n.kind==='tnt'?fuse.has(k(n))&&flash===1:piston(n.kind)?arms.has(k(n)):n.kind==='door'||n.kind==='trapdoor'?open.has(k(n)):n.active;},
  washColumns(columns:Set<string>){
    if(!columns.size)return;
    for(const n of sim.nodes())if(columns.has(n.x+','+n.z)&&!isSolidBlock(redstoneIds[n.kind])&&world.waterState(n.x,n.y,n.z)>0)breakAt(n);
  },
  revision:()=>revision+sim.revision(),
 };
}
