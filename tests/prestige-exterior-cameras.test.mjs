import assert from 'node:assert/strict';
import test from 'node:test';
import {BLOCK} from '../src/voxel.mjs';
import {rankExteriorCameras, exteriorCandidates} from '../tools/civilization/prestige-exterior-cameras.mjs';

// Deterministic geometry controls, never a settlement or a captured view.
const rows = [];
for (let x=-6; x<=5; x++) {
  for (let y=0; y<7; y++) rows.push({at:[x,y,4],role:'wall'});
  for (let z=-4; z<=4; z++) rows.push({at:[x,7,z],role:'roof'});
}
const source = new Set(rows.map(r => r.at.join()));
const world = {get:(x,y,z) => y<0 || source.has([x,y,z].join()) ? BLOCK.STONE : BLOCK.AIR};
const front = {seat:[0,0,17],target:[0,4,0]};

test('grounded exterior ranking requires mounted facade and roof first hits', () => {
  const views = exteriorCandidates(world,rows,{facings:['south']});
  const ranked = rankExteriorCameras(world,rows,views);
  assert.ok(ranked.length > 1);
  assert.ok(ranked.every(v => v.seat[1] === 0 && v.exterior.facade >= 2 && v.exterior.roof > 0));
  assert.deepEqual(ranked, [...ranked].sort((a,b) => b.exterior.score-a.exterior.score));
  assert.deepEqual(rankExteriorCameras(world,rows,[front])[0].seat,front.seat);
});

test('reject close, inside, floating, buried, wrong aim and foreground occlusion', () => {
  const views = [[0,0,6],[0,0,1],[0,1,17],[0,-1,17]].map(seat => ({...front,seat}));
  views.push({...front,target:[0,4,40]});
  assert.deepEqual(rankExteriorCameras(world,rows,views),[]);
  const blocked = {get:(x,y,z) => z===10 ? BLOCK.STONE : world.get(x,y,z)};
  const centerScreen = {get:(x,y,z) => z===10&&x===0 ? BLOCK.STONE : world.get(x,y,z)};
  const missingRoof = {get:(x,y,z) => y===7 ? BLOCK.AIR : world.get(x,y,z)};
  for (const other of [blocked,centerScreen,missingRoof]) assert.deepEqual(rankExteriorCameras(other,rows,[front]),[]);
});
