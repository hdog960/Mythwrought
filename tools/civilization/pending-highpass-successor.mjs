import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {openPinnedBuilderSources,readPinnedBlueprint} from './pinned-builder-sources.mjs';
import {highpassFunctionalSource,highpassFunctionalSpec} from '../../src/civilization/highpass-source-ladder.mjs';
const sha=b=>createHash('sha256').update(b).digest('hex');
const predecessor='aeba5104326926938dbc2ba83a9122322a2b53ff8431c7ca667857f54105218c';
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function deriveHighpassSuccessor(original){
  assert.equal(sha(JSON.stringify(original)),predecessor);
  assert.equal(original.id,highpassFunctionalSpec.canonicalId);
  const next=structuredClone(original),removed=[[7,1,1],[7,2,1]],lens=[7,22,5],stand=[7,12,8];
  for(const p of removed)assert.equal(original.placements.find(c=>same(c.at,p))?.asset,'live:stone');
  next.placements=next.placements.filter(c=>!removed.some(p=>same(c.at,p)));
  const cap=next.placements.find(c=>same(c.at,lens));assert.equal(cap.asset,'live:stone');cap.asset='live:crystal';
  assert(original.walkable.some(p=>same(p,stand)));assert.equal(original.placements.find(c=>same(c.at,[7,11,8]))?.asset,'live:wood');
  for(let y=2;y<=16;y++){assert.equal(original.placements.find(c=>same(c.at,[8,y,7]))?.asset,'live:wood');assert(!original.placements.some(c=>same(c.at,[7,y,7])));}
  next.architecturalIdentity.alphaFunctionalProposal={predecessorSha256:predecessor,removedEntranceStone:removed,lens,stand,
    sourceOwnedLadders:[2,4,6,8,10,12,14,15].map(y=>({sceneId:'scene36:ladder-assembly',anchor:[7,y,7],orientation:1,variant:3})),selfService:true};
  assert.equal(sha(JSON.stringify(next)),highpassFunctionalSource);return next;
}
export async function openPendingHighpassSuccessor(builder,sourcePath){
  const frozen=await openPinnedBuilderSources(builder),id=highpassFunctionalSpec.canonicalId,source=frozen.sources.get(id);
  assert.equal(source.version,predecessor);
  const {blueprint:original}=await readPinnedBlueprint(frozen.inherited,source),blueprint=deriveHighpassSuccessor(original);
  const raw=await readFile(sourcePath);assert.equal(sha(raw),highpassFunctionalSource);assert.deepEqual(JSON.parse(raw),blueprint);
  const {createPlacementContract,planBuildingPlacement}=await import(pathToFileURL(resolve(builder,'src/building-pool/unified/placement.mjs')));
  const foundations=blueprint.placements.filter(p=>p.role==='foundation').map(({at:[x,,z]})=>[x,z]);
  const placement=createPlacementContract({canonicalId:id,sourceVersion:highpassFunctionalSource,dimensions:[15,24,15],foundations,
    orientations:[0],surfaceKinds:['mountain'],entrances:[{at:[7,1,2],facing:'north',road:true}],setbacks:1,
    maxFoundationDepth:4,maxFoundationCells:foundations.length*4,maxSurfaceRise:4});
  const candidate=Object.freeze({canonicalId:id,sourceVersion:highpassFunctionalSource,biome:'mountain',size:'small',category:'lighthouse',placement,settlements:Object.freeze(['village'])});
  const exact=(key,o)=>key===id&&o?.version===highpassFunctionalSource&&o.settlement==='village';
  const catalog=Object.freeze({get:key=>key===id?candidate:null,loadBlueprint:async(key,o)=>exact(key,o)?structuredClone(blueprint):null,
    planPlacement:(key,o,ground)=>exact(key,o)&&o.turns===0?planBuildingPlacement(placement,{origin:o.origin,turns:0},ground):null});
  return {catalog,blueprint,placement,contractSha256:sha(JSON.stringify(placement)),predecessor,sourceVersion:highpassFunctionalSource,authority:'detached-source-only'};
}
