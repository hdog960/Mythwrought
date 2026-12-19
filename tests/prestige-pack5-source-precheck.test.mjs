import test from 'node:test';
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {buildReviewedHearthOverlay} from '../src/civilization/reviewed-hearth-overlay.mjs';
import {inspectPack5SourceAdmissibility} from '../tools/civilization/prestige-pack5-source-precheck.mjs';
const digest=x=>createHash('sha256').update(JSON.stringify(x)).digest('hex');
const id='r1:house:enchanted-forest:small:004';
const furnishing={asset:'pack5:084',at:[9,1,17],role:'furnishing',orientation:'east'};
const stock=p=>({original:p,staticPlacements:p.placements,doors:[]});
function inspect(blueprint,overlay,pin=overlay&&digest(overlay),expected=digest(blueprint)){
 return inspectPack5SourceAdmissibility({canonicalId:id,sourceVersion:expected,blueprint,mountedOverlay:overlay,expectedOverlaySha256:pin});
}
test('missing and invalid authored Pack5 furnishing are distinguished on exact mounted geometry',()=>{
 const blueprint={id,placements:[furnishing,{...furnishing,at:[8,1,17],variant:'not-an-authored-variant'}]};
 const report=inspect(blueprint,stock(blueprint));
 assert.equal(report.state,'refused');
 assert.deepEqual(report.issues.map(({kind,asset,at,role})=>[kind,asset,at,role]),[
   ['missing-variant','pack5:084',[9,1,17],'furnishing'],['invalid-descriptor','pack5:084',[8,1,17],'furnishing'],
 ]);
 assert.equal(report.sourceVersion,digest(blueprint));
});
test('exact owner-reviewed overlay may resolve only expected source; foreign/stale pin is not verified',()=>{
 const blueprint={id,placements:[{asset:'pack5:080',at:[9,1,17],role:'wall',orientation:'north'}]};
 const version=digest(blueprint),review={fixtureOverlays:{[id]:{sourceVersion:version,overrides:[[0,{variant:'hearth-running-bond'}]]}}};
 const overlay=buildReviewedHearthOverlay(blueprint,version,review,()=>assert.fail());
 const accepted=inspect(blueprint,overlay);
 assert.equal(accepted.state,'verified');
 assert.equal(accepted.checked,1);
 assert.equal(blueprint.placements[0].variant,undefined);
 assert.equal(inspect(blueprint,overlay,'0'.repeat(64)).state,'not-verified');
 assert.equal(inspect(blueprint,overlay,digest(overlay),'1'.repeat(64)).state,'not-verified');
 assert.equal(inspect(blueprint,stock({...blueprint,placements:[]})).state,'not-verified');
 assert.equal(inspect(blueprint).state,'not-verified');
});
test('complete authored original and no Pack5 controls are unchanged',()=>{
 for(const placements of [[],[{asset:'pack5:082',at:[-2,1,4],role:'furnishing',orientation:'west',variant:'wanderer-quilt'}]]){
   const blueprint={id,placements}, initial=JSON.stringify(blueprint);
   const check=inspect(blueprint,stock(blueprint));
   assert.equal(check.state,'verified');assert.equal(check.checked,placements.length);
   assert.deepEqual(check.issues,[]);
   assert.equal(JSON.stringify(blueprint),initial);
 }
});
