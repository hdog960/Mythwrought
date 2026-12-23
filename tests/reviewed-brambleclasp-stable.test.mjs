import test from 'node:test';
import assert from 'node:assert/strict';
import {openBrambleclaspSource,brambleclaspSource} from '../tools/civilization/pending-brambleclasp-source.mjs';
import {verifyReviewedBrambleclasp} from '../tools/civilization/reviewed-brambleclasp-stable.mjs';
const builder=process.env.BUILDER;
test('Brambleclasp owner guard refuses changed role and one/repeated site before any world or artifact read',{skip:!builder},async()=>{
 const s=await openBrambleclaspSource(builder,brambleclaspSource);
 const entry={...brambleclaspSource,biome:'enchanted-forest',role:'owned animal shelter',classes:['village'],placement:s.catalog.get(brambleclaspSource.canonicalId).placement,source:{path:'src/building-pool/roadmap-1b/m2s-regional-stables.mjs',blob:'47c8f4d22a6fff29001c326e7af56937dfb2dbbf'}};
 const prefab={subject:{role:entry.role},evidence:{authoredRole:{artifactSha256:entry.sourceVersion}}};
 const a={scope:{site:'civ:surface-v1:1518278573:-2:-3'}},b={scope:{site:'civ:surface-v1:167826651:-3:-3'}};
 let reads=0;const readArtifact=()=>{reads++;throw Error('no artifact allowed for invalid request');};
 for(const [actual,sites] of [[{...entry,role:'stable-worker'},[a,b]],[entry,[a]],[entry,[a,a]]])await assert.rejects(()=>verifyReviewedBrambleclasp({entry:actual,prefab,sites,readArtifact,builder}));
 assert.equal(reads,0);
});
