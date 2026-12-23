import assert from 'node:assert/strict';
import test from 'node:test';
import {theaterAudience,theaterSpectatorRouteEndpoints} from '../tools/civilization/ordinary-theater-admission-ticket.mjs';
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

test('exact Dustglass, Whisperroot and Snowveil audiences come from the authenticated frozen originals',{skip:!process.env.BUILDER},async()=>{
 const {openPinnedBuilderSources,authenticatePinnedBlueprint}=await import('../tools/civilization/pinned-builder-sources.mjs');
 const frozen=await openPinnedBuilderSources(process.env.BUILDER);
 for(const [id,pin,label,at] of [
  ['r2:theater:desert:small:02','7836273aa46e977b6ffefd186c4d3457c74f05bfa3096e9fddb896a3296b260e','spectator seats',[15,2,15]],
  ['r2:theater:enchanted-forest:medium:01','4dcfbda9320fd0748b1cbb1c9b23fa728d40bc828a661b8e48d6b356cfdb0a13','audience-center',null],
  ['r2:theater:snow:small:01','d3ee9f1d063f0d960004cf1540cab8bef16cceee9c9aa6c9beca8e6fc30fffa2','audience',[13,2,10]]
 ]){
  const {blueprint}=await frozen.inherited.inspectPlacementSource(id,pin);
  assert.equal(authenticatePinnedBlueprint(blueprint,frozen.sources.get(id)),pin);
  const {audience:found,from,goal}=theaterSpectatorRouteEndpoints(blueprint);
  assert.notDeepEqual(from,goal);
  assert.equal(found.name,label);
  if(at)assert.deepEqual([found.x,found.y,found.z],at);
  else assert([found.x,found.y,found.z].every(Number.isSafeInteger));
 }
});

test('a plain audience name counts only for its exact listed source, and never on the fast route',{skip:!process.env.BUILDER},async()=>{
 const {openPinnedBuilderSources,readPinnedBlueprint}=await import('../tools/civilization/pinned-builder-sources.mjs');
 const {theaterFastSourceChoices}=await import('../tools/civilization/theater-fast-route-complement.mjs');
 const frozen=await openPinnedBuilderSources(process.env.BUILDER),read=async id=>(await readPinnedBlueprint(frozen.inherited,frozen.sources.get(id))).blueprint;
 const snowveil=await read('r2:theater:snow:small:01'),plain={name:'audience',x:13,y:2,z:10};
 assert.throws(()=>theaterAudience({...structuredClone(snowveil),id:'r2:theater:snow:small:02'}),/one source-authored/);
 assert.throws(()=>theaterAudience({category:'theater',features:['audience-area'],routeTargets:[plain]}),/one source-authored/);
 for(const change of [b=>{b.routeTargets[0].z=11;},b=>{b.rooms[0].uses=['stage'];},b=>{b.voxels[0].job='invented';},b=>{b.routeTargets.push({...b.routeTargets[0]});}]){
  const copy=structuredClone(snowveil);change(copy);assert.throws(()=>theaterAudience(copy),/Changed authenticated/);
 }
 assert.throws(()=>theaterFastSourceChoices(snowveil,[]),/No exact flat/);
});

test('qualified audience names use an exact public authored audience room, never a lobby or ambiguity',()=>{
 const audience={name:'winter audience',x:16,y:2,z:11},other={name:'west stage path',x:6,y:2,z:23};
 const source={category:'theater',features:['audience-area'],routeTargets:[audience,other],rooms:[{uses:['audience-area','public-circulation'],bounds:{x0:1,x1:31,z0:4,z1:19}}]};
 assert.deepEqual(theaterAudience(source),audience);
 for(const change of [s=>{s.routeTargets[0].z=25;},s=>{s.routeTargets[0].name='winter lobby';},s=>{s.rooms[0].uses=['audience-area'];},s=>{s.routeTargets.push({...audience,name:'second audience'});},s=>{s.rooms.push(structuredClone(s.rooms[0]));}]){const b=structuredClone(source);change(b);assert.throws(()=>theaterAudience(b),/one source-authored/);}
});
test('matching the one authored audience-room name permits an exact spectator target, never an arbitrary room',()=>{
 const audience={name:'Cross-aisle auditorium',x:16,y:2,z:18};
 const room={name:audience.name,uses:['audience-area'],bounds:{x0:7,x1:28,z0:11,z1:23}};
 const source={category:'theater',features:['audience-area'],rooms:[room],routeTargets:[audience]};
 assert.deepEqual(theaterAudience(source),audience);
 assert.throws(()=>theaterAudience({...source,routeTargets:[{...audience,z:24}]}));
 assert.throws(()=>theaterAudience({...source,routeTargets:[audience,{...audience,x:17}]}));
 assert.throws(()=>theaterAudience({...source,rooms:[{...room,uses:['backstage']}]}));
});
test('paired reviewer demands both exact door identities and complete grounded roundtrips',{skip:!process.env.BUILDER},async()=>{
 const {openPendingTheater,theaterInputs}=await import('../tools/civilization/paired-theater-frontage.mjs');
 const {verifyPairedTheaterDoorTrips}=await import('../tools/civilization/ordinary-theater-admission-ticket.mjs');
 const {tradePlacementTransform}=await import('../src/civilization/trade-materializer.mjs');
 const src={canonicalId:'r2:theater:enchanted-forest:medium:02',sourceVersion:'f16ad70dcd049ba5d861dc7690da544ab7fb965c6abab60d07926bbf45544772',placementContractSha256:'5242a31f28a86994f723f8729c7f876f20f567222948afe531bbdb6e1fa91461'};
 const h=await openPendingTheater(process.env.BUILDER,src),source=theaterInputs(h,src,{classification:'village',biome:h.biome}),plot={origin:[10,10,20],turns:1};
 const at=tradePlacementTransform(source.blueprint,plot),goal=at([19.5,2,21.5],0),start=[100.5,10,200.5];
 const doors=source.placement.entrances.map(d=>at(d.at)),center=([x,y,z])=>[x+.5,y,z+.5];
 assert.deepEqual(theaterSpectatorRouteEndpoints(source.blueprint,1).from,[20,2,2]);
 const route=i=>[start,center(doors[i]),goal],trip=points=>({completed:points.map(point=>({point,reached:{x:point[0],feet:point[1],z:point[2],seed:3,onGround:true,creative:false}}))});
 const r={orientation:{originalDoor:doors[0],facing:'east'},route:route(0),inward:trip(route(0)),outward:trip(route(0).toReversed()),extraDoorTrips:[{doorIndex:1,door:{at:doors[1],facing:'east'},route:route(1),inward:trip(route(1)),outward:trip(route(1).toReversed())}]};
 verifyPairedTheaterDoorTrips(source,plot,r,3,goal);
 for(const change of [q=>q.extraDoorTrips=[],q=>q.extraDoorTrips[0].door.at=doors[0],q=>{q.extraDoorTrips[0].route=route(0);q.extraDoorTrips[0].inward=trip(route(0));q.extraDoorTrips[0].outward=trip(route(0).toReversed());},q=>q.extraDoorTrips[0].outward.completed.pop(),q=>q.extraDoorTrips[0].inward.completed[1].reached.onGround=false]){const bad=structuredClone(r);change(bad);assert.throws(()=>verifyPairedTheaterDoorTrips(source,plot,bad,3,goal));}
});