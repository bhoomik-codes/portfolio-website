import {textureId} from './blockPack';
// Block-state geometry for Bhoomik's authored cabin. Coordinates are centered
// like the Folio exhibits; geometry only, never Litematica entities or NBT.
export type CabinData={width:number;height:number;length:number;palette:[string,Record<string,string>][];data:string};
type Box=[number,number,number,number,number,number];
type CabinBox={x:number;y:number;z:number;w:number;h:number;d:number};
type P=Record<string,string>;
const square:Box=[0,.5,0,1,1,1];
const facings:Record<string,[number,number]>={north:[0,-1],south:[0,1],east:[1,0],west:[-1,0]};
const nonSolid=/^(air|target|short_grass|tall_grass|cornflower|poppy|dandelion|azure_bluet|oxeye_daisy|lantern|waxed_lightning_rod|shelf_mushroom)$/;
function material(id:string){
 const tex=textureId(id);if(tex)return 'pack:'+tex;
 if(id.includes('copper'))return (id.includes('chiseled')?'chisel':'cut')+(id.includes('oxidized')?'Oxidized':id.includes('weathered')?'Weathered':id.includes('exposed')?'Exposed':'Fresh');
 if(id.includes('poplar_leaves'))return id.split('_')[0];
 if(id==='poplar_log')return 'poplar';
 if(id==='spruce_log')return 'spruceBark';
 if(id.startsWith('spruce'))return 'spruce';
 if(id==='stone_bricks')return 'stone';
 if(id.startsWith('cobble'))return 'cobble';
 if(id==='green_stained_glass_pane')return 'greenGlass';
 if(id==='deepslate_brick_wall')return 'deepslate';
 if(id==='grass_block')return 'grass';
 if(id==='dirt')return 'dirt';
 if(id==='poppy'||id==='shelf_mushroom')return 'red';
 if(id==='dandelion')return 'yellow';
 if(id==='cornflower')return 'flowerBlue';
 if(id==='azure_bluet'||id==='oxeye_daisy')return 'snow';
 if(/grass/.test(id))return 'leaf';
 if(/lantern/.test(id))return 'dark';
 if(/rod/.test(id))return 'cutFresh';
 return 'stone2';
}
function foliage(id:string){return id.endsWith('_leaves')}
function boxes(id:string,p:P):Box[]{
  if(id.endsWith('_slab'))return p.type==='double'?[square]:[[0,p.type==='top'?.75:.25,0,1,.5,1]];
  if(id.endsWith('_stairs')){
    const [dx,dz]=facings[p.facing]??facings.north;
    const a:Box[]=[[0,p.half==='top'?.75:.25,0,1,.5,1]];
    for(const x of [-.25,.25])for(const z of [-.25,.25]){
      const front=x*dx+z*dz>0;
      const left=x*dz-z*dx>0;
      if(p.shape?.startsWith('outer')?front&&(p.shape.endsWith('left')?left:!left):p.shape?.startsWith('inner')?front||(p.shape.endsWith('left')?left:!left):front) a.push([x,p.half==='top'?.25:.75,z,.5,.5,.5]);
    }
    return a;
  }
  if(id.endsWith('_pane')||id.endsWith('_fence')||id.endsWith('_wall')){
    const glass=id.endsWith('_pane'),wall=id.endsWith('_wall'),post=glass?.11:wall?.43:.23;
    const a:Box[]=glass||!wall||p.up!=='false'?[[0,.5,0,post,1,post]]:[];
    for(const [dir,[dx,dz]] of Object.entries(facings)){
      if(!p[dir]||p[dir]==='false'||p[dir]==='none')continue;
      const width=glass?.105:wall?.28:.14;
      const bars=glass||wall?[.5]:[.32,.73];
      for(const y of bars)a.push([dx*.27,y,dz*.27,dx?.54:width,glass?1:wall?p[dir]==='tall'?1:.85:.17,dz?.54:width]);
    }
    return a;
  }
  if(id.endsWith('_fence_gate')){
    const [dx]=facings[p.facing]??facings.north,w=dx?.16:1,d=dx?1:.16;
    if(p.open==='true')return dx?[[.25,.55,-.34,.5,.56,.16],[.25,.55,.34,.5,.56,.16]]:[[-.34,.55,.25,.16,.56,.5],[.34,.55,.25,.16,.56,.5]];
    return [[0,.38,0,w,.16,d],[0,.72,0,w,.16,d]];
  }
  if(id.endsWith('grass'))return [[-.16,.26,0,.09,.5,.09],[.12,.33,-.08,.09,.64,.09],[.02,.23,.14,.09,.44,.09]];
  if(/cornflower|poppy|dandelion|azure_bluet|oxeye_daisy/.test(id))return [[0,.45,0,.28,.16,.28]];
  if(id==='lantern')return [[0,p.hanging==='true'?.73:.23,0,.35,.47,.35]];
  if(id.endsWith('_rod'))return [[0,.44,0,.16,.88,.16],[0,.85,0,.25,.15,.25]];
  if(id==='shelf_mushroom'){
    const [dx,dz]=facings[p.facing]??facings.north;
    return [[dx*.27,.39,dz*.27,dx?.46:.71,.2,dz?.46:.71]];
  }
  return [square];
}
export function cabinScene(data:CabinData,add:(kind:string,x:number,y:number,z:number,w?:number,h?:number,d?:number)=>void){
 const {width,height,length,palette}=data;
 const packed=atob(data.data),raw=new Uint8Array(width*height*length);
 let write=0;
 for(let i=0;i<packed.length;i+=2){const n=packed.charCodeAt(i)+1;if(i+1>=packed.length||write+n>raw.length)throw new Error("Invalid cabin runs");raw.fill(packed.charCodeAt(i+1),write,write+n);write+=n;}
 if(width<1||height<1||length<1||raw.length!==write||!Array.isArray(palette))throw new Error('Cabin geometry could not be read.');
 const cx=Math.floor(width/2),cz=Math.floor(length/2);
 const walls=new Map<string,CabinBox[]>();
 const saved=(x:number,y:number,z:number)=>x>=0&&x<width&&y>=0&&y<height&&z>=0&&z<length?palette[raw[(y*length+z)*width+x]]?.[0]??'minecraft:air':'minecraft:air';
 const isOpaque=(id:string)=>!id.endsWith('air')&&!id.includes('leaves')&&!id.includes('pane')&&!id.includes('target');
 for(let j=0;j<raw.length;j++){
   const state=palette[raw[j]];if(!state)throw new Error('Invalid cabin palette');
   const id=state[0].replace('minecraft:',''), props=state[1]??{};
   if(id==='air'||id==='target')continue;
   const x=j%width,y=Math.floor(j/(width*length)),z=Math.floor(j/width)%length,kx=x-cx,kz=z-cz;
   const parts=boxes(id,props);
   const hidden=y===0&&id==='grass_block'&&isOpaque(saved(x,y+1,z)); 
   if(id==='lantern'){add('gold',kx,y+(props.hanging==='true'?.73:.23),kz,.25,.35,.25);add('dark',kx,y+(props.hanging==='true'?.95:.46),kz,.37,.09,.37);}
   for(const [dx,dy,dz,w,h,d] of parts){
      if(!hidden)add(material(id),kx+dx,y+dy,kz+dz,w,h,d);
      if(!nonSolid.test(id)&&!foliage(id)){
        const key=kx+','+kz;(walls.get(key)??(walls.set(key,[]),walls.get(key)!)).push({x:kx+dx,y:y+dy,z:kz+dz,w,h,d});
      }
   }
   if(/cornflower|poppy|dandelion|azure_bluet|oxeye_daisy/.test(id))add('leaf',kx,y+.18,kz,.073,.38,.073);
 }
 const nearby=(x:number,z:number)=>{
   const hit:CabinBox[]=[];
   for(const u of new Set([Math.round(x-.20),Math.round(x+.20)]))for(const v of new Set([Math.round(z-.20),Math.round(z+.20)]))hit.push(...(walls.get(u+','+v)??[]));
   return hit.filter(b=>Math.abs(x-b.x)<b.w*.5+.195&&Math.abs(z-b.z)<b.d*.5+.195);
 };
 return {
   width,length,cx,cz,
   collision(x:number,y:number,z:number,radius=.195,height=1.76){
     return nearby(x,z).some(o=>Math.abs(x-o.x)<o.w*.5+radius&&Math.abs(z-o.z)<o.d*.5+radius&&y+height>o.y-o.h*.5+.004&&y<o.y+o.h*.5-.004);
   },
   floor(x:number,z:number,max:number){
     let out=0;
     for(const o of nearby(x,z)){const y=o.y+o.h*.5;if(y<=max&&y>out)out=y}
     return out;
   },
   blocksRay(x:number,y:number,z:number){
     return nearby(x,z).some(o=>Math.abs(x-o.x)<o.w*.5&&Math.abs(z-o.z)<o.d*.5&&Math.abs(y-o.y)<o.h*.5);
   },
 };
}
