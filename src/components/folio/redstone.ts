// Sparse redstone simulation. Time is measured in redstone ticks (100 ms).
export const redstoneIds={
 dust:281,block:282,lever:283,button:284,plate:285,torch:286,repeater:287,comparator:288,
 observer:289,lamp:290,bulb:291,piston:292,stickyPiston:293,door:294,trapdoor:295,daylight:301,note:302,chest:303,hopper:304,bell:305,tnt:306,
} as const;
export type RedKind=keyof typeof redstoneIds;
export type RedFacing='north'|'east'|'south'|'west';
export const redDirections:Record<RedFacing,readonly [number,number]>={north:[0,-1],east:[1,0],south:[0,1],west:[-1,0]};
const kinds=new Map<number,RedKind>((Object.keys(redstoneIds) as RedKind[]).map(kind=>[redstoneIds[kind],kind]));
export const redstoneKind=(id:number)=>kinds.get(id);
export type RedNode={x:number;y:number;z:number;kind:RedKind;facing:RedFacing;power:number;active:boolean;delay:number;subtract:boolean;note:number};
type Pos={x:number;y:number;z:number};
type CellState=RedNode&{
 until:number;start:number; pendingPower:number; due:number;lastInput:boolean;burnedUntil:number; flips:number[];
};
const key=(x:number,y:number,z:number)=>x+','+y+','+z;
const dirs=[[0,0,-1],[1,0,0],[0,0,1],[-1,0,0],[0,1,0],[0,-1,0]] as const;
const horizontal=dirs.slice(0,4);
const facings:RedFacing[]=['north','east','south','west'];
const directional=(kind:RedKind)=>kind==='repeater'||kind==='comparator'||kind==='observer';
const solidSource=(kind:RedKind)=>kind==='block'||kind==='lever'||kind==='button'||kind==='plate'||kind==='daylight';
const drives=(kind:RedKind)=>solidSource(kind)||kind==='torch'||directional(kind);
const receiver=(kind:RedKind)=>kind==='lamp'||kind==='bulb'||kind==='piston'||kind==='stickyPiston'||kind==='door'||kind==='trapdoor'||kind==='note'||kind==='hopper'||kind==='bell'||kind==='tnt';
const same=(a:RedNode,b:RedNode)=>a.kind===b.kind&&a.facing===b.facing&&a.power===b.power&&a.active===b.active&&a.delay===b.delay&&a.subtract===b.subtract&&a.note===b.note;
const componentLimit=4096;

export function createRedstone(isSolid:(x:number,y:number,z:number)=>boolean,onChange?:(node:RedNode,previous?:RedNode)=>void,containerSignal?:(x:number,y:number,z:number)=>number|undefined){
 const cells=new Map<string,CellState>(),snapshots=new Map<string,RedNode>(),plates=new Map<string,CellState>(),wires=new Map<string,CellState>();
 let now=0,dirty=false, timers=false, revision=0;
 let playerCell:Pos|undefined,daylight=15;
 const at=(x:number,y:number,z:number):RedNode|undefined=>cells.get(key(x,y,z));
 const cell=(x:number,y:number,z:number)=>cells.get(key(x,y,z));
 const plateHeld=(n:Pos,p=playerCell)=>!!p&&Math.abs(n.x-p.x)<.54&&Math.abs(n.z-p.z)<.54&&p.y>=n.y-.12&&p.y<=n.y+.23;
 function notifyObserver(x:number,y:number,z:number){
   for(const [dx,,dz] of horizontal){
     const n=cell(x+dx,y,z+dz);
     if(!n||n.kind!=='observer'||n.until>now||n.start>now)continue;
     const [fx,fz]=redDirections[n.facing];
     if(fx!==dx||fz!==dz)continue;
     n.start=now+1;n.until=now+2;timers=true;
   }
 }
 function changedBlock(x:number,y:number,z:number){
   if(!cells.size)return;
   dirty=true;
   notifyObserver(x,y,z);
 }
 function place(x:number,y:number,z:number,kind:RedKind,facing:RedFacing='north'){
   const id=key(x,y,z);
   if(cells.size>=componentLimit||cells.has(id)||![x,y,z].every(Number.isSafeInteger)||!Object.prototype.hasOwnProperty.call(redstoneIds,kind)||!Object.prototype.hasOwnProperty.call(redDirections,facing))return false;
   const n:CellState={x,y,z,kind,facing,delay:1,subtract:false,note:0,power:kind==='block'||kind==='torch'?15:0,
     active:kind==='block'||kind==='torch',until:0,start:0,due:0,pendingPower:0,lastInput:false,burnedUntil:0,flips:[]};
   cells.set(id,n);
   if(kind==='dust')wires.set(id,n);
   if(kind==='plate')plates.set(id,n);
   changedBlock(x,y,z);revision++;
   return true;
 }
 function remove(x:number,y:number,z:number){
   const id=key(x,y,z);
   if(!cells.delete(id))return false;
   snapshots.delete(id);plates.delete(id);wires.delete(id);
   changedBlock(x,y,z);revision++;return true;
 }
 function use(x:number,y:number,z:number){
   const n=cell(x,y,z);if(!n)return false;
   switch(n.kind){
     case 'lever': n.active=!n.active;n.power=n.active?15:0;break;
     case 'button': if(n.until>now)return true;n.until=now+10;n.power=15;n.active=true;break;
     case 'repeater':n.delay=n.delay%4+1;n.due=0;break;
     case 'comparator':n.subtract=!n.subtract;n.due=0;break;
     case 'daylight': n.subtract=!n.subtract;break;
     case 'note': n.note=(n.note+1)%25;break;
     default:return false;
   }
   changedBlock(x,y,z);revision++;
   return true;
 }
 function rotate(x:number,y:number,z:number){
   const n=cell(x,y,z);
   if(!n||!directional(n.kind)&&!((n.kind==='piston'||n.kind==='stickyPiston')&&!n.active))return false;
   n.facing=facings[(facings.indexOf(n.facing)+1)%facings.length];
   n.due=0;changedBlock(x,y,z);revision++;
   return true;
 }
 // A directional device can send only through its front port. Redstone
 // torches do not send back to their floor attachment.
 function emission(n:RedNode|undefined,dx:number,dy:number,dz:number,fromDust=true){
   if(!n||!n.power)return 0;
   if(n.kind==='dust')return fromDust&&dy<=0?n.power:0;
   if(!drives(n.kind))return 0;
   if(n.kind==='torch')return dy>=0?n.power:0;
   if(!directional(n.kind))return n.power;
   const [fx,fz]=redDirections[n.facing];
   return dx===fx&&dy===0&&dz===fz?n.power:0;
 }
 function supportedBlockPower(x:number,y:number,z:number,ex?:RedNode,allowDust=true){
   if(!isSolid(x,y,z))return 0;
   let strength=0;
   for(const [dx,dy,dz] of dirs){
     const from=cell(x+dx,y+dy,z+dz);
     if(!from||from===ex)continue;
     // Horizontal dust may power a solid block. Wire-to-wire transfer
     // through solids is disabled in wire assembly to prevent feedback.
     strength=Math.max(strength,emission(from,-dx,-dy,-dz,allowDust));
     if(strength===15)break;
   }
   return strength;
 }
 function port(n:RedNode,dx:number,dy:number,dz:number,powerThroughSolid=true){
   const x=n.x+dx,y=n.y+dy,z=n.z+dz;
   const from=cell(x,y,z);
   const direct=emission(from,-dx,-dy,-dz);
   if(direct||from&&(from.kind==='dust'||drives(from.kind)))return direct;
   return powerThroughSolid?supportedBlockPower(x,y,z,n):0;
 }
 function wireNeighbors(n:RedNode){
   const out:CellState[]=[];
   for(const [dx,,dz] of horizontal){
     const x=n.x+dx,z=n.z+dz;
     const same=wires.get(key(x,n.y,z));
     if(same){out.push(same);continue;}
     if(isSolid(x,n.y,z)&&!isSolid(n.x,n.y+1,n.z)){
       const step=wires.get(key(x,n.y+1,z));if(step)out.push(step);
     }else if(!isSolid(x,n.y,z)&&isSolid(n.x,n.y-1,n.z)){
       const step=wires.get(key(x,n.y-1,z));if(step)out.push(step);
     }
   }
   return out;
 }
 function settleWires(){
   if(!wires.size)return;
   const frontier:CellState[]=[];
   for(const n of wires.values()){
     let p=supportedBlockPower(n.x,n.y-1,n.z,n,false);
     for(const [dx,dy,dz] of dirs){
       const from=cell(n.x+dx,n.y+dy,n.z+dz);
       p=Math.max(p,emission(from,-dx,-dy,-dz,false));
       if(p===15)break;
     }
     n.power=p;
     if(p>1)frontier.push(n);
   }
   for(let head=0;head<frontier.length;head++){
     const n=frontier[head],next=n.power-1;
     if(next<=0)continue;
     for(const other of wireNeighbors(n)){
       if(other.power>=next)continue;
       other.power=next;frontier.push(other);
     }
   }
   for(const n of wires.values())n.active=n.power>0;
 }
 function delay(n:CellState,target:number,period:number,out:Map<CellState,number>){
   if(n.power===target){n.due=0;return;}
   if(!n.due||n.pendingPower!==target){n.pendingPower=target;n.due=now+Math.max(0,period);}
   if(n.due<=now){n.due=0;out.set(n,target);}
   else timers=true;
 }
 function repeaterLocked(n:RedNode,dx:number,dz:number){
   const s=cell(n.x+dx,n.y,n.z+dz);
   return !!s&&(s.kind==='repeater'||s.kind==='comparator')&&emission(s,-dx,0,-dz)>0;
 }
 function refreshDevices(){
   for(const n of cells.values()){
     switch(n.kind){
       case 'button':
         n.power=n.until>now?15:0;n.active=n.power>0;timers||=n.active;break;
       case 'plate': n.active=plateHeld(n);n.power=n.active?15:0;break;
       case 'daylight': n.power=n.subtract?15-daylight:daylight;n.active=n.power>0;break;
       case 'observer':
         n.power=n.start>0&&now>=n.start&&now<n.until?15:0;
         n.active=n.power>0;if(n.until>now)timers=true;
         break;
     }
   }
 }
 function refreshDelayedOutputs(){
   const ready=new Map<CellState,number>();
   for(const n of cells.values()){
     switch(n.kind){
       case 'torch':{
         if(n.burnedUntil>now){n.power=0;n.active=false;timers=true;break;}
         const target=supportedBlockPower(n.x,n.y-1,n.z,n)>0?0:15;
         delay(n,target,1,ready);break;
       }
       case 'repeater':{
         const [dx,dz]=redDirections[n.facing];
         if(repeaterLocked(n,-dz,dx)||repeaterLocked(n,dz,-dx)){n.due=0;break;}
         const target=port(n,-dx,0,-dz)>0?15:0;
         // An arriving short pulse still turns on a repeater after its delay.
         // Its falling transition then waits for the same delay.
         if(n.due&&n.pendingPower===15&&n.power===0&&!target){
           if(n.due<=now){n.due=0;ready.set(n,15);}else timers=true;
         }else delay(n,target,n.delay,ready);
         break;
       }
       case 'comparator':{
         const [dx,dz]=redDirections[n.facing],back=Math.max(port(n,-dx,0,-dz),containerSignal?.(n.x-dx,n.y,n.z-dz)??0);
         const side=Math.max(port(n,-dz,0,dx,false),port(n,dz,0,-dx,false));
         delay(n,n.subtract?Math.max(0,back-side):back>=side?back:0,1,ready);break;
       }
     }
   }
   for(const [n,target] of ready){
     if(n.kind==='torch'&&n.power===15&&target===0){
       n.flips=n.flips.filter(t=>now-t<30);n.flips.push(now);
       if(n.flips.length>=8){n.burnedUntil=now+80;timers=true;}
     }
     n.power=target;n.active=target>0;
   }
   return ready.size>0;
 }
 function refreshReceivers(){
   for(const n of cells.values()){
     if(!receiver(n.kind))continue;
     let signal=0;
     for(const [dx,dy,dz] of dirs){
       if(n.kind==='piston'||n.kind==='stickyPiston'){
         const [fx,fz]=redDirections[n.facing];
         if(!dy&&dx===fx&&dz===fz)continue;
       }
       signal=Math.max(signal,port(n,dx,dy,dz));
       if(signal===15)break;
     }
     const powered=signal>0;
     if(n.kind==='bulb'){
       if(powered&&!n.lastInput)n.active=!n.active;
     }else if(n.kind==='lamp'){
       if(powered){n.active=true;n.until=now+2;}
       else if(n.active&&n.until<=now)n.active=false;
       else if(n.active)timers=true;
     }else n.active=powered;
     n.lastInput=powered;n.power=signal;
   }
 }
 function tick(player?:Pos,light=15){
   if(!cells.size){dirty=timers=false;return 0;}
   playerCell=player;const nextLight=Math.max(0,Math.min(15,Math.round(light)));
   if(daylight!==nextLight){daylight=nextLight;dirty=true;}
   let plateChanged=false;
   for(const p of plates.values())if(p.active!==plateHeld(p)){plateChanged=true;break;}
   if(!dirty&&!timers&&!plateChanged)return 0;
   now++;dirty=timers=false;
   refreshDevices();settleWires();
   if(refreshDelayedOutputs())settleWires();
   refreshReceivers();
   const diffs:{n:CellState;previous:RedNode|undefined}[]=[];
   for(const [id,n] of cells){
     const previous=snapshots.get(id);
     if(previous&&same(previous,n))continue;
     const next:RedNode={x:n.x,y:n.y,z:n.z,kind:n.kind,facing:n.facing,power:n.power,active:n.active,delay:n.delay,subtract:n.subtract,note:n.note};
     snapshots.set(id,next);diffs.push({n,previous});
   }
   // Refresh the next tick once after outbound changes so downstream
   // delayed components can see transitions. It goes idle after settling.
   dirty||=diffs.length>0;
   if(diffs.length)revision++;
   for(const {n,previous} of diffs){
     if(previous&&previous.power!==n.power)notifyObserver(n.x,n.y,n.z);
     if(cells.get(key(n.x,n.y,n.z))===n)onChange?.(n,previous);
   }
   return diffs.length;
 }
 return {at,place,remove,use,rotate,tick,changedBlock,nodes:():Iterable<RedNode>=>cells.values(),
   powerAt(x:number,y:number,z:number){const n=cell(x,y,z);return n?.power??supportedBlockPower(x,y,z);},
   revision:()=>revision,
 };
}
