import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
const hash=value=>createHash('sha256').update(typeof value==='string'||Buffer.isBuffer(value)?value:JSON.stringify(value)).digest('hex');
export const dunespireSpec=Object.freeze({canonicalId:'r1:lighthouse:desert:small:001',predecessor:'90e69c6c66a89d52262d7f77909ccfbfe50246f24e358d8bfff8a8c865359d99',sourceVersion:'e6a6c7352ab3ed5a0b696c709d25b415e5574449e5631e11dab664a39b2efbdc',priorPlacementSha256:'223d51ce625043ea3b0b261e32f0ffd4ec101151478c71f8661e9f8b25859cad',role:'passive-public-access'});
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
export function deriveDunespireSuccessor(original){
 assert.equal(original.id,dunespireSpec.canonicalId);assert.equal(hash(original),dunespireSpec.predecessor);
 const next=structuredClone(original);for(let z=8;z<=20;z++){const at=[13,12,z];assert(!original.placements.some(c=>same(c.at,at)));assert(original.placements.some(c=>same(c.at,[13,13,z])&&c.role==='roof'));assert(original.placements.some(c=>same(c.at,[14,12,z])&&c.role==='roof'));assert(!original.portals.some(c=>same(c.at,at)));assert(!original.walkable.some(c=>same(Array.isArray(c)?c:c.at,at)));next.placements.push({at,asset:'live:stone',role:'support',orientation:'none',occupancy:{kind:'full-cell',bounds:[0,0,0,1,1,1]}});}
 assert.equal(hash(next),dunespireSpec.sourceVersion);return next;
}
export function bindDunespireSuccessor(original,createPlacementContract){
 const blueprint=deriveDunespireSuccessor(original);const foundations=original.placements.filter(p=>p.role==='foundation').map(({at:[x,,z]})=>[x,z]);assert.equal(foundations.length,450);
 const fields={canonicalId:original.id,dimensions:[29,36,35],foundations,orientations:[0],surfaceKinds:['desert'],entrances:[{at:[6,1,1],facing:'north',road:true}],setbacks:1,maxFoundationDepth:4,maxFoundationCells:foundations.length*4,maxSurfaceRise:4};
 const prior=createPlacementContract({...fields,sourceVersion:dunespireSpec.predecessor});assert.equal(hash(prior),dunespireSpec.priorPlacementSha256);
 const placement=createPlacementContract({...fields,sourceVersion:dunespireSpec.sourceVersion});assert.deepEqual({...placement,sourceVersion:prior.sourceVersion},prior);return{blueprint,placement,contractSha256:hash(placement),sourceVersion:dunespireSpec.sourceVersion,authority:'detached-source-only'};
}
export async function openPendingDunespireSuccessor(builder,sourcePath,openPinnedBuilderSources,readPinnedBlueprint){
 const frozen=await openPinnedBuilderSources(builder),source=frozen.sources.get(dunespireSpec.canonicalId);assert.equal(source.version,dunespireSpec.predecessor);const {blueprint:original}=await readPinnedBlueprint(frozen.inherited,source);const {createPlacementContract,planBuildingPlacement}=await import(pathToFileURL(resolve(builder,'src/building-pool/unified/placement.mjs')));const bound=bindDunespireSuccessor(original,createPlacementContract);const raw=await readFile(sourcePath);assert.equal(hash(raw),bound.sourceVersion);assert.deepEqual(JSON.parse(raw),bound.blueprint);const {blueprint,placement}=bound,id=dunespireSpec.canonicalId,candidate=Object.freeze({canonicalId:id,sourceVersion:bound.sourceVersion,biome:'desert',size:'small',category:'lighthouse',placement,settlements:Object.freeze(['village'])}),exact=(key,o)=>key===id&&o?.version===bound.sourceVersion&&o.settlement==='village';return {...bound,catalog:Object.freeze({get:key=>key===id?candidate:null,loadBlueprint:async(key,o)=>exact(key,o)?structuredClone(blueprint):null,planPlacement:(key,o,ground)=>exact(key,o)&&o.turns===0?planBuildingPlacement(placement,{origin:o.origin,turns:0},ground):null})};
}
