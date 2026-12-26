// Read-only camera planning. Never imports Playwright, installs, writes output files or starts a server.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFileSync} from 'node:fs';
import {resolve} from 'node:path';
import {pathToFileURL} from 'node:url';
import {parseArgs} from 'node:util';
import {alphaBuildingScope} from '../../assets/civilization/alpha-1515-scope.mjs';
import {originalInstitutionPlacement} from '../../src/civilization/original-institution.mjs';
import {villagePlacementStageScope} from '../../src/civilization/placement-stage.mjs';
import {openPinnedBuilderSources,readPinnedBlueprint,authenticatePinnedBlueprint} from './pinned-builder-sources.mjs';
import {verifyPalaceNative} from './prepare-palace-access.mjs';
import {planLargePalace} from './large-palace-views.mjs';

const start=performance.now(),sha=b=>createHash('sha256').update(b).digest('hex');
const {positionals,values}=parseArgs({allowPositionals:true,options:{source:{type:'string'},buffer:{type:'string'}}});
assert.equal(positionals.length,3,'Pass BUILDER PAIR.json NATIVE.json [--source=SOURCE.json] [--buffer=WIDTHxHEIGHT]');
const [builder,pairFile,nativeFile]=positionals;
const buffer=values.buffer??'243x178'; // archived Desert Large scene aspect only
assert(/^[1-9]\d{0,4}x[1-9]\d{0,4}$/.test(buffer),'Invalid scene buffer dimensions');
const [w,h]=buffer.split('x').map(Number);
const pairBytes=readFileSync(pairFile),nativeBytes=readFileSync(nativeFile);
const pair=JSON.parse(pairBytes),native=JSON.parse(nativeBytes),scope=villagePlacementStageScope(pair.placement);
assert(scope&&native.site.classification==='town');
assert.deepEqual(scope,{site:native.site.id,seed:native.seed,generator:native.generator});
assert.equal(native.results.length,1);
const [{canonicalId:id,sourceVersion:version}]=native.results;
assert.match(id,/^r4:castle-palace:[a-z-]+:large:01$/);
const frozen=await openPinnedBuilderSources(builder),record=frozen.sources.get(id);
assert.deepEqual([frozen.builderHead,frozen.builderTree],[alphaBuildingScope.builderHead,alphaBuildingScope.builderTree]);
assert.deepEqual([native.builderHead,native.builderTree],[frozen.builderHead,frozen.builderTree]);
assert.equal(record.version,version);
assert.equal(record.sourceExport,'buildM1');
assert.equal(frozen.git('rev-parse','HEAD:'+record.sourcePath),record.sourceBlob);
const bytes=values.source?readFileSync(values.source):
  Buffer.from(JSON.stringify((await readPinnedBlueprint(frozen.inherited,record)).blueprint));
assert.equal(sha(bytes),version,'Changed source');
const source=JSON.parse(bytes);
authenticatePinnedBlueprint(source,record);
assert.deepEqual([source.biome,source.size,source.architecturalNotes.entrance],[native.site.biome,'large','unobstructed-gate']);
const {createPlacementContract}=await import(pathToFileURL(resolve(builder,'src/building-pool/unified/placement.mjs')));
const contract=createPlacementContract({...originalInstitutionPlacement(source,version).placement,orientations:[0]});
const plot=verifyPalaceNative(native,pair,source,contract,scope);
const p=await planLargePalace({source,plot,paving:pair.paving,aspect:w/h});
console.log(JSON.stringify({predictionOnly:true,installed:false,scope,plot,builderHead:frozen.builderHead,
  sourceSha256:version,pairSha256:sha(pairBytes),nativeSha256:sha(nativeBytes),contractSha256:sha(JSON.stringify(contract)),
  aspect:p.aspect,aspectSource:values.buffer?'specified-buffer':'archived-control-ratio',
  owners:p.owners,ranked:p.exterior.length,views:p.forecast.map(label=>p.exterior.find(v=>v.label===label)),
  interior:p.interior,cold:p.cold,elapsedMs:Math.round(performance.now()-start)},null,2));
