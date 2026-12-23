// One exact residential original and its own first road in an ordinary Desert Town. Detached: no world write, approval or site grant.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {join} from 'node:path';
import {buildHearthsDoorSuccessor} from '../../assets/civilization/seed42/catalog-runtime.mjs';
import {openOrdinaryDesertProduction} from '../../src/civilization/ordinary-desert-production.mjs';
import {draftVillagePlacementStorage,readVillagePlacementSave} from '../../src/civilization/placement-save-repair.mjs';
import {buildReviewedHearthOverlay} from '../../src/civilization/reviewed-hearth-overlay.mjs';
import {mountSettlementConstruction} from '../../src/civilization/settlement-materializer.mjs';
import {openM2World,planM2WorldChoice} from '../../src/manual-biomes/m2-runtime-bridge.mjs';
import {describeDesertTownPassiveSite,isUntouchedTownSave,openTownResidentialReview,verifyDesertTownPassiveStagePair}
  from './desert-town-passive-receiver.mjs';
import {planInitialPrestigeFrontage} from './plan-initial-prestige-frontage.mjs';

const start=performance.now(),sha=bytes=>createHash('sha256').update(bytes).digest('hex'),hash=value=>sha(JSON.stringify(value));
const [requestPath,requestPin,output,builder,reportPath,reportSha256,mode,...extra]=process.argv.slice(2);
assert(reportSha256&&!extra.length&&(mode===undefined||mode==='--describe-site'),
  'REQUEST.json REQUEST_SHA256 FRESH_OUTPUT_DIR BUILDER INTRINSIC_REPORT INTRINSIC_SHA256 [--describe-site]');
const requestBytes=await readFile(requestPath);
assert.equal(sha(requestBytes),requestPin);
const {seed,before,beforeSha256,site,siteSha256,source,bounds,heldLots}=JSON.parse(requestBytes);
assert.equal(hash(before),beforeSha256);
assert.equal(hash(site),siteSha256);
assert(isUntouchedTownSave(before,seed),'Needs all six banks of an untouched save');

const assets=new URL('../../assets/civilization/',import.meta.url);
const stock=await openOrdinaryDesertProduction({assets:new URL('http://localhost/'),
  fetcher:async path=>new Response(await readFile(new URL(new URL(path).pathname.slice(1),assets)))});
const handle=await openTownResidentialReview({builder,stock,site,source,heldLots,
  intrinsic:{reportBytes:await readFile(reportPath),reportSha256}});
assert(handle&&handle.scope.seed===seed,'Not an independently certified original residence on an ordinary Town');
const storage=draftVillagePlacementStorage(seed,before),{world,source:bank}=openM2World(storage,planM2WorldChoice(String(seed)));
assert.equal(bank,'primary');
mountSettlementConstruction(world,storage,{includePack3:true,allowCompactPack1:true});
const unchanged=()=>assert.deepEqual(readVillagePlacementSave(storage,seed,{includePack3:true}),before);
unchanged();

const {catalog,source:subject,scope,role}=handle;
const town=describeDesertTownPassiveSite(handle,{site,catalog,source:subject,world});
const result=!town.ok||mode?{ok:town.ok,state:town.ok?'stock-site-only':town.reason}:
  await planInitialPrestigeFrontage({world,storage,site,siteSha256,catalog,source:subject,beforeSha256,bounds,desertTownPassive:handle,stageVillageHill:true,
    buildHearthsDoorSuccessor(blueprint){
      assert.equal(hash(blueprint),subject.sourceVersion);
      const overlay=buildReviewedHearthOverlay(blueprint,subject.sourceVersion,
        {fixtureOverlays:{[blueprint.id]:{sourceVersion:subject.sourceVersion,overrides:handle.fixtureOverrides}}},buildHearthsDoorSuccessor);return subject.turns?{...overlay,authoredRoofOrientations:true}:overlay;
    }});
unchanged();
const {pair,...summary}=result;
await mkdir(output);
if(pair){
  assert(verifyDesertTownPassiveStagePair(handle,pair,beforeSha256));
  const bytes=JSON.stringify(pair)+'\n';
  await writeFile(join(output,'pair.json'),bytes,{flag:'wx'});
  summary.pairSha256=sha(bytes);
}
Object.assign(summary,{requestPin,scope,role,source:subject,town,intrinsicSha256:reportSha256,beforeSha256,
  milliseconds:Math.round(performance.now()-start),authority:'detached-only',admitted:false,installed:false});
await writeFile(join(output,'summary.json'),JSON.stringify(summary,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify(summary));
if(!result.ok)process.exitCode=1;
