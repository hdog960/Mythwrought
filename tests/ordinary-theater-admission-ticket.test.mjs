import assert from 'node:assert/strict';
import test from 'node:test';
import {theaterAudience} from '../tools/civilization/ordinary-theater-admission-ticket.mjs';
import {alphaBuildingDisposition} from '../src/civilization/alpha-building-scope.mjs';

test('Dustglass exact original is Alpha; an unapproved source hash does not inherit it',()=>{
 const id='r2:theater:desert:small:02',source='7836273aa46e977b6ffefd186c4d3457c74f05bfa3096e9fddb896a3296b260e';
 assert.equal(alphaBuildingDisposition(id,source),'alpha');
 assert.notEqual(alphaBuildingDisposition(id,'0'.repeat(64)),'alpha');
});
test('theater receiver accepts an original named audience point, not a lobby or guessed/ambiguous target',()=>{
 const audience={name:'spectator seats',x:15,y:2,z:15},other={name:'backstage dressing',x:15,y:2,z:30};
 const source={category:'theater',features:['audience-area'],routeTargets:[audience,other]};
 assert.deepEqual(theaterAudience(source),audience);
 assert.throws(()=>theaterAudience({...source,routeTargets:[{...audience,name:'lobby'},other]}));
 assert.throws(()=>theaterAudience({...source,routeTargets:[audience,{...audience,name:'north-audience'}]}));
 assert.throws(()=>theaterAudience({...source,features:[]}));
});
