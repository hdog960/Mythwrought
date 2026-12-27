import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {BLOCK} from '../src/voxel.mjs';
import {generalStoreSources,prepareReviewedGeneralStore} from '../src/civilization/original-general-store.mjs';
import {tradePlacementTransform} from '../src/civilization/trade-materializer.mjs';
import {shopLotScreen,shopHillPoseScreen,rankShiftSeats,selected} from '../tools/civilization/workday-observer.mjs';

const sha=b=>createHash('sha256').update(b).digest('hex');
const descriptor=generalStoreSources.find(s=>s.key==='ironrime');
const evidence='docs/developer-checkpoints/evidence/2026-12-26/claude-four-bath-and-butcher-jobs/ironrime-butcher-job-ready/original-source.json';
const input=process.env.IRONRIME_INPUT??fileURLToPath(new URL('../docs/developer-checkpoints/evidence/2026-12-27/prestige-ironrime-route-preflight-refusals',import.meta.url));
const reports=[
 {name:'native-1189',pin:'74b33c01d3cecdf1b208e647ee691e7d35cdae524b33983b90ad6fd6a3a0a556',origin:[3427,9,349],turns:0,counter:[3436,11,364],owners:['216,22','215,22','214,22'],rejected:{'unprotected:216,22':10},shift:-2},
 {name:'native-1189-fallback',pin:'fd94e4a8c6c0d94f9ff3536d890a524642ed89b64c0d3c33246d0ccac9536fa8',origin:[356,9,-1991],turns:0,counter:[365,11,-1976],owners:['24,-124','23,-124','22,-124'],rejected:{'unprotected:24,-124':10},shift:3}
];
const source=()=>JSON.parse(execFileSync('git',['--no-replace-objects','cat-file','blob','HEAD:'+evidence],{env:{...process.env,GIT_NO_LAZY_FETCH:'1'},maxBuffer:8<<20}));
test('exact hill source screen maps stock turned door; absent or adjustable screen grants no authority',()=>{
 assert.equal(shopHillPoseScreen({},false),undefined);
 let observed;
 const s=shopHillPoseScreen({dimensions:[46,47,94],entrances:[{at:[22,2,2],facing:'north'}]},p=>{observed=p;return 'refusal';});
 assert.equal(s({origin:[4,9,-10],turns:1}),'refusal');
 assert.deepEqual(observed.entrances[0].at,[95,11,12]);
});
test('Ironrime exact archived route rejects both reported poses; bounded translations fit unchanged swept owners',async()=>{
 const bp=source();assert.equal(sha(JSON.stringify(bp)),descriptor.sourceVersion);
 const {role}=await prepareReviewedGeneralStore(bp,descriptor.sourceVersion);
 // A route-window check uses only these frozen source dimensions/entrances.
 // When supplied, also authenticate the complete exact owner contract and
 // both raw reported refusals (the original archives, not a new terrain).
 let contract={canonicalId:descriptor.canonicalId,sourceVersion:descriptor.sourceVersion,dimensions:[46,47,94],orientations:[0],entrances:[{at:descriptor.entrance}]};
 {
   const root=input,bytes=readFileSync(root+'/contract.json');
   assert.equal(sha(bytes),descriptor.placementSha256);contract=JSON.parse(bytes);
 }
 const screen=shopHillPoseScreen(contract,shopLotScreen(bp,contract));
 for(const r of reports){
   {const bytes=readFileSync(input+'/'+r.name+'/native-report.json');
     assert.equal(sha(bytes),r.pin);const actual=JSON.parse(bytes).results[0].firstSeatRefusal;
     assert.deepEqual(actual,{origin:r.origin,turns:r.turns,job:'ironrime:butcher',counter:r.counter,owners:r.owners,rejected:r.rejected});}
   function inspect(dx){
     const origin=[r.origin[0]+dx,r.origin[1],r.origin[2]],pose={origin,turns:0},at=tradePlacementTransform(role,pose);
     const route=role.route.map(p=>{const [x,y,z]=at(p);return [x+.5,y,z+.5];}),publicCell=at(role.publicCell),door=at(contract.entrances[0].at);
     // Synthetic flat floor isolates the existing renderer-residency check.
     // This does not establish legal terrain, owner protection, or a new lot.
     const world={get:(_,y)=>y<publicCell[1]?BLOCK.STONE:BLOCK.AIR};
     return {pose,route,publicCell,door,world};
   }
   const original=inspect(0),diag={job:'ironrime:butcher',counter:r.counter,owners:r.owners,rejected:r.rejected};
   assert.deepEqual(screen(original.pose),diag);
   assert.throws(()=>rankShiftSeats(original.world,original,role,original.door),e=>{assert.deepEqual(e.diagnostic,diag);return true;});
   const shifted=inspect(r.shift);
   assert.equal(screen(shifted.pose),undefined);
   const plan=rankShiftSeats(shifted.world,shifted,role,shifted.door);
   assert.equal(plan.course.length,role.route.length);
   assert(selected(shifted.world,[shifted.publicCell[0]+.5,shifted.publicCell[1],shifted.publicCell[2]+.5],plan.owners));
   assert(selected(shifted.world,plan.point,plan.owners));
   assert.throws(()=>rankShiftSeats({get:()=>BLOCK.AIR},shifted,role,shifted.door),/ungrounded/);
   assert.throws(()=>rankShiftSeats({get:()=>BLOCK.STONE},shifted,role,shifted.door),/blocked/);
 }
});
