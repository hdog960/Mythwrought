import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {deepPairedRecess} from '../../src/civilization/deep-paired-recess.mjs';
import {BLOCK} from '../../src/voxel.mjs';

const hash = value => createHash('sha256').update(JSON.stringify(value)).digest('hex');

/** Evidence only. No placement, approval, or substitution for installed exterior travel. */
export function verifyDeepPassiveCompanion({source,plan,placed,paved,report,proof,reportSha256}) {
  const aperture=deepPairedRecess(source);
  assert(aperture && plan.pose.turns===0 && source.id===plan.original.canonicalId && hash(source)===plan.original.sourceVersion);
  assert(source.placements.every(p=>!p.operational&&!p.workingMechanics));
  assert.equal(proof.kind,'mythwrought.supplemental-stock-native-interior.v1');
  assert.deepEqual([proof.sourceVersion,proof.scope,proof.pose,proof.pairSha256,proof.browserSha256,proof.stages],
    [plan.original.sourceVersion,plan.scope,plan.pose,report.pairPin,reportSha256,report.expected]);
  const banks=Object.fromEntries(Object.entries(paved.staged).map(([key,rows])=>[key,hash(rows)]));
  assert.equal(Object.keys(banks).length,6);
  assert.deepEqual(proof.banks,banks);assert.deepEqual(report.cold.banks,banks);assert.deepEqual(report.saved.banks,banks);
  const toWorld=p=>p.map((v,i)=>v+plan.pose.origin[i]);
  const interiors=source.portals.filter(p=>p.from!=='outside');
  assert(interiors.length>0&&interiors.every(p=>p.passable));
  assert.deepEqual(proof.openings,interiors.map(p=>({...p,worldAt:toWorld(p.at)})));
  const walkable=new Set(source.walkable.map(p=>toWorld(p).join()));
  const path=proof.cells.map(({x,feet,z})=>[x,feet,z]);
  assert(path.length>1&&path.length<=walkable.size*interiors.length);
  assert.deepEqual(path[0],toWorld([aperture.at[0],aperture.at[1],aperture.at[2]+1]));
  const seen=new Set();
  for(const [i,p] of path.entries()){
    assert(p.every(Number.isSafeInteger)&&walkable.has(p.join()));
    if(i){const a=path[i-1];assert(Math.abs(p[0]-a[0])+Math.abs(p[2]-a[2])===1&&p[1]===a[1]);}
    seen.add(p.join());
  }
  assert(proof.openings.every(p=>seen.has(p.worldAt.join())));
  assert(proof.ok===true&&proof.authority==='read-only-no-browser');
  for(const result of [proof.forward,proof.reverse]){
    assert(result.ok===true&&result.reason===null&&result.reached===path.length&&
      Number.isSafeInteger(result.frames)&&result.frames>=path.length);
  }
  // The previously run stock receiver proved this natural (no edit). Confirm
  // the typed plan and both persisted images agree for both throat columns.
  const [x,feet,z]=toWorld(aperture.at), landing=plan.recessLanding;
  assert.deepEqual(landing,{at:[x,feet-1,z-1],kind:'natural'});
  assert.equal(plan.derivedApproachFill,undefined);
  for(const [i,[a,b,c]] of plan.approaches[0].slice(0,aperture.outerTreads+1).entries()){
    assert(a===x&&c===z-i-1&&(i?Math.abs(b-plan.approaches[0][i-1][1])<=1:b===feet));
  }
  const stageEdits=[placed,paved].map(stage=>new Map(JSON.parse(stage.staged.base[0]).edits.map(([a,b,c,id])=>[[a,b,c].join(),id])));
  for(const edits of stageEdits)for(const [a,b,c] of plan.approaches[0].slice(0,aperture.outerTreads+1))
    for(const u of [a,a+1])for(let y=b-1;y<=b+2;y++)assert(!edits.has([u,y,c].join()),'Natural paired tread was edited');
  const caveRows=new Set();
  assert(plan.caveFoundation===undefined||Array.isArray(plan.caveFoundation)&&plan.caveFoundation.length>0);
  for(const {x,z,fromY,toYExclusive,floor} of plan.caveFoundation??[]){
    assert([x,z,fromY,toYExclusive].every(Number.isSafeInteger)&&fromY<toYExclusive&&toYExclusive-fromY<=10);
    assert.deepEqual(floor,[x,fromY-1,z]);
    assert(plan.foundation.some(c=>c.x===x&&c.z===z&&c.fromY<=fromY&&c.toYExclusive===toYExclusive));
    for(let y=fromY;y<toYExclusive;y++){
      const name=[x,y,z].join();assert(!caveRows.has(name));caveRows.add(name);
      assert(stageEdits.every(edits=>edits.get(name)===BLOCK.STONE),'Typed cave support did not survive both stages');
    }
  }
  return Object.freeze({interiors:interiors.length,nativeSteps:path.length,caveRows:caveRows.size});
}
