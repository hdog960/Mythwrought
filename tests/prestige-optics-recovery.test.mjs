import test from 'node:test';
import assert from 'node:assert/strict';
import {prepareStockViewPredictor,predictStockView} from './helpers/civ-prestige-visual-views.mjs';
import {prepareSourceSight,screenSourceSight} from '../tools/civilization/material-balanced-shell-plan.mjs';
import {southApproachColumns} from '../tools/civilization/prestige-weather-optics.mjs';

test('prepared camera screening agrees with per-cell stock projections across height, chunk and view boundaries',()=>{
 const rows=[];
 for(const x of [-16100,-17,-16,-1,0,15,16,16100])
  for(const z of [-32,-1,1,15,16,18,31])
   for(const y of [-33,0,5,15,16,30,31,32,33,65])rows.push({at:[x,y,z]});
 const predict=prepareStockViewPredictor(rows),world={};
 for(const x of [-16096,-14,16,16098])
  for(const y of [-3,5,15.99,16,32,61])
   for(const aspect of [596/459,1252/595]){
    const seat=[x,y,-11],target=[x+2.25,7,1],options={seat,target,aspect};
    assert.deepEqual(predict(world,options),predictStockView(world,rows,options));
   }
 assert.throws(()=>prepareStockViewPredictor([{at:[0,9000,1]}]),/outside/);
 assert.throws(()=>prepareStockViewPredictor([]),/required/);
});

test('prepared rays see changed terrain and never reuse a previous clear result',()=>{
 const rows=Array.from({length:144},(_,i)=>({at:[i%12,Math.floor(i/12),0]}));
 const screen=prepareSourceSight(rows);
 const v={seat:[5,4,-12],target:[6,6,0]},aspect=16/9;
 const world={get:(x,y,z)=>z===0&&x>=0&&x<12&&y>=0&&y<12?1:0};
 const clear=screen(world,v,aspect);
 assert(clear.hits>0);
 assert.deepEqual(clear,screenSourceSight(world,rows,v,aspect));
 world.get=(x,y,z)=>[-4,0].includes(z)?1:0;
 const blocked=screen(world,v,aspect);
 assert.equal(blocked.hits,0);
 assert.equal(blocked.blocked,clear.bins);
});

test('south-facing approach search includes the obstructed B3 alternate, stays bounded and translates with the lot',()=>{
 const route=[[-14959.5,7.005,5041.5],[-14959.4,7.005,5040.5]];
 const grid=[...southApproachColumns(route,[-14944,20,5037])];
 assert.equal(grid.length,45);assert.equal(new Set(grid.map(v=>v.join())).size,45);
 assert(grid.some(([x,z])=>x===-14972&&z===5051));
 const other=[...southApproachColumns([[40.5,4,41.5]],[55,17,37])];
 assert.deepEqual(other,grid.map(([x,z])=>[x+15000,z-5000]));
 assert.deepEqual([...southApproachColumns(route,[0,0,6000])],[]);
});
