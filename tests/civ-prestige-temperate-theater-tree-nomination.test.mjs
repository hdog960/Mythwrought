import test from 'node:test';
import assert from 'node:assert/strict';
import {discoverTemperateTheaterTreeContacts as run, theaterPlacementChoices} from '../tools/civilization/nominate-temperate-theater-tree-contacts.mjs';
import {theaterFootprintMask} from '../tools/civilization/paired-theater-frontage.mjs';
const tree={origin:[0,0,0],cells:[[0,1,0],[0,2,0]]};
const placement={dimensions:[3,4,1],setbacks:0,orientations:[0,1,2,3]};
function source({trees=[tree],centerCell='district-tree',headroom=false}={}){
 const district={trees}, proofs=[], reads=new Map();
 const input={placements:[placement],center:[0,0,0],radius:1,footprintMask:theaterFootprintMask,districtAt:()=>district,
  reasonAt(x,z){const k=x+','+z;reads.set(k,(reads.get(k)??0)+1);return x!==0?'landmark':z===0&&!headroom?centerCell:null;},
  authenticate(contacts,roots){proofs.push({contacts,roots});return {ok:true,record:{origin:tree.origin,cells:tree.cells}};}};
 return {input,proofs,reads};
}
test('actual developer caller adapter runs stock masks with all authored turns, nominates only the narrow turn and authenticates once',()=>{
 const {input,proofs,reads}=source();
 assert.deepEqual([...theaterPlacementChoices(input.placements).keys()],[0,1,2,3]);
 const nomination=run(input);
 assert.equal(nomination.pose.turn,1);assert.deepEqual(nomination.pose.min,[0,-1]);assert.deepEqual(nomination.pose.max,[1,2]);
 assert.deepEqual(proofs,[{contacts:[[0,1,0]],roots:['0,0,0']}]);assert.ok([...reads.values()].every(n=>n===1));
});
test('already-clear stock path bypasses authentication, and every hard or unknown owner remains closed',()=>{
 const clear=source({headroom:true});assert.equal(run(clear.input),null);assert.equal(clear.proofs.length,0);
 for(const centerCell of ['landmark','water','player','saved','upper','outside-region','outside-biome','unknown']){
  const {input,proofs}=source({centerCell});assert.equal(run(input),null);assert.equal(proofs.length,0);
 }
});
test('unowned/duplicate claimed columns, expired nomination, and stock ownership rejection stay closed',()=>{
 for(const trees of [[],[tree,{...tree,cells:[...tree.cells]}]]){
 const {input,proofs}=source({trees});assert.equal(run(input),null);assert.equal(proofs.length,0);}
 for(const proof of [{ok:false,reason:'reserved'},{ok:true,record:{origin:[4,5,6],cells:tree.cells}}]){
 const {input}=source();input.authenticate=()=>proof;assert.equal(run(input),null);}
 const d=source();d.input.expired=()=>true;assert.equal(run(d.input),null);assert.equal(d.proofs.length,0);
});
