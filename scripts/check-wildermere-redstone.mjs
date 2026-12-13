import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url);
const root=fileURLToPath(new URL('..',import.meta.url));
const tmp=mkdtempSync(path.join(root,'.qa-redstone-'));
try{
 execFileSync(process.execPath,[require.resolve('typescript/bin/tsc'),'--target','es2022','--module','commonjs','--moduleResolution','node','--skipLibCheck','--strict','--outDir',tmp,'src/components/folio/redstone.ts'],{cwd:root,stdio:'inherit'});
 const {createRedstone,redstoneIds,redstoneKind}=require(path.join(tmp,'redstone.js'));
 for(const [kind,id] of Object.entries(redstoneIds))assert.equal(redstoneKind(id),kind);
 const floor=new Set(),k=(x,y,z)=>[x,y,z].join(',');
 const effects=[];
 const sim=createRedstone((x,y,z)=>y===0||floor.has(k(x,y,z)),(n,previous)=>effects.push([n.kind,n.power,n.active,previous?.active]));
 const S=(x,y,z,kind,facing)=>assert(sim.place(x,y,z,kind,facing));
 const p=(x,y,z)=>sim.powerAt(x,y,z);
 const active=(x,y,z)=>sim.at(x,y,z)?.active;
 const ticks=(n=4,player)=>{for(let i=0;i<n;i++)sim.tick(player);};
 assert.equal(sim.tick(),0,'empty simulation stays idle');

 S(0,1,0,'block');
 for(let x=1;x<=16;x++)S(x,1,0,'dust');
 ticks();
 for(let x=1;x<=16;x++)assert.equal(p(x,1,0),16-x,'15 strengths, then dies');
 assert(sim.remove(0,1,0));
 ticks();
 for(let x=1;x<=16;x++)assert.equal(p(x,1,0),0,'wire depowers after source removal');

 S(0,1,4,'block');S(1,1,4,'dust');floor.add(k(2,1,4));S(2,2,4,'dust');S(3,1,4,'dust');
 ticks();assert.equal(p(2,2,4),14,'climbs one level');assert.equal(p(3,1,4),13,'descends one level');
 floor.add(k(1,2,4));sim.changedBlock(1,2,4);ticks();assert.equal(p(2,2,4),0,'overhang blocks climbing dust');

 S(0,1,8,'lever');S(1,1,8,'dust');S(2,1,8,'repeater','east');S(3,1,8,'dust');S(4,1,8,'lamp');
 assert(sim.use(2,1,8));assert(sim.use(2,1,8));assert.equal(sim.at(2,1,8).delay,3);
 ticks();assert(!active(4,1,8));
 assert(sim.use(0,1,8));sim.tick();assert.equal(p(1,1,8),15);assert.equal(p(2,1,8),0);
 ticks(2);assert.equal(p(3,1,8),0);
 sim.tick();assert.equal(p(3,1,8),15);assert(active(4,1,8));
 assert(sim.use(0,1,8));ticks(3);assert(active(4,1,8),'delay holds previous signal');
 ticks(3);assert(!active(4,1,8),'lamp shuts off after repeater and lamp delays');
 S(0,1,18,'block');S(1,1,18,'repeater','west');S(2,1,18,'dust');ticks(4);
 assert.equal(p(2,1,18),0,'wrong-way repeater blocks input');
 assert(sim.rotate(1,1,18));assert(sim.rotate(1,1,18));ticks();
 assert.equal(sim.at(1,1,18).facing,'east');
 assert.equal(p(2,1,18),15,'rotation updates the sending port');

 S(0,1,51,'lever');S(1,1,51,'repeater','east');S(2,1,51,'dust');
 S(1,1,49,'block');S(1,1,50,'repeater','south');
 ticks();assert(sim.use(0,1,51));ticks();
 assert.equal(p(2,1,51),0,'active side repeater locks output');
 assert(sim.remove(1,1,49));ticks(5);
 assert.equal(p(2,1,51),15,'unlocking propagates the rear input');


 // Torch NOT gate: a lever powering the torch's support inverts the lamp.
 floor.add(k(2,1,12));S(1,1,12,'lever');S(2,2,12,'torch');S(3,2,12,'lamp');
 ticks();assert(active(3,2,12),'unpowered support lights the torch and lamp');
 assert(sim.use(1,1,12));ticks(5);assert(!active(3,2,12),'powered support deactivates the torch');

 // Analog comparator: rear wire 15, side wire 13. Switching mode gives 2.
 S(0,1,24,'block');S(1,1,24,'dust');S(2,1,24,'comparator','east');S(3,1,24,'dust');
 S(2,1,20,'block');S(2,1,21,'dust');S(2,1,22,'dust');S(2,1,23,'dust');
 ticks(6);assert.equal(p(3,1,24),15);
 assert(sim.use(2,1,24));ticks(5);
 assert(sim.at(2,1,24).subtract);assert.equal(p(2,1,24),2);
 assert(sim.remove(2,1,20));ticks(5);assert.equal(p(2,1,24),15);

 // Observer pulses once per real edit of the block it is watching.
 S(0,1,30,'observer','east');S(1,1,30,'dust');S(2,1,30,'lamp');ticks();
 floor.add(k(-1,1,30));sim.changedBlock(-1,1,30);sim.tick();
 assert.equal(p(1,1,30),15);sim.tick();assert.equal(p(1,1,30),0);
 ticks(3);assert(!active(2,1,30));
 sim.changedBlock(0,1,31);ticks(3);assert.equal(p(1,1,30),0);
 S(0,1,32,'observer','east');S(1,1,32,'repeater','east');S(2,1,32,'dust');
 assert(sim.use(1,1,32));assert(sim.use(1,1,32));
 ticks();sim.changedBlock(-1,1,32);sim.tick();
 assert.equal(p(2,1,32),0);ticks(3);assert.equal(p(2,1,32),15,'repeater preserves an observer pulse shorter than its delay');
 ticks(4);assert.equal(p(2,1,32),0);


 S(0,1,37,'button');S(1,1,37,'piston','east');S(-1,1,37,'stickyPiston','west');S(0,1,38,'door');S(0,1,36,'trapdoor');
 assert(sim.use(0,1,37));sim.tick();
 for(const [x,z] of [[1,37],[-1,37],[0,38],[0,36]])assert(active(x,1,z));
 assert(!sim.rotate(1,1,37),'an extended piston cannot be rotated');
 ticks(10);for(const [x,z] of [[1,37],[-1,37],[0,38],[0,36]])assert(!active(x,1,z));
 assert(effects.some(([kind,,on])=>kind==='piston'&&on),'physical actuator hook fires');

 S(0,1,43,'plate');S(1,1,43,'bulb');ticks(2);
 sim.tick({x:.3,y:1,z:43});assert(active(1,1,43));
 ticks(5,{x:.3,y:1,z:43});assert(active(1,1,43),'held input does not retrigger bulb');
 ticks(3,{x:5,y:1,z:43});assert(active(1,1,43),'bulb latches when power falls');
 sim.tick({x:.3,y:1,z:43});assert(!active(1,1,43),'next rising edge toggles bulb off');
 ticks(4);
 const revision=sim.revision();ticks(25);assert.equal(revision,sim.revision(),'settled network does not churn');
 console.log('Wildermere redstone: attenuation, slopes, delayed direction, inversion, comparator arithmetic, observer pulse, actuators, and latching verified.');
}finally{rmSync(tmp,{recursive:true,force:true});}
