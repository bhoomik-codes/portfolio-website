// Plans one Java-style voxel move before modifying the world. Coordinates are
// integer cells, and the piston direction always points out from the base.
export type PistonCell={x:number;y:number;z:number};
export type PistonMove={from:PistonCell;to:PistonCell;id:number};
export type PistonAdhesive='honey'|'slime'|null;
export const PISTON_LIMIT=12;
type PistonRequest={
  origin:PistonCell;
  direction:PistonCell;
  mode:'push'|'pull';
  read:(at:PistonCell)=>number;
  isEmpty:(id:number,at:PistonCell)=>boolean;
  isMovable:(id:number,at:PistonCell)=>boolean;
  adhesive:(id:number)=>PistonAdhesive;
  canAdhere?:(id:number,at:PistonCell)=>boolean;
  canEnter?:(at:PistonCell,id:number)=>boolean;
  maxBlocks?:number;
};
const sides:readonly PistonCell[]=[
  {x:-1,y:0,z:0},{x:1,y:0,z:0},{x:0,y:-1,z:0},
  {x:0,y:1,z:0},{x:0,y:0,z:-1},{x:0,y:0,z:1},
];
const offset=(p:PistonCell,v:PistonCell,n=1):PistonCell=>({x:p.x+v.x*n,y:p.y+v.y*n,z:p.z+v.z*n});
const same=(a:PistonCell,b:PistonCell)=>a.x===b.x&&a.y===b.y&&a.z===b.z;
const dot=(a:PistonCell,b:PistonCell)=>a.x*b.x+a.y*b.y+a.z*b.z;
const key=(p:PistonCell)=>p.x+','+p.y+','+p.z;

export function planPistonMove(request:PistonRequest):PistonMove[]|null{
  const {origin,direction,mode,read,isEmpty,isMovable,adhesive,canAdhere,canEnter}=request;
  if(![origin.x,origin.y,origin.z,direction.x,direction.y,direction.z].every(Number.isSafeInteger)
     ||Math.abs(direction.x)+Math.abs(direction.y)+Math.abs(direction.z)!==1)return null;
  const step=mode==='push'?direction:offset({x:0,y:0,z:0},direction,-1);
  const max=request.maxBlocks??PISTON_LIMIT;
  if(!Number.isInteger(max)||max<0||max>PISTON_LIMIT)return null;
  const work:PistonMove[]=[],discovered=new Set<string>();
  // Optional adhesive branches may touch immovable blocks without attaching.
  // Anything directly in a destination cell, however, must move or stop the plan.
  function add(at:PistonCell,required:boolean){
    if(same(at,origin))return !required;
    const k=key(at);
    if(discovered.has(k))return true;
    const id=read(at);
    if(isEmpty(id,at))return true;
    if(!isMovable(id,at))return !required;
    if(work.length===max)return false;
    const to=offset(at,step);
    if(same(to,origin)||canEnter&&!canEnter(to,id))return false;
    work.push({from:at,to,id});
    discovered.add(k);
    return true;
  }

  if(!add(offset(origin,direction,mode==='push'?1:2),true))return null;
  for(let i=0;i<work.length;i++){
    const {from,to,id}=work[i];
    if(!add(to,true))return null;
    const stick=adhesive(id);
    if(!stick)continue;
    for(const side of sides){
      // Forward contact is already included as a destination dependency.
      if(same(side,step))continue;
      const next=offset(from,side);
      if(same(next,origin))continue;
      const other=read(next);
      if(isEmpty(other,next)||canAdhere&&!canAdhere(other,next))continue;
      const otherAdhesive=adhesive(other);
      if(otherAdhesive&&stick!==otherAdhesive)continue;
      if(!add(next,false))return null;
    }
  }
  // Forwardmost cells must vacate their positions before the blocks behind
  // occupy them. Adhesive cycles converge through the discovered set above.
  return work.sort((a,b)=>dot(b.from,step)-dot(a.from,step));
}
