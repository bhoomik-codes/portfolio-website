import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {mkdtempSync,rmSync} from 'node:fs';
import {createRequire} from 'node:module';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const require=createRequire(import.meta.url);
const root=fileURLToPath(new URL('..',import.meta.url));
const tmp=mkdtempSync(path.join(root,'.qa-containers-'));
try{
 execFileSync(process.execPath,[require.resolve('typescript/bin/tsc'),'--target','es2022','--module','commonjs','--moduleResolution','node','--skipLibCheck','--strict','--outDir',tmp,'src/components/folio/redContainers.ts'],{cwd:root,stdio:'inherit'});
 const {createRedContainers}=require(path.join(tmp,'redContainers.js'));
 const changed=[];
 const store=createRedContainers((...coord)=>changed.push(coord.join(',')));
 const place=(x,y,z,kind,facing)=>assert(store.place(x,y,z,kind,facing));
 const adjust=(x,y,z,slot,item,count)=>store.adjust(x,y,z,slot,item,count);
 const count=(x,y,z,item)=>store.at(x,y,z)?.slots.reduce((c,slot)=>c+(slot?.item===item?slot.count:0),0);
 const level=(x,y,z)=>store.signalAt(x,y,z),run=(amount=1,locked=()=>false)=>{for(let i=0;i<amount;i++)store.tick(locked);};

 place(0,1,0,'chest');
 assert.equal(store.at(0,1,0).slots.length,27);assert.equal(level(0,1,0),0);
 assert.equal(adjust(0,1,0,0,'stone2',65),64);assert.equal(level(0,1,0),1);
 assert.equal(adjust(0,1,0,0,'grass',1),0);assert.equal(adjust(0,1,0,0,'grass',-1),0);
 for(let n=1;n<27;n++)assert.equal(adjust(0,1,0,n,'stone2',64),64);
 assert.equal(level(0,1,0),15);
 for(let n=14;n<27;n++)assert.equal(adjust(0,1,0,n,'',-64),-64);
 assert.equal(level(0,1,0),8,'14 of 27 slots filled');
 assert(store.remove(0,1,0));assert.equal(level(0,1,0),0);assert.equal(store.at(0,1,0),undefined);

 place(2,4,0,'chest');place(2,3,0,'hopper','east');place(3,3,0,'chest');
 assert.equal(store.at(2,3,0).slots.length,5);
 assert.equal(adjust(2,4,0,2,'stone2',4),4);
 run();
 assert.equal(count(2,4,0,'stone2'),3);assert.equal(count(2,3,0,'stone2'),1);assert.equal(count(3,3,0,'stone2'),0);
 run(3);assert.equal(count(2,4,0,'stone2'),3,'cooldown: no excess transfers');
 run();assert.equal(count(2,4,0,'stone2'),2);assert.equal(count(2,3,0,'stone2'),1);assert.equal(count(3,3,0,'stone2'),1);
 const locks=(x)=>x===2;
 run(10,locks);assert(store.at(2,3,0).locked);assert.equal(count(3,3,0,'stone2'),1);
 run(12);assert(!store.at(2,3,0).locked);assert.equal(count(3,3,0,'stone2'),4);
 assert(changed.includes('3,3,0'),'outlet signals inventory changes');

 place(7,3,0,'hopper');place(7,2,0,'hopper');place(7,1,0,'chest');
 assert.equal(adjust(7,3,0,0,'wildWater',30),1);
 assert.equal(level(7,3,0),3,'nonstackable item fills an entire hopper slot');
 run();
 assert.equal(count(7,2,0,'wildWater'),1);assert.equal(count(7,1,0,'wildWater'),0,'newly loaded hopper cannot teleport item through a chain');
 run(4);assert.equal(count(7,1,0,'wildWater'),1);

 place(9,3,0,'hopper');place(9,2,0,'chest');
 for(let n=0;n<27;n++)adjust(9,2,0,n,'stone2',64);
 adjust(9,3,0,0,'grass',1);
 run(10);assert.equal(count(9,3,0,'grass'),1,'a full outlet never destroys an item');
 adjust(9,2,0,20,'stone2',-64);run();
 assert.equal(count(9,2,0,'grass'),1);
 console.log('Red containers: slot limits, exact comparator fullness, hopper push/pull, four-tick cooldowns, powered locks, chains and safe overflow verified.');
}finally{rmSync(tmp,{recursive:true,force:true});}
