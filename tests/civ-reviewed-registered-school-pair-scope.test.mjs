import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {verifyRegisteredSchoolPairScope} from '../tools/civilization/reviewed-registered-school-job.mjs';
import {villagePlacementStageScope} from '../src/civilization/placement-stage.mjs';
const read=p=>JSON.parse(readFileSync(p));
const old=read('docs/developer-checkpoints/evidence/2026-12-25/claude-schoolhouses/mountain-large-01/pair.json');
const other=read('docs/developer-checkpoints/evidence/2026-12-26/claude-remaining-schoolhouses/mountain-large-04/pair.json');
const identity=old.scope;
const noScope={placement:old.placement,paving:old.paving};
test('exact archived scoped A and its redundant-scope omission both pass',()=>{
 assert.equal(verifyRegisteredSchoolPairScope(old,identity),true);
 assert.equal(verifyRegisteredSchoolPairScope(noScope,identity),true);
});
test('explicit invalid or null outer scope cannot masquerade as absent metadata',()=>{
 for(const scope of [null,undefined,{}, {...identity,site:identity.site+'-wrong'}, {...identity,seed:identity.seed+1}])
  assert.throws(()=>verifyRegisteredSchoolPairScope({...noScope,scope},identity));
});
test('foreign signed site in either stage and wrong expected site are refused',()=>{
 assert.notDeepEqual(villagePlacementStageScope(other.placement),identity);
 assert.throws(()=>verifyRegisteredSchoolPairScope({...noScope,placement:other.placement},identity));
 assert.throws(()=>verifyRegisteredSchoolPairScope({...noScope,paving:other.paving},identity));
 assert.throws(()=>verifyRegisteredSchoolPairScope(noScope,{...identity,site:'foreign'}));
});
test('signed stage alterations and nonconsecutive stage substitution are refused',()=>{
 for(const key of ['placement','paving']){
  assert.throws(()=>verifyRegisteredSchoolPairScope({...noScope,[key]:noScope[key].slice(0,-1)},identity));
 }
 assert.throws(()=>verifyRegisteredSchoolPairScope({...noScope,paving:noScope.placement},identity));
 assert.throws(()=>verifyRegisteredSchoolPairScope({...noScope,placement:noScope.paving},identity));
});
if(process.env.SCHOOL_B_PAIR)test('genuine exact Business B raw unscoped pair accepted; mixed A/B refused',()=>{
 const bytes=readFileSync(process.env.SCHOOL_B_PAIR);
 assert.equal(createHash('sha256').update(bytes).digest('hex'),'192cdf0c8767485aed69f544e60c63d2e24c830f49c035f0e6999ff88cdab9ff');
 const b=JSON.parse(bytes),scope=villagePlacementStageScope(b.placement);
 assert.equal(Object.hasOwn(b,'scope'),false);assert.equal(scope.seed,1417612859);
 assert.equal(verifyRegisteredSchoolPairScope(b,scope),true);
 assert.throws(()=>verifyRegisteredSchoolPairScope({...b,paving:old.paving},scope));
 assert.throws(()=>verifyRegisteredSchoolPairScope({...b,placement:old.placement},scope));
});
