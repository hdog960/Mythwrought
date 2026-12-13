import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile, writeFile } from 'node:fs/promises';
import { gunzipSync } from 'node:zlib';
import { pathToFileURL } from 'node:url';

const [checkout,output]=process.argv.slice(2);
const directory='assets/civilization/negative757-v55-stonebridle/';
const root=pathToFileURL(`${checkout}/`),source=new URL('src/',root);
const [{ review }, { openVillagePlacementStage, consecutiveVillageRoadStages },
  { FourRegionWorld, fourRegionProfile, restoreFourRegionWorld }, { Pack2LiveWorld },
  { WORLD_ASCENSION_SURVEYED_FRONTIER_AETHERWILDS_GENERATOR }]=await Promise.all([
  import(new URL(directory+'review.mjs',root)),
  import(new URL('civilization/placement-stage.mjs',source)),
  import(new URL('manual-biomes/profile-world.mjs',source)),
  import(new URL('pack2-world.mjs',source)),
  import(new URL('environment-ground.mjs',source)),
]);
const digest=bytes=>createHash('sha256').update(bytes).digest('hex');
const [placedBytes,pavedBytes]=await Promise.all(['placement.json.gz','paving.json.gz'].map(file=>readFile(new URL(directory+file,root))));
const archive={placement:gunzipSync(placedBytes).toString('utf8'),paved:gunzipSync(pavedBytes).toString('utf8')};
assert.equal(digest(archive.placement),review.placementSha256);
assert.equal(digest(archive.paved),review.pavedStageSha256);
assert.ok(consecutiveVillageRoadStages(archive.placement,archive.paved,review.scope));
const {stage:construction}=openVillagePlacementStage(archive.placement,review.scope);
const {stage:road}=openVillagePlacementStage(archive.paved,review.scope);
assert.equal(construction.before.base[0],JSON.stringify(JSON.parse(construction.before.base[0])));
const before=JSON.parse(construction.before.base[0]);
const after=JSON.parse(road.staged.base[0]);
const {seed,generator,site}=review.scope;
const candidateGenerator=WORLD_ASCENSION_SURVEYED_FRONTIER_AETHERWILDS_GENERATOR;
assert.equal(seed,before.seed);
assert.equal(after.seed,seed);
const old=new Pack2LiveWorld(restoreFourRegionWorld(before,fourRegionProfile(seed,generator)));
const next=new Pack2LiveWorld(restoreFourRegionWorld(before,fourRegionProfile(seed,candidateGenerator)));
assert.ok(next.base instanceof FourRegionWorld);
assert.ok(next.base.celestialFrontierGate&&next.base.celestialFrontierRavine&&next.base.aetherwildsGatewaySite);
const originalTerrain=JSON.stringify(old.save()),candidateTerrain=JSON.stringify(next.save());
const originalPack2=JSON.stringify(old.pack2Snapshot()),candidatePack2=JSON.stringify(next.pack2Snapshot());
const pack2=JSON.parse(road.staged.pack2[0]).cells;
const pack3=road.staged.pack3?.[0]?JSON.parse(road.staged.pack3[0]).entries:[];
const pack5=JSON.parse(road.staged.pack5[0]).entries;
const manual14=JSON.parse(road.staged.manual14[0]).entries;
const placed=[...after.edits.map(row=>row.slice(0,3)),...pack2.map(row=>row.slice(0,3)),
  ...pack5.map(row=>row.slice(0,3)),...pack3.map(row=>row.at),...manual14.map(row=>row.at),...road.road.map(row=>row.at)];
const checked=new Set();
for(const [x,y,z] of placed){
  for(let dx=-1;dx<=1;dx++)for(let dy=-2;dy<=2;dy++)for(let dz=-1;dz<=1;dz++)checked.add([x+dx,y+dy,z+dz].join(','));
}
const blockMismatches=[],pack2Mismatches=[];
const oldDigest=createHash('sha256'),nextDigest=createHash('sha256');
for(const key of checked){
  const cell=key.split(',').map(Number),oldBlock=old.get(...cell),newBlock=next.get(...cell);
  const oldOverlay=old.getPack2State(...cell)??null,newOverlay=next.getPack2State(...cell)??null;
  const oldBytes=JSON.stringify([cell,oldBlock,oldOverlay]),newBytes=JSON.stringify([cell,newBlock,newOverlay]);
  oldDigest.update(oldBytes);
  nextDigest.update(newBytes);
  if(oldBlock!==newBlock)blockMismatches.push({cell,oldBlock,newBlock});
  if(JSON.stringify(oldOverlay)!==JSON.stringify(newOverlay))pack2Mismatches.push({cell,oldOverlay,newOverlay});
}
assert.deepEqual([JSON.stringify(old.save()),JSON.stringify(next.save()),JSON.stringify(old.pack2Snapshot()),
  JSON.stringify(next.pack2Snapshot())],[originalTerrain,candidateTerrain,originalPack2,candidatePack2]);
const report={seed,site,generator,candidateGenerator,sourceDigests:[review.placementSha256,review.pavedStageSha256],
  plots:construction.plots,roadCells:road.road.length,checked:checked.size,blockMismatches,pack2Mismatches,
  oldTerrainSha256:oldDigest.digest('hex'),candidateTerrainSha256:nextDigest.digest('hex'),beforeSavesExact:true,
  scope:'Read-only original reviewed town placement and approach terrain on the newly combined native world'};
await writeFile(output,JSON.stringify(report,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({seed,site,plots:construction.plots.length,roadCells:road.road.length,checked:checked.size,
  terrainDifferences:blockMismatches.length,pack2Differences:pack2Mismatches.length,example:blockMismatches[0]}));
