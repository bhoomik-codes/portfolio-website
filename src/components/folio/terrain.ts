import * as T from 'three';
type Material='grass'|'dirt'|'path'|'stone2'|'sand';
type Column={x:number;z:number;top:number;material:Material;wet:boolean};
type Tree={x:number;z:number;top:number;height:number;color:'leaf'|'yellow'|'orange'|'red'};
export type Terrain=ReturnType<typeof generateTerrain>;
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const ease=(t:number)=>t*t*(3-2*t);
const clamp=(n:number,a:number,b:number)=>Math.max(a,Math.min(b,n));
const herbs=['leaf','yellow','orange','red'] as const;
export function generateTerrain(seed='Wildermere'){
 const radius=36,width=radius*2+1,waterLine=1.62,spawn={x:0,z:4};
 const seedNum=Array.from(seed).reduce((n,c)=>Math.imul(n^(c.codePointAt(0)??0),16777619),2166136261);
 const hash=(x:number,z:number,salt=0)=>{
   let n=seedNum^Math.imul(x,521288629)^Math.imul(z,1597334677)^Math.imul(salt,19349663);
   n=Math.imul(n^(n>>>16),0x7feb352d);n=Math.imul(n^(n>>>15),0x846ca68b);
   return ((n^(n>>>16))>>>0)/4294967296;
 };
 const noise=(x:number,z:number,s:number)=>{
   const i=Math.floor(x),j=Math.floor(z),a=ease(x-i),b=ease(z-j);
   return mix(mix(hash(i,j,s),hash(i+1,j,s),a),mix(hash(i,j+1,s),hash(i+1,j+1,s),a),b);
 };
 const lakeX=Math.round(1+hash(0,0,4)*4),lakeZ=Math.round(-9-hash(0,0,7)*4);
 const columns:Column[]=[],trees:Tree[]=[];
 for(let z=-radius;z<=radius;z++)for(let x=-radius;x<=radius;x++){
   let h=2.2+noise(x/19,z/19,1)*5.6+noise(x/7,z/7,2)*1.9+noise(x/3,z/3,3)*.65;
   const distance=Math.hypot((x-lakeX)/(7+hash(0,0,6)*2),(z-lakeZ)/8.3)+(noise(x/5,z/5,8)-.5)*.35;
   h=mix(h,-.5+(noise(x/5,z/5,10)-.5)*1.1,ease(clamp((1.45-distance)/.8,0,1)));
   if(z<lakeZ+1){
     const center=lakeX+Math.sin((z-lakeZ)*.15)*5.1+(z-lakeZ)*.09;
     h=mix(h,.48,ease(clamp((3.9-Math.abs(x-center))/3.5,0,1)*clamp((lakeZ+1-z)/4,0,1)));
   }
   const d=Math.hypot(x-spawn.x,z-spawn.z);
   if(d<7) h=mix(3,h,ease(clamp((d-2.6)/4.4,0,1)));
   const top=Math.floor(h),wet=top<waterLine,grain=hash(x,z,13);
   const path=!wet&&Math.abs(x)<1.35&&z<=spawn.z+2&&z>=lakeZ+4;
   const material:Material=wet||top===2?'sand':path?'path':top>=7&&grain>.34?'stone2':grain>.91?'dirt':'grass';
   columns.push({x,z,top,material,wet});
   if(material==='grass'&&d>7&&Math.abs(x)<radius-3&&Math.abs(z)<radius-3&&grain>.975){
     let first=true;
     for(let dz=-2;dz<=2;dz++)for(let dx=-2;dx<=2;dx++)if((dx||dz)&&hash(x+dx,z+dz,13)>grain)first=false;
     if(first)trees.push({x,z,top,height:3+Math.floor(hash(x,z,14)*4),color:herbs[Math.floor(hash(x,z,15)*herbs.length)]});
   }
 }
 const lower=(i:number,j:number)=>{columns[i].top=Math.min(columns[i].top,columns[j].top+1)};
 for(let i=0;i<columns.length;i++){if(i%width)lower(i,i-1);if(i>=width)lower(i,i-width)}
 for(let i=columns.length-1;i>=0;i--){if(i%width<width-1)lower(i,i+1);if(i+width<columns.length)lower(i,i+width)}
 const columnAt=(x:number,z:number)=>columns[(clamp(Math.round(z),-radius,radius)+radius)*width+clamp(Math.round(x),-radius,radius)+radius];
 for(const col of columns){col.wet=col.top<waterLine;if(col.wet||col.top===2)col.material='sand';else if(col.material==='stone2'&&col.top<7)col.material='grass'}
 for(let i=trees.length-1;i>=0;i--){const t=trees[i],col=columnAt(t.x,t.z);if(col.material!=='grass')trees.splice(i,1);else t.top=col.top}
 return {radius,spawn,columns,trees,groundAt:(x:number,z:number)=>columnAt(x,z).top,waterAt:(x:number,z:number)=>columnAt(x,z).wet?waterLine:null,waterLine};
}
type Point=[number,number,number];
type Buffer={positions:number[];index:number[];uv:number[]};
const buffer=():Buffer=>({positions:[],index:[],uv:[]});
function quad(dest:Buffer,a:Point,b:Point,c:Point,d:Point,top=false,uv?:number[]){
 const offset=dest.positions.length/3;
 dest.positions.push(...a,...b,...c,...d);
 dest.index.push(offset,offset+1,offset+2,offset,offset+2,offset+3);
 dest.uv.push(...(uv??(top?[0,1,0,0,1,0,1,1]:[0,0,0,1,1,1,1,0])));
}
function geo(dest:Buffer){
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(dest.positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(dest.uv,2));g.setIndex(dest.index);g.computeVertexNormals();g.computeBoundingSphere();
 return g;
}
export function createTerrainGround(terrain:Terrain,materials:Readonly<Record<string,T.Material>>){
 const buffers:Partial<Record<Material,Buffer>>={};
 const put=(key:Material,a:Point,b:Point,c:Point,d:Point,top=false)=>quad(buffers[key]??=buffer(),a,b,c,d,top);
 const adjacent=(x:number,z:number)=>Math.abs(x)>terrain.radius||Math.abs(z)>terrain.radius?-4:terrain.groundAt(x,z);
 for(const {x,z,top,material} of terrain.columns){
   const l=x-.5,r=x+.5,n=z-.5,s=z+.5;
   put(material,[l,top,n],[l,top,s],[r,top,s],[r,top,n],true);
   const layer=(y:number):Material=>material==='sand'&&y>=top-2?'sand':material==='stone2'||y<top-3?'stone2':'dirt';
   for(let y=adjacent(x+1,z);y<top;y++)put(layer(y),[r,y,n],[r,y+1,n],[r,y+1,s],[r,y,s]);
   for(let y=adjacent(x-1,z);y<top;y++)put(layer(y),[l,y,s],[l,y+1,s],[l,y+1,n],[l,y,n]);
   for(let y=adjacent(x,z-1);y<top;y++)put(layer(y),[l,y,n],[l,y+1,n],[r,y+1,n],[r,y,n]);
   for(let y=adjacent(x,z+1);y<top;y++)put(layer(y),[r,y,s],[r,y+1,s],[l,y+1,s],[l,y,s]);
 }
 const mesh=new T.Group(),geometries:T.BufferGeometry[]=[];
 mesh.name='Wilds terrain';
 for(const key of Object.keys(buffers) as Material[]){const g=geo(buffers[key]!);mesh.add(new T.Mesh(g,materials[key]));geometries.push(g)}
 return {mesh,dispose(){geometries.forEach(g=>g.dispose())}};
}
export function createWaterSurface(terrain:Terrain){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=32;
 const ctx=canvas.getContext('2d')!;
 for(let y=0;y<32;y++)for(let x=0;x<32;x++){const t=Math.sin((x*13.17+y*57.29)*21.31)*43758.5453;ctx.fillStyle=t-Math.floor(t)>.64?'#509fbd':'#4694b1';ctx.fillRect(x,y,1,1)}
 for(const [x,y,w] of [[0,3,8],[13,1,6],[22,6,10],[5,12,9],[18,14,8],[0,21,11],[14,24,7],[23,28,9],[6,31,8]]){ctx.fillStyle='#6bb9cd';ctx.fillRect(x,y,w,1);ctx.fillStyle='#59a9c2';ctx.fillRect(x+2,y+1,w-2,1)}
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.NearestFilter;map.minFilter=T.NearestMipmapNearestFilter;
 const buf=buffer();
 for(const {x,z,wet} of terrain.columns){
   if(!wet)continue;
   const a=x-.5,b=x+.5,c=z-.5,d=z+.5,y=terrain.waterLine;
   quad(buf,[a,y,c],[a,y,d],[b,y,d],[b,y,c],true,[a/4,c/4,a/4,d/4,b/4,d/4,b/4,c/4]);
 }
 const geometry=geo(buf),material=new T.MeshBasicMaterial({map,transparent:true,opacity:.76,depthWrite:false,side:T.DoubleSide});
 const mesh=new T.Mesh(geometry,material);mesh.name='Wilds lake and stream';
 return {mesh,update(elapsed:number){map.offset.set(elapsed*.056%1,elapsed*.024%1)},dispose(){geometry.dispose();material.dispose();map.dispose()}};
}
