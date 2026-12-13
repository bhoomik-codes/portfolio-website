import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import * as T from 'three';
const require=createRequire(import.meta.url);
const root=fileURLToPath(new URL('..',import.meta.url));
const tmp=mkdtempSync(path.join(root,'.qa-water-'));
try{
 execFileSync(process.execPath,[require.resolve('typescript/bin/tsc'),'--target','es2020','--module','commonjs','--moduleResolution','node','--skipLibCheck','--strict','--outDir',tmp,'src/components/folio/chunkWorld.ts'],{cwd:root,stdio:'inherit'});
 const {createChunkWorld,isSolidBlock}=require(path.join(tmp,'chunkWorld.js'));
 const w=createChunkWorld('water regression'), dirty=new Set();
 const tick=(budget)=>w.tickWater((x,z)=>dirty.add(x+','+z),budget);
 const settle=()=>{
   let i=0;while(w.waterPending()&&i++<200)tick();
   assert.equal(w.waterPending(),0,'flow settles rather than cycling');
 };
 // A raised test shelf crosses the x=16 chunk edge (and sits above natural terrain).
 for(let z=26;z<=44;z++)for(let x=4;x<=26;x++)assert(w.setBlock(x,60,z,3));
 settle();dirty.clear();
 assert(w.setBlock(14,61,35,10));
 tick();assert.equal(w.waterState(15,61,35),1);assert.equal(w.waterState(16,61,35),-1);
 settle();
 let last=62;
 for(let distance=0;distance<=7;distance++){
   const x=14+distance;
   assert.equal(w.waterState(x,61,35),distance);
   assert.equal(w.getBlock(x,61,35),10);assert(!isSolidBlock(w.getBlock(x,61,35)));
   const top=w.waterSurface(x,61,35);assert(top<last);last=top;
 }
 assert.equal(w.waterState(22,61,35),-1);assert(dirty.has('16,35'));
 const target=w.hitTest(new T.Vector3(14,65,35),new T.Vector3(0,-1,0),6,true);
 assert.equal(target?.id,10);assert.equal(target?.hit.y,61);assert(Math.abs(target.distance-(65-w.waterSurface(14,61,35)))<1e-6);
 assert.equal(w.hitTest(new T.Vector3(14,65,35),new T.Vector3(0,-1,0),6)?.id,3);
 const mat=new T.MeshBasicMaterial(),mats={stone2:mat,wildWater:mat};
 for(const chunk of [0,1]){
   const mesh=w.meshChunk(chunk,2,mats);
   const water=mesh.group.children.find(m=>m.renderOrder===1);
   assert(water);const ys=new Set();
   for(let i=0;i<water.geometry.attributes.position.count;i++)ys.add(water.geometry.attributes.position.getY(i));
   assert(ys.size>=6,'mesh has distinct exposed water heights');
   mesh.dispose();w.unloadChunk(chunk,2);
 }
 assert.equal(w.waterState(17,61,35),3,'flow survives unloading its chunk');
 assert(w.setBlock(15,61,35,3));settle();
 assert.equal(w.waterState(15,61,35),-1);
 assert.equal(w.waterState(16,61,35),4,'flow travels around rather than through a block');
 assert(w.setBlock(15,61,35,0));settle();assert.equal(w.waterState(16,61,35),2);
 assert(w.setBlock(14,61,35,0));settle();
 for(let x=7;x<=21;x++)assert.equal(w.waterState(x,61,35),-1,'removing a source drains its flow');
 // Vertical water enters a shaft and spreads from its landing.
 assert(w.setBlock(14,65,35,10));settle();
 assert.equal(w.waterState(14,64,35),8);
 assert.equal(w.waterState(14,61,35),8);
 assert.equal(w.waterState(15,61,35),1);
 assert.equal(w.waterState(15,64,35),-1);
 assert(w.setBlock(14,65,35,0));settle();assert.equal(w.waterState(14,61,35),-1);
 const natural=createChunkWorld('1662793134');
 let source;
 for(let x=-10;x<10&&!source;x++)for(let z=-25;z<-8;z++)if(natural.waterState(x,2,z)===0){source={x,z};break;}
 assert(source);assert(natural.waterSurface(source.x,2,source.z)>2.8);
 assert.equal(natural.waterPending(),0,'unmodified generated lakes do not enqueue work');
 console.log('Wildermere water: all 7 levels, progressive flow, water ray, chunk seams, source removal, barriers, waterfall and natural lake verified.');
}finally{rmSync(tmp,{recursive:true,force:true});}
