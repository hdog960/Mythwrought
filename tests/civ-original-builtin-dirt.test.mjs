import assert from 'node:assert/strict';
import test from 'node:test';
import {originalModuleStaticPlacements} from '../src/civilization/settlement-materializer.mjs';
import {isHearthLiveMaterial} from '../src/civilization/hearth-materializer.mjs';
test('original module dirt is the exact existing native material, not a fixture or invented asset',()=>{
 const b={id:'r3:lumberyard:temperate:small:1',type:'lumberyard',envelope:{width:3,height:3,depth:3},modules:[{role:'floor',cells:[[1,1,1,'builtin:dirt']]}]};
 assert.deepEqual(originalModuleStaticPlacements(b,'proof'),[{at:[1,1,1],asset:'builtin:dirt',orientation:undefined,variant:undefined}]);
 assert(isHearthLiveMaterial('builtin:dirt'));
 assert.throws(()=>originalModuleStaticPlacements({...b,modules:[{role:'floor',cells:[[1,1,1,'builtin:invented']]}]},'proof'),/verified material/);
 assert(!isHearthLiveMaterial('builtin:invented'));
});