import {isSolidBlock,WORLD_MIN_Y,type ChunkWorld} from './chunkWorld';

type World=Pick<ChunkWorld,'getBlock'|'spawn'|'surfaceAt'>;
export type Position={x:number;y:number;z:number};
const radius=.235, epsilon=.0001;
export const standingHeight=1.76,crouchingHeight=1.46;
const samples=(v:number)=>[Math.floor(v-radius+.5+epsilon),Math.floor(v+radius+.5-epsilon)] as const;
function eachColumn(x:number,z:number,visit:(x:number,z:number)=>boolean){
  const [left,right]=samples(x),[front,back]=samples(z);
  for(let ix=left;ix<=right;ix++)for(let iz=front;iz<=back;iz++)if(visit(ix,iz))return true;
  return false;
}
export function overlapsWild(world:World,p:Position,height=standingHeight){
  return eachColumn(p.x,p.z,(x,z)=>{
    for(let y=Math.floor(p.y+epsilon),end=Math.floor(p.y+height-epsilon);y<=end;y++)
      if(isSolidBlock(world.getBlock(x,y,z)))return true;
    return false;
  });
}
export function sweepHeight(world:World,p:Position,delta:number,height:number){
  const next=p.y+delta;
  let y=next;
  if(delta<0){
    eachColumn(p.x,p.z,(x,z)=>{
      for(let cell=Math.floor(p.y+epsilon)-1;cell>=Math.floor(next+epsilon);cell--)
        if(isSolidBlock(world.getBlock(x,cell,z))){y=Math.max(y,cell+1);break}
      return false;
    });
  }else if(delta>0){
    eachColumn(p.x,p.z,(x,z)=>{
      for(let cell=Math.floor(p.y+height-epsilon)+1;cell<=Math.floor(next+height-epsilon);cell++)
        if(isSolidBlock(world.getBlock(x,cell,z))){y=Math.min(y,cell-height);break}
      return false;
    });
  }
  return {y,hit:y!==next};
}
export function moveWild(world:World,p:Position,dx:number,dz:number,height:number){
  let x=p.x,z=p.z;
  const steps=Math.ceil(Math.max(Math.abs(dx),Math.abs(dz))/.12);
  for(let step=0;step<steps;step++){
    const nx=x+dx/steps,nz=z+dz/steps;
    if(!overlapsWild(world,{x:nx,y:p.y,z},height))x=nx;
    if(!overlapsWild(world,{x,y:p.y,z:nz},height))z=nz;
  }
  return {x,y:p.y,z};
}
export function recoverWild(world:World,p:Position,height:number):Position{
  if(p.y>WORLD_MIN_Y-3&&!overlapsWild(world,p,height))return p;
  // Prefer a nearby open cell before falling back to the seed's spawn.
  const offsets=[[0,0],[1,0],[-1,0],[0,1],[0,-1]];
  for(const [dx,dz] of offsets)for(let lift=0;lift<5;lift++){
    const next={x:p.x+dx,y:Math.floor(p.y)+lift,z:p.z+dz};
    if(next.y>=WORLD_MIN_Y+1&&!overlapsWild(world,next,height)&&sweepHeight(world,next,-.06,height).hit)return next;
  }
  const spawn=world.spawn;
  for(let lift=0;lift<80;lift++){
    const next={...spawn,y:spawn.y+lift};
    if(!overlapsWild(world,next,height))return next;
  }
  return {...spawn,y:Math.max(world.surfaceAt(spawn.x,spawn.z)+1,spawn.y+80)};
}

type SwimWorld=World&Pick<ChunkWorld,'waterSurface'>;
export function submergedAt(world:SwimWorld,p:Position){
  const y=Math.floor(p.y),x=Math.round(p.x),z=Math.round(p.z),surface=world.waterSurface(x,y,z);
  return surface!==null&&surface>p.y+.035;
}
export function moveSwimming(world:SwimWorld,p:Position,velocity:number,dx:number,dz:number,height:number,rise:boolean,dive:boolean,dt:number){
  const x=Math.round(p.x),y=Math.floor(p.y),z=Math.round(p.z);
  const surface=world.waterSurface(x,y,z);
  if(surface===null)return {position:p,velocity};
  const drag=1-Math.exp(-10*dt),vy=velocity+((rise?4:dive?-3:-.72)-velocity)*drag;
  // Check the swimmer's shoulders at their planned elevation before moving.
  // Holding jump will surface, but not bob above the water unless there's a ledge.
  const surfaceCap=world.waterSurface(x,y+1,z)!==null?Infinity:surface-.12;
  const dy=rise?Math.max(0,Math.min(vy*dt,surfaceCap-p.y)):Math.min(0,vy*dt);
  const swept=sweepHeight(world,p,dy,height);
  const raised={...p,y:swept.y};
  const flat=moveWild(world,raised,dx,dz,height);
  const desired=Math.hypot(dx,dz);
  const blocked=desired>.001&&Math.hypot(flat.x-p.x,flat.z-p.z)<desired*.8;
  if(blocked&&!dive&&surfaceCap!==Infinity&&(rise||raised.y>=surface-.58)){
    const room=sweepHeight(world,raised,1.16,height);
    if(room.y-raised.y>.16){
      const across=moveWild(world,{...raised,y:room.y},dx,dz,height);
      if(Math.hypot(across.x-p.x,across.z-p.z)>Math.hypot(flat.x-p.x,flat.z-p.z)+.001){
        const support=sweepHeight(world,across,-(across.y-raised.y+.022),height);
        if(support.hit&&support.y>raised.y+.03&&support.y>=surface-.065){
          return {position:{...across,y:support.y},velocity:0};
        }
      }
    }
  }
  return {position:flat,velocity:swept.hit?0:vy};
}
