import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import * as T from 'three';
const require=createRequire(import.meta.url),root=fileURLToPath(new URL('..',import.meta.url));
const tmp=mkdtempSync(path.join(root,'.qa-height-'));
try{
 execFileSync(process.execPath,[require.resolve('typescript/bin/tsc'),'--target','es2020','--module','commonjs','--moduleResolution','node','--skipLibCheck','--strict','--outDir',tmp,'src/components/folio/chunkWorld.ts'],{cwd:root,stdio:'inherit'});
 const {createChunkWorld,WORLD_MIN_Y,WORLD_MAX_Y,BEDROCK_ID,isSolidBlock}=require(path.join(tmp,'chunkWorld.js'));
 const seed='Wildermere floor regression',w=createChunkWorld(seed,[{id:281,name:'Redstone Dust',material:'rs:dust'}]),copy=createChunkWorld(seed),other=createChunkWorld('different seed');
 assert.equal(WORLD_MIN_Y,-64);assert.equal(WORLD_MAX_Y,319);assert.equal(isSolidBlock(BEDROCK_ID),true);
 const distribution=[];
 let variation=0;
 for(let y=-64;y<=-59;y++){
   let count=0;
   for(let z=-20;z<20;z++)for(let x=-20;x<20;x++){
     const id=w.getBlock(x,y,z);assert.equal(id,copy.getBlock(x,y,z));
     if(id!==other.getBlock(x,y,z))variation++;
     if(id!==BEDROCK_ID)continue;
     count++;
     assert(!w.setBlock(x,y,z,0));assert(!w.setBlock(x,y,z,3));assert(!w.setBlock(x,y,z,10));
   }
   distribution.push(count);
 }
 assert.equal(distribution[0],1600);assert.equal(distribution.at(-1),0);
 for(let i=1;i<distribution.length;i++)assert(distribution[i]<distribution[i-1]);
 assert(variation>0);
 assert.equal(w.getBlock(0,-65,0),0);assert.equal(w.getBlock(0,320,0),0);
 assert(!w.setBlock(0,-65,0,3));assert(!w.setBlock(0,320,0,3));assert(!w.setBlock(0,318,0,BEDROCK_ID));
 const fresh=w.ensureChunk(0,0);
 assert(fresh.blocks.byteLength<60_000,'unchanged terrain chunk remains compact');
 assert.equal(fresh.upper.size,0);
 assert(w.setBlock(15,319,1,3));assert(w.setBlock(16,319,1,3));assert(w.setBlock(15,318,1,11));
 assert(w.setBlock(13,47,1,3));assert(w.setBlock(13,48,1,3),'dense-to-sparse boundary');
 const groundRay=new T.Vector3(15,323,1),down=new T.Vector3(0,-1,0);
 assert.equal(w.hitTest(groundRay,down,6)?.hit.y,319);
 const mat=new T.MeshBasicMaterial(),meshes=w.meshChunk(0,0,{stone2:mat,gold:mat});
 const high=meshes.group.children.flatMap(mesh=>Array.from(mesh.geometry.attributes.position.array).filter((_n,i)=>i%3===1)).filter(y=>y>300);
 assert(high.includes(320)&&high.includes(318),'sparse sky blocks mesh at their actual elevations');meshes.dispose();
 assert(w.setBlock(14,318,1,281));assert.equal(w.getBlock(14,318,1),281);
 assert.equal(w.hitTest(new T.Vector3(14,320,1),down,6)?.id,281,'thin blocks remain selectable');
 assert(!isSolidBlock(281));
 w.unloadChunk(0,0);w.unloadChunk(1,0);
 assert.equal(w.getBlock(15,319,1),3);assert.equal(w.getBlock(16,319,1),3);
 assert(w.setBlock(15,319,1,0));assert.equal(w.hitTest(groundRay,down,6)?.hit.y,318);
 assert(w.setBlock(13,48,1,10));assert(w.setBlock(13,319,1,10));
 w.tickWater(()=>{});
 assert.equal(w.waterState(13,319,1),0);
 assert.equal(w.waterState(13,318,1),8);
 assert.equal(w.waterState(13,320,1),-1);
 console.log('Java height / bedrock passed:',{bedrockVolumes:distribution,terrainBytes:fresh.blocks.byteLength,sparseTopCap:WORLD_MAX_Y,foundation:WORLD_MIN_Y});
}finally{rmSync(tmp,{recursive:true,force:true});}
