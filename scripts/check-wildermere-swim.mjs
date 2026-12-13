import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url);
const root=fileURLToPath(new URL('..',import.meta.url));
const tmp=mkdtempSync(path.join(root,'.qa-swim-'));
try{
 execFileSync(process.execPath,[require.resolve('typescript/bin/tsc'),'--target','es2020','--module','commonjs','--moduleResolution','node','--skipLibCheck','--strict','--outDir',tmp,'src/components/folio/wildPhysics.ts'],{cwd:root,stdio:'inherit'});
 const {moveSwimming,submergedAt,overlapsWild,standingHeight,sweepHeight}=require(path.join(tmp,'wildPhysics.js'));
 const almost=(actual,expected)=>assert(Math.abs(actual-expected)<.001,`${actual} != ${expected}`);
 const world=(cliff=4,ceiling=Infinity)=>({
   spawn:{x:0,y:3,z:0},surfaceAt:()=>3,
   getBlock(x,y){return y===0||y>=ceiling||x>=2&&y<cliff?3:x<2&&y<=2?10:0;},
   waterSurface(x,y){return x<2&&y>0&&y<=2?(y===2?2+8/9:y+1):null;}
 });
 // Swim from the bottom to the surface even while moving into a shoreline wall.
 const lake=world(3),dt=.025;
 let position={x:1,y:1,z:0},velocity=0;
 for(let step=0;step<80&&submergedAt(lake,position);step++){
   ({position,velocity}=moveSwimming(lake,position,velocity,.075,0,standingHeight,true,false,dt));
   assert(!overlapsWild(lake,position),'no body clipping at the shoreline');
 }
 assert(!submergedAt(lake,position),'Space+forward exits');
 almost(position.y,3);
 // At the ledge, the dry movement can continue without water snapping feet back.
 assert(sweepHeight(lake,position,-.032,standingHeight).hit);
 const deep=world();
 position={x:0,y:1.4,z:0};velocity=0;
 for(let step=0;step<55;step++)({position,velocity}=moveSwimming(deep,position,velocity,0,0,standingHeight,true,false,dt));
 almost(position.y,2+8/9-.12);
 for(let step=0;step<55;step++)({position,velocity}=moveSwimming(deep,position,velocity,0,0,standingHeight,false,true,dt));
 almost(position.y,1);
 position={x:1,y:1,z:0};velocity=0;
 const wall=world(6,4);
 for(let n=0;n<80;n++){
   ({position,velocity}=moveSwimming(wall,position,velocity,.072,0,standingHeight,true,false,dt));
   assert(position.x<1.27&&position.y<=4-standingHeight+1e-7,'no climbing through a wall or ceiling');
   assert(!overlapsWild(wall,position));
 }
 const shallow={...deep,waterSurface:()=>2+1/9};
 assert(submergedAt(shallow,{x:0,y:2,z:0}));
 assert(!submergedAt(shallow,{x:0,y:2.15,z:0}));
 console.log('Water movement passed: rise, dive, walk out over a shoreline, head clearance, no wall clip, and shallow flow depth.');
}finally{rmSync(tmp,{recursive:true,force:true});}
