import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url),root=fileURLToPath(new URL('..',import.meta.url));
const tmp=mkdtempSync(path.join(root,'.qa-piston-'));
try{
 execFileSync(process.execPath,[require.resolve('typescript/bin/tsc'),'--target','es2020','--module','commonjs','--moduleResolution','node','--skipLibCheck','--strict','--outDir',tmp,'src/components/folio/pistonPlan.ts'],{cwd:root,stdio:'inherit'});
 const {planPistonMove,PISTON_LIMIT}=require(path.join(tmp,'pistonPlan.js'));
 const O={x:0,y:0,z:0},east={x:1,y:0,z:0};
 const [stone,honey,slime,obsidian,bedrock,head,chest,hopper,glazed]=[1,2,3,4,5,6,7,8,9];
 const immovable=new Set([obsidian,bedrock,head,chest,hopper]);
 const key=({x,y,z})=>[x,y,z].join(',');
 const board=(entries)=>new Map(entries.map(([x,y,z,id])=>[[x,y,z].join(','),id]));
 const make=(b,props={})=>({
   origin:O,direction:east,mode:'push',
   read:at=>b.get(key(at))??0,isEmpty:id=>id===0,isMovable:id=>!immovable.has(id),
   adhesive:id=>id===honey?'honey':id===slime?'slime':null,canAdhere:id=>id!==glazed,...props,
 });
 function apply(b,moves){
   assert(moves);
   for(const {id,from,to} of moves){
     assert.equal(b.get(key(from)),id,'moving original block, not a lifted dependency');
     assert(!b.has(key(to)),'each destination was cleared before writing');
     b.delete(key(from));b.set(key(to),id);
   }
 }
 assert.equal(PISTON_LIMIT,12);
 const twelve=board(Array.from({length:12},(_,i)=>[i+1,0,0,stone]));
 const twelveMoves=planPistonMove(make(twelve));
 assert.deepEqual(twelveMoves.map(m=>m.from.x),Array.from({length:12},(_,i)=>12-i));
 assert.equal(planPistonMove(make(board(Array.from({length:13},(_,i)=>[i+1,0,0,stone])))),null);
 apply(twelve,twelveMoves);
 assert(!twelve.has('1,0,0'));assert.equal(twelve.get('13,0,0'),stone);
 assert.deepEqual(planPistonMove(make(board([]))),[]);
 for(const hard of immovable){
   assert.equal(planPistonMove(make(board([[1,0,0,hard]]))),null);
   assert.equal(planPistonMove(make(board([[1,0,0,stone],[2,0,0,hard]]))),null);
   assert.equal(planPistonMove(make(board([[1,0,0,honey],[1,0,1,stone],[2,0,1,hard]]))),null);
 }
 const adhesive=board([
  [1,0,0,honey],[1,0,1,honey],[2,0,1,stone],[2,0,0,honey],
  [1,1,0,stone],[1,-1,0,obsidian],[1,0,-1,slime],[1,1,1,glazed],
 ]);
 const adhesiveMoves=planPistonMove(make(adhesive));
 assert.equal(adhesiveMoves.length,5,'adhesive cycle terminates; incompatible and immovable side blocks remain');
 apply(adhesive,adhesiveMoves);
 assert.equal(adhesive.get('2,1,0'),stone);
 assert.equal(adhesive.get('1,0,-1'),slime);
 assert.equal(adhesive.get('1,-1,0'),obsidian);
 assert.equal(adhesive.get('1,1,1'),glazed);
 const pulling=board([[2,0,0,honey],[2,1,0,stone],[3,0,0,stone],[2,-1,0,slime]]);
 const pull=planPistonMove(make(pulling,{mode:'pull'}));
 assert.equal(pull.length,3,'sticky pull carries side and trailing blocks, not slime');
 apply(pulling,pull);
 assert.equal(pulling.get('1,0,0'),honey);
 assert.equal(pulling.get('1,1,0'),stone);
 assert.equal(pulling.get('2,-1,0'),slime);
 assert.equal(planPistonMove(make(board([[2,0,0,honey],[2,1,0,stone],[1,1,0,chest]]),{mode:'pull'})),null);
 const up={x:0,y:1,z:0},vert=board([[0,1,0,honey],[1,1,0,stone]]);
 assert.equal(planPistonMove(make(vert,{direction:up})).length,2);
 assert.equal(planPistonMove(make(vert,{direction:up,canEnter:at=>at.y<2})),null,'reject moves past build limit');
 assert.equal(planPistonMove(make(vert,{direction:up,canEnter:at=>at.x!==1})),null,'reject occupied destination on an adhesive branch');
 assert.equal(planPistonMove(make(vert,{direction:{x:0,y:1,z:1}})),null,'reject non-axial movement');
 console.log('Piston plan passed: push order, 12/13 limit, immovable blocks, sticky pull, honey/slime separation, vertical movement, and destination checks.');
}finally{rmSync(tmp,{recursive:true,force:true});}
