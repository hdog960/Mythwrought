import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {registeredSchoolFor, registeredSchoolSource, inspectRegisteredSchool} from '../src/civilization/ordinary-registered-school.mjs';
import {originalInstitutionPlacement} from '../src/civilization/original-institution.mjs';
// Snow small school 02: Builder adcdef73 master-builder/session17-wave4-aperture-repairs.mjs blob d4b3e676, 56x18x57.
const plot={canonicalId:'r4:schoolhouse:snow:small:02',sourceVersion:'9b673919b476bc79a71cd90a73a317b7327bbb5cc8b5bc397e30edcc05bdae3e',turns:0};
const forest={canonicalId:'r4:schoolhouse:enchanted-forest:small:01',sourceVersion:'85422b7bcd62719e399c2e62ba3b4658f3cb3d24b6c4d954eec07b13d50f129f',turns:0};
const mountain={canonicalId:'r4:schoolhouse:mountain:medium:01',sourceVersion:'adffae368d2c4e24e88eb1bee281a09adf53d1f180359c012b54f9694df22e20',turns:0};
const snowMedium={canonicalId:'r4:schoolhouse:snow:medium:01',sourceVersion:'c2bc8a2f95ed3270456ee63bc561349e874c1ba006fb54a1f12d1ca4a37ff3e2',turns:0};
const sha=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex');
const evidence=new URL('../docs/developer-checkpoints/evidence/2026-12-24/schoolhouse-snow-small-02/'+plot.sourceVersion+'.json',import.meta.url);
test('Snow small school 02 opens only on its exact version, biome and stock turns',()=>{
 for(const turns of [0,1,2,3]) assert.equal(registeredSchoolFor({...plot,turns}),true);
 assert.equal(registeredSchoolFor({...plot,sourceVersion:'87d28bc2cbbd762b898d50d534403f0bb21408d377389a1b223d82f8fa4faddf'}),false);
 assert.equal(registeredSchoolFor({...plot,turns:4}),false);
 assert.equal(registeredSchoolSource(plot)?.biome,'snow');
 assert.equal(registeredSchoolSource(plot)?.size,'small');
 assert.equal(registeredSchoolSource(plot)?.placementContractSha256,'c66bccf50d17e73d67c776fdf3082ecbfdf2f91367902dbb5136885275b2912a');
 assert.equal(inspectRegisteredSchool({},{id:plot.canonicalId,type:'schoolhouse',biome:'desert',size:'small'},plot),null);
});
test('rebuilt Snow small school 02 bytes, native contract and teacher-to-classroom course',()=>{
 const blueprint=JSON.parse(readFileSync(evidence));
 assert.equal(sha(blueprint),plot.sourceVersion);
 assert.equal(sha(originalInstitutionPlacement(blueprint,plot.sourceVersion).placement),'09e908bd816b61b54aec0fe0e35860e4e4e716ada6f839415382e51c414174f6');
 const nav=new Set(blueprint.navigation.filter(n=>n.mode==='walk').map(n=>n.at.join(',')));
 const from=blueprint.spaces.find(s=>s.kind==='teacher-area').access, to=blueprint.spaces.find(s=>s.kind==='classroom').access;
 assert.deepEqual([from,to],[[29,2,8],[14,2,18]]);
 const door=blueprint.openings.find(o=>o.kind==='door'&&o.at.join(',')==='25,2,18');
 assert.deepEqual(door,{kind:'door',at:[25,2,18],facing:'east',plannedClosure:'pack2:020'});
 // Shortest walk on authored navigation: south through the hall, west through the east classroom door.
 const course=[...Array(11)].map((_,i)=>[29,2,8+i]).concat([...Array(15)].map((_,i)=>[28-i,2,18]));
 assert(course.every(p=>nav.has(p.join(','))));
 assert(course.slice(1).every((p,i)=>Math.abs(p[0]-course[i][0])+Math.abs(p[2]-course[i][2])===1));
});
test('Forest small school 01 opens only on its exact version, biome and stock turns',()=>{
 for(const turns of [0,1,2,3]) assert.equal(registeredSchoolFor({...forest,turns}),true);
 assert.equal(registeredSchoolFor({...forest,sourceVersion:plot.sourceVersion}),false);
 assert.deepEqual([registeredSchoolSource(forest)?.biome,registeredSchoolSource(forest)?.size],['enchanted-forest','small']);
 assert.equal(registeredSchoolSource(forest)?.placementContractSha256,'72bdeea1a529921742043121960e43e799199cbd0f789f5af57aa624f3aba833');
 const blueprint=JSON.parse(readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-24/schoolhouse-enchanted-forest-small-01/'+forest.sourceVersion+'.json',import.meta.url)));
 assert.equal(sha(blueprint),forest.sourceVersion);
 assert.equal(sha(originalInstitutionPlacement(blueprint,forest.sourceVersion).placement),'375ef299552c30c8a880df450aee4a721d3eb1e66cc1c37084696b6f18d1b8dd');
 const nav=new Set(blueprint.navigation.filter(n=>n.mode==='walk').map(n=>n.at.join(',')));
 // Open hall: south from the teacher area, then west to the classroom; no door on the way.
 const course=[...Array(5)].map((_,i)=>[24,2,5+i]).concat([...Array(15)].map((_,i)=>[23-i,2,9]));
 assert.deepEqual([course[0],course.at(-1)],[blueprint.spaces.find(s=>s.kind==='teacher-area').access,blueprint.spaces.find(s=>s.kind==='classroom').access]);
 assert(course.every(p=>nav.has(p.join(','))));
 assert(!blueprint.openings.some(o=>o.kind!=='window'&&course.some(p=>p.join(',')===o.at.join(','))));
});
test('Mountain medium school 01 opens only on its exact version and keeps its open-hall course',()=>{
 for(const turns of [0,1,2,3]) assert.equal(registeredSchoolFor({...mountain,turns}),true);
 assert.equal(registeredSchoolFor({...mountain,sourceVersion:forest.sourceVersion}),false);
 assert.deepEqual([registeredSchoolSource(mountain)?.biome,registeredSchoolSource(mountain)?.size],['mountain','medium']);
 assert.equal(registeredSchoolSource(mountain)?.placementContractSha256,'9c7e42951133ec965e404e3cb86046fca21303e9f0f6e788f838afe0883f1a39');
 const blueprint=JSON.parse(readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-24/schoolhouse-mountain-medium-01/'+mountain.sourceVersion+'.json',import.meta.url)));
 assert.equal(sha(blueprint),mountain.sourceVersion);
 assert.equal(sha(originalInstitutionPlacement(blueprint,mountain.sourceVersion).placement),'9594e78d77bd0f0f79a12fb07634468535e1ddf0d92e2058ee8d4b1c2145247d');
 const nav=new Set(blueprint.navigation.filter(n=>n.mode==='walk').map(n=>n.at.join(',')));
 const course=[...Array(10)].map((_,i)=>[21,2,6+i]).concat([...Array(11)].map((_,i)=>[20-i,2,15]));
 assert.deepEqual([course[0],course.at(-1)],[blueprint.spaces.find(s=>s.kind==='teacher-area').access,blueprint.spaces.find(s=>s.kind==='classroom').access]);
 assert(course.every(p=>nav.has(p.join(','))));
 assert(!blueprint.openings.some(o=>o.kind!=='window'&&course.some(p=>p.join(',')===o.at.join(','))));
});
test('Snow medium school 01 opens only on its exact version and keeps its open-hall course',()=>{
 for(const turns of [0,1,2,3]) assert.equal(registeredSchoolFor({...snowMedium,turns}),true);
 assert.equal(registeredSchoolFor({...snowMedium,sourceVersion:mountain.sourceVersion}),false);
 assert.deepEqual([registeredSchoolSource(snowMedium)?.biome,registeredSchoolSource(snowMedium)?.size],['snow','medium']);
 assert.equal(registeredSchoolSource(snowMedium)?.placementContractSha256,'50f70b33486ace1c6f329faf22210e8fbbdbf4986f04fd7c3102891f0e8e65b1');
 const blueprint=JSON.parse(readFileSync(new URL('../docs/developer-checkpoints/evidence/2026-12-24/schoolhouse-snow-medium-01/'+snowMedium.sourceVersion+'.json',import.meta.url)));
 assert.equal(sha(blueprint),snowMedium.sourceVersion);
 assert.equal(sha(originalInstitutionPlacement(blueprint,snowMedium.sourceVersion).placement),'b558269539f3959ec2de4bb59ae7eecc57b08e52896d5378a8a5d8e8ffcf9b1a');
 const nav=new Set(blueprint.navigation.filter(n=>n.mode==='walk').map(n=>n.at.join(',')));
 const course=[...Array(10)].map((_,i)=>[22,2,7+i]).concat([...Array(12)].map((_,i)=>[21-i,2,16]));
 assert.deepEqual([course[0],course.at(-1)],[blueprint.spaces.find(s=>s.kind==='teacher-area').access,blueprint.spaces.find(s=>s.kind==='classroom').access]);
 assert(course.every(p=>nav.has(p.join(','))));
 assert(!blueprint.openings.some(o=>o.kind!=='window'&&course.some(p=>p.join(',')===o.at.join(','))));
});
